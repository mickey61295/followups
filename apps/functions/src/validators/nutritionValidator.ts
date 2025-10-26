import {
  StoredMealRecord,
  StoredIdentifiedMeal,
  StoredNutritionalAnalysis,
  StoredMacronutrients,
  StoredMicronutrients,
  NutritionalExportRequest
} from '../models/nutrition'
import {
  LLMAnalysisResponse,
  IdentifiedMeal,
  NutritionalAnalysis
} from '@shared/types/llm'

export interface ValidationRule {
  name: string
  description: string
  severity: 'error' | 'warning' | 'info'
  validate: (data: any) => ValidationResult
}

export interface ValidationResult {
  isValid: boolean
  errors: ValidationError[]
  warnings: ValidationWarning[]
  info: ValidationInfo[]
}

export interface ValidationError {
  field: string
  message: string
  value: any
  expectedType?: string
  constraints?: any
}

export interface ValidationWarning {
  field: string
  message: string
  value: any
  recommendation?: string
}

export interface ValidationInfo {
  field: string
  message: string
  value: any
  metadata?: any
}

export interface ExportValidationOptions {
  maxRecords: number
  maxDateRange: number // in days
  supportedFormats: string[]
  maxFileSize: number // in bytes
}

export class DataValidator {
  private nutritionalRules: ValidationRule[]
  private mealRules: ValidationRule[]
  private exportRules: ValidationRule[]

  constructor() {
    this.nutritionalRules = this.initializeNutritionalRules()
    this.mealRules = this.initializeMealRules()
    this.exportRules = this.initializeExportRules()
  }

  /**
   * Validate complete LLM analysis response
   */
  validateAnalysisResponse(response: LLMAnalysisResponse): ValidationResult {
    const errors: ValidationError[] = []
    const warnings: ValidationWarning[] = []
    const info: ValidationInfo[] = []

    // Basic structure validation
    this.validateBasicStructure(response, errors, warnings, info)

    // Nutritional data validation
    this.validateNutritionalData(response.nutrition, errors, warnings, info)

    // Meal data validation
    response.meals.forEach((meal, index) => {
      this.validateMealData(meal, `meals[${index}]`, errors, warnings, info)
    })

    // Cross-validation between meals and nutrition
    this.validateMealNutritionConsistency(response.meals, response.nutrition, errors, warnings)

    return {
      isValid: errors.length === 0,
      errors,
      warnings,
      info
    }
  }

  /**
   * Validate stored meal record
   */
  validateStoredMealRecord(record: StoredMealRecord): ValidationResult {
    const errors: ValidationError[] = []
    const warnings: ValidationWarning[] = []
    const info: ValidationInfo[] = []

    // Required fields
    this.validateRequiredFields(record, [
      'id', 'userId', 'imageUrl', 'meals', 'nutrition', 'metadata', 'createdAt'
    ], errors)

    // Validate meal data
    record.meals.forEach((meal, index) => {
      this.validateStoredMeal(meal, `meals[${index}]`, errors, warnings, info)
    })

    // Validate nutrition data
    this.validateStoredNutrition(record.nutrition, errors, warnings, info)

    // Validate metadata
    this.validateMetadata(record.metadata, errors, warnings, info)

    return {
      isValid: errors.length === 0,
      errors,
      warnings,
      info
    }
  }

  /**
   * Validate nutritional export request
   */
  validateExportRequest(request: {
    format: string
    dateRange: { startDate: Date; endDate: Date }
    options?: any
    maxRecords?: number
  }, options?: ExportValidationOptions): ValidationResult {
    const errors: ValidationError[] = []
    const warnings: ValidationWarning[] = []
    const info: ValidationInfo[] = []

    const opts = options || {
      maxRecords: 10000,
      maxDateRange: 365,
      supportedFormats: ['csv', 'json', 'pdf', 'excel'],
      maxFileSize: 50 * 1024 * 1024 // 50MB
    }

    // Validate format
    if (!opts.supportedFormats.includes(request.format)) {
      errors.push({
        field: 'format',
        message: `Unsupported format. Supported formats: ${opts.supportedFormats.join(', ')}`,
        value: request.format,
        expectedType: 'string'
      })
    }

    // Validate date range
    const dateRangeDays = Math.ceil(
      (request.dateRange.endDate.getTime() - request.dateRange.startDate.getTime()) / (1000 * 60 * 60 * 24)
    )

    if (dateRangeDays > opts.maxDateRange) {
      warnings.push({
        field: 'dateRange',
        message: `Date range exceeds ${opts.maxDateRange} days. This may result in a large export file.`,
        value: dateRangeDays,
        recommendation: 'Consider reducing the date range or filtering the data.'
      })
    }

    if (request.dateRange.startDate >= request.dateRange.endDate) {
      errors.push({
        field: 'dateRange',
        message: 'Start date must be before end date.',
        value: { start: request.dateRange.startDate, end: request.dateRange.endDate }
      })
    }

    // Validate options
    if (request.options) {
      if (request.options.includeImages && request.format === 'csv') {
        warnings.push({
          field: 'options.includeImages',
          message: 'Images cannot be included in CSV exports.',
          value: request.options.includeImages,
          recommendation: 'Use JSON or Excel format for image inclusion.'
        })
      }

      if (request.options.maxRecords > opts.maxRecords) {
        warnings.push({
          field: 'options.maxRecords',
          message: `Maximum records (${opts.maxRecords}) exceeded. Request will be truncated.`,
          value: request.options.maxRecords,
          recommendation: 'Apply filters to reduce the number of records.'
        })
      }
    }

    return {
      isValid: errors.length === 0,
      errors,
      warnings,
      info
    }
  }

  /**
   * Validate nutritional consistency
   */
  validateNutritionalConsistency(mealRecords: StoredMealRecord[]): ValidationResult {
    const errors: ValidationError[] = []
    const warnings: ValidationWarning[] = []
    const info: ValidationInfo[] = []

    if (mealRecords.length === 0) {
      return {
        isValid: true,
        errors: [],
        warnings: [],
        info: []
      }
    }

    // Check for unusual calorie values
    const calories = mealRecords.map(record => record.nutrition.totalCalories)
    const avgCalories = calories.reduce((a, b) => a + b, 0) / calories.length
    const maxCalories = Math.max(...calories)
    const minCalories = Math.min(...calories)

    if (maxCalories > avgCalories * 3) {
      warnings.push({
        field: 'calories',
        message: `Found unusually high calorie count: ${maxCalories}. Please verify data accuracy.`,
        value: maxCalories,
        recommendation: 'Review meal records with extreme calorie values.'
      })
    }

    if (minCalories < 50 && mealRecords.length > 1) {
      warnings.push({
        field: 'calories',
        message: `Found unusually low calorie count: ${minCalories}. Please verify data accuracy.`,
        value: minCalories,
        recommendation: 'Review meal records with very low calorie values.'
      })
    }

    // Check macro-nutrient balance consistency
    const macroBalanceIssues = mealRecords.filter(record => {
      const { protein, carbohydrates, fat } = record.nutrition.macronutrients
      const total = protein.calories + carbohydrates.calories + fat.calories
      return total === 0 || Math.abs(total - record.nutrition.totalCalories) > record.nutrition.totalCalories * 0.3
    })

    if (macroBalanceIssues.length > mealRecords.length * 0.2) {
      warnings.push({
        field: 'macronutrients',
        message: `${macroBalanceIssues.length} meal records have inconsistent macro-nutrient balance.`,
        value: macroBalanceIssues.length,
        recommendation: 'Review macro-nutrient calculations in affected records.'
      })
    }

    return {
      isValid: errors.length === 0,
      errors,
      warnings,
      info
    }
  }

  // Private validation methods

  private validateBasicStructure(
    response: LLMAnalysisResponse,
    errors: ValidationError[],
    warnings: ValidationWarning[],
    info: ValidationInfo[]
  ): void {
    // Check required top-level fields
    const requiredFields = ['id', 'requestId', 'meals', 'nutrition', 'confidence', 'timestamp', 'provider']
    this.validateRequiredFields(response, requiredFields, errors)

    // Check data types
    if (typeof response.confidence !== 'number' || response.confidence < 0 || response.confidence > 1) {
      errors.push({
        field: 'confidence',
        message: 'Confidence must be a number between 0 and 1.',
        value: response.confidence,
        expectedType: 'number (0-1)'
      })
    }

    if (!Array.isArray(response.meals)) {
      errors.push({
        field: 'meals',
        message: 'Meals must be an array.',
        value: response.meals,
        expectedType: 'array'
      })
    }

    if (response.processingTime && (typeof response.processingTime !== 'number' || response.processingTime < 0)) {
      errors.push({
        field: 'processingTime',
        message: 'Processing time must be a non-negative number.',
        value: response.processingTime,
        expectedType: 'number (>= 0)'
      })
    }
  }

  private validateNutritionalData(
    nutrition: NutritionalAnalysis,
    errors: ValidationError[],
    warnings: ValidationWarning[],
    info: ValidationInfo[]
  ): void {
    // Required fields
    this.validateRequiredFields(nutrition, [
      'totalCalories', 'macronutrients', 'micronutrients', 'allergens', 'healthScore'
    ], errors)

    // Calorie validation
    if (typeof nutrition.totalCalories !== 'number' || nutrition.totalCalories < 0) {
      errors.push({
        field: 'nutrition.totalCalories',
        message: 'Total calories must be a non-negative number.',
        value: nutrition.totalCalories,
        expectedType: 'number (>= 0)'
      })
    }

    // Health score validation
    if (typeof nutrition.healthScore !== 'number' || nutrition.healthScore < 1 || nutrition.healthScore > 10) {
      errors.push({
        field: 'nutrition.healthScore',
        message: 'Health score must be a number between 1 and 10.',
        value: nutrition.healthScore,
        expectedType: 'number (1-10)'
      })
    }

    // Macro-nutrient validation
    this.validateMacronutrients(nutrition.macronutrients, errors, warnings)

    // Micro-nutrient validation
    this.validateMicronutrients(nutrition.micronutrients, errors, warnings)

    // Cross-validation
    const calculatedCalories = this.calculateCaloriesFromMacros(nutrition.macronutrients)
    const calorieDifference = Math.abs(nutrition.totalCalories - calculatedCalories)
    const acceptableDifference = nutrition.totalCalories * 0.3

    if (calorieDifference > acceptableDifference) {
      warnings.push({
        field: 'nutrition',
        message: `Calorie mismatch: Reported ${nutrition.totalCalories}, calculated ${calories.toFixed(0)} from macros.`,
        value: { reported: nutrition.totalCalories, calculated: Math.round(calculatedCalories) },
        recommendation: 'Verify macro-nutrient calculations.'
      })
    }
  }

  private validateMacronutrients(
    macros: any,
    errors: ValidationError[],
    warnings: ValidationWarning[]
  ): void {
    const requiredMacroFields = ['protein', 'carbohydrates', 'fat', 'fiber', 'sugar', 'sodium']
    this.validateRequiredFields(macros, requiredMacroFields, errors)

    // Check for negative values
    requiredMacroFields.forEach(field => {
      if (typeof macros[field] !== 'number' || macros[field] < 0) {
        errors.push({
          field: `macronutrients.${field}`,
          message: `${field} must be a non-negative number.`,
          value: macros[field],
          expectedType: 'number (>= 0)'
        })
      }
    })

    // Check logical relationships
    if (macros.sugar > macros.carbohydrates) {
      warnings.push({
        field: 'macronutrients',
        message: 'Sugar content cannot exceed total carbohydrates.',
        value: { sugar: macros.sugar, carbohydrates: macros.carbohydrates }
      })
    }

    if (macros.fiber > macros.carbohydrates) {
      warnings.push({
        field: 'macronutrients',
        message: 'Fiber content cannot exceed total carbohydrates.',
        value: { fiber: macros.fiber, carbohydrates: macros.carbohydrates }
      })
    }

    // Check sodium levels
    if (macros.sodium > 5000) {
      warnings.push({
        field: 'macronutrients.sodium',
        message: 'Very high sodium content detected.',
        value: macros.sodium,
        recommendation: 'Consider reducing sodium intake.'
      })
    }
  }

  private validateMicronutrients(
    micros: any,
    errors: ValidationError[],
    warnings: ValidationWarning[]
  ): void {
    if (!micros || typeof micros !== 'object') {
      errors.push({
        field: 'micronutrients',
        message: 'Micronutrients must be an object.',
        value: micros,
        expectedType: 'object'
      })
      return
    }

    // Check for negative values
    Object.entries(micros).forEach(([key, value]) => {
      if (typeof value !== 'number' || value < 0) {
        errors.push({
          field: `micronutrients.${key}`,
          message: `${key} must be a non-negative number.`,
          value,
          expectedType: 'number (>= 0)'
        })
      }
    })

    // Check vitamin A levels (can be toxic at high levels)
    if (micros.vitaminA && micros.vitaminA > 10000) {
      warnings.push({
        field: 'micronutrients.vitaminA',
        message: 'Very high vitamin A content detected.',
        value: micros.vitaminA,
        recommendation: 'Excessive vitamin A intake may be harmful.'
      })
    }
  }

  private validateMealData(
    meal: IdentifiedMeal,
    path: string,
    errors: ValidationError[],
    warnings: ValidationWarning[],
    info: ValidationInfo[]
  ): void {
    // Required fields
    const requiredMealFields = ['name', 'ingredients', 'portion', 'confidence', 'category']
    this.validateRequiredFields(meal, requiredMealFields, errors, path)

    // Validate confidence
    if (typeof meal.confidence !== 'number' || meal.confidence < 0 || meal.confidence > 1) {
      errors.push({
        field: `${path}.confidence`,
        message: 'Meal confidence must be a number between 0 and 1.',
        value: meal.confidence,
        expectedType: 'number (0-1)'
      })
    }

    // Validate ingredients
    if (!Array.isArray(meal.ingredients)) {
      errors.push({
        field: `${path}.ingredients`,
        message: 'Ingredients must be an array.',
        value: meal.ingredients,
        expectedType: 'array'
      })
    } else if (meal.ingredients.length === 0) {
      warnings.push({
        field: `${path}.ingredients`,
        message: 'Meal has no ingredients.',
        value: meal.ingredients,
        recommendation: 'Add ingredients for better nutritional analysis.'
      })
    } else {
      meal.ingredients.forEach((ingredient, index) => {
        this.validateIngredient(ingredient, `${path}.ingredients[${index}]`, errors, warnings)
      })
    }

    // Validate portion
    this.validatePortion(meal.portion, `${path}.portion`, errors, warnings)
  }

  private validateIngredient(
    ingredient: any,
    path: string,
    errors: ValidationError[],
    warnings: ValidationWarning[]
  ): void {
    const requiredIngredientFields = ['name', 'quantity', 'unit', 'confidence']
    this.validateRequiredFields(ingredient, requiredIngredientFields, errors, path)

    // Validate confidence
    if (typeof ingredient.confidence !== 'number' || ingredient.confidence < 0 || ingredient.confidence > 1) {
      errors.push({
        field: `${path}.confidence`,
        message: 'Ingredient confidence must be a number between 0 and 1.',
        value: ingredient.confidence,
        expectedType: 'number (0-1)'
      })
    }

    // Validate quantity
    if (typeof ingredient.quantity !== 'number' || ingredient.quantity < 0) {
      errors.push({
        field: `${path}.quantity`,
        message: 'Ingredient quantity must be a non-negative number.',
        value: ingredient.quantity,
        expectedType: 'number (>= 0)'
      })
    }
  }

  private validatePortion(
    portion: any,
    path: string,
    errors: ValidationError[],
    warnings: ValidationWarning[]
  ): void {
    const requiredPortionFields = ['size', 'weightGrams', 'confidence']
    this.validateRequiredFields(portion, requiredPortionFields, errors, path)

    // Validate size
    const validSizes = ['small', 'medium', 'large', 'extra-large']
    if (!validSizes.includes(portion.size)) {
      errors.push({
        field: `${path}.size`,
        message: `Invalid portion size. Must be one of: ${validSizes.join(', ')}`,
        value: portion.size,
        expectedType: 'string'
      })
    }

    // Validate weight
    if (typeof portion.weightGrams !== 'number' || portion.weightGrams < 0) {
      errors.push({
        field: `${path}.weightGrams`,
        message: 'Portion weight must be a non-negative number.',
        value: portion.weightGrams,
        expectedType: 'number (>= 0)'
      })
    }

    // Check for unreasonable portion sizes
    if (portion.weightGrams > 2000) {
      warnings.push({
        field: `${path}.weightGrams`,
        message: 'Very large portion size detected.',
        value: portion.weightGrams,
        recommendation: 'Verify portion size accuracy.'
      })
    }
  }

  private validateMealNutritionConsistency(
    meals: IdentifiedMeal[],
    nutrition: NutritionalAnalysis,
    errors: ValidationError[],
    warnings: ValidationWarning[]
  ): void {
    if (meals.length === 0) {
      errors.push({
        field: 'meals',
        message: 'At least one meal must be identified.',
        value: meals.length,
        expectedType: 'array with at least 1 item'
      })
      return
    }

    // Check if total nutrition seems reasonable for the meals identified
    const totalIngredients = meals.reduce((sum, meal) => sum + meal.ingredients.length, 0)
    const avgCaloriesPerIngredient = nutrition.totalCalories / totalIngredients

    if (avgCaloriesPerIngredient > 500) {
      warnings.push({
        field: 'nutrition',
        message: 'High calorie density detected. Verify portion sizes and ingredients.',
        value: { avgCaloriesPerIngredient, totalIngredients },
        recommendation: 'Review meal identification and portion estimates.'
      })
    }

    if (avgCaloriesPerIngredient < 10 && totalIngredients > 5) {
      warnings.push({
        field: 'nutrition',
        message: 'Very low calorie density detected. Verify ingredient quantities.',
        value: { avgCaloriesPerIngredient, totalIngredients },
        recommendation: 'Review ingredient quantity estimates.'
      })
    }
  }

  private validateStoredMeal(
    meal: StoredIdentifiedMeal,
    path: string,
    errors: ValidationError[],
    warnings: ValidationWarning[],
    info: ValidationInfo[]
  ): void {
    // Base meal validation (same as regular meal)
    this.validateMealData(meal, path, errors, warnings, info)

    // Additional stored meal validations
    if (typeof meal.servings !== 'number' || meal.servings < 1) {
      errors.push({
        field: `${path}.servings`,
        message: 'Servings must be a positive number.',
        value: meal.servings,
        expectedType: 'number (>= 1)'
      })
    }
  }

  private validateStoredNutrition(
    nutrition: StoredNutritionalAnalysis,
    errors: ValidationError[],
    warnings: ValidationWarning[],
    info: ValidationInfo[]
  ): void {
    // Base nutrition validation
    this.validateNutritionalData(nutrition, errors, warnings, info)

    // Additional stored nutrition validations
    if (nutrition.nutritionalDensity && (nutrition.nutritionalDensity < 0 || nutrition.nutritionalDensity > 100)) {
      errors.push({
        field: 'nutrition.nutritionalDensity',
        message: 'Nutritional density must be between 0 and 100.',
        value: nutrition.nutritionalDensity,
        expectedType: 'number (0-100)'
      })
    }

    if (nutrition.waterContent && (nutrition.waterContent < 0 || nutrition.waterContent > 100)) {
      errors.push({
        field: 'nutrition.waterContent',
        message: 'Water content must be between 0 and 100.',
        value: nutrition.waterContent,
        expectedType: 'number (0-100)'
      })
    }
  }

  private validateMetadata(
    metadata: any,
    errors: ValidationError[],
    warnings: ValidationWarning[],
    info: ValidationInfo[]
  ): void {
    const requiredMetadataFields = ['createdAt', 'analyzedAt', 'provider', 'confidence']
    this.validateRequiredFields(metadata, requiredMetadataFields, errors)

    // Validate dates
    const dateFields = ['createdAt', 'analyzedAt']
    dateFields.forEach(field => {
      if (!(metadata[field] instanceof Date) && typeof metadata[field] !== 'string') {
        errors.push({
          field: `metadata.${field}`,
          message: `${field} must be a date.`,
          value: metadata[field],
          expectedType: 'Date'
        })
      }
    })
  }

  private validateRequiredFields(
    obj: any,
    requiredFields: string[],
    errors: ValidationError[],
    prefix: string = ''
  ): void {
    requiredFields.forEach(field => {
      if (!(field in obj) || obj[field] === null || obj[field] === undefined) {
        errors.push({
          field: prefix ? `${prefix}.${field}` : field,
          message: `Required field '${field}' is missing or null.`,
          value: obj[field],
          expectedType: 'non-null value'
        })
      }
    })
  }

  private calculateCaloriesFromMacros(macros: any): number {
    if (!macros || typeof macros !== 'object') return 0

    const protein = macros.protein || 0
    const carbohydrates = macros.carbohydrates || 0
    const fat = macros.fat || 0

    return Math.round((protein * 4) + (carbohydrates * 4) + (fat * 9))
  }

  // Initialize validation rules
  private initializeNutritionalRules(): ValidationRule[] {
    return [
      {
        name: 'calorie_range',
        description: 'Calories must be within reasonable range',
        severity: 'warning',
        validate: (data: any) => {
          const calories = data.totalCalories || 0
          const isValid = calories >= 0 && calories <= 10000
          return {
            isValid,
            errors: isValid ? [] : [{
              field: 'totalCalories',
              message: 'Calories must be between 0 and 10000',
              value: calories
            }],
            warnings: [],
            info: []
          }
        }
      },
      {
        name: 'macro_balance',
        description: 'Macro-nutrients should be balanced',
        severity: 'warning',
        validate: (data: any) => {
          // Implementation would check macro balance
          return {
            isValid: true,
            errors: [],
            warnings: [],
            info: []
          }
        }
      }
    ]
  }

  private initializeMealRules(): ValidationRule[] {
    return [
      {
        name: 'ingredient_count',
        description: 'Meals should have reasonable ingredient count',
        severity: 'info',
        validate: (data: any) => {
          const ingredientCount = data.ingredients?.length || 0
          const isValid = ingredientCount >= 1 && ingredientCount <= 50
          return {
            isValid,
            errors: [],
            warnings: [],
            info: isValid ? [] : [{
              field: 'ingredients',
              message: `Meal has ${ingredientCount} ingredients`,
              value: ingredientCount
            }]
          }
        }
      }
    ]
  }

  private initializeExportRules(): ValidationRule[] {
    return [
      {
        name: 'date_range',
        description: 'Export date range must be reasonable',
        severity: 'warning',
        validate: (data: any) => {
          // Implementation would validate date range
          return {
            isValid: true,
            errors: [],
            warnings: [],
            info: []
          }
        }
      }
    ]
  }
}