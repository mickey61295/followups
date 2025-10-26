import OpenAI from 'openai'
import { BaseLLMService } from './baseLLMService'
import {
  LLMAnalysisRequest,
  LLMAnalysisResponse,
  LLMProvider,
  PromptTemplate
} from '@shared/types/llm'

export class OpenAIService extends BaseLLMService {
  private client: OpenAI

  constructor(config: { apiKey: string; model: string; maxTokens: number }) {
    const provider: LLMProvider = {
      id: 'openai',
      name: 'OpenAI GPT-4o',
      costPerToken: {
        input: 0.0000025, // $2.50 per 1M input tokens
        output: 0.00001   // $10.00 per 1M output tokens
      },
      maxTokens: config.maxTokens || 4000,
      supportsImageAnalysis: true
    }

    super(provider, config)
    this.client = new OpenAI({
      apiKey: config.apiKey
    })
  }

  async analyzeImage(request: LLMAnalysisRequest): Promise<LLMAnalysisResponse> {
    try {
      this.validateRequest(request)

      const { result, processingTime } = await this.measureProcessingTime(async () => {
        const response = await this.client.chat.completions.create({
          model: this.config.model,
          messages: [
            {
              role: 'system',
              content: 'You are an expert nutritionist and food analyst. Analyze the provided meal image and provide detailed nutritional information in JSON format.'
            },
            {
              role: 'user',
              content: [
                {
                  type: 'text',
                  text: request.prompt
                },
                {
                  type: 'image_url',
                  image_url: {
                    url: request.imageUrl,
                    detail: 'high'
                  }
                }
              ]
            }
          ],
          max_tokens: this.provider.maxTokens,
          temperature: 0.2, // Lower temperature for consistent results
          response_format: { type: 'json_object' }
        })

        return response
      })

      const cost = await this.calculateCost(request, result.usage)
      const processedResponse = await this.processResponse(result)

      return {
        id: this.generateId(),
        requestId: request.id,
        meals: processedResponse.meals,
        nutrition: processedResponse.nutrition,
        confidence: processedResponse.confidence,
        processingTime,
        provider: this.provider.id,
        cost,
        timestamp: new Date()
      }

    } catch (error) {
      console.error('OpenAI analysis error:', error)
      return this.createErrorResponse(
        request.id,
        error instanceof Error ? error.message : 'Unknown OpenAI error',
        0
      )
    }
  }

  async healthCheck(): Promise<boolean> {
    try {
      const response = await this.client.models.retrieve('gpt-4o')
      return !!response.id
    } catch (error) {
      console.error('OpenAI health check failed:', error)
      return false
    }
  }

  async estimateCost(request: LLMAnalysisRequest): Promise<number> {
    const { inputTokens } = this.estimateTokens(request.prompt, request.imageUrl)
    const estimatedOutputTokens = 1000 // Rough estimate for meal analysis

    return (inputTokens * this.provider.costPerToken.input) +
           (estimatedOutputTokens * this.provider.costPerToken.output)
  }

  async calculateCost(
    request: LLMAnalysisRequest,
    usage?: { prompt_tokens: number; completion_tokens: number }
  ): Promise<number> {
    if (usage) {
      return (usage.prompt_tokens * this.provider.costPerToken.input) +
             (usage.completion_tokens * this.provider.costPerToken.output)
    }

    return await this.estimateCost(request)
  }

  async getUsageStats(): Promise<any> {
    try {
      // OpenAI doesn't provide a direct API for usage stats
      // This would typically be tracked in your own database
      return {
        provider: 'openai',
        lastSync: new Date(),
        note: 'Usage stats should be tracked locally'
      }
    } catch (error) {
      console.error('Failed to get OpenAI usage stats:', error)
      return null
    }
  }

  protected async processResponse(response: any): Promise<{
    meals: any[]
    nutrition: any
    confidence: number
  }> {
    try {
      const content = response.choices[0]?.message?.content
      if (!content) {
        throw new Error('No content in OpenAI response')
      }

      const analysis = JSON.parse(content)

      // Validate and structure the response
      const meals = this.validateMeals(analysis.meals || [])
      const nutrition = this.validateNutrition(analysis.nutrition || {})
      const confidence = this.calculateConfidence(analysis.confidence || 0.8)

      return { meals, nutrition, confidence }
    } catch (error) {
      console.error('Failed to process OpenAI response:', error)
      throw new Error('Invalid response format from OpenAI')
    }
  }

  protected formatPrompt(template: PromptTemplate, variables: Record<string, any>): string {
    let prompt = template.template

    // Replace variables in the template
    Object.entries(variables).forEach(([key, value]) => {
      prompt = prompt.replace(`{{${key}}}`, String(value))
    })

    // Add OpenAI-specific instructions
    return `${prompt}\n\nPlease provide your response as a valid JSON object with the following structure:
{
  "meals": [
    {
      "name": "meal name",
      "ingredients": [
        {
          "name": "ingredient name",
          "quantity": number,
          "unit": "unit",
          "confidence": number
        }
      ],
      "portion": {
        "size": "small|medium|large",
        "weightGrams": number
      },
      "confidence": number,
      "category": "breakfast|lunch|dinner|snack|dessert|beverage"
    }
  ],
  "nutrition": {
    "totalCalories": number,
    "macronutrients": {
      "protein": number,
      "carbohydrates": number,
      "fat": number,
      "fiber": number,
      "sugar": number,
      "sodium": number
    },
    "micronutrients": {
      "vitaminA": number,
      "vitaminC": number,
      "vitaminD": number,
      "calcium": number,
      "iron": number
    },
    "allergens": ["string"],
    "healthScore": number
  },
  "confidence": number
}`
  }

  protected estimateTokens(text: string, imageUrl?: string): {
    inputTokens: number
    maxOutputTokens: number
  } {
    // Rough estimation: ~4 characters per token
    const textTokens = Math.ceil(text.length / 4)
    const imageTokens = 1440 // OpenAI's typical token cost for high-detail images

    return {
      inputTokens: textTokens + (imageUrl ? imageTokens : 0),
      maxOutputTokens: 1500 // Estimated tokens needed for meal analysis response
    }
  }

  private validateMeals(meals: any[]): any[] {
    return meals.map(meal => ({
      id: this.generateId(),
      name: meal.name || 'Unknown meal',
      ingredients: Array.isArray(meal.ingredients) ? meal.ingredients.map((ing: any) => ({
        id: this.generateId(),
        name: ing.name || 'Unknown ingredient',
        quantity: Number(ing.quantity) || 0,
        unit: ing.unit || 'serving',
        confidence: Math.min(1, Math.max(0, Number(ing.confidence) || 0.5))
      })) : [],
      portion: {
        size: meal.portion?.size || 'medium',
        weightGrams: Number(meal.portion?.weightGrams) || 300,
        confidence: 0.8
      },
      confidence: Math.min(1, Math.max(0, Number(meal.confidence) || 0.7)),
      category: meal.category || 'unknown',
      description: meal.description,
      alternatives: Array.isArray(meal.alternatives) ? meal.alternatives : []
    }))
  }

  private validateNutrition(nutrition: any): any {
    const macros = nutrition.macronutrients || {}
    const micros = nutrition.micronutrients || {}

    return {
      totalCalories: Number(nutrition.totalCalories) || 0,
      macronutrients: {
        protein: Number(macros.protein) || 0,
        carbohydrates: Number(macros.carbohydrates) || 0,
        fat: Number(macros.fat) || 0,
        fiber: Number(macros.fiber) || 0,
        sugar: Number(macros.sugar) || 0,
        sodium: Number(macros.sodium) || 0
      },
      micronutrients: {
        vitaminA: Number(micros.vitaminA) || 0,
        vitaminC: Number(micros.vitaminC) || 0,
        vitaminD: Number(micros.vitaminD) || 0,
        vitaminE: Number(micros.vitaminE) || 0,
        vitaminK: Number(micros.vitaminK) || 0,
        thiamine: Number(micros.thiamine) || 0,
        riboflavin: Number(micros.riboflavin) || 0,
        niacin: Number(micros.niacin) || 0,
        vitaminB6: Number(micros.vitaminB6) || 0,
        folate: Number(micros.folate) || 0,
        vitaminB12: Number(micros.vitaminB12) || 0,
        calcium: Number(micros.calcium) || 0,
        iron: Number(micros.iron) || 0,
        magnesium: Number(micros.magnesium) || 0,
        phosphorus: Number(micros.phosphorus) || 0,
        potassium: Number(micros.potassium) || 0,
        zinc: Number(micros.zinc) || 0,
        cholesterol: Number(micros.cholesterol) || 0
      },
      allergens: Array.isArray(nutrition.allergens) ? nutrition.allergens : [],
      healthScore: Math.min(10, Math.max(1, Number(nutrition.healthScore) || 5)),
      glycemicIndex: nutrition.glycemicIndex ? Number(nutrition.glycemicIndex) : undefined
    }
  }

  private calculateConfidence(rawConfidence: number): number {
    return Math.min(1, Math.max(0, rawConfidence))
  }
}