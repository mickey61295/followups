import { CacheEntry, ConfigurationSettings } from '../../models/workflow'
import { AnalysisRequest, AnalysisResult } from '../../models/workflow'
import { firestore } from '../../config/firebase'
import * as admin from 'firebase-admin'

export interface CacheConfig {
  enabled: boolean
  ttlSeconds: number
  maxSize: number
  cleanupIntervalSeconds: number
  hitRatioThreshold: number
  memoryCacheSize: number
  invalidationStrategy: 'ttl' | 'manual' | 'hybrid'
}

export interface CacheStats {
  totalRequests: number
  cacheHits: number
  cacheMisses: number
  hitRatio: number
  averageResponseTime: number
  cacheSize: number
  lastCleanup: Date
  mostAccessed: Array<{
    key: string
    count: number
    lastAccessed: Date
  }>
}

export interface CacheKey {
  imageUrl: string
  userId?: string
  options?: string
  version: string
}

export class AnalysisCache {
  private config: CacheConfig
  private memoryCache: Map<string, CacheEntry>
  private stats: CacheStats
  private cleanupTimer: NodeJS.Timeout | null = null

  constructor(config: CacheConfig) {
    this.config = config
    this.memoryCache = new Map()
    this.stats = this.initializeStats()
    this.startCleanupTimer()
  }

  /**
   * Get cached result for analysis request
   */
  async getCachedResult(request: AnalysisRequest): Promise<AnalysisResult | null> {
    if (!this.config.enabled) {
      return null
    }

    try {
      const cacheKey = this.generateCacheKey(request)

      // Check memory cache first
      const memoryEntry = this.memoryCache.get(cacheKey)
      if (memoryEntry && !this.isExpired(memoryEntry)) {
        this.updateStats('hit')
        this.updateMemoryEntryAccess(cacheKey)
        return this.deserializeResult(memoryEntry.data)
      }

      // Check persistent cache
      const persistentEntry = await this.getPersistentCacheEntry(cacheKey)
      if (persistentEntry && !this.isExpired(persistentEntry)) {
        // Promote to memory cache
        this.memoryCache.set(cacheKey, persistentEntry)
        this.updateStats('hit')
        this.updatePersistentEntryAccess(cacheKey)
        return this.deserializeResult(persistentEntry.data)
      }

      this.updateStats('miss')
      return null

    } catch (error) {
      console.error('Cache get error:', error)
      this.updateStats('miss')
      return null
    }
  }

  /**
   * Store analysis result in cache
   */
  async storeResult(request: AnalysisRequest, result: AnalysisResult): Promise<void> {
    if (!this.config.enabled) {
      return
    }

    try {
      const cacheKey = this.generateCacheKey(request)
        const entry: CacheEntry = {
        id: this.generateEntryId(),
        key: cacheKey,
        data: this.serializeResult(result),
        metadata: {
          createdAt: new Date(),
          expiresAt: new Date(Date.now() + this.config.ttlSeconds * 1000),
          size: this.calculateEntrySize(result),
          version: '1.0',
          source: 'ai_analysis',
            userId: request.userId,
            tags: ['analysis_result'],
            requestMetadata: request,
            lastAccessedAt: new Date()
        }
      }

      // Store in memory cache
      this.storeInMemory(cacheKey, entry)

      // Store in persistent cache
      await this.storeInPersistent(cacheKey, entry)

      // Update cache size and stats
      this.updateCacheSize()
      this.updateStats('store')

    } catch (error) {
      console.error('Cache store error:', error)
    }
  }

  /**
   * Invalidate cache entries
   */
  async invalidateCache(pattern?: string): Promise<void> {
    try {
      if (pattern) {
        // Invalidate by pattern
        await this.invalidateByPattern(pattern)
      } else {
        // Clear entire cache
        await this.clearAllCache()
      }

      // Clear memory cache
      this.memoryCache.clear()

      // Update stats
      this.stats.cacheSize = 0

    } catch (error) {
      console.error('Cache invalidation error:', error)
    }
  }

  /**
   * Get cache statistics
   */
  getCacheStats(): CacheStats {
    return {
      ...this.stats,
      hitRatio: this.stats.totalRequests > 0
        ? (this.stats.cacheHits / this.stats.totalRequests)
        : 0,
      cacheSize: this.memoryCache.size
    }
  }

  /**
   * Generate cache key for request
   */
  private generateCacheKey(request: AnalysisRequest): string {
    const keyData: CacheKey = {
      imageUrl: request.imageUrl,
      userId: request.userId,
      options: JSON.stringify(request.options || {}),
      version: '1.0'
    }

    // Create hash of key data
    const keyString = JSON.stringify(keyData)
    return this.hashString(keyString)
  }

  /**
   * Hash string for cache key
   */
  private hashString(str: string): string {
    let hash = 0
    if (str.length === 0) return hash.toString()

    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i)
      hash = ((hash << 5) - hash) + char
      hash = hash & hash // Convert to 32bit integer
    }

    return Math.abs(hash).toString(36)
  }

  /**
   * Check if cache entry is expired
   */
  private isExpired(entry: CacheEntry): boolean {
    return Date.now() > entry.metadata.expiresAt.getTime()
  }

  /**
   * Get persistent cache entry
   */
  private async getPersistentCacheEntry(key: string): Promise<CacheEntry | null> {
    try {
      const doc = await firestore()
        .collection('analysis_cache')
        .doc(key)
        .get()

      if (!doc.exists) {
        return null
      }

      return doc.data() as CacheEntry
    } catch (error) {
      console.error('Failed to get persistent cache entry:', error)
      return null
    }
  }

  /**
   * Store entry in persistent cache
   */
  private async storeInPersistent(key: string, entry: CacheEntry): Promise<void> {
    try {
      await firestore()
        .collection('analysis_cache')
        .doc(key)
        .set(entry)
    } catch (error) {
      console.error('Failed to store persistent cache entry:', error)
    }
  }

  /**
   * Update persistent entry access
   */
  private async updatePersistentEntryAccess(key: string): Promise<void> {
    try {
      await firestore()
        .collection('analysis_cache')
        .doc(key)
        .update({
          lastAccessedAt: admin.firestore.FieldValue.serverTimestamp()
        })
    } catch (error) {
      console.error('Failed to update persistent cache access:', error)
    }
  }

  /**
   * Store in memory cache with LRU eviction
   */
  private storeInMemory(key: string, entry: CacheEntry): void {
    // Check cache size limit
    if (this.memoryCache.size >= this.config.memoryCacheSize) {
      this.evictLRUEntry()
    }

    this.memoryCache.set(key, entry)
  }

  /**
   * Update memory entry access
   */
  private updateMemoryEntryAccess(key: string): void {
    const entry = this.memoryCache.get(key)
    if (entry) {
  entry.metadata.lastAccessedAt = new Date()
    }
  }

  /**
   * Evict least recently used entry
   */
  private evictLRUEntry(): void {
    let oldestKey: string | null = null
    let oldestTime = Date.now()

    for (const [key, entry] of this.memoryCache.entries()) {
      const accessTime = entry.metadata.lastAccessedAt?.getTime() || entry.metadata.createdAt.getTime()
      if (accessTime < oldestTime) {
        oldestTime = accessTime
        oldestKey = key
      }
    }

    if (oldestKey) {
      this.memoryCache.delete(oldestKey)
    }
  }

  /**
   * Invalidate cache by pattern
   */
  private async invalidateByPattern(pattern: string): Promise<void> {
    try {
      const snapshot = await firestore()
        .collection('analysis_cache')
        .where('key', '>=', pattern)
        .where('key', '<', pattern + '\uffff')
        .get()

      const batch = admin.firestore().batch()
      snapshot.forEach(doc => {
        batch.delete(doc.ref)
      })

      await batch.commit()

      // Remove from memory cache
      for (const [key] of this.memoryCache.keys()) {
        if (key.startsWith(pattern)) {
          this.memoryCache.delete(key)
        }
      }

    } catch (error) {
      console.error('Failed to invalidate cache by pattern:', error)
    }
  }

  /**
   * Clear all cache entries
   */
  private async clearAllCache(): Promise<void> {
    try {
      const snapshot = await firestore()
        .collection('analysis_cache')
        .get()

      const batch = admin.firestore().batch()
      snapshot.forEach(doc => {
        batch.delete(doc.ref)
      })

      await batch.commit()

    } catch (error) {
      console.error('Failed to clear all cache:', error)
    }
  }

  /**
   * Clean up expired entries
   */
  private async cleanupExpiredEntries(): Promise<void> {
    try {
      const now = Date.now()
      const expiredKeys: string[] = []

      // Clean memory cache
      for (const [key, entry] of this.memoryCache.entries()) {
        if (this.isExpired(entry)) {
          expiredKeys.push(key)
          this.memoryCache.delete(key)
        }
      }

      // Clean persistent cache
      const snapshot = await firestore()
        .collection('analysis_cache')
        .get()

      const batch = admin.firestore().batch()
      snapshot.forEach(doc => {
        const entry = doc.data() as CacheEntry
        if (now > entry.metadata.expiresAt.getTime()) {
          batch.delete(doc.ref)
        }
      })

      await batch.commit()

      // Update stats
      this.stats.cacheSize = this.memoryCache.size
      this.stats.lastCleanup = new Date()

      console.log(`Cache cleanup completed. Removed ${expiredKeys.length} expired entries`)

    } catch (error) {
      console.error('Cache cleanup error:', error)
    }
  }

  /**
   * Update cache size
   */
  private updateCacheSize(): void {
    this.stats.cacheSize = this.memoryCache.size
  }

  /**
   * Update statistics
   */
  private updateStats(type: 'hit' | 'miss' | 'store'): void {
    this.stats.totalRequests++

    switch (type) {
      case 'hit':
        this.stats.cacheHits++
        break
      case 'miss':
        this.stats.cacheMisses++
        break
      case 'store':
        // Store operation doesn't directly affect hit/miss stats
        break
    }
  }

  /**
   * Serialize analysis result for storage
   */
  private serializeResult(result: AnalysisResult): string {
    return JSON.stringify(result)
  }

  /**
   * Deserialize analysis result from storage
   */
  private deserializeResult(data: string): AnalysisResult {
    return JSON.parse(data)
  }

  /**
   * Calculate entry size for monitoring
   */
  private calculateEntrySize(result: AnalysisResult): number {
    return JSON.stringify(result).length
  }

  /**
   * Generate unique entry ID
   */
  private generateEntryId(): string {
    return `cache_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
  }

  /**
   * Initialize statistics
   */
  private initializeStats(): CacheStats {
    return {
      totalRequests: 0,
      cacheHits: 0,
      cacheMisses: 0,
      hitRatio: 0,
      averageResponseTime: 0,
      cacheSize: 0,
      lastCleanup: new Date(),
      mostAccessed: []
    }
  }

  /**
   * Start cleanup timer
   */
  private startCleanupTimer(): void {
    if (this.config.cleanupIntervalSeconds > 0) {
      this.cleanupTimer = setInterval(() => {
        this.cleanupExpiredEntries()
      }, this.config.cleanupIntervalSeconds * 1000)
    }
  }

  /**
   * Stop cleanup timer
   */
  public stopCleanupTimer(): void {
    if (this.cleanupTimer) {
      clearInterval(this.cleanupTimer)
      this.cleanupTimer = null
    }
  }

  /**
   * Get performance metrics
   */
  getPerformanceMetrics(): {
    memoryUsage: number
    hitRatio: number
    cacheSize: number
  efficiency: 'high' | 'medium' | 'low'
  } {
    const hitRatio = this.stats.totalRequests > 0
      ? (this.stats.cacheHits / this.stats.totalRequests)
      : 0

    return {
      memoryUsage: this.memoryCache.size * 1024, // Rough estimate in bytes
      hitRatio,
      cacheSize: this.memoryCache.size,
      efficiency: hitRatio > 0.7 ? 'high' : hitRatio > 0.4 ? 'medium' : 'low'
    }
  }

  /**
   * Optimize cache based on usage patterns
   */
  async optimizeCache(): Promise<{
    entriesRemoved: number
    hitRatioImprovement: number
  }> {
    try {
  const beforeHitRatio = this.stats.hitRatio
  let entriesRemoved = 0

      // Remove low-access entries
      for (const [key, entry] of this.memoryCache.entries()) {
        const accessTime = entry.metadata.lastAccessedAt?.getTime() || entry.metadata.createdAt.getTime()
        const ageInHours = (Date.now() - accessTime) / (1000 * 60 * 60)

        // Remove entries not accessed in 24 hours
        if (ageInHours > 24) {
          this.memoryCache.delete(key)
          entriesRemoved++
        }
      }

      // Update hit ratio after optimization
      this.updateCacheSize()

      const afterHitRatio = this.stats.hitRatio
      const hitRatioImprovement = afterHitRatio - beforeHitRatio

      return {
        entriesRemoved,
        hitRatioImprovement
      }

    } catch (error) {
      console.error('Cache optimization error:', error)
      return { entriesRemoved: 0, hitRatioImprovement: 0 }
    }
  }

  /**
   * Get cache health status
   */
  getHealthStatus(): {
    isHealthy: boolean
    issues: string[]
    recommendations: string[]
    metrics: any
  } {
    const issues: string[] = []
    const recommendations: string[] = []
    const metrics = this.getPerformanceMetrics()

    // Check hit ratio
    if (metrics.hitRatio < 0.3) {
      issues.push('Low cache hit ratio')
      recommendations.push('Consider reviewing cache key generation and TTL settings')
    }

    // Check cache size
    if (metrics.cacheSize > this.config.memoryCacheSize * 0.9) {
      issues.push('Cache approaching size limit')
      recommendations.push('Consider reducing TTL or increasing cache size')
    }

    // Check efficiency
    if (metrics.efficiency === 'low') {
      issues.push('Low cache efficiency')
      recommendations.push('Run cache optimization and review access patterns')
    }

    // Check if cleanup is running
    if (!this.cleanupTimer) {
      issues.push('Cleanup timer not active')
      recommendations.push('Restart cleanup timer')
    }

    const isHealthy = issues.length === 0

    return {
      isHealthy,
      issues,
      recommendations,
      metrics
    }
  }

  /**
   * Warm up cache with common requests
   */
  async warmUpCache(requests: Array<{
    imageUrl: string
    userId: string
    options?: any
  }>): Promise<void> {
    if (!this.config.enabled) {
      return
    }

    console.log(`Warming up cache with ${requests.length} requests`)

    for (const requestData of requests) {
      try {
        // Check if already cached
        const cacheKey = this.generateCacheKey(requestData as AnalysisRequest)
        if (!this.memoryCache.has(cacheKey)) {
          // Preload result (would need to implement actual result loading)
          console.log(`Preloading cache for: ${requestData.imageUrl}`)
        }
      } catch (error) {
        console.error(`Failed to warm up cache entry: ${error}`)
      }
    }
  }
}