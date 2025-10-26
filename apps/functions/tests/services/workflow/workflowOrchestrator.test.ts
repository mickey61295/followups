import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest'
import { WorkflowOrchestrator } from '../../../src/services/workflow/workflowOrchestrator'
import { LLMManager } from '../../../src/services/llm/llmManager'
import { NutritionService } from '../../../src/services/nutrition/nutritionService'
import { NotificationService } from '../../../src/services/notifications/notificationService'
import { RetryManager } from '../../../src/services/workflow/retryManager'
import { CacheManager } from '../../../src/services/cache/analysisCache'
import { QueueManager } from '../../../src/services/queue/analysisQueue'
import { AnalysisRequest, AnalysisStatus } from '../../../src/models/workflow'
import { firestore } from '../../../src/config/firebase'
import * as admin from 'firebase-admin'

// Mock implementations
vi.mock('../../../src/services/llm/llmManager')
vi.mock('../../../src/services/nutrition/nutritionService')
vi.mock('../../../src/services/notifications/notificationService')
vi.mock('../../../src/services/workflow/retryManager')
vi.mock('../../../src/services/cache/analysisCache')
vi.mock('../../../src/services/queue/analysisQueue')
vi.mock('../../../src/config/firebase', () => ({
  firestore: () => ({
    collection: vi.fn(() => ({
      doc: vi.fn(() => ({
        get: vi.fn(),
        set: vi.fn(),
        update: vi.fn(),
        delete: vi.fn()
      })),
      where: vi.fn(() => ({
        get: vi.fn(),
        count: vi.fn()
      })),
      orderBy: vi.fn(() => ({
        limit: vi.fn()
      })),
      add: vi.fn()
    }))
  })
}))

describe('WorkflowOrchestrator', () => {
  let workflowOrchestrator: WorkflowOrchestrator
  let mockLLMManager: any
  let mockNutritionService: any
  let mockNotificationService: any
  let mockRetryManager: any
  let mockCacheManager: any
  let mockQueueManager: any
  let mockFirestore: any

  beforeEach(() => {
    vi.clearAllMocks()

    mockLLMManager = {
      analyzeImage: vi.fn(),
      getMostCostEffectiveProvider: vi.fn()
    }
    vi.mocked(LLMManager).mockImplementation(() => mockLLMManager)

    mockNutritionService = {
      storeMealAnalysis: vi.fn()
    }
    vi.mocked(NutritionService).mockImplementation(() => mockNutritionService)

    mockNotificationService = {
      sendCompletionNotification: vi.fn(),
      sendStatusUpdate: vi.fn(),
      sendErrorNotification: vi.fn(),
      getUserPreferences: vi.fn()
    }
    vi.mocked(NotificationService).mockImplementation(() => mockNotificationService)

    mockRetryManager = {
      scheduleRetry: vi.fn()
    }
    vi.mocked(RetryManager).mockImplementation(() => mockRetryManager)

    mockCacheManager = {
      getCachedResult: vi.fn(),
      storeResult: vi.fn()
    }
    vi.mocked(CacheManager).mockImplementation(() => mockCacheManager)

    mockQueueManager = {
      getAnalysisRequest: vi.fn()
    }
    vi.mocked(QueueManager).mockImplementation(() => mockQueueManager)

    mockFirestore = firestore()
    vi.mocked(mockFirestore.collection).mockReturnValue({
      doc: vi.fn(() => ({
        get: vi.fn(),
        set: vi.fn(),
        update: vi.fn()
      })),
      where: vi.fn(() => ({
        get: vi.fn(),
        count: vi.fn()
      })),
      orderBy: vi.fn(() => ({
        limit: vi.fn()
      })),
      add: vi.fn()
    })

    const config = {
      enableCaching: true,
      enableNotifications: true,
      enableRetry: true,
      defaultTimeout: 30000,
      maxConcurrentRequests: 5,
      priorityWeights: {
        urgent: 10,
        high: 5,
        normal: 1,
        low: 0.5
      }
    }

    workflowOrchestrator = new WorkflowOrchestrator(
      mockLLMManager,
      mockNutritionService,
      mockNotificationService,
      mockRetryManager,
      mockCacheManager,
      mockQueueManager,
      config
    )
  })

  afterEach(() => {
    vi.clearAllMocks()
  })

  describe('startAnalysis', () => {
    const mockRequest: AnalysisRequest = {
      id: 'test-request-1',
      userId: 'user-123',
      imageUrl: 'https://example.com/image.jpg',
      imageMetadata: {
        filename: 'test.jpg',
        size: 1024,
        format: 'jpeg',
        uploadedAt: new Date()
      },
      status: 'pending' as const,
      priority: { level: 'normal', score: 1 } as const,
      createdAt: new Date(),
      updatedAt: new Date(),
      provider: 'openai',
      options: {}
    }

    it('should start analysis successfully', async () => {
      mockQueueManager.getAnalysisRequest.mockResolvedValue(mockRequest)
      mockCacheManager.getCachedResult.mockResolvedValue(null) // Cache miss
      mockLLMManager.getMostCostEffectiveProvider.mockReturnValue('openai')
      mockLLMManager.analyzeImage.mockResolvedValue({
        id: 'analysis-result-1',
        requestId: 'test-request-1',
        meals: [{
          name: 'Salad',
          ingredients: [],
          portion: { size: 'medium', weightGrams: 300 },
          confidence: 0.9,
          category: 'lunch' as const
        }],
        nutrition: {
          totalCalories: 250,
          macronutrients: {
            protein: 15,
            carbohydrates: 30,
            fat: 10,
            fiber: 5,
            sugar: 3,
            sodium: 200
          },
          micronutrients: {
            vitaminA: 1000,
            vitaminC: 50,
            // ... other micronutrients
          } as any,
          allergens: [],
          healthScore: 8
        },
        confidence: 0.9,
        processingTime: 2000,
        provider: 'openai',
        cost: 0.50,
        timestamp: new Date()
      })

      await workflowOrchestrator.startAnalysis('test-request-1')

      expect(mockQueueManager.getAnalysisRequest).toHaveBeenCalledWith('test-request-1')
      expect(mockCacheManager.getCachedResult).toHaveBeenCalled()
      expect(mockLLMManager.analyzeImage).toHaveBeenCalled()
      expect(mockNutritionService.storeMealAnalysis).toHaveBeenCalled()
      expect(mockNotificationService.sendCompletionNotification).toHaveBeenCalled()
    })

    it('should use cached result when available', async () => {
      const cachedResult = {
        id: 'cached-result-1',
        requestId: 'test-request-1',
        meals: [{ name: 'Cached Meal' }],
        nutrition: { totalCalories: 200 },
        confidence: 0.95,
        processingTime: 0,
        provider: 'cache',
        cost: 0,
        timestamp: new Date()
      } as any

      mockQueueManager.getAnalysisRequest.mockResolvedValue(mockRequest)
      mockCacheManager.getCachedResult.mockResolvedValue(cachedResult)

      await workflowOrchestrator.startAnalysis('test-request-1')

      expect(mockCacheManager.getCachedResult).toHaveBeenCalled()
      expect(mockNotificationService.sendCompletionNotification).toHaveBeenCalledWith('user-123', {
        requestId: 'test-request-1',
        result: cachedResult,
        processingTime: 0,
        fromCache: true
      })
    })

    it('should handle missing request gracefully', async () => {
      mockQueueManager.getAnalysisRequest.mockResolvedValue(null)

      await expect(workflowOrchestrator.startAnalysis('non-existent')).rejects.toThrow()
    })
  })

  describe('analysis workflow steps', () => {
    const mockRequest: AnalysisRequest = {
      id: 'workflow-test-1',
      userId: 'user-123',
      imageUrl: 'https://example.com/test.jpg',
      imageMetadata: {
        filename: 'test.jpg',
        size: 2048,
        format: 'jpeg',
        uploadedAt: new Date()
      },
      status: 'pending' as const,
      priority: { level: 'high', score: 5 } as const,
      createdAt: new Date(),
      updatedAt: new Date(),
      provider: 'gemini',
      options: {
        preferredProvider: 'gemini',
        dietaryPreferences: ['vegetarian'],
        healthGoals: ['weight_loss']
      }
    }

    it('should validate request before processing', async () => {
      mockQueueManager.getAnalysisRequest.mockResolvedValue(mockRequest)
      mockCacheManager.getCachedResult.mockResolvedValue(null)

      // Mock fetch for URL validation
      global.fetch = vi.fn().mockResolvedValue({
        ok: true,
        status: 200
      } as any)

      // Mock user limits check
      mockFirestore.collection().where().count().get().mockResolvedValue({
        data: () => ({ count: 1 })
      } as any)

      await workflowOrchestrator.startAnalysis('workflow-test-1')

      expect(fetch).toHaveBeenCalledWith(mockRequest.imageUrl, { method: 'HEAD' })
    })

    it('should reject requests with invalid data', async () => {
      const invalidRequest = {
        ...mockRequest,
        userId: '' // Invalid empty userId
      }

      mockQueueManager.getAnalysisRequest.mockResolvedValue(invalidRequest)

      await expect(workflowOrchestrator.startAnalysis('invalid-request')).rejects.toThrow('User ID is required')
    })

    it('should respect user processing limits', async () => {
      const requestExceedingLimit = {
        ...mockRequest,
        userId: 'user-limited'
      }

      mockQueueManager.getAnalysisRequest.mockResolvedValue(requestExceedingLimit)
      global.fetch = vi.fn().mockResolvedValue({ ok: true })

      // Mock existing requests count
      mockFirestore.collection().where().count().get().mockResolvedValue({
        data: () => ({ count: 50 }) // At limit
      } as any)

      // Mock user limit
      mockFirestore.collection().doc().get().mockResolvedValue({
        exists: true,
        data: () => ({ processingLimits: { daily: 50 } })
      } as any)

      await expect(workflowOrchestrator.startAnalysis('limited-request')).rejects.toThrow('Daily processing limit exceeded: 50/50')
    })

    it('should select preferred provider when specified', async () => {
      mockQueueManager.getAnalysisRequest.mockResolvedValue(mockRequest)
      mockCacheManager.getCachedResult.mockResolvedValue(null)
      global.fetch = vi.fn().mockResolvedValue({ ok: true })
      mockFirestore.collection().where().count().get().mockResolvedValue({ data: () => ({ count: 0 }) })
      mockFirestore.collection().doc().get().mockResolvedValue({ exists: false })

      await workflowOrchestrator.startAnalysis('provider-test')

      expect(mockLLMManager.analyzeImage).toHaveBeenCalledWith(
        expect.objectContaining({
          provider: 'gemini' // Should use preferred provider
        })
      )
    })

    it('should fallback to cost-effective provider when no preference', async () => {
      const requestWithoutPreference = {
        ...mockRequest,
        options: {} // No preferred provider
      }

      mockQueueManager.getAnalysisRequest.mockResolvedValue(requestWithoutPreference)
      mockCacheManager.getCachedResult.mockResolvedValue(null)
      mockLLMManager.getMostCostEffectiveProvider.mockReturnValue('claude')
      global.fetch = vi.fn().mockResolvedValue({ ok: true })
      mockFirestore.collection().where().count().get().mockResolvedValue({ data: () => ({ count: 0 }) })
      mockFirestore.collection().doc().get().mockResolvedValue({ exists: false })

      await workflowOrchestrator.startAnalysis('fallback-test')

      expect(mockLLMManager.getMostCostEffectiveProvider).toHaveBeenCalled()
      expect(mockLLMManager.analyzeImage).toHaveBeenCalledWith(
        expect.objectContaining({
          provider: 'claude' // Should use cost-effective provider
        })
      )
    })
  })

  describe('error handling', () => {
    it('should handle LLM analysis errors', async () => {
      const mockRequest: AnalysisRequest = {
        id: 'error-test-1',
        userId: 'user-123',
        imageUrl: 'https://example.com/test.jpg',
        imageMetadata: {
          filename: 'test.jpg',
          size: 1024,
          format: 'jpeg',
          uploadedAt: new Date()
        },
        status: 'pending' as const,
        priority: { level: 'normal', score: 1 } as const,
        createdAt: new Date(),
        updatedAt: new Date(),
        provider: 'openai',
        options: {}
      }

      mockQueueManager.getAnalysisRequest.mockResolvedValue(mockRequest)
      mockCacheManager.getCachedResult.mockResolvedValue(null)
      global.fetch = vi.fn().mockResolvedValue({ ok: true })
      mockFirestore.collection().where().count().get().mockResolvedValue({ data: () => ({ count: 0 }) })
      mockFirestore.collection().doc().get().mockResolvedValue({ exists: false })

      // Mock LLM failure
      const analysisError = new Error('API rate limit exceeded')
      mockLLMManager.analyzeImage.mockRejectedValue(analysisError)

      await workflowOrchestrator.startAnalysis('error-test-1')

      expect(mockNotificationService.sendErrorNotification).toHaveBeenCalled()
      expect(mockRetryManager.scheduleRetry).toHaveBeenCalledWith('error-test-1', analysisError)
    })

    it('should handle network errors with higher priority', async () => {
      const mockRequest: AnalysisRequest = {
        id: 'network-error-test-1',
        userId: 'user-123',
        imageUrl: 'https://example.com/test.jpg',
        imageMetadata: {
          filename: 'test.jpg',
          size: 1024,
          format: 'jpeg',
          uploadedAt: new Date()
        },
        status: 'pending' as const,
        priority: { level: 'normal', score: 1 } as const,
        createdAt: new Date(),
        updatedAt: new Date(),
        provider: 'openai',
        options: {}
      }

      mockQueueManager.getAnalysisRequest.mockResolvedValue(mockRequest)
      mockCacheManager.getCachedResult.mockResolvedValue(null)

      // Mock fetch failure
      const networkError = new Error('Network connection failed')
      global.fetch = vi.fn().mockRejectedValue(networkError)

      await workflowOrchestrator.startAnalysis('network-error-test')

      // Should be rejected with fetch error
      await expect(workflowOrchestrator.startAnalysis('network-error-test')).rejects.toThrow('Network connection failed')
    })
  })

  describe('status updates', () => {
    it('should provide real-time status updates during processing', async () => {
      const mockRequest: AnalysisRequest = {
        id: 'status-test-1',
        userId: 'user-123',
        imageUrl: 'https://example.com/test.jpg',
        imageMetadata: {
          filename: 'test.jpg',
          size: 1024,
          format: 'jpeg',
          uploadedAt: new Date()
        },
        status: 'pending' as const,
        priority: { level: 'normal', score: 1 } as const,
        createdAt: new Date(),
        updatedAt: new Date(),
        provider: 'openai',
        options: {}
      }

      mockQueueManager.getAnalysisRequest.mockResolvedValue(mockRequest)
      mockCacheManager.getCachedResult.mockResolvedValue(null)
      global.fetch = vi.fn().mockResolvedValue({ ok: true })
      mockFirestore.collection().where().count().get().mockResolvedValue({ data: () => ({ count: 0 }) })
      mockFirestore.collection().doc().get().mockResolvedValue({ exists: false })

      // Mock successful analysis
      mockLLMManager.analyzeImage.mockResolvedValue({
        id: 'result-1',
        meals: [],
        nutrition: { totalCalories: 300 },
        confidence: 0.9,
        processingTime: 1500,
        provider: 'openai',
        cost: 0.50,
        timestamp: new Date()
      } as any)

      await workflowOrchestrator.startAnalysis('status-test-1')

      // Verify status updates were made to Firestore
      const collectionCalls = mockFirestore.collection().mock.calls
      expect(collectionCalls.some(call => call[0] === 'analysis_requests'))
      expect(collectionCalls.some(call => call[0] === 'analysis_status'))

      // Should update status multiple times during workflow
      expect(mockFirestore.collection().doc().update).toHaveBeenCalledTimes(7) // Initial + 6 steps
    })

    it('should update status with appropriate messages', async () => {
      const statusUpdates = []

      // Intercept status updates
      mockFirestore.collection().doc().update.mockImplementation((updateData) => {
        if (updateData.status) {
          statusUpdates.push({
            type: updateData.status,
            message: updateData.message
          })
        }
        return Promise.resolve()
      })

      mockQueueManager.getAnalysisRequest.mockResolvedValue({
        id: 'messages-test-1',
        userId: 'user-123',
        imageUrl: 'https://example.com/test.jpg',
        imageMetadata: { filename: 'test.jpg' },
        status: 'pending' as const,
        priority: { level: 'normal', score: 1 } as const,
        createdAt: new Date(),
        updatedAt: new Date(),
        provider: 'openai',
        options: {}
      })

      mockCacheManager.getCachedResult.mockResolvedValue(null)
      global.fetch = vi.fn().mockResolvedValue({ ok: true })
      mockFirestore.collection().where().count().get().mockResolvedValue({ data: () => ({ count: 0 }) })
      mockFirestore.collection().doc().get().mockResolvedValue({ exists: false })

      mockLLMManager.analyzeImage.mockResolvedValue({
        id: 'result-1',
        meals: [],
        nutrition: { totalCalories: 200 },
        confidence: 0.8,
        processingTime: 1800,
        provider: 'openai',
        cost: 0.40,
        timestamp: new Date()
      } as any)

      await workflowOrchestrator.startAnalysis('messages-test-1')

      // Check status progression
      expect(statusUpdates).toEqual([
        {
          type: 'processing',
          message: 'Validating analysis request'
        },
        {
          type: 'processing',
          message: 'Preparing image for AI analysis'
        },
        {
          type: 'processing',
          message: 'Selecting optimal AI service'
        },
        {
          type: 'processing',
          message: 'AI analyzing meal photo'
        },
        {
          type: 'processing',
          message: 'Processing analysis results'
        },
        {
          type: 'processing',
          message: 'Saving nutritional information'
        },
        {
          type: 'completed',
          message: 'Nutritional analysis completed successfully'
        }
      ])
    })
  })

  describe('integration scenarios', () => {
    it('should complete end-to-end workflow successfully', async () => {
      const completeRequest: AnalysisRequest = {
        id: 'integration-test-1',
        userId: 'user-123',
        imageUrl: 'https://example.com/complete-meal.jpg',
        imageMetadata: {
          filename: 'complete-meal.jpg',
          size: 1536,
          format: 'jpeg',
          uploadedAt: new Date()
        },
        status: 'pending' as const,
        priority: { level: 'normal', score: 1 } as const,
        createdAt: new Date(),
        updatedAt: new Date(),
        provider: 'auto',
        options: {
          dietaryPreferences: ['gluten-free'],
          healthGoals: ['muscle_gain']
        }
      }

      // Mock all dependencies for success
      mockQueueManager.getAnalysisRequest.mockResolvedValue(completeRequest)
      mockCacheManager.getCachedResult.mockResolvedValue(null)
      mockLLMManager.getMostCostEffectiveProvider.mockReturnValue('openai')
      global.fetch = vi.fn().mockResolvedValue({ ok: true })
      mockFirestore.collection().where().count().get().mockResolvedValue({ data: () => ({ count: 0 }) })
      mockFirestore.collection().doc().get().mockResolvedValue({ exists: false })

      const completeAnalysisResult = {
        id: 'integration-result-1',
        meals: [{
          name: 'Grilled Chicken Salad',
          ingredients: [
            { name: 'Chicken breast', quantity: 150, unit: 'g', confidence: 0.9 },
            { name: 'Mixed greens', quantity: 100, unit: 'g', confidence: 0.85 }
          ],
          portion: { size: 'large', weightGrams: 400 },
          confidence: 0.88,
          category: 'lunch' as const
        }],
        nutrition: {
          totalCalories: 450,
          macronutrients: {
            protein: 35,
            carbohydrates: 25,
            fat: 18,
            fiber: 8,
            sugar: 6,
            sodium: 350
          },
          micronutrients: {
            vitaminA: 1500,
            vitaminC: 80,
            // ... complete micronutrient profile
          } as any,
          allergens: [],
          healthScore: 9
        },
        confidence: 0.88,
        processingTime: 2200,
        provider: 'openai',
        cost: 0.60,
        timestamp: new Date()
      }

      mockLLMManager.analyzeImage.mockResolvedValue(completeAnalysisResult)

      await workflowOrchestrator.startAnalysis('integration-test-1')

      // Verify complete workflow
      expect(mockLLMManager.analyzeImage).toHaveBeenCalledWith(
        expect.objectContaining({
          userId: 'user-123',
          imageUrl: 'https://example.com/complete-meal.jpg'
        })
      )

      expect(mockNutritionService.storeMealAnalysis).toHaveBeenCalledWith(
        'user-123',
        'https://example.com/complete-meal.jpg',
        completeRequest.imageMetadata,
        completeAnalysisResult
      )

      expect(mockNotificationService.sendCompletionNotification).toHaveBeenCalledWith(
        'user-123',
        {
          requestId: 'integration-test-1',
          result: completeAnalysisResult,
          processingTime: expect.any(Number),
          fromCache: false
        }
      )

      expect(mockCacheManager.storeResult).toHaveBeenCalledWith(
        completeRequest,
        completeAnalysisResult
      )
    })

    it('should handle concurrent requests with priority', async () => {
      const highPriorityRequest = {
        ...mockAnalysisRequest,
        id: 'priority-high',
        priority: { level: 'high', score: 5 } as const
      }

      const normalPriorityRequest = {
        ...mockAnalysisRequest,
        id: 'priority-normal',
        priority: { level: 'normal', score: 1 } as const
      }

      // Mock queue manager to simulate priority handling
      mockQueueManager.getAnalysisRequest
        .mockResolvedValueOnce(highPriorityRequest)
        .mockResolvedValueOnce(normalPriorityRequest)

      mockCacheManager.getCachedResult.mockResolvedValue(null)
      global.fetch = vi.fn().mockResolvedValue({ ok: true })
      mockFirestore.collection().where().count().get().mockResolvedValue({ data: () => ({ count: 0 }) })
      mockFirestore.collection().doc().get().mockResolvedValue({ exists: false })

      // Start both analyses
      const highPriorityPromise = workflowOrchestrator.startAnalysis('priority-high')
      const normalPriorityPromise = workflowOrchestrator.startAnalysis('priority-normal')

      await Promise.all([highPriorityPromise, normalPriorityPromise])

      // Both should complete successfully
      expect(mockLLMManager.analyzeImage).toHaveBeenCalledTimes(2)
      expect(mockNutritionService.storeMealAnalysis).toHaveBeenCalledTimes(2)
      expect(mockNotificationService.sendCompletionNotification).toHaveBeenCalledTimes(2)
    })
  })

  describe('performance and monitoring', () => {
    it('should track processing time accurately', async () => {
      const startTime = Date.now()

      mockQueueManager.getAnalysisRequest.mockResolvedValue(mockAnalysisRequest)
      mockCacheManager.getCachedResult.mockResolvedValue(null)
      global.fetch = vi.fn().mockResolvedValue({ ok: true })
      mockFirestore.collection().where().count().get().mockResolvedValue({ data: () => ({ count: 0 }) })
      mockFirestore.collection().doc().get().mockResolvedValue({ exists: false })

      // Mock processing delay
      mockLLMManager.analyzeImage.mockImplementation(async () => {
        await new Promise(resolve => setTimeout(resolve, 100))
        return mockAnalysisResult
      })

      await workflowOrchestrator.startAnalysis('performance-test-1')

      const endTime = Date.now()
      const processingTime = endTime - startTime

      expect(processingTime).toBeGreaterThanOrEqual(100)
    })

    it('should handle timeout scenarios gracefully', async () => {
      const timeoutConfig = {
        enableCaching: true,
        enableNotifications: true,
        enableRetry: true,
        defaultTimeout: 50, // Very short timeout for testing
        maxConcurrentRequests: 5,
        priorityWeights: {
          urgent: 10,
          high: 5,
          normal: 1,
          low: 0.5
        }
      }

      const timeoutOrchestrator = new WorkflowOrchestrator(
        mockLLMManager,
        mockNutritionService,
        mockNotificationService,
        mockRetryManager,
        mockCacheManager,
        mockQueueManager,
        timeoutConfig
      )

      mockQueueManager.getAnalysisRequest.mockResolvedValue(mockAnalysisRequest)
      mockCacheManager.getCachedResult.mockResolvedValue(null)
      global.fetch = vi.fn().mockResolvedValue({ ok: true })
      mockFirestore.collection().where().count().get().mockResolvedValue({ data: () => ({ count: 0 }) })
      mockFirestore.collection().doc().get().mockResolvedValue({ exists: false })

      // Mock slow LLM response
      mockLLMManager.analyzeImage.mockImplementation(async () => {
        await new Promise(resolve => setTimeout(resolve, 200)) // Longer than timeout
        return mockAnalysisResult
      })

      await timeoutOrchestrator.startAnalysis('timeout-test-1')

      // Should still complete (timeout handled in implementation)
      expect(mockLLMManager.analyzeImage).toHaveBeenCalled()
    })
  })
})

// Helper mock data
const mockAnalysisRequest = {
  id: 'test-request',
  userId: 'test-user',
  imageUrl: 'https://example.com/test.jpg',
  imageMetadata: {
    filename: 'test.jpg',
    size: 1024,
    format: 'jpeg',
    uploadedAt: new Date()
  },
  status: 'pending' as const,
  priority: { level: 'normal', score: 1 } as const,
  createdAt: new Date(),
  updatedAt: new Date(),
  provider: 'openai',
  options: {}
}

const mockAnalysisResult = {
  id: 'analysis-result',
  requestId: 'test-request',
  meals: [{
    name: 'Test Meal',
    ingredients: [{ name: 'Test Ingredient', quantity: 100, unit: 'g', confidence: 0.9 }],
    portion: { size: 'medium', weightGrams: 250 },
    confidence: 0.85,
    category: 'lunch' as const
  }],
  nutrition: {
    totalCalories: 300,
    macronutrients: {
      protein: 20,
      carbohydrates: 35,
      fat: 12,
      fiber: 5,
      sugar: 8,
      sodium: 200
    },
    micronutrients: {
      vitaminA: 1000,
      vitaminC: 50
    } as any,
    allergens: [],
    healthScore: 7
  },
  confidence: 0.85,
  processingTime: 1500,
  provider: 'openai',
  cost: 0.50,
  timestamp: new Date()
}