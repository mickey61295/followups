import {
  AnalysisRequest,
  AnalysisStatus,
  AnalysisOptions,
  AnalysisResult,
  ProcessingStatus,
  AnalysisError,
  AnalysisPriority,
  PerformanceMetrics
} from '../../models/workflow'
import { LLMManager } from '../llm/llmManager'
import { NutritionService } from '../nutrition/nutritionService'
import { NotificationService } from '../notifications/notificationService'
import { RetryManager } from '../workflow/retryManager'
import { CacheManager } from '../cache/analysisCache'
import { QueueManager } from '../queue/analysisQueue'
import { firestore } from '../../config/firebase'
import * as admin from 'firebase-admin'

export interface WorkflowConfig {
  enableCaching: boolean
  enableNotifications: boolean
  enableRetry: boolean
  defaultTimeout: number
  maxConcurrentRequests: number
  priorityWeights: {
    urgent: number
    high: number
    normal: number
    low: number
  }
}

export class WorkflowOrchestrator {
  private llmManager: LLMManager
  private nutritionService: NutritionService
  private notificationService: NotificationService
  private retryManager: RetryManager
  private cacheManager: CacheManager
  private queueManager: QueueManager
  private config: WorkflowConfig

  constructor(
    llmManager: LLMManager,
    nutritionService: NutritionService,
    notificationService: NotificationService,
    retryManager: RetryManager,
    cacheManager: CacheManager,
    queueManager: QueueManager,
    config: WorkflowConfig
  ) {
    this.llmManager = llmManager
    this.nutritionService = nutritionService
    this.notificationService = notificationService
    this.retryManager = retryManager
    this.cacheManager = cacheManager
    this.queueManager = queueManager
    this.config = config
  }

  /**
   * Start analysis for a given request
   */
  async startAnalysis(requestId: string): Promise<void> {
    try {
      // Get analysis request from queue
      const request = await this.getAnalysisRequest(requestId)
      if (!request) {
        throw new Error(`Analysis request ${requestId} not found`)
      }

      // Check cache first
      if (this.config.enableCaching) {
        const cachedResult = await this.checkCache(request)
        if (cachedResult) {
          await this.handleCacheHit(requestId, cachedResult)
          return
        }
      }

      // Update status to processing
      await this.updateAnalysisStatus(requestId, {
        status: 'processing',
        progress: 0,
        currentStep: 'Initializing analysis',
        message: 'Starting nutritional analysis',
        lastUpdate: new Date()
      })

      // Start processing in background
      this.processAnalysisRequest(request).catch(error => {
        console.error(`Analysis failed for request ${requestId}:`, error)
        this.handleAnalysisError(requestId, error)
      })

    } catch (error) {
      console.error('Failed to start analysis:', error)
      throw error
    }
  }

  /**
   * Process analysis request end-to-end
   */
  private async processAnalysisRequest(request: AnalysisRequest): Promise<void> {
    const startTime = Date.now()
    let status: AnalysisStatus = {
      type: 'processing',
      progress: 0,
      message: 'Starting analysis',
      lastUpdate: new Date()
    }

    try {
      // Step 1: Initialize processing
      status = await this.updateAnalysisStatus(request.id, {
        status: 'processing',
        progress: 10,
        currentStep: 'Validating request',
        message: 'Validating analysis request',
        lastUpdate: new Date()
      })

      // Validate request
      await this.validateAnalysisRequest(request)

      // Step 2: Preprocess image
      status = await this.updateAnalysisStatus(request.id, {
        status: 'processing',
        progress: 20,
        currentStep: 'Processing image',
        message: 'Preparing image for AI analysis',
        lastUpdate: new Date()
      })

      const processedImageData = await this.preprocessImage(request)

      // Step 3: Determine optimal provider
      status = await this.updateAnalysisStatus(request.id, {
        status: 'processing',
        progress: 30,
        currentStep: 'Selecting AI provider',
        message: 'Selecting optimal AI service',
        lastUpdate: new Date()
      })

      const selectedProvider = await this.selectProvider(request)
      request.provider = selectedProvider

      // Step 4: Execute AI analysis
      status = await this.updateAnalysisStatus(request.id, {
        status: 'processing',
        progress: 40,
        currentStep: 'Analyzing meal',
        message: 'AI analyzing meal photo',
        lastUpdate: new Date()
      })

      const analysisResult = await this.executeAIAnalysis(request, processedImageData)

      // Step 5: Process and validate results
      status = await this.updateAnalysisStatus(request.id, {
        status: 'processing',
        progress: 70,
        currentStep: 'Processing results',
        message: 'Processing analysis results',
        lastUpdate: new Date()
      })

      const processedResult = await this.processAnalysisResult(request, analysisResult)

      // Step 6: Store nutritional data
      status = await this.updateAnalysisStatus(request.id, {
        status: 'processing',
        progress: 85,
        currentStep: 'Storing results',
        message: 'Saving nutritional information',
        lastUpdate: new Date()
      })

      await this.storeAnalysisResults(request, processedResult)

      // Step 7: Complete analysis
      status = await this.updateAnalysisStatus(request.id, {
        status: 'completed',
        progress: 100,
        currentStep: 'Analysis complete',
        message: 'Nutritional analysis completed successfully',
        lastUpdate: new Date()
      })

      // Send completion notification
      if (this.config.enableNotifications) {
        await this.notificationService.sendCompletionNotification(request.userId, {
          requestId: request.id,
          result: processedResult,
          processingTime: Date.now() - startTime
        })
      }

      // Cache result if enabled
      if (this.config.enableCaching) {
        await this.cacheManager.storeResult(request, processedResult)
      }

      console.log(`Analysis completed successfully for request ${request.id}`)

    } catch (error) {
      await this.handleAnalysisError(request.id, error)
    }
  }

  /**
   * Get analysis request from database
   */
  private async getAnalysisRequest(requestId: string): Promise<AnalysisRequest | null> {
    try {
      const doc = await firestore()
        .collection('analysis_requests')
        .doc(requestId)
        .get()

      if (!doc.exists) {
        return null
      }

      return doc.data() as AnalysisRequest
    } catch (error) {
      console.error('Failed to get analysis request:', error)
      throw error
    }
  }

  /**
   * Update analysis status in real-time
   */
  private async updateAnalysisStatus(
    requestId: string,
    status: Partial<ProcessingStatus>
  ): Promise<AnalysisStatus> {
    try {
      const fullStatus: AnalysisStatus = {
        type: status.type || 'processing',
        progress: status.progress || 0,
        currentStep: status.currentStep || 'Processing',
        message: status.message || 'Processing request',
        lastUpdate: status.lastUpdate || new Date()
      }

      // Update request status
      await firestore()
        .collection('analysis_requests')
        .doc(requestId)
        .update({
          status: fullStatus.type,
          updatedAt: new Date()
        })

      // Create real-time status record
      await firestore()
        .collection('analysis_status')
        .doc(requestId)
        .set({
          requestId,
          ...fullStatus
        })

      // Send real-time update
      if (this.config.enableNotifications) {
        await this.notificationService.sendStatusUpdate(requestId, fullStatus)
      }

      return fullStatus
    } catch (error) {
      console.error('Failed to update analysis status:', error)
      throw error
    }
  }

  /**
   * Validate analysis request
   */
  private async validateAnalysisRequest(request: AnalysisRequest): Promise<void> {
    if (!request.userId) {
      throw new Error('User ID is required')
    }

    if (!request.imageUrl) {
      throw new Error('Image URL is required')
    }

    if (!request.imageMetadata) {
      throw new Error('Image metadata is required')
    }

    // Validate image URL accessibility
    const response = await fetch(request.imageUrl, { method: 'HEAD' })
    if (!response.ok) {
      throw new Error(`Image URL is not accessible: ${response.statusText}`)
    }

    // Check user rate limits
    await this.checkUserLimits(request.userId)
  }

  /**
   * Check user processing limits
   */
  private async checkUserLimits(userId: string): Promise<void> {
    const now = new Date()
    const dayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate())

    const dailyCount = await firestore()
      .collection('analysis_requests')
      .where('userId', '==', userId)
      .where('createdAt', '>=', dayStart)
      .count()
      .get()

    const userLimit = await this.getUserProcessingLimit(userId)

    if (dailyCount.data().count >= userLimit.daily) {
      throw new Error(`Daily processing limit exceeded: ${dailyCount.data().count}/${userLimit.daily}`)
    }
  }

  /**
   * Get user-specific processing limits
   */
  private async getUserProcessingLimit(userId: string): Promise<{ daily: number; hourly: number }> {
    try {
      const userDoc = await firestore()
        .collection('users')
        .doc(userId)
        .get()

      if (!userDoc.exists) {
        return { daily: 50, hourly: 10 } // Default limits
      }

      const userData = userDoc.data()
      return {
        daily: userData.processingLimits?.daily || 50,
        hourly: userData.processingLimits?.hourly || 10
      }
    } catch (error) {
      console.error('Failed to get user limits:', error)
      return { daily: 50, hourly: 10 } // Default limits
    }
  }

  /**
   * Preprocess image for AI analysis
   */
  private async preprocessImage(request: AnalysisRequest): Promise<any> {
    // This would integrate with ImageProcessor from previous implementation
    return {
      processedImageUrl: request.imageUrl,
      dimensions: request.imageMetadata.dimensions,
      fileSize: request.imageMetadata.size,
      format: request.imageMetadata.format
    }
  }

  /**
   * Select optimal AI provider
   */
  private async selectProvider(request: AnalysisRequest): Promise<string> {
    // Check for user preference
    if (request.options.preferredProvider) {
      return request.options.preferredProvider
    }

    // Use LLM Manager to get most cost-effective provider
    const mostCostEffective = this.llmManager.getMostCostEffectiveProvider()

    if (mostCostEffective) {
      return mostCostEffective
    }

    // Fallback to default provider order
    return 'openai' // Default fallback
  }

  /**
   * Execute AI analysis
   */
  private async executeAIAnalysis(
    request: AnalysisRequest,
    imageData: any
  ): Promise<AnalysisResult> {
    const analysisRequest = {
      id: request.id,
      imageUrl: request.imageUrl,
      imageMetadata: request.imageMetadata,
      provider: request.provider,
      prompt: await this.generatePrompt(request),
      timestamp: new Date(),
      userId: request.userId
    }

    return await this.llmManager.analyzeImage(analysisRequest)
  }

  /**
   * Generate context-aware prompt
   */
  private async generatePrompt(request: AnalysisRequest): Promise<string> {
    // This would integrate with PromptEngine from previous implementation
    return await this.generateContextualPrompt(request.imageUrl, request.userId, {
      dietaryRestrictions: request.options.dietaryPreferences,
      allergies: request.options.allergies,
      healthGoals: request.options.healthGoals
    })
  }

  /**
   * Process and validate analysis results
   */
  private async processAnalysisResult(
    request: AnalysisRequest,
    result: AnalysisResult
  ): Promise<AnalysisResult> {
    // Validate nutritional data consistency
    const validationResult = await this.validateNutritionalData(result)

    if (!validationResult.isValid) {
      console.warn('Nutritional data validation warnings:', validationResult.warnings)

      // Apply corrections if needed
      if (validationResult.corrections) {
        result = await this.applyCorrections(result, validationResult.corrections)
      }
    }

    return result
  }

  /**
   * Validate nutritional data
   */
  private async validateNutritionalData(result: AnalysisResult): Promise<{
    isValid: boolean
    warnings: string[]
    corrections?: any
  }> {
    // This would integrate with DataValidator from previous implementation
    return {
      isValid: true,
      warnings: [],
      corrections: null
    }
  }

  /**
   * Apply corrections to analysis result
   */
  private async applyCorrections(
    result: AnalysisResult,
    corrections: any
  ): Promise<AnalysisResult> {
    // Apply corrections based on validation results
    return {
      ...result,
      nutrition: {
        ...result.nutrition,
        // Apply corrections
      }
    }
  }

  /**
   * Store analysis results in database
   */
  private async storeAnalysisResults(
    request: AnalysisRequest,
    result: AnalysisResult
  ): Promise<void> {
    try {
      // Store using NutritionService from previous implementation
      await this.nutritionService.storeMealAnalysis(
        request.userId,
        request.imageUrl,
        request.imageMetadata,
        result
      )

      // Update request with result
      await firestore()
        .collection('analysis_requests')
        .doc(request.id)
        .update({
          status: 'completed',
          completedAt: new Date(),
          result,
          updatedAt: new Date()
        })

    } catch (error) {
      console.error('Failed to store analysis results:', error)
      throw error
    }
  }

  /**
   * Check cache for existing results
   */
  private async checkCache(request: AnalysisRequest): Promise<AnalysisResult | null> {
    if (!this.config.enableCaching) {
      return null
    }

    return await this.cacheManager.getCachedResult(request)
  }

  /**
   * Handle cache hit
   */
  private async handleCacheHit(requestId: string, cachedResult: AnalysisResult): Promise<void> {
    try {
      await this.updateAnalysisStatus(requestId, {
        status: 'completed',
        progress: 100,
        currentStep: 'Analysis completed (cached)',
        message: 'Analysis completed using cached results',
        lastUpdate: new Date()
      })

      await firestore()
        .collection('analysis_requests')
        .doc(requestId)
        .update({
          status: 'completed',
          completedAt: new Date(),
          result: cachedResult,
          fromCache: true,
          updatedAt: new Date()
        })

      if (this.config.enableNotifications) {
        await this.notificationService.sendCompletionNotification(cachedResult.requestId || requestId, {
          requestId,
          result: cachedResult,
          processingTime: 0,
          fromCache: true
        })
      }
    } catch (error) {
      console.error('Failed to handle cache hit:', error)
    }
  }

  /**
   * Handle analysis errors
   */
  private async handleAnalysisError(requestId: string, error: Error): Promise<void> {
    try {
      const analysisError: AnalysisError = {
        type: this.classifyError(error),
        message: error.message,
        retryable: this.isRetryableError(error),
        recommendedAction: this.getRecommendedAction(error)
      }

      await this.updateAnalysisStatus(requestId, {
        type: 'failed',
        progress: 0,
        currentStep: 'Analysis failed',
        message: error.message,
        lastUpdate: new Date()
      })

      // Update request with error
      await firestore()
        .collection('analysis_requests')
        .doc(requestId)
        .update({
          status: 'failed',
          error: analysisError,
          updatedAt: new Date()
        })

      // Initiate retry if enabled and error is retryable
      if (this.config.enableRetry && analysisError.retryable) {
        await this.retryManager.scheduleRetry(requestId, error)
      }

      // Send error notification
      if (this.config.enableNotifications) {
        await this.notificationService.sendErrorNotification(requestId, analysisError)
      }

    } catch (updateError) {
      console.error('Failed to handle analysis error:', updateError)
    }
  }

  /**
   * Classify error type
   */
  private classifyError(error: Error): AnalysisError['type'] {
    const message = error.message.toLowerCase()

    if (message.includes('network') || message.includes('connection')) {
      return 'network'
    }

    if (message.includes('api') || message.includes('rate limit')) {
      return 'api'
    }

    if (message.includes('timeout')) {
      return 'timeout'
    }

    if (message.includes('validation') || message.includes('invalid')) {
      return 'validation'
    }

    return 'unknown'
  }

  /**
   * Check if error is retryable
   */
  private isRetryableError(error: Error): boolean {
    const nonRetryablePatterns = [
      'invalid image format',
      'authentication failed',
      'access denied',
      'file not found'
    ]

    return !nonRetryablePatterns.some(pattern =>
      error.message.toLowerCase().includes(pattern)
    )
  }

  /**
   * Get recommended action for error
   */
  private getRecommendedAction(error: Error): string {
    const message = error.message.toLowerCase()

    if (message.includes('rate limit')) {
      return 'Please try again in a few minutes'
    }

    if (message.includes('network')) {
      return 'Please check your internet connection'
    }

    if (message.includes('image format')) {
      return 'Please upload an image in a supported format (JPEG, PNG, WebP)'
    }

    return 'Please try again or contact support if the problem persists'
  }

  /**
   * Generate context-aware prompt (placeholder implementation)
   */
  private async generateContextualPrompt(
    imageUrl: string,
    userId: string,
    preferences: any
  ): Promise<string> {
    // This would integrate with PromptEngine from previous implementation
    return 'Analyze this meal image and provide detailed nutritional information.'
  }

  /**
   * Get processing statistics
   */
  async getProcessingStatistics(): Promise<any> {
    try {
      const snapshot = await firestore()
        .collection('analysis_requests')
        .where('createdAt', '>=', new Date(Date.now() - 24 * 60 * 60 * 1000)) // Last 24 hours
        .get()

      const requests = snapshot.docs.map(doc => doc.data())

      const stats = {
        total: requests.length,
        completed: requests.filter(r => r.status === 'completed').length,
        failed: requests.filter(r => r.status === 'failed').length,
        averageProcessingTime: this.calculateAverageProcessingTime(requests),
        providerUsage: this.calculateProviderUsage(requests)
      }

      return stats
    } catch (error) {
      console.error('Failed to get processing statistics:', error)
      throw error
    }
  }

  /**
   * Calculate average processing time
   */
  private calculateAverageProcessingTime(requests: any[]): number {
    const completedRequests = requests.filter(r =>
      r.status === 'completed' && r.completedAt && r.createdAt
    )

    if (completedRequests.length === 0) return 0

    const totalProcessingTime = completedRequests.reduce((sum, r) => {
      return sum + (r.completedAt.toMillis() - r.createdAt.toMillis())
    }, 0)

    return totalProcessingTime / completedRequests.length
  }

  /**
   * Calculate provider usage statistics
   */
  private calculateProviderUsage(requests: any[]): any {
    const usage = requests.reduce((acc, r) => {
      const provider = r.provider || 'unknown'
      acc[provider] = (acc[provider] || 0) + 1
      return acc
    }, {})

    return usage
  }
}