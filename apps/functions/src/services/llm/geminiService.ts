import { GoogleGenerativeAI, HarmCategory, HarmBlockThreshold } from '@google/generative-ai'
import { BaseLLMService } from './baseLLMService'
import {
  LLMAnalysisRequest,
  LLMAnalysisResponse,
  LLMProvider,
  PromptTemplate
} from '@shared/types/llm'

export class GeminiService extends BaseLLMService {
  private client: GoogleGenerativeAI

  constructor(config: { apiKey: string; model: string; maxTokens: number }) {
    const provider: LLMProvider = {
      id: 'gemini',
      name: 'Google Gemini Pro Vision',
      costPerToken: {
        input: 0.00000125, // $1.25 per 1M input tokens
        output: 0.000005    // $5.00 per 1M output tokens
      },
      maxTokens: config.maxTokens || 4000,
      supportsImageAnalysis: true
    }

    super(provider, config)
    this.client = new GoogleGenerativeAI(config.apiKey)
  }

  async analyzeImage(request: LLMAnalysisRequest): Promise<LLMAnalysisResponse> {
    try {
      this.validateRequest(request)

      const { result, processingTime } = await this.measureProcessingTime(async () => {
        const model = this.client.getGenerativeModel({
          model: this.config.model,
          safetySettings: [
            {
              category: HarmCategory.HARM_CATEGORY_HARASSMENT,
              threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE
            },
            {
              category: HarmCategory.HARM_CATEGORY_HATE_SPEECH,
              threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE
            },
            {
              category: HarmCategory.HARM_CATEGORY_SEXUALLY_EXPLICIT,
              threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE
            },
            {
              category: HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT,
              threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE
            }
          ],
          generationConfig: {
            maxOutputTokens: this.provider.maxTokens,
            temperature: 0.2,
            topP: 0.8,
            topK: 40,
          }
        })

        // Fetch image data
        const imageResponse = await fetch(request.imageUrl)
        const imageData = await imageResponse.arrayBuffer()
        const imageBase64 = Buffer.from(imageData).toString('base64')

        const prompt = this.formatPrompt({
          id: 'meal_analysis',
          name: 'Meal Analysis Prompt',
          description: 'Comprehensive meal analysis prompt',
          template: request.prompt,
          variables: [],
          category: 'meal_analysis',
          provider: 'gemini'
        }, {})

        const result = await model.generateContent([
          {
            inlineData: {
              mimeType: 'image/jpeg',
              data: imageBase64
            }
          },
          prompt
        ])

        return result.response
      })

      const cost = await this.calculateCost(request, result)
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
      console.error('Gemini analysis error:', error)
      return this.createErrorResponse(
        request.id,
        error instanceof Error ? error.message : 'Unknown Gemini error',
        0
      )
    }
  }

  async healthCheck(): Promise<boolean> {
    try {
      const model = this.client.getGenerativeModel({ model: this.config.model })
      const result = await model.generateContent('Hello')
      return !!result.response.text()
    } catch (error) {
      console.error('Gemini health check failed:', error)
      return false
    }
  }

  async estimateCost(request: LLMAnalysisRequest): Promise<number> {
    const { inputTokens } = this.estimateTokens(request.prompt, request.imageUrl)
    const estimatedOutputTokens = 1200 // Rough estimate for meal analysis

    return (inputTokens * this.provider.costPerToken.input) +
           (estimatedOutputTokens * this.provider.costPerToken.output)
  }

  async calculateCost(
    request: LLMAnalysisRequest,
    response?: any
  ): Promise<number> {
    if (response?.usageMetadata) {
      return (response.usageMetadata.promptTokenCount * this.provider.costPerToken.input) +
             (response.usageMetadata.candidatesTokenCount * this.provider.costPerToken.output)
    }

    return await this.estimateCost(request)
  }

  async getUsageStats(): Promise<any> {
    try {
      // Gemini doesn't provide direct usage stats API
      return {
        provider: 'gemini',
        lastSync: new Date(),
        note: 'Usage stats should be tracked locally'
      }
    } catch (error) {
      console.error('Failed to get Gemini usage stats:', error)
      return null
    }
  }

  protected async processResponse(response: any): Promise<{
    meals: any[]
    nutrition: any
    confidence: number
  }> {
    try {
      const text = response.text()
      if (!text) {
        throw new Error('No text in Gemini response')
      }

      // Extract JSON from response text
      const jsonMatch = text.match(/\{[\s\S]*\}/)
      if (!jsonMatch) {
        throw new Error('No JSON found in Gemini response')
      }

      const analysis = JSON.parse(jsonMatch[0])

      // Validate and structure the response
      const meals = this.validateMeals(analysis.meals || [])
      const nutrition = this.validateNutrition(analysis.nutrition || {})
      const confidence = this.calculateConfidence(analysis.confidence || 0.8)

      return { meals, nutrition, confidence }
    } catch (error) {
      console.error('Failed to process Gemini response:', error)
      throw new Error('Invalid response format from Gemini')
    }
  }

  protected formatPrompt(template: PromptTemplate, variables: Record<string, any>): string {
    let prompt = template.template

    // Replace variables in the template
    Object.entries(variables).forEach(([key, value]) => {
      prompt = prompt.replace(`{{${key}}}`, String(value))
    })

    // Add Gemini-specific instructions
    return `${prompt}

Please analyze this meal image and provide detailed nutritional information.
Return your response as a valid JSON object with the following structure:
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
      "category": "breakfast|lunch|dinner|snack|dessert|beverage",
      "description": "brief description",
      "alternatives": ["alternative meal names"]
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
      "vitaminE": number,
      "vitaminK": number,
      "thiamine": number,
      "riboflavin": number,
      "niacin": number,
      "vitaminB6": number,
      "folate": number,
      "vitaminB12": number,
      "calcium": number,
      "iron": number,
      "magnesium": number,
      "phosphorus": number,
      "potassium": number,
      "zinc": number,
      "cholesterol": number
    },
    "allergens": ["milk", "eggs", "peanuts", etc.],
    "healthScore": number,
    "glycemicIndex": number
  },
  "confidence": number
}

Focus on accuracy and provide confidence scores for your identifications.`
  }

  protected estimateTokens(text: string, imageUrl?: string): {
    inputTokens: number
    maxOutputTokens: number
  } {
    // Gemini uses similar tokenization to other models
    const textTokens = Math.ceil(text.length / 4)
    const imageTokens = 258 // Gemini's typical token cost for images

    return {
      inputTokens: textTokens + (imageUrl ? imageTokens : 0),
      maxOutputTokens: 1200 // Estimated tokens needed for meal analysis response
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