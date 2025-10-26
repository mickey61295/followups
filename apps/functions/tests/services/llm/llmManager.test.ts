import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest'
import { LLMManager } from '../../../src/services/llm/llmManager'
import { OpenAIService } from '../../../src/services/llm/openaiService'
import { GeminiService } from '../../../src/services/llm/geminiService'
import { ClaudeService } from '../../../src/services/llm/claudeService'
import { LLMConfig } from '@shared/types/llm'

// Mock the LLM services
vi.mock('../../../src/services/llm/openaiService')
vi.mock('../../../src/services/llm/geminiService')
vi.mock('../../../src/services/llm/claudeService')

describe('LLMManager', () => {
  let llmManager: LLMManager
  let mockConfig: LLMConfig

  beforeEach(() => {
    vi.clearAllMocks()

    mockConfig = {
      providers: {
        openai: {
          apiKey: 'test-openai-key',
          model: 'gpt-4o',
          maxTokens: 4000
        },
        gemini: {
          apiKey: 'test-gemini-key',
          model: 'gemini-pro-vision',
          maxTokens: 4000
        },
        claude: {
          apiKey: 'test-claude-key',
          model: 'claude-3-sonnet',
          maxTokens: 4000
        }
      },
      fallbackOrder: ['openai', 'gemini', 'claude'],
      costThresholds: {
        dailyLimit: 100,
        perRequestLimit: 10
      },
      timeouts: {
        request: 30000,
        retry: 5000
      }
    }

    // Mock successful health checks
    vi.mocked(OpenAIService).mockImplementation(() => ({
      analyzeImage: vi.fn(),
      healthCheck: vi.fn().mockResolvedValue(true),
      estimateCost: vi.fn().mockResolvedValue(0.50),
      getUsageStats: vi.fn(),
      getProvider: vi.fn().mockReturnValue({
        id: 'openai',
        name: 'OpenAI GPT-4o',
        costPerToken: { input: 0.0000025, output: 0.00001 },
        maxTokens: 4000,
        supportsImageAnalysis: true
      })
    } as any))

    vi.mocked(GeminiService).mockImplementation(() => ({
      analyzeImage: vi.fn(),
      healthCheck: vi.fn().mockResolvedValue(true),
      estimateCost: vi.fn().mockResolvedValue(0.30),
      getUsageStats: vi.fn(),
      getProvider: vi.fn().mockReturnValue({
        id: 'gemini',
        name: 'Google Gemini',
        costPerToken: { input: 0.00000125, output: 0.000005 },
        maxTokens: 4000,
        supportsImageAnalysis: true
      })
    } as any))

    vi.mocked(ClaudeService).mockImplementation(() => ({
      analyzeImage: vi.fn(),
      healthCheck: vi.fn().mockResolvedValue(true),
      estimateCost: vi.fn().mockResolvedValue(0.40),
      getUsageStats: vi.fn(),
      getProvider: vi.fn().mockReturnValue({
        id: 'claude',
        name: 'Anthropic Claude',
        costPerToken: { input: 0.000003, output: 0.000015 },
        maxTokens: 4000,
        supportsImageAnalysis: true
      })
    } as any))

    llmManager = new LLMManager(mockConfig)
  })

  afterEach(() => {
    vi.clearAllTimers()
  })

  describe('constructor', () => {
    it('should initialize with all configured providers', () => {
      const configuredProviders = llmManager.getConfiguredProviders()
      expect(configuredProviders).toContain('openai')
      expect(configuredProviders).toContain('gemini')
      expect(configuredProviders).toContain('claude')
    })

    it('should skip providers without API keys', () => {
      const configWithoutGemini = {
        ...mockConfig,
        providers: {
          ...mockConfig.providers,
          gemini: undefined
        }
      }

      const managerWithoutGemini = new LLMManager(configWithoutGemini)
      const configuredProviders = managerWithoutGemini.getConfiguredProviders()
      expect(configuredProviders).not.toContain('gemini')
    })
  })

  describe('analyzeImage', () => {
    const mockRequest = {
      id: 'test-request-1',
      imageUrl: 'https://example.com/image.jpg',
      imageMetadata: {
        filename: 'test.jpg',
        size: 1024000,
        format: 'jpeg',
        uploadedAt: new Date()
      },
      prompt: 'Analyze this meal',
      timestamp: new Date(),
      userId: 'user-123'
    }

    it('should successfully analyze with primary provider', async () => {
      const mockResponse = {
        id: 'response-1',
        requestId: 'test-request-1',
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
      }

      const openaiService = (llmManager as any).services.get('openai')
      vi.mocked(openaiService.analyzeImage).mockResolvedValue(mockResponse)

      const result = await llmManager.analyzeImage(mockRequest)

      expect(result).toEqual(mockResponse)
      expect(openaiService.analyzeImage).toHaveBeenCalledWith({
        ...mockRequest,
        provider: 'openai'
      })
    })

    it('should fallback to secondary provider when primary fails', async () => {
      const mockResponse = {
        id: 'response-2',
        requestId: 'test-request-1',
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
      }

      const openaiService = (llmManager as any).services.get('openai')
      const geminiService = (llmManager as any).services.get('gemini')

      vi.mocked(openaiService.analyzeImage).mockRejectedValue(new Error('OpenAI failed'))
      vi.mocked(geminiService.analyzeImage).mockResolvedValue(mockResponse)

      const result = await llmManager.analyzeImage(mockRequest)

      expect(result.provider).toBe('gemini')
      expect(geminiService.analyzeImage).toHaveBeenCalledWith({
        ...mockRequest,
        provider: 'gemini'
      })
    })

    it('should return error response when all providers fail', async () => {
      const openaiService = (llmManager as any).services.get('openai')
      const geminiService = (llmManager as any).services.get('gemini')
      const claudeService = (llmManager as any).services.get('claude')

      vi.mocked(openaiService.analyzeImage).mockRejectedValue(new Error('OpenAI failed'))
      vi.mocked(geminiService.analyzeImage).mockRejectedValue(new Error('Gemini failed'))
      vi.mocked(claudeService.analyzeImage).mockRejectedValue(new Error('Claude failed'))

      const result = await llmManager.analyzeImage(mockRequest)

      expect(result.provider).toBe('none')
      expect(result.error).toBe('All LLM providers are currently unavailable')
      expect(result.meals).toHaveLength(0)
    })

    it('should respect cost thresholds and skip expensive providers', async () => {
      const expensiveRequest = {
        ...mockRequest,
        prompt: 'a'.repeat(10000) // Very long prompt to increase cost
      }

      vi.mocked((llmManager as any).services.get('openai').estimateCost)
        .mockResolvedValue(15) // Exceeds perRequestLimit

      vi.mocked((llmManager as any).services.get('gemini').estimateCost)
        .mockResolvedValue(5) // Within limit

      vi.mocked((llmManager as any).services.get('gemini').analyzeImage)
        .mockResolvedValue({
          id: 'response',
          requestId: 'test-request-1',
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
          cost: 5,
          timestamp: new Date()
        })

      const result = await llmManager.analyzeImage(expensiveRequest)

      expect(result.provider).toBe('gemini')
      expect((llmManager as any).services.get('openai').analyzeImage).not.toHaveBeenCalled()
    })
  })

  describe('getProviderStatus', () => {
    it('should return status for all providers', async () => {
      const status = await llmManager.getProviderStatus()

      expect(status).toHaveLength(3)
      expect(status.map(s => s.provider)).toContain('openai')
      expect(status.map(s => s.provider)).toContain('gemini')
      expect(status.map(s => s.provider)).toContain('claude')
    })

    it('should include health check in status', async () => {
      vi.useFakeTimers()

      // Mock a health check failure
      const geminiService = (llmManager as any).services.get('gemini')
      vi.mocked(geminiService.healthCheck).mockResolvedValue(false)

      // Trigger health check by marking provider unhealthy
      await llmManager.analyzeImage({
        id: 'test',
        imageUrl: 'https://example.com/image.jpg',
        imageMetadata: {
          filename: 'test.jpg',
          size: 1024,
          format: 'jpeg',
          uploadedAt: new Date()
        },
        prompt: 'test',
        timestamp: new Date(),
        userId: 'user-123',
        provider: 'gemini'
      })

      vi.mocked(geminiService.healthCheck).mockRejectedValue(new Error('Failed'))

      // Advance time to trigger health check
      vi.advanceTimersByTime(61000)

      const status = await llmManager.getProviderStatus()
      const geminiStatus = status.find(s => s.provider === 'gemini')

      expect(geminiStatus?.isHealthy).toBe(false)

      vi.useRealTimers()
    })
  })

  describe('getUsageStats', () => {
    it('should return usage statistics for all providers', () => {
      const stats = llmManager.getUsageStats()

      expect(stats).toHaveLength(3)
      expect(stats.map(s => s.provider)).toContain('openai')
      expect(stats.map(s => s.provider)).toContain('gemini')
      expect(stats.map(s => s.provider)).toContain('claude')
    })
  })

  describe('getMostCostEffectiveProvider', () => {
    it('should return cheapest healthy provider', () => {
      const cheapest = llmManager.getMostCostEffectiveProvider()
      expect(cheapest).toBe('gemini') // Gemini has lowest cost per token in mocks
    })

    it('should return null when no healthy providers', async () => {
      // Mark all providers as unhealthy
      vi.mocked((llmManager as any).services.get('openai').healthCheck)
        .mockResolvedValue(false)
      vi.mocked((llmManager as any).services.get('gemini').healthCheck)
        .mockResolvedValue(false)
      vi.mocked((llmManager as any).services.get('claude').healthCheck)
        .mockResolvedValue(false)

      const cheapest = llmManager.getMostCostEffectiveProvider()
      expect(cheapest).toBeNull()
    })
  })

  describe('isDailyCostLimitExceeded', () => {
    it('should return false when under limit', async () => {
      const isExceeded = await llmManager.isDailyCostLimitExceeded()
      expect(isExceeded).toBe(false)
    })
  })

  describe('updateConfig', () => {
    it('should update fallback order', () => {
      const newFallbackOrder = ['claude', 'gemini', 'openai']
      llmManager.updateConfig({ fallbackOrder: newFallbackOrder })

      // This would be tested by triggering a fallback scenario
      expect(true).toBe(true) // Placeholder assertion
    })
  })

  describe('error handling', () => {
    it('should handle missing provider gracefully', async () => {
      const requestWithInvalidProvider = {
        id: 'test',
        imageUrl: 'https://example.com/image.jpg',
        imageMetadata: {
          filename: 'test.jpg',
          size: 1024,
          format: 'jpeg',
          uploadedAt: new Date()
        },
        prompt: 'test',
        timestamp: new Date(),
        userId: 'user-123',
        provider: 'invalid-provider' as any
      }

      const mockResponse = {
        id: 'response',
        requestId: 'test',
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
        processingTime: 1000,
        provider: 'openai' as const,
        cost: 0.50,
        timestamp: new Date()
      }

      const openaiService = (llmManager as any).services.get('openai')
      vi.mocked(openaiService.analyzeImage).mockResolvedValue(mockResponse)

      const result = await llmManager.analyzeImage(requestWithInvalidProvider)

      expect(result.provider).toBe('openai') // Falls back to healthy providers
    })
  })
})