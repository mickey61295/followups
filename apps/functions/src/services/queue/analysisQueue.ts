import {
  QueueItem,
  QueueLock,
  AnalysisRequest,
  AnalysisPriority,
  AnalysisStatus,
  WorkflowMetrics,
  ProcessingLimit
} from '../../models/workflow'
import { firestore } from '../../config/firebase'
import * as admin from 'firebase-admin'

export interface QueueConfig {
  name: string
  maxConcurrency: number
  timeoutMs: number
  retryPolicy: {
    maxAttempts: number
    backoffStrategy: 'exponential' | 'linear' | 'fixed'
    baseDelayMs: number
    maxDelayMs: number
    jitter: boolean
    retryableErrors: string[]
  }
  priorityWeights: {
    urgent: number
    high: number
    normal: number
    low: number
  }
  processingLimits: {
    maxRequestsPerUser: number
    maxRequestsPerMinute: number
    maxRequestsPerHour: number
    cooldownPeriodMs: number
  }
}

export class AnalysisQueue {
  private config: QueueConfig
  private queueCollection: any
  private statusCollection: any
  private metricsCollection: any
  private locksCollection: any
  private activeWorkers: Map<string, QueueLock>
  private processingItems: Set<string>

  constructor(config: QueueConfig) {
    this.config = config
    this.queueCollection = firestore().collection('analysis_queue')
    this.statusCollection = firestore().collection('queue_status')
    this.metricsCollection = firestore().collection('queue_metrics')
    this.locksCollection = firestore().collection('queue_locks')
    this.activeWorkers = new Map()
    this.processingItems = new Set()
  }

  /**
   * Add analysis request to queue
   */
  async addRequest(
    request: AnalysisRequest
  ): Promise<string> {
    try {
      const queueItem: QueueItem = {
        id: this.generateItemId(),
        requestId: request.id,
        userId: request.userId,
        priority: this.calculatePriority(request),
        payload: request,
        createdAt: new Date(),
        updatedAt: new Date(),
        attempts: 0,
        deadline: this.calculateDeadline(request),
        estimatedDuration: this.estimateProcessingTime(request)
      }

      await this.queueCollection.doc(queueItem.id).set(queueItem)
      await this.updateQueueMetrics('items_added', { queueName: this.config.name })

      console.log(`Added analysis request ${request.id} to queue with priority ${queueItem.priority.level}`)

      return queueItem.id
    } catch (error) {
      console.error('Failed to add request to queue:', error)
      throw error
    }
  }

  /**
   * Get next item from queue
   */
  async getNextItem(workerId: string): Promise<QueueItem | null> {
    try {
      // Check worker rate limits
      if (!(await this.checkWorkerRateLimits(workerId))) {
        return null
      }

      // Find next item considering concurrency limits
      const now = Date.now()
      const concurrencySnapshot = await this.queueCollection
        .where('status', '==', 'pending')
        .where('deadline', '>', now)
        .orderBy('priority.score', 'desc')
        .orderBy('createdAt', 'asc')
        .limit(1)
        .get()

      if (concurrencySnapshot.empty) {
        return null
      }

      const queueItem = concurrencySnapshot.docs[0].data() as QueueItem

      // Check if item can be locked
      const canLock = await this.tryAcquireLock(queueItem.id, workerId)
      if (!canLock) {
        return null
      }

      // Update item status and assign worker
      await this.queueCollection.doc(queueItem.id).update({
        status: 'in_progress',
        updatedAt: new Date(),
        lock: {
          id: this.generateLockId(),
          workerId,
          acquiredAt: new Date(),
          expiresAt: new Date(Date.now() + this.config.timeoutMs)
        },
        processingStartedAt: new Date()
      })

      this.processingItems.add(queueItem.id)

      console.log(`Worker ${workerId} picked up item ${queueItem.id}`)

      return queueItem

    } catch (error) {
      console.error('Failed to get next queue item:', error)
      return null
    }
  }

  /**
   * Mark item as completed
   */
  async completeItem(queueItemId: string, result?: any): Promise<void> {
    try {
      await this.queueCollection.doc(queueItemId).update({
        status: 'completed',
        updatedAt: new Date(),
        completedAt: new Date(),
        result
      })

      // Release lock
      await this.releaseLock(queueItemId)

      this.processingItems.delete(queueItemId)

      // Remove worker lock if still exists
      this.removeWorkerLock(queueItemId)

      // Update metrics
      await this.updateQueueMetrics('item_completed', { queueName: this.config.name })

      console.log(`Completed queue item ${queueItemId}`)

    } catch (error) {
      console.error('Failed to complete queue item:', error)
      // Try to clean up lock even on error
      await this.releaseLock(queueItemId)
    }
  }

  /**
   * Mark item as failed
   */
  async failItem(
    queueItemId: string,
    error: {
      type: string
      message: string
      retryable: boolean
    },
    retryDelay?: number
  ): Promise<void> {
    try {
      const shouldRetry = error.retryable && await this.shouldRetry(queueItemId)

      await this.queueCollection.doc(queueItemId).update({
        status: shouldRetry ? 'pending' : 'failed',
        updatedAt: new Date(),
        attempts: admin.firestore.FieldValue.increment(1),
        error,
        lastRetryAt: retryDelay ? new Date(Date.now() + retryDelay) : admin.firestore.FieldValue.serverTimestamp(),
        processingStartedAt: shouldRetry ? null : admin.firestore.FieldValue.delete()
      })

      // Release current lock
      await this.releaseLock(queueItemId)

      this.processingItems.delete(queueItemId)

      // Remove worker lock
      this.removeWorkerLock(queueItemId)

      // Update metrics
      await this.updateQueueMetrics('item_failed', { queueName: this.config.name })

      console.log(`Failed queue item ${queueItemId}: ${error.message}. Retry: ${shouldRetry}`)

    } catch (updateError) {
      console.error('Failed to fail queue item:', updateError)
    }
  }

  /**
   * Cancel queue item
   */
  async cancelItem(queueItemId: string, reason: string): Promise<void> {
    try {
      await this.queueCollection.doc(queueItemId).update({
        status: 'cancelled',
        updatedAt: new Date(),
        cancelledAt: new Date(),
        cancellationReason: reason
      })

      // Release lock
      await this.releaseLock(queueItemId)

      this.processingItems.delete(queueItemId)

      // Remove worker lock
      this.removeWorkerLock(queueItemId)

      await this.updateQueueMetrics('item_cancelled', { queueName: this.config.name })

      console.log(`Cancelled queue item ${queueItemId}: ${reason}`)

    } catch (error) {
      console.error('Failed to cancel queue item:', error)
    }
  }

  /**
   * Get queue status
   */
  async getQueueStatus(): Promise<{
    pending: number
    processing: number
    completed: number
    failed: number
    cancelled: number
    oldestPending: Date | null
    averageWaitTime: number
  }> {
    try {
      const snapshot = await this.queueCollection.get()
      const items = snapshot.docs.map(doc => doc.data() as QueueItem)

      const status = items.reduce((acc, item) => {
        acc[item.status]++
        return acc
      }, {
        pending: 0,
        processing: 0,
        completed: 0,
        failed: 0,
        cancelled: 0
      })

      const pendingItems = items.filter(item => item.status === 'pending')
      const oldestPending = pendingItems.length > 0
        ? pendingItems.reduce((oldest, item) =>
            item.createdAt < oldest.createdAt ? item : oldest
          ).createdAt
        : null

      // Calculate average wait time for processing items
      const processingItems = items.filter(item => item.status === 'in_progress')
      const averageWaitTime = processingItems.length > 0
        ? processingItems.reduce((sum, item) => {
            const waitTime = (item.processingStartedAt?.getTime() || 0) - item.createdAt.getTime()
            return sum + waitTime
          }, 0) / processingItems.length
        : 0

      return {
        ...status,
        oldestPending,
        averageWaitTime
      }

    } catch (error) {
      console.error('Failed to get queue status:', error)
      throw error
    }
  }

  /**
   * Get user's queue items
   */
  async getUserQueueItems(
    userId: string,
    limit: number = 50
  ): Promise<QueueItem[]> {
    try {
      const snapshot = await this.queueCollection
        .where('userId', '==', userId)
        .orderBy('createdAt', 'desc')
        .limit(limit)
        .get()

      return snapshot.docs.map(doc => doc.data() as QueueItem)

    } catch (error) {
      console.error('Failed to get user queue items:', error)
      throw error
    }
  }

  /**
   * Clean up old or stale items
   */
  async cleanupQueue(): Promise<{
    itemsCleaned: number
    locksReleased: number
  }> {
    try {
      const now = Date.now()
      let itemsCleaned = 0
      let locksReleased = 0

      // Clean up expired items
      const expiredSnapshot = await this.queueCollection
        .where('deadline', '<=', now)
        .where('status', '!=', 'completed')
        .where('status', '!=', 'failed')
        .get()

      const batch = admin.firestore().batch()
      expiredSnapshot.forEach(doc => {
        batch.update(doc.ref, {
          status: 'failed',
          error: {
            type: 'timeout',
            message: 'Request timeout',
            retryable: false
          },
          updatedAt: new Date()
        })
        itemsCleaned++
      })

      // Clean up stale locks
      const locksSnapshot = await this.locksCollection
        .where('expiresAt', '<=', now)
        .get()

      locksSnapshot.forEach(doc => {
        batch.delete(doc.ref)
        locksReleased++
      })

      // Clean up items with excessive attempts
      const maxAttempts = this.config.retryPolicy.maxAttempts
      const excessiveSnapshot = await this.queueCollection
        .where('attempts', '>', maxAttempts)
        .where('status', '!=', 'completed')
        .where('status', '!=', 'failed')
        .get()

      excessiveSnapshot.forEach(doc => {
        batch.update(doc.ref, {
          status: 'failed',
          error: {
            type: 'max_attempts_exceeded',
            message: `Maximum attempts (${maxAttempts}) exceeded`,
            retryable: false
          },
          updatedAt: new Date()
        })
        itemsCleaned++
      })

      await batch.commit()

      console.log(`Queue cleanup completed. Items cleaned: ${itemsCleaned}, Locks released: ${locksReleased}`)

      return { itemsCleaned, locksReleased }

    } catch (error) {
      console.error('Queue cleanup error:', error)
      return { itemsCleaned: 0, locksReleased: 0 }
    }
  }

  /**
   * Get queue metrics
   */
  async getMetrics(period: 'hour' | 'day' | 'week'): Promise<WorkflowMetrics> {
    try {
      const now = new Date()
      let startTime: Date

      switch (period) {
        case 'hour':
          startTime = new Date(now.getFullYear(), now.getMonth(), now.getDate(), now.getHours())
          break
        case 'day':
          startTime = new Date(now.getFullYear(), now.getMonth(), now.getDate())
          break
        case 'week':
          const dayOfWeek = now.getDay()
          startTime = new Date(now.getFullYear(), now.getMonth(), now.getDate() - dayOfWeek)
          break
      }

      const snapshot = await this.metricsCollection
        .where('timestamp', '>=', startTime)
        .get()

      const metrics = snapshot.docs.map(doc => doc.data())

      const totalRequests = metrics.length
      const successfulRequests = metrics.filter(m => m.type === 'item_completed').length
      const failedRequests = metrics.filter(m => m.type === 'item_failed').length

      return {
        period: {
          start: startTime,
          end: now
        },
        totalRequests,
        successfulRequests,
        failedRequests,
        averageProcessingTime: this.calculateAverageProcessingTime(metrics),
        queueStatistics: {
          averageWaitTime: this.calculateAverageWaitTime(metrics),
          queueLength: {
            current: await this.getCurrentQueueLength(),
            average: this.calculateAverageQueueLength(metrics),
            maximum: this.calculateMaxQueueLength(metrics)
          },
          throughput: {
            requestsPerMinute: totalRequests / 60,
            requestsPerHour: totalRequests / 3600
          }
        },
        providerStatistics: this.calculateProviderStatistics(metrics),
        errorStatistics: this.calculateErrorStatistics(metrics)
      }

    } catch (error) {
      console.error('Failed to get queue metrics:', error)
      throw error
    }
  }

  // Private helper methods

  private generateItemId(): string {
    return `queue_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
  }

  private generateLockId(): string {
    return `lock_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
  }

  private calculatePriority(request: AnalysisRequest): AnalysisPriority {
    const baseScore = this.config.priorityWeights[request.priority.level] || this.config.priorityWeights.normal

    // Adjust score based on user limits
    const userMultiplier = this.getUserPriorityMultiplier(request.userId)

    // Adjust score based on request age
    const ageInMinutes = (Date.now() - request.createdAt.getTime()) / (1000 * 60)
    const ageMultiplier = Math.max(0.5, 1 - (ageInMinutes / 60)) // Decays over 1 hour

    const finalScore = baseScore * userMultiplier * ageMultiplier

    return {
      level: request.priority.level,
      score: finalScore
    }
  }

  private calculateDeadline(request: AnalysisRequest): Date {
    const baseTimeout = this.config.timeoutMs
    const ageMultiplier = Math.max(1, Math.min(2, 1 + (Date.now() - request.createdAt.getTime()) / (1000 * 60 * 60))) // Increases for older requests

    return new Date(request.createdAt.getTime() + (baseTimeout * ageMultiplier))
  }

  private estimateProcessingTime(request: AnalysisRequest): number {
    // Base time in seconds
    return 30
  }

  private async tryAcquireLock(itemId: string, workerId: string): Promise<boolean> {
    try {
      const lockId = this.generateLockId()
      const expiresAt = new Date(Date.now() + this.config.timeoutMs)

      const lock: QueueLock = {
        id: lockId,
        workerId,
        acquiredAt: new Date(),
        expiresAt
      }

      // Try to create lock
      await this.locksCollection.doc(lockId).set(lock)

      // Try to associate lock with queue item
      await this.queueCollection.doc(itemId).update({
        lock,
        updatedAt: new Date()
      })

      this.activeWorkers.set(workerId, lock)

      return true

    } catch (error) {
      // Lock acquisition failed, likely race condition
      return false
    }
  }

  private async releaseLock(itemId: string): Promise<void> {
    try {
      const itemSnapshot = await this.queueCollection.doc(itemId).get()
      if (!itemSnapshot.exists) {
        return
      }

      const item = itemSnapshot.data() as QueueItem
      if (!item.lock) {
        return
      }

      // Delete lock document
      await this.locksCollection.doc(item.lock.id).delete()

      // Remove lock from queue item
      await this.queueCollection.doc(itemId).update({
        lock: admin.firestore.FieldValue.delete(),
        updatedAt: new Date()
      })

    } catch (error) {
      console.error('Failed to release lock:', error)
    }
  }

  private async shouldRetry(queueItemId: string): Promise<boolean> {
    try {
      const snapshot = await this.queueCollection.doc(queueItemId).get()
      if (!snapshot.exists) {
        return false
      }

      const item = snapshot.data() as QueueItem
      return item.attempts < this.config.retryPolicy.maxAttempts &&
             this.isRetryableError(item.error?.type)

    } catch (error) {
      console.error('Failed to check retry eligibility:', error)
      return false
    }
  }

  private isRetryableError(errorType: string): boolean {
    return this.config.retryPolicy.retryableErrors.includes(errorType)
  }

  private async checkWorkerRateLimits(workerId: string): Promise<boolean> {
    try {
      const now = new Date()
      const minuteAgo = new Date(now.getTime() - 60000) // 1 minute ago

      const snapshot = await this.queueCollection
        .where('lock.workerId', '==', workerId)
        .where('status', '==', 'in_progress')
        .where('processingStartedAt', '>=', minuteAgo)
        .get()

      const activeCount = snapshot.size
      return activeCount < 5 // Allow 5 concurrent items per worker

    } catch (error) {
      console.error('Failed to check worker rate limits:', error)
      return true
    }
  }

  private getUserPriorityMultiplier(userId: string): number {
    // This would typically fetch from user settings
    // For now, return 1 (normal priority)
    return 1
  }

  private removeWorkerLock(queueItemId: string): void {
    for (const [workerId, lock] of this.activeWorkers.entries()) {
      if (this.processingItems.has(queueItemId)) {
        this.activeWorkers.delete(workerId)
        break
      }
    }
  }

  private async updateQueueMetrics(type: string, metadata?: any): Promise<void> {
    try {
      await this.metricsCollection.add({
        type,
        queueName: this.config.name,
        timestamp: admin.firestore.FieldValue.serverTimestamp(),
        metadata: metadata || {}
      })
    } catch (error) {
      console.error('Failed to update queue metrics:', error)
    }
  }

  private async getCurrentQueueLength(): Promise<number> {
    try {
      const snapshot = await this.queueCollection
        .where('status', '==', 'pending')
        .count()
        .get()

      return snapshot.data().count
    } catch (error) {
      console.error('Failed to get current queue length:', error)
      return 0
    }
  }

  private calculateAverageProcessingTime(metrics: any[]): number {
    const processingMetrics = metrics.filter(m => m.type === 'item_completed' && m.metadata?.processingTime)
    if (processingMetrics.length === 0) return 0

    const totalTime = processingMetrics.reduce((sum, m) => sum + m.metadata.processingTime, 0)
    return totalTime / processingMetrics.length
  }

  private calculateAverageWaitTime(metrics: any[]): number {
    const waitMetrics = metrics.filter(m => m.type === 'item_completed' && m.metadata?.waitTime)
    if (waitMetrics.length === 0) return 0

    const totalWait = waitMetrics.reduce((sum, m) => sum + m.metadata.waitTime, 0)
    return totalWait / waitMetrics.length
  }

  private calculateAverageQueueLength(metrics: any[]): number {
    const lengthMetrics = metrics.filter(m => m.type === 'queue_status' && m.metadata?.queueLength)
    if (lengthMetrics.length === 0) return 0

    const totalLength = lengthMetrics.reduce((sum, m) => sum + m.metadata.queueLength, 0)
    return totalLength / lengthMetrics.length
  }

  private calculateMaxQueueLength(metrics: any[]): number {
    const lengthMetrics = metrics.filter(m => m.type === 'queue_status' && m.metadata?.queueLength)
    if (lengthMetrics.length === 0) return 0

    return Math.max(...lengthMetrics.map(m => m.metadata.queueLength))
  }

  private calculateProviderStatistics(metrics: any[]): any {
    return metrics
      .filter(m => m.type === 'item_completed' && m.metadata?.provider)
      .reduce((acc, m) => {
        const provider = m.metadata.provider
        acc[provider] = (acc[provider] || { requests: 0, successes: 0 }) + 1
        acc[provider].successes = m.metadata?.success ? acc[provider].successes + 1 : acc[provider].successes
        return acc
      }, {})
  }

  private calculateErrorStatistics(metrics: any[]): any {
    return metrics
      .filter(m => m.type === 'item_failed' && m.metadata?.errorType)
      .reduce((acc, m) => {
        const errorType = m.metadata.errorType
        acc[errorType] = (acc[errorType] || { count: 0, percentage: 0 }) + 1
        return acc
      }, {})
  }
}