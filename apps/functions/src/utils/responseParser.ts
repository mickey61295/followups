import {
  LLMAnalysisResponse,
  IdentifiedMeal,
  NutritionalAnalysis,
  LLMProvider,
  MealCategory
} from '@shared/types/llm'

export interface ValidationRules {
  minConfidence: number
  maxCalories: number
  requireMinMacros: boolean
  validateMicronutrients: boolean
  allergenCheck: boolean
}

export class ResponseParser {
  private validationRules: ValidationRules

  constructor(validationRules: ValidationRules = {
    minConfidence: 0.6,
    maxCalories: 3000,
    requireMinMacros: true,
    validateMicronutrients: true,
    allergenCheck: true
  }) {
    this.validationRules = validationRules
  }

  /**
   * Validate and enhance LLM response
   */
  async validateAndEnhanceResponse(
    response: LLMAnalysisResponse
  ): Promise<LLMAnalysisResponse> {
    if (response.error) {
      return response
    }

    try {
      // Validate basic response structure
      this.validateResponseStructure(response)

      // Validate and enhance meals
      const enhancedMeals = response.meals.map(meal => this.validateAndEnhanceMeal(meal))

      // Validate and enhance nutrition
      const enhancedNutrition = this.validateAndEnhanceNutrition(response.nutrition)

      // Calculate enhanced confidence
      const enhancedConfidence = this.calculateOverallConfidence(
        enhancedMeals,
        enhancedNutrition
      )

      // Apply data validation rules
      this.applyValidationRules(enhancedNutrition)

      return {
        ...response,
        meals: enhancedMeals,
        nutrition: enhancedNutrition,
        confidence: enhancedConfidence
      }
    } catch (error) {
      console.error('Response validation failed:', error)
      return {
        ...response,
        error: `Response validation failed: ${error}`
      }
    }
  }

  /**
   * Validate basic response structure
   */
  private validateResponseStructure(response: LLMAnalysisResponse): void {
    if (!Array.isArray(response.meals)) {
      throw new Error('Response must have meals array')
    }

    if (!response.nutrition) {
      throw new Error('Response must have nutrition data')
    }

    if (typeof response.confidence !== 'number') {
      throw new Error('Response must have confidence score')
    }
  }

  /**
   * Validate and enhance individual meal
   */
  private validateAndEnhanceMeal(meal: IdentifiedMeal): IdentifiedMeal {
    // Ensure required fields
    const enhancedMeal: IdentifiedMeal = {
      id: meal.id || this.generateId(),
      name: meal.name || 'Unknown meal',
      ingredients: Array.isArray(meal.ingredients) ? meal.ingredients.map(ing =>
        this.validateAndEnhanceIngredient(ing)
      ) : [],
      portion: meal.portion || this.getDefaultPortion(),
      confidence: Math.min(1, Math.max(0, meal.confidence || 0.5)),
      category: this.validateMealCategory(meal.category),
      description: meal.description,
      alternatives: Array.isArray(meal.alternatives) ? meal.alternatives : []
    }

    // Enhance meal name if too generic
    if (enhancedMeal.name.length < 3 || enhancedMeal.name.toLowerCase() === 'unknown meal') {
      enhancedMeal.name = this.generateMealDescription(enhancedMeal)
    }

    // Calculate meal confidence based on ingredients
    if (enhancedMeal.ingredients.length > 0) {
      const avgIngredientConfidence = enhancedMeal.ingredients.reduce(
        (sum, ing) => sum + ing.confidence, 0
      ) / enhancedMeal.ingredients.length

      enhancedMeal.confidence = Math.min(enhancedMeal.confidence, avgIngredientConfidence)
    }

    return enhancedMeal
  }

  /**
   * Validate and enhance ingredient
   */
  private validateAndEnhanceIngredient(ingredient: any): any {
    return {
      id: ingredient.id || this.generateId(),
      name: ingredient.name || 'Unknown ingredient',
      quantity: Math.max(0, Number(ingredient.quantity) || 0),
      unit: ingredient.unit || 'grams',
      confidence: Math.min(1, Math.max(0, Number(ingredient.confidence) || 0.5)),
      nutrition: ingredient.nutrition
    }
  }

  /**
   * Validate and enhance nutrition data
   */
  private validateAndEnhanceNutrition(nutrition: NutritionalAnalysis): NutritionalAnalysis {
    const enhanced: NutritionalAnalysis = {
      totalCalories: Math.max(0, Number(nutrition.totalCalories) || 0),
      macronutrients: {
        protein: Math.max(0, Number(nutrition.macronutrients?.protein) || 0),
        carbohydrates: Math.max(0, Number(nutrition.macronutrients?.carbohydrates) || 0),
        fat: Math.max(0, Number(nutrition.macronutrients?.fat) || 0),
        fiber: Math.max(0, Number(nutrition.macronutrients?.fiber) || 0),
        sugar: Math.max(0, Number(nutrition.macronutrients?.sugar) || 0),
        sodium: Math.max(0, Number(nutrition.macronutrients?.sodium) || 0)
      },
      micronutrients: this.validateMicronutrients(nutrition.micronutrients || {}),
      allergens: Array.isArray(nutrition.allergens) ? nutrition.allergens : [],
      healthScore: this.validateHealthScore(nutrition.healthScore),
      glycemicIndex: nutrition.glycemicIndex ? Math.max(0, Number(nutrition.glycemicIndex)) : undefined
    }

    // Recalculate calories from macros if they seem incorrect
    const calculatedCalories = this.calculateCaloriesFromMacros(enhanced.macronutrients)
    if (Math.abs(enhanced.totalCalories - calculatedCalories) > enhanced.totalCalories * 0.3) {
      // If difference is more than 30%, use calculated value
      enhanced.totalCalories = calculatedCalories
    }

    return enhanced
  }

  /**
   * Validate micronutrient data
   */
  private validateMicronutrients(micros: any): any {
    return {
      vitaminA: Math.max(0, Number(micros.vitaminA) || 0),
      vitaminC: Math.max(0, Number(micros.vitaminC) || 0),
      vitaminD: Math.max(0, Number(micros.vitaminD) || 0),
      vitaminE: Math.max(0, Number(micros.vitaminE) || 0),
      vitaminK: Math.max(0, Number(micros.vitaminK) || 0),
      thiamine: Math.max(0, Number(micros.thiamine) || 0),
      riboflavin: Math.max(0, Number(micros.riboflavin) || 0),
      niacin: Math.max(0, Number(micros.niacin) || 0),
      vitaminB6: Math.max(0, Number(micros.vitaminB6) || 0),
      folate: Math.max(0, Number(micros.folate) || 0),
      vitaminB12: Math.max(0, Number(micros.vitaminB12) || 0),
      calcium: Math.max(0, Number(micros.calcium) || 0),
      iron: Math.max(0, Number(micros.iron) || 0),
      magnesium: Math.max(0, Number(micros.magnesium) || 0),
      phosphorus: Math.max(0, Number(micros.phosphorus) || 0),
      potassium: Math.max(0, Number(micros.potassium) || 0),
      zinc: Math.max(0, Number(micros.zinc) || 0),
      cholesterol: Math.max(0, Number(micros.cholesterol) || 0)
    }
  }

  /**
   * Validate meal category
   */
  private validateMealCategory(category?: string): MealCategory {
    if (!category) return MealCategory.UNKNOWN

    const normalized = category.toLowerCase()

    switch (normalized) {
      case 'breakfast': return MealCategory.BREAKFAST
      case 'lunch': return MealCategory.LUNCH
      case 'dinner': return MealCategory.DINNER
      case 'snack': return MealCategory.SNACK
      case 'dessert': return MealCategory.DESSERT
      case 'beverage': return MealCategory.BEVERAGE
      default: return MealCategory.UNKNOWN
    }
  }

  /**
   * Generate default portion
   */
  private getDefaultPortion(): any {
    return {
      size: 'medium',
      weightGrams: 300,
      confidence: 0.8
    }
  }

  /**
   * Generate meal description from ingredients
   */
  private generateMealDescription(meal: IdentifiedMeal): string {
    if (meal.ingredients.length === 0) {
      return 'Mixed dish'
    }

    const mainIngredients = meal.ingredients
      .filter(ing => ing.confidence > 0.7)
      .slice(0, 3)
      .map(ing => ing.name)

    if (mainIngredients.length === 1) {
      return `${mainIngredients[0]} dish`
    }

    return mainIngredients.slice(0, -1).join(', ') + ' and ' + mainIngredients.slice(-1)[0]
  }

  /**
   * Calculate calories from macronutrients
   */
  private calculateCaloriesFromMacros(macros: any): number {
    return Math.round(
      macros.protein * 4 +      // 4 calories per gram of protein
      macros.carbohydrates * 4 + // 4 calories per gram of carbs
      macros.fat * 9            // 9 calories per gram of fat
    )
  }

  /**
   * Validate health score
   */
  private validateHealthScore(score?: number): number {
    if (typeof score !== 'number' || isNaN(score)) {
      return 5 // Default middle score
    }
    return Math.min(10, Math.max(1, score))
  }

  /**
   * Calculate overall confidence
   */
  private calculateOverallConfidence(
    meals: IdentifiedMeal[],
    nutrition: NutritionalAnalysis
  ): number {
    if (meals.length === 0) return 0

    // Average meal confidence
    const avgMealConfidence = meals.reduce(
      (sum, meal) => sum + meal.confidence, 0
    ) / meals.length

    // Adjust based on nutritional completeness
    const nutritionCompleteness = this.calculateNutritionCompleteness(nutrition)

    // Weight the scores
    return (avgMealConfidence * 0.7) + (nutritionCompleteness * 0.3)
  }

  /**
   * Calculate nutritional completeness score
   */
  private calculateNutritionCompleteness(nutrition: NutritionalAnalysis): number {
    let score = 0
    const checks = [
      nutrition.totalCalories > 0,
      nutrition.macronutrients.protein > 0,
      nutrition.macronutrients.carbohydrates > 0,
      nutrition.macronutrients.fat > 0,
      nutrition.micronutrients.vitaminC > 0 || nutrition.micronutrients.vitaminA > 0
    ]

    score = checks.filter(Boolean).length / checks.length
    return score
  }

  /**
   * Apply validation rules
   */
  private applyValidationRules(nutrition: NutritionalAnalysis): void {
    // Minimum confidence rule
    if (nutrition.totalCalories > this.validationRules.maxCalories) {
      console.warn(`Calorie count ${nutrition.totalCalories} exceeds maximum ${this.validationRules.maxCalories}`)
    }

    // Minimum macronutrients rule
    if (this.validationRules.requireMinMacros) {
      const hasMinimumMacros =
        nutrition.macronutrients.protein > 0 &&
        nutrition.macronutrients.carbohydrates > 0 &&
        nutrition.macronutrients.fat > 0

      if (!hasMinimumMacros) {
        console.warn('Nutrition data missing minimum macronutrients')
      }
    }

    // Allergen check
    if (this.validationRules.allergenCheck && nutrition.allergens.length > 0) {
      const commonAllergens = ['milk', 'eggs', 'fish', 'shellfish', 'tree nuts', 'peanuts', 'wheat', 'soy']
      const detectedAllergens = nutrition.allergens.filter(allergen =>
        commonAllergens.some(common =>
          allergen.toLowerCase().includes(common.toLowerCase())
        )
      )

      if (detectedAllergens.length > 0) {
        console.log(`Common allergens detected: ${detectedAllergens.join(', ')}`)
      }
    }
  }

  /**
   * Generate unique ID
   */
  private generateId(): string {
    return Math.random().toString(36).substr(2, 9)
  }

  /**
   * Clean and normalize response text
   */
  cleanResponseText(text: string): string {
    return text
      .replace(/```json/gi, '')
      .replace(/```/g, '')
      .replace(/[\u0000-\u001F\u007F-\u009F]/g, '') // Remove control characters
      .trim()
  }

  /**
   * Extract JSON from mixed text response
   */
  extractJSON(text: string): any {
    const cleanText = this.cleanResponseText(text)

    try {
      return JSON.parse(cleanText)
    } catch (error) {
      // Try to find JSON in the text
      const jsonMatch = cleanText.match(/\{[\s\S]*\}/)
      if (jsonMatch) {
        try {
          return JSON.parse(jsonMatch[0])
        } catch (e) {
          throw new Error('Could not extract valid JSON from response')
        }
      }
      throw new Error('No JSON found in response')
    }
  }
}