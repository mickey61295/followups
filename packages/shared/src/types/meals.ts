export interface Meal {
  id: string;
  userId: string;
  imageUrl: string;
  thumbnailUrl: string;
  mealName?: string;
  description?: string;
  mealTime: Date;
  location?: {
    latitude: number;
    longitude: number;
    address?: string;
  };
  tags: string[];
  status: 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED';
  createdAt: Date;
  updatedAt: Date;
}

export interface AnalysisResult {
  id: string;
  mealId: string;
  llmProvider: 'GEMINI' | 'GPT-4O' | 'CLAUDE';
  confidence: number;
  nutritionalData: {
    calories: number;
    protein: number;
    carbohydrates: number;
    fats: number;
    fiber: number;
    sugar: number;
    sodium: number;
    vitamins: Record<string, number>;
    minerals: Record<string, number>;
  };
  ingredients: Array<{
    name: string;
    confidence: number;
    amount?: string;
  }>;
  portion: {
    estimated: string;
    confidence: number;
  };
  healthScore: number;
  insights: string[];
  processingTime: number;
  modelVersion: string;
  createdAt: Date;
}