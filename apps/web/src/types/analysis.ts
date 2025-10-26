export interface AnalysisResult {
  id: string
  userId: string
  imageUrl: string
  imageMetadata: ImageMetadata
  analysisData: NutritionalAnalysis
  score: NutritionScore
  recommendations: HealthRecommendation[]
  createdAt: Date
  processedAt: Date
  confidence: number
}

export interface NutritionalAnalysis {
  totalCalories: number
  macronutrients: MacronutrientBreakdown
  micronutrients: MicronutrientBreakdown
  portions: PortionEstimate[]
  ingredients: Ingredient[]
  allergens: Allergen[]
  foodGroups: FoodGroup[]
}

export interface MacronutrientBreakdown {
  protein: Macronutrient
  carbs: Macronutrient
  fat: Macronutrient
  fiber: Macronutrient
}

export interface Macronutrient {
  grams: number
  calories: number
  percentage: number
}

export interface MicronutrientBreakdown {
  vitamins: Vitamin[]
  minerals: Mineral[]
  antioxidants: Antioxidant[]
}

export interface Vitamin {
  name: string
  amount: number
  unit: string
  dailyValue: number
  rdiPercentage: number
}

export interface Mineral {
  name: string
  amount: number
  unit: string
  dailyValue: number
  rdiPercentage: number
}

export interface Antioxidant {
  name: string
  amount: number
  unit: string
  benefit: string
}

export interface PortionEstimate {
  foodItem: string
  estimatedAmount: string
  confidence: number
  unit: string
}

export interface Ingredient {
  name: string
  confidence: number
  category: string
  processing: 'whole' | 'processed' | 'unknown'
}

export interface Allergen {
  name: string
  present: boolean
  confidence: number
  severity: 'low' | 'medium' | 'high'
}

export interface FoodGroup {
  category: string
  percentage: number
  servings: number
}

export interface NutritionScore {
  overall: number // 0-100
  categories: {
    balance: number
    quality: number
    variety: number
    moderation: number
  }
  factors: ScoreFactor[]
}

export interface ScoreFactor {
  factor: string
  score: number
  weight: number
  description: string
}

export interface HealthRecommendation {
  type: 'improvement' | 'maintenance' | 'concern'
  category: 'nutrition' | 'portion' | 'variety' | 'timing'
  title: string
  description: string
  priority: 'low' | 'medium' | 'high'
  actionItems: string[]
}

export interface ImageMetadata {
  width: number
  height: number
  fileSize: number
  format: string
  capturedAt: Date
}