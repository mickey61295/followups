import { LLMManager } from './llm/llmManager'
import { ImageProcessor } from '../utils/imageProcessor'
import { PromptEngine } from '../prompts/mealAnalysisPrompt'
import { ResponseParser } from '../utils/responseParser'
import { CostTracker } from '../utils/costTracker'
import {
  LLMAnalysisRequest,
  LLMAnalysisResponse,
  LLMConfig,
  ImageProcessingOptions
} from '@shared/types/llm'
import { firestore } from '../config/firebase'
import * as admin from 'firebase-admin'

export interface AIAnalysisServiceConfig {
  llmConfig: LLMConfig
  imageProcessing: ImageProcessingOptions
  caching: {
    enabled: boolean
    ttl: number // Time to live in seconds
  }
  analytics: {
    enabled: boolean
  }
}

export class AIAnalysisService {
  private llmManager: LLMManager
  private imageProcessor: ImageProcessor
  private promptEngine: PromptEngine
  private responseParser: ResponseParser
  private costTracker: CostTracker
  private config: AIAnalysisServiceConfig

  constructor(config: AIAnalysisServiceConfig) {
    this.config = config
    this.llmManager = new LLMManager(config.llmConfig)
    this.imageProcessor = new ImageProcessor(config.imageProcessing)
    this.promptEngine = new PromptEngine()
    this.responseParser = new ResponseParser()
    this.costTracker = new CostTracker(config.analytics.enabled)
  }

  /**
   * Analyze meal image with full processing pipeline
   */
  async analyzeMealImage(
    imageUrl: string,
    userId: string,
    options: {
      mealType?: string
      dietaryPreferences?: string[]
      customPrompt?: string
      preferredProvider?: 'openai' | 'gemini' | 'claude'
    } = {}
  ): Promise<LLMAnalysisResponse> {
    try {
      // Generate unique request ID
      const requestId = this.generateRequestId()

      // Check cache first if enabled
      if (this.config.caching.enabled) {
        const cachedResponse = await this.getCachedResponse(imageUrl, userId)
        if (cachedResponse) {
          return cachedResponse
        }
      }

      // Check daily cost limit
      if (await this.llmManager.isDailyCostLimitExceeded()) {
        throw new Error('Daily cost limit exceeded. Please try again tomorrow.')
      }

      // Process image for optimal analysis
      const processedImageUrl = await this.imageProcessor.processImage(imageUrl)

      // Generate contextual prompt
      const prompt = await this.promptEngine.generateMealAnalysisPrompt({
        mealType: options.mealType,
        dietaryPreferences: options.dietaryPreferences || [],
        customPrompt: options.customPrompt
      })

      // Create analysis request
      const analysisRequest: LLMAnalysisRequest = {
        id: requestId,
        imageUrl: processedImageUrl,
        imageMetadata: await this.getImageMetadata(imageUrl),
        provider: options.preferredProvider || 'openai',
        prompt,
        timestamp: new Date(),
        userId
      }

      // Analyze with LLM
      const response = await this.llmManager.analyzeImage(analysisRequest)

      // Post-process and validate response
      const processedResponse = await this.responseParser.validateAndEnhanceResponse(response)

      // Cache result if enabled
      if (this.config.caching.enabled && !processedResponse.error) {
        await this.cacheResponse(imageUrl, userId, processedResponse)
      }

      // Store analysis in database
      await this.storeAnalysisResult(userId, processedResponse)

      // Track analytics
      await this.costTracker.trackAnalysis(processedResponse)

      return processedResponse

    } catch (error) {
      console.error('AI Analysis Service error:', error)
      throw new Error(`Analysis failed: ${error instanceof Error ? error.message : 'Unknown error'}`)
    }
  }

  /**
   * Batch analyze multiple images
   */
  async analyzeBatch(
    imageUrls: string[],
    userId: string,
    options: {
      maxConcurrent?: number
      mealType?: string
      dietaryPreferences?: string[]
    } = {}
  ): Promise<LLMAnalysisResponse[]> {
    const maxConcurrent = options.maxConcurrent || 3
    const results: LLMAnalysisResponse[] = []

    // Process in batches to manage API limits
    for (let i = 0; i < imageUrls.length; i += maxConcurrent) {
      const batch = imageUrls.slice(i, i + maxConcurrent)
      const batchPromises = batch.map(imageUrl =>
        this.analyzeMealImage(imageUrl, userId, {
          mealType: options.mealType,
          dietaryPreferences: options.dietaryPreferences
        })
      )

      const batchResults = await Promise.allSettled(batchPromises)

      batchResults.forEach((result, index) => {
        if (result.status === 'fulfilled') {
          results.push(result.value)
        } else {
          console.error(`Failed to analyze image ${i + index}:`, result.reason)
          results.push(this.createErrorResponse(imageUrls[i + index], result.reason))
        }
      })
    }

    return results
  }

  /**
   * Get analysis status and progress
   */
  async getAnalysisStatus(requestId: string): Promise<{
    status: 'pending' | 'processing' | 'completed' | 'failed'
    progress: number
    estimatedTimeRemaining?: number
    error?: string
  }> {
    try {
      const doc = await firestore()
        .collection('analysis_requests')
        .doc(requestId)
        .get()

      if (!doc.exists) {
        throw new Error('Analysis request not found')
      }

      const data = doc.data() as any
      return {
        status: data.status || 'pending',
        progress: data.progress || 0,
        estimatedTimeRemaining: data.estimatedTimeRemaining,
        error: data.error
      }
    } catch (error) {
      throw new Error(`Failed to get analysis status: ${error}`)
    }
  }

  /**
   * Get user's analysis history
   */
  async getUserAnalysisHistory(
    userId: string,
    options: {
      limit?: number
      offset?: number
      startDate?: Date
      endDate?: Date
    } = {}
  ): Promise<LLMAnalysisResponse[]> {
    try {
      let query = firestore()
        .collection('analysis_results')
        .where('userId', '==', userId)
        .orderBy('timestamp', 'desc')

      if (options.startDate) {
        query = query.where('timestamp', '>=', options.startDate)
      }

      if (options.endDate) {
        query = query.where('timestamp', '<=', options.endDate)
      }

      if (options.limit) {
        query = query.limit(options.limit)
      }

      if (options.offset) {
        query = query.offset(options.offset)
      }

      const snapshot = await query.get()
      return snapshot.docs.map(doc => doc.data() as LLMAnalysisResponse)
    } catch (error) {
      throw new Error(`Failed to get user analysis history: ${error}`)
    }
  }

  /**
   * Get LLM provider status and usage statistics
   */
  async getSystemStatus(): Promise<{
    providers: any[]
    dailyCost: number
    costLimitStatus: 'under' | 'approaching' | 'exceeded'
    totalAnalysesToday: number
  }> {
    const providers = await this.llmManager.getProviderStatus()
    const dailyCost = await this.llmManager.getDailyCost()
    const costLimitStatus = this.getCostLimitStatus(dailyCost)
    const totalAnalysesToday = await this.getTotalAnalysesToday()

    return {
      providers,
      dailyCost,
      costLimitStatus,
      totalAnalysesToday
    }
  }

  /**
   * Generate unique request ID
   */
  private generateRequestId(): string {
    return `analysis_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
  }

  /**
   * Get image metadata
   */
  private async getImageMetadata(imageUrl: string): Promise<any> {
    try {
      const response = await fetch(imageUrl, { method: 'HEAD' })
      const contentLength = response.headers.get('content-length')
      const contentType = response.headers.get('content-type')

      return {
        filename: imageUrl.split('/').pop() || 'unknown',
        size: contentLength ? parseInt(contentLength) : 0,
        format: contentType?.split('/')[1] || 'unknown',
        uploadedAt: new Date()
      }
    } catch (error) {
      return {
        filename: 'unknown',
        size: 0,
        format: 'unknown',
        uploadedAt: new Date()
      }
    }
  }

  /**
   * Get cached response if available and not expired
   */
  private async getCachedResponse(imageUrl: string, userId: string): Promise<LLMAnalysisResponse | null> {
    try {
      const cacheKey = this.generateCacheKey(imageUrl, userId)
      const doc = await firestore()
        .collection('analysis_cache')
        .doc(cacheKey)
        .get()

      if (!doc.exists) return null

      const cacheData = doc.data() as any
      const now = Date.now()
      const cacheAge = (now - cacheData.timestamp.toDate().getTime()) / 1000

      if (cacheAge > this.config.caching.ttl) {
        // Cache expired, delete it
        await doc.ref.delete()
        return null
      }

      return cacheData.response as LLMAnalysisResponse
    } catch (error) {
      console.error('Failed to get cached response:', error)
      return null
    }
  }

  /**
   * Cache analysis response
   */
  private async cacheResponse(
    imageUrl: string,
    userId: string,
    response: LLMAnalysisResponse
  ): Promise<void> {
    try {
      const cacheKey = this.generateCacheKey(imageUrl, userId)
      await firestore()
        .collection('analysis_cache')
        .doc(cacheKey)
        .set({
          imageUrl,
          userId,
          response,
          timestamp: admin.firestore.FieldValue.serverTimestamp()
        })
    } catch (error) {
      console.error('Failed to cache response:', error)
    }
  }

  /**
   * Generate cache key
   */
  private generateCacheKey(imageUrl: string, userId: string): string {
    return Buffer.from(`${userId}_${imageUrl}`).toString('base64')
  }

  /**
   * Store analysis result in database
   */
  private async storeAnalysisResult(
    userId: string,
    response: LLMAnalysisResponse
  ): Promise<void> {
    try {
      await firestore()
        .collection('analysis_results')
        .doc(response.id)
        .set({
          ...response,
          userId
        })
    } catch (error) {
      console.error('Failed to store analysis result:', error)
    }
  }

  /**
   * Create error response
   */
  private createErrorResponse(imageUrl: string, error: any): LLMAnalysisResponse {
    return {
      id: this.generateRequestId(),
      requestId: this.generateRequestId(),
      meals: [],
      nutrition: {
        totalCalories: 0,
        macronutrients: {
          protein: 0,
          carbohydrates: 0,
          fat: 0,
          fiber: 0,
          sugar: 0,
          sodium: 0
        },
        micronutrients: {
          vitaminA: 0,
          vitaminC: 0,
          vitaminD: 0,
          vitaminE: 0,
          vitaminK: 0,
          thiamine: 0,
          riboflavin: 0,
          niacin: 0,
          vitaminB6: 0,
          folate: 0,
          vitaminB12: 0,
          calcium: 0,
          iron: 0,
          magnesium: 0,
          phosphorus: 0,
          potassium: 0,
          zinc: 0,
          cholesterol: 0
        },
        allergens: [],
        healthScore: 0
      },
      confidence: 0,
      processingTime: 0,
  provider: this.config.llmConfig.fallbackOrder[0] ?? 'openai',
      cost: 0,
      timestamp: new Date(),
      error: error instanceof Error ? error.message : 'Unknown error'
    }
  }

  /**
   * Get cost limit status
   */
  private getCostLimitStatus(dailyCost: number): 'under' | 'approaching' | 'exceeded' {
    const dailyLimit = this.config.llmConfig.costThresholds.dailyLimit
    const threshold = dailyLimit * 0.8

    if (dailyCost > dailyLimit) return 'exceeded'
    if (dailyCost > threshold) return 'approaching'
    return 'under'
  }

  /**
   * Get total analyses performed today
   */
  private async getTotalAnalysesToday(): Promise<number> {
    try {
      const today = new Date()
      today.setHours(0, 0, 0, 0)

      const snapshot = await firestore()
        .collection('analysis_results')
        .where('timestamp', '>=', today)
        .count()
        .get()

      return snapshot.data().count
    } catch (error) {
      console.error('Failed to get total analyses today:', error)
      return 0
    }
  }
}