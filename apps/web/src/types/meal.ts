import { AnalysisResult } from './index';

export interface MealDetail extends AnalysisResult {
  notes: UserNote[];
  isFavorite: boolean;
  shareSettings: ShareSettings;
  editHistory: EditHistory[];
  ingredients: Ingredient[];
  substitutions: SubstitutionSuggestion[];
}

export interface UserNote {
  id: string;
  mealId: string;
  userId: string;
  content: string;
  createdAt: Date;
  updatedAt: Date;
  isPrivate: boolean;
}

export interface ShareSettings {
  isPublic: boolean;
  shareableLink?: string;
  socialNetworks: string[];
  customMessage?: string;
}

export interface EditHistory {
  id: string;
  userId: string;
  timestamp: Date;
  changes: EditChange[];
  reason?: string;
}

export interface EditChange {
  field: string;
  oldValue: any;
  newValue: any;
}

export interface Ingredient {
  id: string;
  name: string;
  amount: number;
  unit: string;
  calories: number;
  nutrition: {
    protein: number;
    carbs: number;
    fat: number;
    fiber: number;
    sugar: number;
    sodium: number;
  };
}

export interface SubstitutionSuggestion {
  originalIngredient: string;
  substitute: string;
  reason: string;
  nutritionalImpact: NutritionalDelta;
}

export interface NutritionalDelta {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber: number;
  sugar: number;
  sodium: number;
}

export interface ShareOptions {
  platform: 'facebook' | 'twitter' | 'instagram' | 'whatsapp' | 'email';
  message: string;
  includeImage: boolean;
  includeNutrition: boolean;
  customLink?: string;
}

export interface NutritionalGoal {
  targetCalories: number;
  targetProtein: number;
  targetCarbs: number;
  targetFat: number;
  active: boolean;
}

export interface MealComparison {
  meal1: MealDetail;
  meal2: MealDetail;
  comparisonMetrics: {
    calorieDifference: number;
    proteinDifference: number;
    carbDifference: number;
    fatDifference: number;
    healthScoreDifference: number;
  };
}