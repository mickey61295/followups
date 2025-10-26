import { PromptTemplate } from '@shared/types/llm'

export interface PromptVariables {
  mealType?: string
  dietaryPreferences?: string[]
  allergies?: string[]
  customPrompt?: string
  timeOfDay?: string
  portionSize?: 'small' | 'medium' | 'large'
  cuisine?: string
  healthGoals?: string[]
}

export class PromptEngine {
  private templates: Map<string, PromptTemplate> = new Map()

  constructor() {
    this.initializeTemplates()
  }

  /**
   * Initialize all prompt templates
   */
  private initializeTemplates(): void {
    // Main meal analysis prompt
    this.templates.set('meal_analysis', {
      id: 'meal_analysis',
      name: 'Comprehensive Meal Analysis',
      description: 'Detailed nutritional analysis of meal images',
      template: `You are an expert nutritionist and food analyst with years of experience in meal identification and nutritional assessment.

TASK: Analyze the provided meal image and provide comprehensive nutritional information.

CONTEXT:
{{#if mealType}}Meal Type: {{mealType}}{{/if}}
{{#if dietaryPreferences}}Dietary Preferences: {{dietaryPreferences}}{{/if}}
{{#if allergies}}Known Allergies to Note: {{allergies}}{{/if}}
{{#if timeOfDay}}Time of Day: {{timeOfDay}}{{/if}}
{{#if healthGoals}}Health Goals: {{healthGoals}}{{/if}}

ANALYSIS REQUIREMENTS:
1. Identify all visible food items and ingredients accurately
2. Estimate realistic portion sizes based on visual cues
3. Provide detailed macronutrient and micronutrient information
4. Calculate total caloric content
5. Identify potential allergens
6. Provide a health score (1-10) based on nutritional balance
7. Include confidence levels for your identifications

IMPORTANT GUIDELINES:
- Be conservative with portion size estimates
- Account for cooking methods and preparation techniques
- Consider ingredient interactions and nutritional synergies
- Provide alternatives when identification is uncertain
- Flag potential unhealthy components (excess sodium, sugar, saturated fat)
- Consider the meal's contribution to daily nutritional needs

RESPONSE FORMAT:
Return your analysis as a valid JSON object following this exact structure:
{
  "meals": [
    {
      "name": "primary meal name",
      "ingredients": [
        {
          "name": "ingredient name",
          "quantity": estimated_quantity_in_grams,
          "unit": "grams",
          "confidence": 0.85
        }
      ],
      "portion": {
        "size": "small|medium|large",
        "weightGrams": estimated_total_weight
      },
      "confidence": overall_confidence_score,
      "category": "breakfast|lunch|dinner|snack|dessert|beverage",
      "description": "brief description of the meal and preparation style",
      "alternatives": ["alternative possible identifications"]
    }
  ],
  "nutrition": {
    "totalCalories": total_calories,
    "macronutrients": {
      "protein": grams_protein,
      "carbohydrates": grams_carbs,
      "fat": grams_fat,
      "fiber": grams_fiber,
      "sugar": grams_sugar,
      "sodium": mg_sodium
    },
    "micronutrients": {
      "vitaminA": IU_vitamin_A,
      "vitaminC": mg_vitamin_C,
      "vitaminD": IU_vitamin_D,
      "vitaminE": mg_vitamin_E,
      "vitaminK": mcg_vitamin_K,
      "thiamine": mg_thiamine,
      "riboflavin": mg_riboflavin,
      "niacin": mg_niacin,
      "vitaminB6": mg_vitamin_B6,
      "folate": mcg_folate,
      "vitaminB12": mcg_vitamin_B12,
      "calcium": mg_calcium,
      "iron": mg_iron,
      "magnesium": mg_magnesium,
      "phosphorus": mg_phosphorus,
      "potassium": mg_potassium,
      "zinc": mg_zinc,
      "cholesterol": mg_cholesterol
    },
    "allergens": ["milk", "eggs", "fish", "shellfish", "tree nuts", "peanuts", "wheat", "soy"],
    "healthScore": score_1_to_10,
    "glycemicIndex": estimated_glycemic_index
  },
  "confidence": overall_analysis_confidence
}

ACCURACY STANDARDS:
- Ingredient identification: 80%+ confidence preferred
- Portion size estimates: ±20% accuracy expected
- Calorie estimates: ±15% accuracy expected
- Macronutrient breakdown: Based on USDA food database standards
- Micronutrient values: Based on standard nutritional databases

ANALYZE THE IMAGE NOW AND PROVIDE YOUR COMPREHENSIVE NUTRITIONAL ANALYSIS.`,
      variables: ['mealType', 'dietaryPreferences', 'allergies', 'timeOfDay', 'healthGoals'],
      category: 'meal_analysis',
      provider: 'all'
    })

    // Quick meal identification prompt
    this.templates.set('quick_identification', {
      id: 'quick_identification',
      name: 'Quick Meal Identification',
      description: 'Fast meal identification for basic analysis',
      template: `Quickly identify the main food items in this meal image.

Provide a simple JSON response:
{
  "meals": [
    {
      "name": "meal name",
      "ingredients": ["ingredient1", "ingredient2", "ingredient3"],
      "category": "meal_category",
      "confidence": 0.85
    }
  ],
  "totalCalories": estimated_calories,
  "confidence": overall_confidence
}

Focus on accuracy and keep responses concise.`,
      variables: [],
      category: 'meal_analysis',
      provider: 'all'
    })

    // Dietary restriction analysis prompt
    this.templates.set('dietary_analysis', {
      id: 'dietary_analysis',
      name: 'Dietary Restriction Analysis',
      description: 'Analysis focused on specific dietary restrictions',
      template: `Analyze this meal for dietary compatibility and restrictions.

DIETARY REQUIREMENTS:
{{#if dietaryPreferences}}Restrictions: {{dietaryPreferences}}{{/if}}
{{#if allergies}}Allergies: {{allergies}}{{/if}}

Provide analysis in this JSON format:
{
  "compatible": true/false,
  "restrictedIngredients": ["ingredients that don't fit dietary requirements"],
  "alternatives": ["acceptable alternatives"],
  "meals": [
    {
      "name": "meal name",
      "ingredients": [
        {
          "name": "ingredient",
          "quantity": "amount",
          "dietaryCompatible": true/false,
          "concern": "reason if not compatible"
        }
      ]
    }
  ],
  "recommendations": ["suggestions for making meal compliant"],
  "confidence": 0.85
}

Focus on dietary compliance and safety considerations.`,
      variables: ['dietaryPreferences', 'allergies'],
      category: 'meal_analysis',
      provider: 'all'
    })

    // Ingredient-specific analysis prompt
    this.templates.set('ingredient_focus', {
      id: 'ingredient_focus',
      name: 'Ingredient-Focused Analysis',
      description: 'Detailed analysis of specific ingredients',
      template: `Focus on identifying and analyzing specific ingredients in this meal.

TARGET INGREDIENTS: {{#if targetIngredients}}{{targetIngredients}}{{else}}All ingredients{{/if}}

Provide detailed JSON analysis:
{
  "focusIngredients": [
    {
      "name": "ingredient name",
      "confidence": 0.90,
      "quantityEstimated": "grams",
      "preparationMethod": "cooking/preparation style",
      "nutritionalHighlights": ["key nutritional aspects"],
      "healthBenefits": ["health benefits"],
      "concerns": ["potential health concerns"]
    }
  ],
  "otherIngredients": ["other identified ingredients"],
  "totalNutrition": {
    "calories": total,
    "protein": grams,
    "carbs": grams,
    "fat": grams
  },
  "confidence": overall_confidence
}

Provide detailed information about the target ingredients.`,
      variables: ['targetIngredients'],
      category: 'meal_analysis',
      provider: 'all'
    })
  }

  /**
   * Generate meal analysis prompt with variables
   */
  async generateMealAnalysisPrompt(variables: PromptVariables = {}): Promise<string> {
    const template = this.templates.get('meal_analysis')
    if (!template) {
      throw new Error('Meal analysis template not found')
    }

    return this.formatTemplate(template, variables)
  }

  /**
   * Generate custom prompt based on analysis type
   */
  async generateCustomPrompt(
    analysisType: string,
    variables: PromptVariables = {}
  ): Promise<string> {
    const template = this.templates.get(analysisType)
    if (!template) {
      throw new Error(`Template ${analysisType} not found`)
    }

    return this.formatTemplate(template, variables)
  }

  /**
   * Format template with variables
   */
  private formatTemplate(template: PromptTemplate, variables: PromptVariables): string {
    let prompt = template.template

    // Replace simple variables
    Object.entries(variables).forEach(([key, value]) => {
      if (typeof value === 'string') {
        prompt = prompt.replace(new RegExp(`{{${key}}}`, 'g'), value)
      } else if (Array.isArray(value)) {
        prompt = prompt.replace(
          new RegExp(`{{${key}}}`, 'g'),
          value.join(', ')
        )
      }
    })

    // Handle conditional blocks (simple implementation)
    prompt = this.processConditionals(prompt, variables)

    return prompt
  }

  /**
   * Process conditional template blocks
   */
  private processConditionals(prompt: string, variables: PromptVariables): string {
    // Simple conditional processing: {{#if variable}}content{{/if}}
    const conditionalRegex = /\{\{#if\s+(\w+)\}\}([\s\S]*?)\{\{\/if\}\}/g

    return prompt.replace(conditionalRegex, (match, variableName, content) => {
      const variable = variables[variableName as keyof PromptVariables]
      if (variable && (typeof variable === 'string' ? variable.length > 0 : true)) {
        return content
      }
      return ''
    })
  }

  /**
   * Add custom template
   */
  addTemplate(template: PromptTemplate): void {
    this.templates.set(template.id, template)
  }

  /**
   * Get all available templates
   */
  getAvailableTemplates(): PromptTemplate[] {
    return Array.from(this.templates.values())
  }

  /**
   * Get template by ID
   */
  getTemplate(id: string): PromptTemplate | undefined {
    return this.templates.get(id)
  }

  /**
   * Generate context-aware prompt based on time and user preferences
   */
  async generateContextualPrompt(
    imageUrl: string,
    userId: string,
    userPreferences: {
      dietaryRestrictions?: string[]
      healthGoals?: string[]
      allergies?: string[]
    } = {}
  ): Promise<string> {
    const now = new Date()
    const hour = now.getHours()
    let timeOfDay = 'snack'
    let mealType = 'snack'

    // Determine time of day context
    if (hour >= 6 && hour < 11) {
      timeOfDay = 'morning'
      mealType = 'breakfast'
    } else if (hour >= 11 && hour < 15) {
      timeOfDay = 'midday'
      mealType = 'lunch'
    } else if (hour >= 15 && hour < 19) {
      timeOfDay = 'afternoon'
      mealType = 'snack'
    } else {
      timeOfDay = 'evening'
      mealType = 'dinner'
    }

    const variables: PromptVariables = {
      mealType,
      dietaryPreferences: userPreferences.dietaryRestrictions,
      allergies: userPreferences.allergies,
      timeOfDay,
      healthGoals: userPreferences.healthGoals
    }

    return this.generateMealAnalysisPrompt(variables)
  }

  /**
   * Generate validation prompt to check analysis quality
   */
  generateValidationPrompt(originalResponse: string): string {
    return `Review this nutritional analysis for accuracy and completeness.

ORIGINAL ANALYSIS:
${originalResponse}

Please validate and rate the analysis on:
1. Ingredient identification accuracy (1-10)
2. Portion size reasonableness (1-10)
3. Nutritional calculation accuracy (1-10)
4. Overall completeness (1-10)

Provide corrections if needed and return as JSON:
{
  "validationScores": {
    "identificationAccuracy": 8,
    "portionReasonableness": 7,
    "nutritionalAccuracy": 9,
    "overallCompleteness": 8
  },
  "averageScore": 8.0,
  "corrections": ["specific corrections needed"],
  "improvedResponse": "corrected JSON if needed",
  "confidence": 0.85
}

Be critical but constructive in your review.`
  }
}