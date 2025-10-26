import { BaseLLMService } from './baseLLMService'
import { OpenAIService } from './openaiService'
import { GeminiService } from './geminiService'
import { ClaudeService } from './claudeService'
import {
  LLMAnalysisRequest,
  LLMAnalysisResponse,
  LLMProvider,
  LLMProviderStatus,
  LLMUsageStats,
  LLMConfig
} from '@shared/types/llm'

export class LLMManager {
  private services: Map<LLMProvider['id'], BaseLLMService> = new Map()
  private providerStatus: Map<LLMProvider['id'], LLMProviderStatus> = new Map()
  private fallbackOrder: LLMProvider['id'][] = []
  private usageStats: Map<LLMProvider['id'], LLMUsageStats> = new Map()
  private config: LLMConfig

  constructor(config: LLMConfig) {
    this.config = config
    this.initializeServices()
    this.fallbackOrder = config.fallbackOrder || ['openai', 'gemini', 'claude']
  }

  /**
   * Initialize all configured LLM services
   */
  private initializeServices(): void {
    if (this.config.providers.openai?.apiKey) {
      this.services.set('openai', new OpenAIService(this.config.providers.openai))
    }

    if (this.config.providers.gemini?.apiKey) {
      this.services.set('gemini', new GeminiService(this.config.providers.gemini))
    }

    if (this.config.providers.claude?.apiKey) {
      this.services.set('claude', new ClaudeService(this.config.providers.claude))
    }
  }

  /**
   * Analyze image with automatic fallback between providers
   */
  async analyzeImage(request: LLMAnalysisRequest): Promise<LLMAnalysisResponse> {
    const providersToTry = request.provider
      ? [request.provider]
      : this.getHealthyProviders()

    for (const providerId of providersToTry) {
      const service = this.services.get(providerId)
      if (!service) {
        console.warn(`Provider ${providerId} not available`)
        continue
      }

      try {
        // Check cost threshold before proceeding
        const estimatedCost = await service.estimateCost(request)
        if (estimatedCost > this.config.costThresholds.perRequestLimit) {
          console.warn(`Request cost ${estimatedCost} exceeds threshold for ${providerId}`)
          continue
        }

        // Update request with current provider
        const providerRequest = { ...request, provider: providerId }

        const response = await service.analyzeImage(providerRequest)

        // Update usage stats on success
        this.updateUsageStats(providerId, response)

        return response
      } catch (error) {
        console.error(`Provider ${providerId} failed:`, error)
        this.markProviderUnhealthy(providerId)
        continue
      }
    }

    // All providers failed
    return this.createAllProvidersFailedResponse(request)
  }

  /**
   * Get list of healthy providers in fallback order
   */
  private getHealthyProviders(): LLMProvider['id'][] {
    return this.fallbackOrder.filter(providerId => {
      const service = this.services.get(providerId)
      const status = this.providerStatus.get(providerId)
      return service && (!status || status.isHealthy)
    })
  }

  /**
   * Mark provider as unhealthy
   */
  private markProviderUnhealthy(providerId: LLMProvider['id']): void {
    const currentStatus = this.providerStatus.get(providerId) || {
      provider: providerId,
      isHealthy: false,
      averageResponseTime: 0,
      lastSuccessfulRequest: new Date(),
      errorRate: 1.0,
      costPerRequest: 0
    }

    this.providerStatus.set(providerId, {
      ...currentStatus,
      isHealthy: false,
      errorRate: Math.min(1.0, currentStatus.errorRate + 0.1)
    })

    // Schedule health check for failed provider
    setTimeout(() => this.checkProviderHealth(providerId), 60000) // Check after 1 minute
  }

  /**
   * Check health of a specific provider
   */
  private async checkProviderHealth(providerId: LLMProvider['id']): Promise<void> {
    const service = this.services.get(providerId)
    if (!service) return

    try {
      const isHealthy = await service.healthCheck()
      if (isHealthy) {
        const currentStatus = this.providerStatus.get(providerId)
        this.providerStatus.set(providerId, {
          provider: providerId,
          isHealthy: true,
          averageResponseTime: currentStatus?.averageResponseTime || 0,
          lastSuccessfulRequest: new Date(),
          errorRate: 0,
          costPerRequest: currentStatus?.costPerRequest || 0
        })
      }
    } catch (error) {
      console.error(`Health check failed for ${providerId}:`, error)
    }
  }

  /**
   * Update usage statistics after successful analysis
   */
  private updateUsageStats(providerId: LLMProvider['id'], response: LLMAnalysisResponse): void {
    const currentStats = this.usageStats.get(providerId) || {
      provider: providerId,
      totalRequests: 0,
      successfulRequests: 0,
      failedRequests: 0,
      totalCost: 0,
      averageResponseTime: 0,
      tokensUsed: {
        input: 0,
        output: 0
      }
    }

    const service = this.services.get(providerId)
    const provider = service?.getProvider()

    this.usageStats.set(providerId, {
      ...currentStats,
      totalRequests: currentStats.totalRequests + 1,
      successfulRequests: currentStats.successfulRequests + 1,
      totalCost: currentStats.totalCost + response.cost,
      averageResponseTime: this.calculateNewAverage(
        currentStats.averageResponseTime,
        currentStats.successfulRequests,
        response.processingTime
      )
    })

    // Update provider status
    const currentStatus = this.providerStatus.get(providerId)
    if (currentStatus) {
      this.providerStatus.set(providerId, {
        ...currentStatus,
        isHealthy: true,
        lastSuccessfulRequest: new Date(),
        errorRate: Math.max(0, currentStatus.errorRate - 0.05),
        costPerRequest: provider ? provider.costPerToken.input + provider.costPerToken.output : 0
      })
    }
  }

  /**
   * Calculate new average response time
   */
  private calculateNewAverage(
    currentAverage: number,
    count: number,
    newResponseTime: number
  ): number {
    if (count === 0) return newResponseTime
    return ((currentAverage * count) + newResponseTime) / (count + 1)
  }

  /**
   * Create error response when all providers fail
   */
  private createAllProvidersFailedResponse(request: LLMAnalysisRequest): LLMAnalysisResponse {
    return {
      id: `error_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      requestId: request.id,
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
  provider: (request.provider as LLMProvider['id']) ?? this.config.fallbackOrder[0] ?? 'openai',
      cost: 0,
      timestamp: new Date(),
      error: 'All LLM providers are currently unavailable'
    }
  }

  /**
   * Get status of all providers
   */
  async getProviderStatus(): Promise<LLMProviderStatus[]> {
    // Refresh health status for all providers
    const healthChecks = Array.from(this.services.keys()).map(providerId =>
      this.checkProviderHealth(providerId)
    )

    await Promise.allSettled(healthChecks)

    return Array.from(this.providerStatus.values()).map(status => ({
      ...status,
      averageResponseTime: status.averageResponseTime || 0,
      costPerRequest: status.costPerRequest || 0
    }))
  }

  /**
   * Get usage statistics for all providers
   */
  getUsageStats(): LLMUsageStats[] {
    return Array.from(this.usageStats.values())
  }

  /**
   * Get total daily cost across all providers
   */
  async getDailyCost(): Promise<number> {
    const stats = this.getUsageStats()
    return stats.reduce((total, stat) => total + stat.totalCost, 0)
  }

  /**
   * Check if daily cost limit is exceeded
   */
  async isDailyCostLimitExceeded(): Promise<boolean> {
    const dailyCost = await this.getDailyCost()
    return dailyCost > this.config.costThresholds.dailyLimit
  }

  /**
   * Get the most cost-effective healthy provider
   */
  getMostCostEffectiveProvider(): LLMProvider['id'] | null {
    const healthyProviders = this.getHealthyProviders()
    if (healthyProviders.length === 0) return null

    const providerCosts = healthyProviders.map(providerId => {
      const service = this.services.get(providerId)
      const provider = service?.getProvider()
      return {
        providerId,
        costPerRequest: provider ? provider.costPerToken.input + provider.costPerToken.output : Infinity
      }
    })

    const cheapest = providerCosts.reduce((min, current) =>
      current.costPerRequest < min.costPerRequest ? current : min
    )

    return cheapest.providerId
  }

  /**
   * Update configuration
   */
  updateConfig(newConfig: Partial<LLMConfig>): void {
    this.config = { ...this.config, ...newConfig }
    if (newConfig.fallbackOrder) {
      this.fallbackOrder = newConfig.fallbackOrder
    }
    if (newConfig.providers) {
      this.initializeServices()
    }
  }

  /**
   * Get configured providers
   */
  getConfiguredProviders(): LLMProvider['id'][] {
    return Array.from(this.services.keys())
  }
}