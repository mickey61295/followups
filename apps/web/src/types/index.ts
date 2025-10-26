// Export all types from separate type files
export * from './meal';
export * from './history';

// Core app interfaces
export interface User {
  uid: string;
  email: string;
  displayName?: string;
  photoURL?: string;
  emailVerified: boolean;
}

export interface AnalysisResult {
  id: string;
  userId: string;
  imageUrl: string;
  mealName?: string;
  mealDescription?: string;
  mealType?: string;
  analysisData?: {
    calories?: number;
    nutrition?: {
      protein?: number;
      carbs?: number;
      fat?: number;
      fiber?: number;
      sugar?: number;
      sodium?: number;
    };
    ingredients?: {
      name: string;
      confidence: number;
    }[];
  };
  score: number;
  confidence: number;
  createdAt: Date;
  updatedAt?: Date;
  status?: 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED';
}

export interface NutritionalData {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber: number;
  sugar: number;
  sodium: number;
  vitamins: {
    vitaminA: number;
    vitaminC: number;
    vitaminD: number;
    vitaminE: number;
    vitaminK: number;
  };
  minerals: {
    calcium: number;
    iron: number;
    magnesium: number;
    potassium: number;
    zinc: number;
  };
}

export interface Ingredient {
  id: string;
  name: string;
  confidence: number;
  amount?: string;
}

export interface Location {
  latitude: number;
  longitude: number;
  address?: string;
}