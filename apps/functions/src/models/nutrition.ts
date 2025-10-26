import {
  IdentifiedMeal,
  NutritionalAnalysis,
  MealCategory,
  NutritionalInfo
} from '@shared/types/llm'

export interface StoredMealRecord {
  id: string
  userId: string
  imageUrl: string
  imageMetadata: ImageMetadata
  analysisId: string
  meals: StoredIdentifiedMeal[]
  nutrition: StoredNutritionalAnalysis
  metadata: MealMetadata
  userFeedback?: UserFeedback
  aggregated: boolean
  tags: string[]
  visibility: 'private' | 'shared' | 'public'
  createdAt: Date
  updatedAt: Date
}

export interface ImageMetadata {
  filename: string
  size: number
  format: string
  dimensions?: {
    width: number
    height: number
  }
  uploadedAt: Date
  thumbnailUrl?: string
  dominantColors?: string[]
  isFoodImage?: boolean
  foodConfidence?: number
}

export interface StoredIdentifiedMeal {
  id: string
  name: string
  ingredients: StoredIngredient[]
  portion: StoredPortionEstimate
  confidence: number
  category: MealCategory
  description?: string
  alternatives?: string[]
  cookingMethod?: string
  cuisine?: string
  servings: number
  userCorrections?: MealCorrection[]
}

export interface StoredIngredient {
  id: string
  name: string
  quantity: number
  unit: string
  confidence: number
  nutrition?: NutritionalInfo
  category?: string
  organic?: boolean
  processed?: boolean
  userCorrections?: IngredientCorrection[]
}

export interface StoredPortionEstimate {
  size: 'small' | 'medium' | 'large' | 'extra-large'
  weightGrams: number
  volumeML?: number
  servings: number
  confidence: number
  visualReference?: string
}

export interface StoredNutritionalAnalysis {
  totalCalories: number
  macronutrients: StoredMacronutrients
  micronutrients: StoredMicronutrients
  allergens: string[]
  healthScore: number
  glycemicIndex?: number
  nutritionalDensity: number
  waterContent: number
  fiberRatio: number
  proteinQuality?: ProteinQualityMetrics
  carbohydrateProfile?: CarbohydrateProfile
  fatProfile?: FatProfile
  vitaminCompleteness: VitaminCompleteness
  mineralCompleteness: MineralCompleteness
}

export interface StoredMacronutrients {
  protein: MacronutrientDetail
  carbohydrates: MacronutrientDetail
  fat: MacronutrientDetail
  fiber: MacronutrientDetail
  sugar: MacronutrientDetail
  sodium: number // mg
  cholesterol: number // mg
  transFat?: number
  omega3?: number
  omega6?: number
}

export interface MacronutrientDetail {
  grams: number
  calories: number
  percentageOfTotal: number
  recommendedPercentage?: number
  status: 'deficient' | 'adequate' | 'excessive' | 'optimal'
}

export interface StoredMicronutrients {
  vitamins: VitaminProfile
  minerals: MineralProfile
  antioxidants: AntioxidantProfile
  phytonutrients: PhytonutrientProfile
}

export interface VitaminProfile {
  vitaminA: MicronutrientDetail // IU
  vitaminC: MicronutrientDetail // mg
  vitaminD: MicronutrientDetail // IU
  vitaminE: MicronutrientDetail // mg
  vitaminK: MicronutrientDetail // mcg
  thiamine: MicronutrientDetail // mg
  riboflavin: MicronutrientDetail // mg
  niacin: MicronutrientDetail // mg
  vitaminB6: MicronutrientDetail // mg
  folate: MicronutrientDetail // mcg
  vitaminB12: MicronutrientDetail // mcg
  biotin: MicronutrientDetail // mcg
  pantothenicAcid: MicronutrientDetail // mg
}

export interface MineralProfile {
  calcium: MicronutrientDetail // mg
  iron: MicronutrientDetail // mg
  magnesium: MicronutrientDetail // mg
  phosphorus: MicronutrientDetail // mg
  potassium: MicronutrientDetail // mg
  sodium: MicronutrientDetail // mg
  zinc: MicronutrientDetail // mg
  copper: MicronutrientDetail // mg
  manganese: MicronutrientDetail // mg
  selenium: MicronutrientDetail // mcg
  iodine: MicronutrientDetail // mcg
  chromium: MicronutrientDetail // mcg
  molybdenum: MicronutrientDetail // mcg
}

export interface AntioxidantProfile {
  flavonoids: MicronutrientDetail // mg
  carotenoids: MicronutrientDetail // mcg
  vitaminCAsAntioxidant: MicronutrientDetail // mg
  vitaminEAsAntioxidant: MicronutrientDetail // mg
  seleniumAsAntioxidant: MicronutrientDetail // mcg
  polyphenols: MicronutrientDetail // mg
  anthocyanins: MicronutrientDetail // mg
}

export interface PhytonutrientProfile {
  betaCarotene: MicronutrientDetail // mcg
  lutein: MicronutrientDetail // mcg
  lycopene: MicronutrientDetail // mcg
  resveratrol: MicronutrientDetail // mg
  quercetin: MicronutrientDetail // mg
  catechins: MicronutrientDetail // mg
  chlorophyll: MicronutrientDetail // mg
}

export interface MicronutrientDetail {
  amount: number
  unit: string
  dailyValue: number
  percentageOfDailyValue: number
  status: 'deficient' | 'adequate' | 'excessive' | 'optimal'
  bioavailability: number
}

export interface ProteinQualityMetrics {
  biologicalValue: number
  pdcaas: number // Protein Digestibility Corrected Amino Acid Score
  digestibleIndispensableAminoAcidScore: number
  completeProtein: boolean
  limitingAminoAcid?: string
  aminoAcidProfile: {
    leucine: number
    isoleucine: number
    valine: number
    lysine: number
    methionine: number
    threonine: number
    tryptophan: number
    phenylalanine: number
    histidine: number
  }
}

export interface CarbohydrateProfile {
  total: number
  complex: number
  simple: number
  fiber: number
  starch: number
  glycemicIndex: number
  glycemicLoad: number
  resistantStarch?: number
  prebioticFiber?: number
}

export interface FatProfile {
  total: number
  saturated: number
  monounsaturated: number
  polyunsaturated: number
  trans: number
  cholesterol: number
  omega3to6Ratio: number
  essentialFattyAcids: {
    omega3: number
    omega6: number
    ratioStatus: 'optimal' | 'high_omega6' | 'deficient'
  }
}

export interface VitaminCompleteness {
  score: number
  completeVitamins: string[]
  deficientVitamins: string[]
  optimalVitamins: string[]
  excessVitamins: string[]
}

export interface MineralCompleteness {
  score: number
  completeMinerals: string[]
  deficientMinerals: string[]
  optimalMinerals: string[]
  excessMinerals: string[]
}

export interface MealMetadata {
  createdAt: Date
  analyzedAt: Date
  processingTime: number
  provider: string
  model: string
  confidence: number
  cost: number
  apiVersion: string
  promptVersion: string
  analysisVersion: string
  dataQualityScore: number
  validationChecks: ValidationCheck[]
}

export interface ValidationCheck {
  type: 'structural' | 'nutritional' | 'logical'
  passed: boolean
  message: string
  severity: 'info' | 'warning' | 'error'
  timestamp: Date
}

export interface UserFeedback {
  rating: number // 1-5 stars
  corrections: MealCorrection[]
  notes: string
  helpful: boolean
  accurate: boolean
  complete: boolean
  submittedAt: Date
  reviewed: boolean
  reviewedAt?: Date
  reviewerNotes?: string
}

export interface MealCorrection {
  type: 'ingredient' | 'portion' | 'meal_name' | 'category'
  originalValue: any
  correctedValue: any
  reason: string
  confidence: number
  applied: boolean
  appliedAt?: Date
}

export interface IngredientCorrection {
  ingredientId: string
  originalValue: any
  correctedValue: any
  type: 'quantity' | 'name' | 'unit' | 'addition' | 'removal'
  reason: string
  confidence: number
  applied: boolean
  appliedAt?: Date
}

// Aggregation Models
export interface NutritionalAggregation {
  id: string
  userId: string
  period: 'daily' | 'weekly' | 'monthly' | 'yearly'
  startDate: Date
  endDate: Date
  totalMeals: number
  totalCalories: number
  averageCaloriesPerMeal: number
  macronutrients: AggregatedMacronutrients
  micronutrients: AggregatedMicronutrients
  healthMetrics: AggregatedHealthMetrics
  trends: NutritionalTrends
  goalProgress: GoalProgress[]
  insights: NutritionalInsight[]
  generatedAt: Date
}

export interface AggregatedMacronutrients {
  protein: {
    total: number
    average: number
    percentage: number
    status: 'deficient' | 'adequate' | 'optimal' | 'excessive'
  }
  carbohydrates: {
    total: number
    average: number
    percentage: number
    status: 'deficient' | 'adequate' | 'optimal' | 'excessive'
  }
  fat: {
    total: number
    average: number
    percentage: number
    status: 'deficient' | 'adequate' | 'optimal' | 'excessive'
  }
  fiber: {
    total: number
    average: number
    status: 'deficient' | 'adequate' | 'optimal' | 'excessive'
  }
  sugar: {
    total: number
    average: number
    status: 'low' | 'moderate' | 'high'
  }
  sodium: {
    total: number
    average: number
    status: 'low' | 'moderate' | 'high'
  }
}

export interface AggregatedMicronutrients {
  vitamins: {
    [key: string]: {
      total: number
      average: number
      dailyValueMet: number
      status: 'deficient' | 'adequate' | 'optimal' | 'excessive'
    }
  }
  minerals: {
    [key: string]: {
      total: number
      average: number
      dailyValueMet: number
      status: 'deficient' | 'adequate' | 'optimal' | 'excessive'
    }
  }
}

export interface AggregatedHealthMetrics {
  averageHealthScore: number
  nutritionalDensity: number
  variety: VarietyMetrics
  balance: BalanceMetrics
  deficiencies: NutritionalDeficiency[]
  excesses: NutritionalExcess[]
}

export interface VarietyMetrics {
  uniqueIngredients: number
  uniqueMealTypes: number
  cuisineVariety: number
  colorVariety: number
  macronutrientVariety: number
  micronutrientVariety: number
  overallScore: number
}

export interface BalanceMetrics {
  macronutrientBalance: number
  calorieConsistency: number
  mealTiming: number
  portionConsistency: number
  overallScore: number
}

export interface NutritionalDeficiency {
  nutrient: string
  severity: 'mild' | 'moderate' | 'severe'
  consecutiveDays: number
  impact: string
  recommendations: string[]
}

export interface NutritionalExcess {
  nutrient: string
  severity: 'mild' | 'moderate' | 'severe'
  frequency: number
  healthRisks: string[]
  recommendations: string[]
}

export interface NutritionalTrends {
  calories: TrendAnalysis
  macronutrients: {
    [key: string]: TrendAnalysis
  }
  micronutrients: {
    [key: string]: TrendAnalysis
  }
  healthScore: TrendAnalysis
  mealFrequency: TrendAnalysis
}

export interface TrendAnalysis {
  direction: 'increasing' | 'decreasing' | 'stable'
  magnitude: number
  significance: number
  timeframe: string
  prediction?: number
}

export interface GoalProgress {
  goalId: string
  goalType: 'weight_loss' | 'muscle_gain' | 'maintenance' | 'health_improvement'
  target: number
  current: number
  progress: number
  status: 'on_track' | 'behind' | 'ahead' | 'completed'
  timeframe: string
  milestones: Milestone[]
}

export interface Milestone {
  value: number
  achieved: boolean
  achievedAt?: Date
  targetDate: Date
}

export interface NutritionalInsight {
  id: string
  type: 'positive' | 'warning' | 'recommendation' | 'achievement'
  title: string
  description: string
  data: any
  actionable: boolean
  priority: 'low' | 'medium' | 'high'
  category: 'nutrition' | 'health' | 'goals' | 'lifestyle'
  createdAt: Date
  acknowledged: boolean
  acknowledgedAt?: Date
}

// Export Models
export interface NutritionalExportRequest {
  id: string
  userId: string
  format: 'csv' | 'json' | 'pdf' | 'excel'
  dateRange: {
    startDate: Date
    endDate: Date
  }
  includeImages: boolean
  includeDetails: boolean
  includeAggregations: boolean
  includeInsights: boolean
  filters: ExportFilters
  customFields?: string[]
  status: 'pending' | 'processing' | 'completed' | 'failed'
  createdAt: Date
  completedAt?: Date
  downloadUrl?: string
  expiresAt?: Date
}

export interface ExportFilters {
  mealTypes?: MealCategory[]
  healthScoreRange?: {
    min: number
    max: number
  }
  calorieRange?: {
    min: number
    max: number
  }
  tags?: string[]
  hasCorrections?: boolean
  minimumConfidence?: number
}

export interface NutritionalExportResult {
  requestId: string
  filename: string
  format: string
  size: number
  recordCount: number
  url: string
  expiresAt: Date
  metadata: {
    exportDate: Date
    dateRange: {
      startDate: Date
      endDate: Date
    }
    includedFields: string[]
    filters: ExportFilters
  }
}