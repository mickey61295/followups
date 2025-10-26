import {
  StoredMealRecord,
  StoredIdentifiedMeal,
  StoredNutritionalAnalysis,
  StoredPortionEstimate,
  NutritionalAggregation,
  NutritionalInsight,
  UserFeedback,
  MealCorrection,
  NutritionalExportRequest,
  NutritionalExportResult,
  ExportFilters,
  ImageMetadata
} from '../../models/nutrition'
import {
  LLMAnalysisResponse,
  IdentifiedMeal,
  NutritionalAnalysis
} from '@shared/types/llm'
import { firestore } from '../../config/firebase'
import * as admin from 'firebase-admin'
import { NutritionalCalculator } from '../../utils/nutritionalCalculations'
import { DataValidator } from '../../validators/nutritionValidator'

export interface NutritionServiceConfig {
  aggregationEnabled: boolean
  realTimeAggregation: boolean
  dataRetentionDays: number
  maxExportRecords: number
  enableAdvancedFeatures: boolean
}

export class NutritionService {
  private calculator: NutritionalCalculator
  private validator: DataValidator
  private config: NutritionServiceConfig

  constructor(config: NutritionServiceConfig) {
    this.config = config
    this.calculator = new NutritionalCalculator()
    this.validator = new DataValidator()
  }

  /**
   * Store AI analysis result as a meal record
   */
  async storeMealAnalysis(
    userId: string,
    imageUrl: string,
    imageMetadata: ImageMetadata,
    analysisResponse: LLMAnalysisResponse
  ): Promise<StoredMealRecord> {
    try {
      this.validator.validateAnalysisResponse(analysisResponse)

      // Convert to stored format
      const mealRecord = this.convertToStoredMealRecord(
        userId,
        imageUrl,
        imageMetadata,
        analysisResponse
      )

      // Store in Firestore
      await this.saveMealRecord(mealRecord)

      // Trigger aggregation if enabled
      if (this.config.aggregationEnabled) {
        await this.triggerAggregation(userId, mealRecord)
      }

      return mealRecord
    } catch (error) {
      console.error('Failed to store meal analysis:', error)
      throw new Error(`Storage failed: ${error instanceof Error ? error.message : 'Unknown error'}`)
    }
  }

  /**
   * Get user's meal history with optional filtering
   */
  async getUserMealHistory(
    userId: string,
    options: {
      limit?: number
      offset?: number
      startDate?: Date
      endDate?: Date
      mealTypes?: string[]
      tags?: string[]
      minHealthScore?: number
      hasCorrections?: boolean
      sortBy?: 'date' | 'healthScore' | 'calories'
      sortOrder?: 'asc' | 'desc'
    } = {}
  ): Promise<StoredMealRecord[]> {
    try {
      let query = firestore()
        .collection('meal_records')
        .where('userId', '==', userId)

      // Apply date range filter
      if (options.startDate) {
        query = query.where('createdAt', '>=', options.startDate)
      }
      if (options.endDate) {
        query = query.where('createdAt', '<=', options.endDate)
      }

      // Apply other filters
      if (options.mealTypes && options.mealTypes.length > 0) {
        query = query.where('meals', 'array-contains-any',
          options.mealTypes.map(type => ({ category: type }))
        )
      }

      if (options.minHealthScore) {
        query = query.where('nutrition.healthScore', '>=', options.minHealthScore)
      }

      if (options.hasCorrections !== undefined) {
        if (options.hasCorrections) {
          query = query.where('userFeedback', '!=', null)
        } else {
          query = query.where('userFeedback', '==', null)
        }
      }

      // Apply sorting
      const sortBy = options.sortBy || 'date'
      const sortOrder = options.sortOrder || 'desc'
      query = query.orderBy(
        sortBy === 'date' ? 'createdAt' :
        sortBy === 'healthScore' ? 'nutrition.healthScore' :
        'nutrition.totalCalories',
        sortOrder
      )

      // Apply pagination
      if (options.limit) {
        query = query.limit(options.limit)
      }
      if (options.offset) {
        query = query.offset(options.offset)
      }

      const snapshot = await query.get()
      return snapshot.docs.map(doc => doc.data() as StoredMealRecord)
    } catch (error) {
      throw new Error(`Failed to get meal history: ${error}`)
    }
  }

  /**
   * Get a specific meal record
   */
  async getMealRecord(mealId: string, userId: string): Promise<StoredMealRecord | null> {
    try {
      const doc = await firestore()
        .collection('meal_records')
        .doc(mealId)
        .get()

      if (!doc.exists) {
        return null
      }

      const mealRecord = doc.data() as StoredMealRecord

      // Verify user ownership
      if (mealRecord.userId !== userId) {
        throw new Error('Access denied: Meal record does not belong to user')
      }

      return mealRecord
    } catch (error) {
      throw new Error(`Failed to get meal record: ${error}`)
    }
  }

  /**
   * Update meal record with user feedback
   */
  async updateUserFeedback(
    mealId: string,
    userId: string,
    feedback: Omit<UserFeedback, 'submittedAt' | 'reviewed' | 'reviewedAt' | 'reviewerNotes'>
  ): Promise<void> {
    try {
      // Get existing meal record
      const mealRecord = await this.getMealRecord(mealId, userId)
      if (!mealRecord) {
        throw new Error('Meal record not found')
      }

      // Prepare feedback
      const userFeedback: UserFeedback = {
        ...feedback,
        submittedAt: new Date(),
        reviewed: false
      }

      // Update meal record
      await firestore()
        .collection('meal_records')
        .doc(mealId)
        .update({
          userFeedback,
          updatedAt: new Date()
        })

      // Apply corrections if any
      if (feedback.corrections && feedback.corrections.length > 0) {
        await this.applyMealCorrections(mealId, feedback.corrections)
      }

    } catch (error) {
      throw new Error(`Failed to update user feedback: ${error}`)
    }
  }

  /**
   * Get nutritional aggregations for a user
   */
  async getNutritionalAggregations(
    userId: string,
    period: 'daily' | 'weekly' | 'monthly',
    startDate: Date,
    endDate: Date
  ): Promise<NutritionalAggregation[]> {
    try {
      const snapshot = await firestore()
        .collection('nutritional_aggregations')
        .where('userId', '==', userId)
        .where('period', '==', period)
        .where('startDate', '>=', startDate)
        .where('endDate', '<=', endDate)
        .orderBy('startDate')
        .get()

      return snapshot.docs.map(doc => doc.data() as NutritionalAggregation)
    } catch (error) {
      throw new Error(`Failed to get nutritional aggregations: ${error}`)
    }
  }

  /**
   * Generate nutritional insights for a user
   */
  async generateNutritionalInsights(userId: string): Promise<NutritionalInsight[]> {
    try {
      // Get recent meal history (last 30 days)
      const thirtyDaysAgo = new Date()
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30)

      const mealHistory = await this.getUserMealHistory(userId, {
        startDate: thirtyDaysAgo,
        limit: 100
      })

      // Generate insights based on meal history
      const insights: NutritionalInsight[] = []

      // Calorie trend insight
      const calorieInsight = this.generateCalorieTrendInsight(mealHistory)
      if (calorieInsight) insights.push(calorieInsight)

      // Nutritional deficiency insight
      const deficiencyInsight = this.generateDeficiencyInsight(mealHistory)
      if (deficiencyInsight) insights.push(deficiencyInsight)

      // Variety insight
      const varietyInsight = this.generateVarietyInsight(mealHistory)
      if (varietyInsight) insights.push(varietyInsight)

      // Health score improvement insight
      const healthInsight = this.generateHealthScoreInsight(mealHistory)
      if (healthInsight) insights.push(healthInsight)

      // Store insights
      for (const insight of insights) {
        await this.storeInsight(userId, insight)
      }

      return insights
    } catch (error) {
      throw new Error(`Failed to generate nutritional insights: ${error}`)
    }
  }

  /**
   * Create nutritional data export request
   */
  async createExportRequest(
    userId: string,
    format: 'csv' | 'json' | 'pdf' | 'excel',
    dateRange: { startDate: Date; endDate: Date },
    options: {
      includeImages?: boolean
      includeDetails?: boolean
      includeAggregations?: boolean
      includeInsights?: boolean
      filters?: ExportFilters
    } = {}
  ): Promise<NutritionalExportRequest> {
    try {
      // Validate request parameters
      this.validator.validateExportRequest({
        format,
        dateRange,
        options,
        maxRecords: this.config.maxExportRecords
      })

      // Create export request
      const exportRequest: NutritionalExportRequest = {
        id: `export_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        userId,
        format,
        dateRange,
        includeImages: options.includeImages || false,
        includeDetails: options.includeDetails !== false,
        includeAggregations: options.includeAggregations || false,
        includeInsights: options.includeInsights || false,
        filters: options.filters || {},
        status: 'pending',
        createdAt: new Date()
      }

      // Store request
      await firestore()
        .collection('nutritional_exports')
        .doc(exportRequest.id)
        .set(exportRequest)

      // Trigger export processing (could be a cloud function)
      if (this.config.realTimeAggregation) {
        await this.processExportRequest(exportRequest)
      }

      return exportRequest
    } catch (error) {
      throw new Error(`Failed to create export request: ${error}`)
    }
  }

  /**
   * Get export request status
   */
  async getExportStatus(exportId: string, userId: string): Promise<NutritionalExportRequest | null> {
    try {
      const doc = await firestore()
        .collection('nutritional_exports')
        .doc(exportId)
        .get()

      if (!doc.exists) {
        return null
      }

      const exportRequest = doc.data() as NutritionalExportRequest

      // Verify user ownership
      if (exportRequest.userId !== userId) {
        throw new Error('Access denied: Export request does not belong to user')
      }

      return exportRequest
    } catch (error) {
      throw new Error(`Failed to get export status: ${error}`)
    }
  }

  /**
   * Delete meal record and related data
   */
  async deleteMealRecord(mealId: string, userId: string): Promise<void> {
    try {
      // Get meal record to verify ownership
      const mealRecord = await this.getMealRecord(mealId, userId)
      if (!mealRecord) {
        throw new Error('Meal record not found')
      }

      // Delete meal record
      await firestore()
        .collection('meal_records')
        .doc(mealId)
        .delete()

      // Update aggregations (could be a background task)
      if (this.config.aggregationEnabled) {
        await this.updateAggregationsAfterDeletion(userId, mealRecord)
      }

    } catch (error) {
      throw new Error(`Failed to delete meal record: ${error}`)
    }
  }

  /**
   * Search meal records by content
   */
  async searchMealRecords(
    userId: string,
    query: string,
    options: {
      limit?: number
      filters?: {
        mealTypes?: string[]
        dateRange?: { startDate: Date; endDate: Date }
        healthScoreRange?: { min: number; max: number }
      }
    } = {}
  ): Promise<StoredMealRecord[]> {
    try {
      // This would ideally use Firestore's full-text search capability
      // For now, implement a basic search using meal names and ingredients

      let filteredMeals = await this.getUserMealHistory(userId, {
        limit: options.limit || 50,
        ...options.filters
      })

      // Filter by search query
      const searchTerm = query.toLowerCase()
      filteredMeals = filteredMeals.filter(meal => {
        // Search in meal names
        const mealNamesMatch = meal.meals.some(meal =>
          meal.name.toLowerCase().includes(searchTerm)
        )

        // Search in ingredients
        const ingredientsMatch = meal.meals.some(meal =>
          meal.ingredients.some(ingredient =>
            ingredient.name.toLowerCase().includes(searchTerm)
          )
        )

        // Search in tags
        const tagsMatch = meal.tags.some(tag =>
          tag.toLowerCase().includes(searchTerm)
        )

        return mealNamesMatch || ingredientsMatch || tagsMatch
      })

      return filteredMeals
    } catch (error) {
      throw new Error(`Failed to search meal records: ${error}`)
    }
  }

  // Private helper methods

  private convertToStoredMealRecord(
    userId: string,
    imageUrl: string,
    imageMetadata: ImageMetadata,
    analysisResponse: LLMAnalysisResponse
  ): StoredMealRecord {
    return {
      id: this.generateMealId(),
      userId,
      imageUrl,
      imageMetadata,
      analysisId: analysisResponse.id,
      meals: analysisResponse.meals.map(meal => this.convertMeal(meal)),
      nutrition: this.convertNutrition(analysisResponse.nutrition),
      metadata: {
        createdAt: new Date(),
        analyzedAt: analysisResponse.timestamp,
        processingTime: analysisResponse.processingTime,
        provider: analysisResponse.provider,
        model: 'default', // Would be determined from the service
        confidence: analysisResponse.confidence,
        cost: analysisResponse.cost,
        apiVersion: '1.0',
        promptVersion: '1.0',
        analysisVersion: '1.0',
        dataQualityScore: this.calculateDataQualityScore(analysisResponse),
        validationChecks: []
      },
      aggregated: false,
      tags: [],
      visibility: 'private',
      createdAt: new Date(),
      updatedAt: new Date()
    }
  }

  private convertMeal(meal: IdentifiedMeal): StoredIdentifiedMeal {
    return {
      id: this.generateId(),
      name: meal.name,
      ingredients: meal.ingredients.map(ing => ({
        id: this.generateId(),
        name: ing.name,
        quantity: ing.quantity,
        unit: ing.unit,
        confidence: ing.confidence,
        nutrition: ing.nutrition
      })),
      portion: {
        size: this.normalizePortionSize(meal.portion?.size),
        weightGrams: meal.portion?.weightGrams ?? 0,
        volumeML: meal.portion?.volumeML,
        servings: 1,
        confidence: meal.portion?.confidence ?? meal.confidence,
        visualReference: undefined
      },
      confidence: meal.confidence,
      category: meal.category,
      description: meal.description,
      alternatives: meal.alternatives,
      servings: 1,
      userCorrections: []
    }
  }

  private normalizePortionSize(size?: string): StoredPortionEstimate['size'] {
    const allowed: StoredPortionEstimate['size'][] = ['small', 'medium', 'large', 'extra-large']
    if (!size) {
      return 'medium'
    }
    const normalized = size.toLowerCase()
    return (allowed.find(option => option === normalized) ?? 'medium') as StoredPortionEstimate['size']
  }

  private convertNutrition(nutrition: NutritionalAnalysis): StoredNutritionalAnalysis {
    const detailedMacros = this.calculator.calculateDetailedMacronutrients(nutrition)
    const detailedMicros = this.calculator.calculateDetailedMicronutrients(nutrition)

    return {
      ...nutrition,
      macronutrients: detailedMacros,
      micronutrients: detailedMicros,
      nutritionalDensity: this.calculator.calculateNutritionalDensity(nutrition),
      waterContent: this.calculator.estimateWaterContent(nutrition),
      fiberRatio: this.calculator.calculateFiberRatio(nutrition),
      proteinQuality: this.calculator.calculateProteinQuality(nutrition),
      carbohydrateProfile: this.calculator.calculateCarbohydrateProfile(nutrition),
      fatProfile: this.calculator.calculateFatProfile(nutrition),
      vitaminCompleteness: this.calculator.calculateVitaminCompleteness(nutrition),
      mineralCompleteness: this.calculator.calculateMineralCompleteness(nutrition)
    }
  }

  private async saveMealRecord(mealRecord: StoredMealRecord): Promise<void> {
    await firestore()
      .collection('meal_records')
      .doc(mealRecord.id)
      .set(mealRecord)
  }

  private async triggerAggregation(userId: string, mealRecord: StoredMealRecord): Promise<void> {
    // This would trigger a background function or process
    // For now, just mark as aggregation pending
    await firestore()
      .collection('aggregation_queue')
      .add({
        userId,
        mealId: mealRecord.id,
        createdAt: new Date(),
        priority: 'normal'
      })
  }

  private async applyMealCorrections(mealId: string, corrections: MealCorrection[]): Promise<void> {
    // This would apply corrections to the meal record
    // Implementation depends on correction types and business rules
    for (const correction of corrections) {
      correction.applied = true
      correction.appliedAt = new Date()
    }
  }

  private async storeInsight(userId: string, insight: NutritionalInsight): Promise<void> {
    await firestore()
      .collection('nutritional_insights')
      .doc(insight.id)
      .set({
        ...insight,
        userId
      })
  }

  private calculateDataQualityScore(analysisResponse: LLMAnalysisResponse): number {
    // Calculate based on confidence, completeness, consistency, etc.
    let score = analysisResponse.confidence * 0.4

    // Check data completeness
    const hasMeals = analysisResponse.meals.length > 0
    const hasNutrition = analysisResponse.nutrition.totalCalories > 0
    const completenessScore = (hasMeals ? 0.5 : 0) + (hasNutrition ? 0.5 : 0)
    score += completenessScore * 0.3

    // Check consistency
    const consistencyScore = this.calculateConsistencyScore(analysisResponse)
    score += consistencyScore * 0.3

    return Math.min(1, score)
  }

  private calculateConsistencyScore(analysisResponse: LLMAnalysisResponse): number {
    // Check for consistency between meals and nutrition
    const totalMealCalories = analysisResponse.meals.reduce(
      (sum, meal) => sum + this.estimateMealCalories(meal), 0
    )

    const reportedCalories = analysisResponse.nutrition.totalCalories
    const difference = Math.abs(totalMealCalories - reportedCalories)
    const maxAcceptableDifference = reportedCalories * 0.3

    return Math.max(0, 1 - (difference / maxAcceptableDifference))
  }

  private estimateMealCalories(meal: IdentifiedMeal): number {
    // Rough calorie estimation based on ingredients
    return meal.ingredients.reduce((sum, ing) => {
      // Simple estimation: average calories per gram for different ingredient types
      const avgCaloriesPerGram = 2.5
      return sum + (ing.quantity * avgCaloriesPerGram)
    }, 0)
  }

  // Insight generation methods (simplified implementations)
  private generateCalorieTrendInsight(mealHistory: StoredMealRecord[]): NutritionalInsight | null {
    if (mealHistory.length < 7) return null

    const recentCalories = mealHistory.slice(0, 7).map(m => m.nutrition.totalCalories)
    const olderCalories = mealHistory.slice(7, 14).map(m => m.nutrition.totalCalories)

    const recentAvg = recentCalories.reduce((a, b) => a + b, 0) / recentCalories.length
    const olderAvg = olderCalories.length > 0
      ? olderCalories.reduce((a, b) => a + b, 0) / olderCalories.length
      : recentAvg

    const change = ((recentAvg - olderAvg) / olderAvg) * 100

    if (Math.abs(change) > 15) {
      return {
        id: this.generateId(),
        type: change > 0 ? 'warning' : 'recommendation',
        title: `${change > 0 ? 'Increasing' : 'Decreasing'} Calorie Intake`,
        description: `Your calorie intake has ${change > 0 ? 'increased' : 'decreased'} by ${Math.abs(change).toFixed(1)}% compared to last week.`,
        data: { change, recentAvg, olderAvg },
        actionable: true,
        priority: 'medium',
        category: 'nutrition',
        createdAt: new Date(),
        acknowledged: false
      }
    }

    return null
  }

  private generateDeficiencyInsight(mealHistory: StoredMealRecord[]): NutritionalInsight | null {
    // Simple deficiency detection based on vitamin and mineral averages
    if (mealHistory.length < 14) return null

  const avgFiber = mealHistory.reduce((sum, m) => sum + m.nutrition.macronutrients.fiber.grams, 0) / mealHistory.length
  const avgProtein = mealHistory.reduce((sum, m) => sum + m.nutrition.macronutrients.protein.grams, 0) / mealHistory.length

    const deficiencies = []
    if (avgFiber < 25) deficiencies.push('fiber')
    if (avgProtein < 50) deficiencies.push('protein')

    if (deficiencies.length > 0) {
      return {
        id: this.generateId(),
        type: 'warning',
        title: 'Potential Nutritional Deficiencies',
        description: `Your recent meals may be low in: ${deficiencies.join(', ')}. Consider incorporating more ${deficiencies.join(' and ')}-rich foods.`,
        data: { deficiencies, avgFiber, avgProtein },
        actionable: true,
        priority: 'high',
        category: 'health',
        createdAt: new Date(),
        acknowledged: false
      }
    }

    return null
  }

  private generateVarietyInsight(mealHistory: StoredMealRecord[]): NutritionalInsight | null {
    if (mealHistory.length < 10) return null

    const uniqueIngredients = new Set()
    const uniqueMealTypes = new Set()

    mealHistory.forEach(meal => {
      meal.meals.forEach(m => {
        uniqueMealTypes.add(m.category)
        m.ingredients.forEach(ing => {
          uniqueIngredients.add(ing.name.toLowerCase())
        })
      })
    })

    const varietyScore = (uniqueIngredients.size + uniqueMealTypes.size) / (mealHistory.length * 2)

    if (varietyScore < 0.3) {
      return {
        id: this.generateId(),
        type: 'recommendation',
        title: 'Increase Meal Variety',
        description: `Consider adding more variety to your diet. You've had ${uniqueIngredients.size} unique ingredients and ${uniqueMealTypes.size} different meal types in your recent meals.`,
        data: { uniqueIngredients: uniqueIngredients.size, uniqueMealTypes: uniqueMealTypes.size, varietyScore },
        actionable: true,
        priority: 'medium',
        category: 'lifestyle',
        createdAt: new Date(),
        acknowledged: false
      }
    }

    return null
  }

  private generateHealthScoreInsight(mealHistory: StoredMealRecord[]): NutritionalInsight | null {
    if (mealHistory.length < 5) return null

    const avgHealthScore = mealHistory.reduce((sum, m) => sum + m.nutrition.healthScore, 0) / mealHistory.length

    if (avgHealthScore >= 8) {
      return {
        id: this.generateId(),
        type: 'recommendation',
        title: 'Excellent Nutritional Choices',
        description: `Your recent meals have an average health score of ${avgHealthScore.toFixed(1)}/10. Keep up the great work!`,
        data: { avgHealthScore, mealCount: mealHistory.length },
        actionable: false,
        priority: 'low',
        category: 'health',
        createdAt: new Date(),
        acknowledged: false
      }
    }

    return null
  }

  private async processExportRequest(exportRequest: NutritionalExportRequest): Promise<void> {
    // This would trigger the actual export processing
    // Implementation would depend on the export service
    console.log(`Processing export request: ${exportRequest.id}`)
  }

  private async updateAggregationsAfterDeletion(userId: string, deletedMeal: StoredMealRecord): Promise<void> {
    // This would update aggregations after a meal deletion
    // Could be handled by a background process
    console.log(`Updating aggregations after deletion: ${deletedMeal.id}`)
  }

  private generateMealId(): string {
    return `meal_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
  }

  private generateId(): string {
    return Math.random().toString(36).substr(2, 9)
  }
}