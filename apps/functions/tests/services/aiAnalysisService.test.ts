import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest'
import { AIAnalysisService } from '../../../src/services/aiAnalysisService'
import { LLMManager } from '../../../src/services/llm/llmManager'
import { ImageProcessor } from '../../../src/utils/imageProcessor'
import { PromptEngine } from '../../../src/prompts/mealAnalysisPrompt'
import { ResponseParser } from '../../../src/utils/responseParser'
import { CostTracker } from '../../../src/utils/costTracker'
import { LLMAnalysisResponse } from '@shared/types/llm'

// Mock dependencies
vi.mock('../../../src/services/llm/llmManager')
vi.mock('../../../src/utils/imageProcessor')
vi.mock('../../../src/prompts/mealAnalysisPrompt')
vi.mock('../../../src/utils/responseParser')
vi.mock('../../../src/utils/costTracker')

// Mock Firebase
const mockFirestore = {
  collection: vi.fn(() => ({
    doc: vi.fn(() => ({
      get: vi.fn(),
      set: vi.fn(),
      delete: vi.fn()
    })),
    where: vi.fn(() => ({
      orderBy: vi.fn(() => ({
        limit: vi.fn(() => ({
          offset: vi.fn(() => ({
            get: vi.fn(() => ({ docs: [] }))
          }))
        })),
        get: vi.fn(() => ({ count: { get: vi.fn(() => ({ data: () => ({ count: 0 } })) } }))
      }))
    })),
    count: vi.fn(() => ({
      get: vi.fn(() => ({ data: { count: 0 } }))
    }))
  }))
}

vi.mock('../../../src/config/firebase', () => ({
  firestore: () => mockFirestore
}))

describe('AIAnalysisService', () => {
  let aiAnalysisService: AIAnalysisService
  let mockLLMManager: any
  let mockImageProcessor: any
  let mockPromptEngine: any
  let mockResponseParser: any
  let mockCostTracker: any

  beforeEach(() => {
    vi.clearAllMocks()

    // Mock LLMManager
    mockLLMManager = {
      analyzeImage: vi.fn(),
      getProviderStatus: vi.fn(),
      getUsageStats: vi.fn(),
      getDailyCost: vi.fn(),
      isDailyCostLimitExceeded: vi.fn(),
      getMostCostEffectiveProvider: vi.fn()
    }
    vi.mocked(LLMManager).mockImplementation(() => mockLLMManager)

    // Mock ImageProcessor
    mockImageProcessor = {
      processImage: vi.fn(),
      getImageMetadata: vi.fn(),
      validateImage: vi.fn(),
      generateThumbnail: vi.fn(),
      getDominantColors: vi.fn(),
      isFoodImage: vi.fn()
    }
    vi.mocked(ImageProcessor).mockImplementation(() => mockImageProcessor)

    // Mock PromptEngine
    mockPromptEngine = {
      generateMealAnalysisPrompt: vi.fn(),
      generateCustomPrompt: vi.fn(),
      generateContextualPrompt: vi.fn(),
      getAvailableTemplates: vi.fn(),
      getTemplate: vi.fn()
    }
    vi.mocked(PromptEngine).mockImplementation(() => mockPromptEngine)

    // Mock ResponseParser
    mockResponseParser = {
      validateAndEnhanceResponse: vi.fn(),
      cleanResponseText: vi.fn(),
      extractJSON: vi.fn()
    }
    vi.mocked(ResponseParser).mockImplementation(() => mockResponseParser)

    // Mock CostTracker
    mockCostTracker = {
      trackAnalysis: vi.fn(),
      getCostAnalytics: vi.fn(),
      getCurrentCostStatus: vi.fn()
    }
    vi.mocked(CostTracker).mockImplementation(() => mockCostTracker)

    // Create service instance
    aiAnalysisService = new AIAnalysisService({
      llmConfig: {
        providers: {
          openai: {
            apiKey: 'test-key',
            model: 'gpt-4o',
            maxTokens: 4000
          }
        },
        fallbackOrder: ['openai'],
        costThresholds: {
          dailyLimit: 100,
          perRequestLimit: 10
        },
        timeouts: {
          request: 30000,
          retry: 5000
        }
      },
      imageProcessing: {
        maxWidth: 1024,
        maxHeight: 1024,
        quality: 85,
        format: 'jpeg',
        compress: true
      },
      caching: {
        enabled: true,
        ttl: 3600
      },
      analytics: {
        enabled: true
      }
    })
  })

  afterEach(() => {
    vi.clearAllTimers()
  })

  describe('analyzeMealImage', () => {
    const imageUrl = 'https://example.com/meal.jpg'
    const userId = 'user-123'

    it('should successfully analyze a meal image', async () => {
      // Setup mocks
      mockImageProcessor.processImage.mockResolvedValue('processed-image-url')
      mockImageProcessor.getImageMetadata.mockResolvedValue({
        filename: 'meal.jpg',
        size: 1024000,
        format: 'jpeg',
        uploadedAt: new Date()
      })
      mockPromptEngine.generateMealAnalysisPrompt.mockResolvedValue('Analyze this meal')
      mockLLMManager.isDailyCostLimitExceeded.mockResolvedValue(false)
      mockLLMManager.analyzeImage.mockResolvedValue({
        id: 'response-1',
        requestId: 'request-1',
        meals: [{
          id: 'meal-1',
          name: 'Salad',
          ingredients: [],
          portion: { size: 'medium', weightGrams: 300, confidence: 0.8 },
          confidence: 0.9,
          category: 'lunch' as const
        }],
        nutrition: {
          totalCalories: 250,
          macronutrients: {
            protein: 15,
            carbohydrates: 20,
            fat: 10,
            fiber: 5,
            sugar: 3,
            sodium: 200
          },
          micronutrients: {
            vitaminA: 1000,
            vitaminC: 50,
            vitaminD: 0,
            vitaminE: 0,
            vitaminK: 0,
            thiamine: 0,
            riboflavin: 0,
            niacin: 0,
            vitaminB6: 0,
            folate: 0,
            vitaminB12: 0,
            calcium: 100,
            iron: 3,
            magnesium: 50,
            phosphorus: 100,
            potassium: 400,
            zinc: 2,
            cholesterol: 0
          },
          allergens: [],
          healthScore: 8
        },
        confidence: 0.9,
        processingTime: 2000,
        provider: 'openai' as const,
        cost: 0.50,
        timestamp: new Date()
      })
      mockResponseParser.validateAndEnhanceResponse.mockImplementation((response) => response)

      // Mock cache miss
      vi.mocked(mockFirestore.collection().doc().get).mockResolvedValue({ exists: false })

      const result = await aiAnalysisService.analyzeMealImage(imageUrl, userId)

      expect(result).toBeDefined()
      expect(result.meals).toHaveLength(1)
      expect(result.meals[0].name).toBe('Salad')
      expect(mockImageProcessor.processImage).toHaveBeenCalledWith(imageUrl)
      expect(mockLLMManager.analyzeImage).toHaveBeenCalled()
      expect(mockCostTracker.trackAnalysis).toHaveBeenCalled()
    })

    it('should return cached response when available', async () => {
      const cachedResponse = {
        id: 'cached-1',
        meals: [{ name: 'Cached meal' }],
        nutrition: { totalCalories: 300 },
        confidence: 0.85,
        processingTime: 0,
        provider: 'openai' as const,
        cost: 0,
        timestamp: new Date()
      }

      // Mock cache hit
      vi.mocked(mockFirestore.collection().doc().get).mockResolvedValue({
        exists: true,
        data: () => ({
          response: cachedResponse,
          timestamp: new Date()
        })
      })

      const result = await aiAnalysisService.analyzeMealImage(imageUrl, userId)

      expect(result).toEqual(cachedResponse)
      expect(mockImageProcessor.processImage).not.toHaveBeenCalled()
      expect(mockLLMManager.analyzeImage).not.toHaveBeenCalled()
    })

    it('should throw error when daily cost limit exceeded', async () => {
      mockLLMManager.isDailyCostLimitExceeded.mockResolvedValue(true)

      await expect(
        aiAnalysisService.analyzeMealImage(imageUrl, userId)
      ).rejects.toThrow('Daily cost limit exceeded')
    })

    it('should handle image processing errors', async () => {
      mockImageProcessor.processImage.mockRejectedValue(new Error('Image processing failed'))

      await expect(
        aiAnalysisService.analyzeMealImage(imageUrl, userId)
      ).rejects.toThrow('Analysis failed: Image processing failed')
    })

    it('should handle LLM analysis errors', async () => {
      mockImageProcessor.processImage.mockResolvedValue('processed-image')
      mockLLMManager.analyzeImage.mockRejectedValue(new Error('LLM failed'))

      await expect(
        aiAnalysisService.analyzeMealImage(imageUrl, userId)
      ).rejects.toThrow('Analysis failed: LLM failed')
    })

    it('should respect user preferences and meal type', async () => {
      const options = {
        mealType: 'breakfast',
        dietaryPreferences: ['vegetarian'],
        customPrompt: 'Focus on protein content',
        preferredProvider: 'gemini'
      }

      mockImageProcessor.processImage.mockResolvedValue('processed-image')
      mockPromptEngine.generateMealAnalysisPrompt.mockResolvedValue('Custom prompt')
      mockLLMManager.isDailyCostLimitExceeded.mockResolvedValue(false)
      mockLLMManager.analyzeImage.mockResolvedValue({
        id: 'response-1',
        requestId: 'request-1',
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
        confidence: 0.8,
        processingTime: 1500,
        provider: 'gemini' as const,
        cost: 0.30,
        timestamp: new Date()
      })
      mockResponseParser.validateAndEnhanceResponse.mockImplementation((response) => response)

      await aiAnalysisService.analyzeMealImage(imageUrl, userId, options)

      expect(mockPromptEngine.generateMealAnalysisPrompt).toHaveBeenCalledWith({
        mealType: 'breakfast',
        dietaryPreferences: ['vegetarian'],
        customPrompt: 'Focus on protein content'
      })
    })
  })

  describe('analyzeBatch', () => {
    const imageUrls = [
      'https://example.com/image1.jpg',
      'https://example.com/image2.jpg',
      'https://example.com/image3.jpg'
    ]
    const userId = 'user-123'

    it('should analyze multiple images with concurrency limit', async () => {
      const mockResponse = {
        id: 'response-1',
        requestId: 'request-1',
        meals: [],
        nutrition: {
          totalCalories: 200,
          macronutrients: {
            protein: 10,
            carbohydrates: 15,
            fat: 8,
            fiber: 3,
            sugar: 2,
            sodium: 150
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
        confidence: 0.8,
        processingTime: 1000,
        provider: 'openai' as const,
        cost: 0.50,
        timestamp: new Date()
      }

      // Mock single image analysis
      vi.spyOn(aiAnalysisService, 'analyzeMealImage').mockResolvedValue(mockResponse)

      const results = await aiAnalysisService.analyzeBatch(imageUrls, userId, {
        maxConcurrent: 2
      })

      expect(results).toHaveLength(3)
      expect(aiAnalysisService.analyzeMealImage).toHaveBeenCalledTimes(3)
    })

    it('should handle mixed success and failure in batch', async () => {
      const successResponse = {
        id: 'success',
        meals: [],
        nutrition: {
          totalCalories: 200,
          macronutrients: {
            protein: 10,
            carbohydrates: 15,
            fat: 8,
            fiber: 3,
            sugar: 2,
            sodium: 150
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
        confidence: 0.8,
        processingTime: 1000,
        provider: 'openai' as const,
        cost: 0.50,
        timestamp: new Date()
      }

      // Mock mixed success/failure
      vi.spyOn(aiAnalysisService, 'analyzeMealImage')
        .mockResolvedValueOnce(successResponse)
        .mockRejectedValueOnce(new Error('Failed'))
        .mockResolvedValueOnce(successResponse)

      const results = await aiAnalysisService.analyzeBatch(imageUrls, userId)

      expect(results).toHaveLength(3)
      expect(results[0].id).toBe('success')
      expect(results[1]).toHaveProperty('error')
      expect(results[2].id).toBe('success')
    })
  })

  describe('getAnalysisStatus', () => {
    it('should return analysis status for valid request', async () => {
      const requestId = 'request-123'

      vi.mocked(mockFirestore.collection().doc().get).mockResolvedValue({
        exists: true,
        data: () => ({
          status: 'processing',
          progress: 75,
          estimatedTimeRemaining: 30
        })
      })

      const status = await aiAnalysisService.getAnalysisStatus(requestId)

      expect(status.status).toBe('processing')
      expect(status.progress).toBe(75)
      expect(status.estimatedTimeRemaining).toBe(30)
    })

    it('should throw error for non-existent request', async () => {
      vi.mocked(mockFirestore.collection().doc().get).mockResolvedValue({ exists: false })

      await expect(
        aiAnalysisService.getAnalysisStatus('non-existent')
      ).rejects.toThrow('Analysis request not found')
    })
  })

  describe('getUserAnalysisHistory', () => {
    it('should return user analysis history', async () => {
      const userId = 'user-123'
      const mockAnalysis = {
        id: 'analysis-1',
        meals: [],
        nutrition: {
          totalCalories: 250,
          macronutrients: {
            protein: 15,
            carbohydrates: 20,
            fat: 10,
            fiber: 5,
            sugar: 3,
            sodium: 200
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
        confidence: 0.9,
        processingTime: 2000,
        provider: 'openai' as const,
        cost: 0.50,
        timestamp: new Date()
      }

      vi.mocked(mockFirestore.collection().where().orderBy().limit().offset().get)
        .mockResolvedValue({
          docs: [{ data: () => mockAnalysis }]
        })

      const history = await aiAnalysisService.getUserAnalysisHistory(userId, {
        limit: 10,
        offset: 0
      })

      expect(history).toHaveLength(1)
      expect(history[0]).toEqual(mockAnalysis)
    })

    it('should respect date range filters', async () => {
      const userId = 'user-123'
      const startDate = new Date('2024-01-01')
      const endDate = new Date('2024-01-31')

      vi.mocked(mockFirestore.collection().where().orderBy().limit().offset().get)
        .mockResolvedValue({ docs: [] })

      await aiAnalysisService.getUserAnalysisHistory(userId, {
        startDate,
        endDate
      })

      expect(mockFirestore.collection().where).toHaveBeenCalledWith('timestamp', '>=', startDate)
      expect(mockFirestore.collection().where).toHaveBeenCalledWith('timestamp', '<=', endDate)
    })
  })

  describe('getSystemStatus', () => {
    it('should return comprehensive system status', async () => {
      const mockProviderStatus = [
        { provider: 'openai', isHealthy: true, averageResponseTime: 2000 },
        { provider: 'gemini', isHealthy: false, averageResponseTime: 0 }
      ]
      const mockUsageStats = [
        { provider: 'openai', totalRequests: 100, successfulRequests: 95 }
      ]

      mockLLMManager.getProviderStatus.mockResolvedValue(mockProviderStatus)
      mockLLMManager.getUsageStats.mockReturnValue(mockUsageStats)
      mockLLMManager.getDailyCost.mockResolvedValue(25.50)
      vi.mocked(mockFirestore.collection().where().count().get().data)
        .mockReturnValue({ count: 50 })

      const status = await aiAnalysisService.getSystemStatus()

      expect(status.providers).toEqual(mockProviderStatus)
      expect(status.dailyCost).toBe(25.50)
      expect(status.totalAnalysesToday).toBe(50)
      expect(['under', 'approaching', 'exceeded']).toContain(status.costLimitStatus)
    })
  })
})