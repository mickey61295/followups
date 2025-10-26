import {
  LLMAnalysisRequest,
  LLMAnalysisResponse,
  LLMProvider,
  IdentifiedMeal,
  NutritionalAnalysis,
  PromptTemplate
} from '@shared/types/llm'

export abstract class BaseLLMService {
  protected provider: LLMProvider
  protected config: any

  constructor(provider: LLMProvider, config: any) {
    this.provider = provider
    this.config = config
  }

  /**
   * Analyze meal image using the specific LLM provider
   */
  abstract analyzeImage(request: LLMAnalysisRequest): Promise<LLMAnalysisResponse>

  /**
   * Check if the provider is currently healthy and available
   */
  abstract healthCheck(): Promise<boolean>

  /**
   * Get provider-specific cost estimation for a request
   */
  abstract estimateCost(request: LLMAnalysisRequest): Promise<number>

  /**
   * Get current usage statistics for the provider
   */
  abstract getUsageStats(): Promise<any>

  /**
   * Process the raw response from LLM to standardize format
   */
  protected abstract processResponse(response: any): Promise<{
    meals: IdentifiedMeal[]
    nutrition: NutritionalAnalysis
    confidence: number
  }>

  /**
   * Format prompt for the specific provider
   */
  protected abstract formatPrompt(template: PromptTemplate, variables: Record<string, any>): string

  /**
   * Calculate estimated tokens for request
   */
  protected abstract estimateTokens(text: string, imageUrl?: string): {
    inputTokens: number
    maxOutputTokens: number
  }

  /**
   * Get the provider information
   */
  getProvider(): LLMProvider {
    return this.provider
  }

  /**
   * Validate request parameters
   */
  protected validateRequest(request: LLMAnalysisRequest): void {
    if (!request.imageUrl) {
      throw new Error('Image URL is required')
    }
    if (!request.prompt) {
      throw new Error('Prompt is required')
    }
    if (!request.userId) {
      throw new Error('User ID is required')
    }
  }

  /**
   * Create standard error response
   */
  protected createErrorResponse(
    requestId: string,
    error: string,
    processingTime: number
  ): LLMAnalysisResponse {
    return {
      id: this.generateId(),
      requestId,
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
      processingTime,
      provider: this.provider.id,
      cost: 0,
      timestamp: new Date(),
      error
    }
  }

  /**
   * Generate unique ID for responses
   */
  protected generateId(): string {
    return `${this.provider.id}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
  }

  /**
   * Calculate health score based on nutritional analysis
   */
  protected calculateHealthScore(nutrition: NutritionalAnalysis): number {
    let score = 5 // Base score

    // Adjust based on macronutrient balance
    const totalMacros = nutrition.macronutrients.protein +
                       nutrition.macronutrients.carbohydrates +
                       nutrition.macronutrients.fat

    if (totalMacros > 0) {
      const proteinRatio = nutrition.macronutrients.protein / totalMacros
      const fiberRatio = nutrition.macronutrients.fiber / nutrition.totalCalories * 100

      // Higher protein and fiber content increases score
      if (proteinRatio > 0.25) score += 1
      if (fiberRatio > 3) score += 1

      // High sugar decreases score
      if (nutrition.macronutrients.sugar / nutrition.totalCalories * 100 > 10) score -= 1

      // High sodium decreases score
      if (nutrition.macronutrients.sodium > 2000) score -= 1
    }

    return Math.max(1, Math.min(10, score))
  }

  /**
   * Estimate portion size based on image context and meal type
   */
  protected estimatePortionSize(
    mealName: string,
    confidence: number
  ): {
    size: string
    weightGrams: number
    confidence: number
  } {
    // Basic portion estimation logic
    const standardPortions: Record<string, { size: string; weightGrams: number }> = {
      small: { size: 'small', weightGrams: 200 },
      medium: { size: 'medium', weightGrams: 350 },
      large: { size: 'large', weightGrams: 500 }
    }

    // Default to medium with adjusted confidence
    return {
      ...standardPortions.medium,
      confidence: Math.min(confidence, 0.8)
    }
  }

  /**
   * Detect potential allergens in ingredients
   */
  protected detectAllergens(ingredients: string[]): string[] {
    const commonAllergens = [
      'milk', 'dairy', 'eggs', 'fish', 'shellfish',
      'tree nuts', 'peanuts', 'wheat', 'gluten', 'soy'
    ]

    return commonAllergens.filter(allergen =>
      ingredients.some(ingredient =>
        ingredient.toLowerCase().includes(allergen.toLowerCase())
      )
    )
  }

  /**
   * Calculate processing time for monitoring
   */
  protected async measureProcessingTime<T>(
    operation: () => Promise<T>
  ): Promise<{ result: T; processingTime: number }> {
    const startTime = Date.now()
    const result = await operation()
    const processingTime = Date.now() - startTime

    return { result, processingTime }
  }
}