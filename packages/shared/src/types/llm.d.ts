export interface LLMProvider {
    id: 'openai' | 'gemini' | 'claude';
    name: string;
    costPerToken: {
        input: number;
        output: number;
    };
    maxTokens: number;
    supportsImageAnalysis: boolean;
}
export interface LLMAnalysisRequest {
    id: string;
    imageUrl: string;
    imageMetadata: {
        filename: string;
        size: number;
        format: string;
        uploadedAt: Date;
    };
    provider: LLMProvider['id'];
    prompt: string;
    timestamp: Date;
    userId: string;
}
export interface LLMAnalysisResponse {
    id: string;
    requestId: string;
    meals: IdentifiedMeal[];
    nutrition: NutritionalAnalysis;
    confidence: number;
    processingTime: number;
    provider: LLMProvider['id'];
    cost: number;
    timestamp: Date;
    error?: string;
}
export interface IdentifiedMeal {
    id: string;
    name: string;
    ingredients: Ingredient[];
    portion: PortionEstimate;
    confidence: number;
    category: MealCategory;
    description?: string;
    alternatives?: string[];
}
export interface Ingredient {
    id: string;
    name: string;
    quantity: number;
    unit: string;
    confidence: number;
    nutrition?: NutritionalInfo;
}
export interface PortionEstimate {
    size: string;
    weightGrams: number;
    volumeML?: number;
    confidence: number;
}
export interface NutritionalAnalysis {
    totalCalories: number;
    macronutrients: {
        protein: number;
        carbohydrates: number;
        fat: number;
        fiber: number;
        sugar: number;
        sodium: number;
    };
    micronutrients: {
        vitaminA: number;
        vitaminC: number;
        vitaminD: number;
        vitaminE: number;
        vitaminK: number;
        thiamine: number;
        riboflavin: number;
        niacin: number;
        vitaminB6: number;
        folate: number;
        vitaminB12: number;
        calcium: number;
        iron: number;
        magnesium: number;
        phosphorus: number;
        potassium: number;
        zinc: number;
        cholesterol: number;
    };
    allergens: string[];
    healthScore: number;
    glycemicIndex?: number;
}
export interface NutritionalInfo {
    calories: number;
    protein: number;
    carbohydrates: number;
    fat: number;
    fiber: number;
    sugar: number;
    sodium: number;
}
export declare enum MealCategory {
    BREAKFAST = "breakfast",
    LUNCH = "lunch",
    DINNER = "dinner",
    SNACK = "snack",
    DESSERT = "dessert",
    BEVERAGE = "beverage",
    UNKNOWN = "unknown"
}
export interface LLMProviderStatus {
    provider: LLMProvider['id'];
    isHealthy: boolean;
    averageResponseTime: number;
    lastSuccessfulRequest: Date;
    errorRate: number;
    costPerRequest: number;
}
export interface LLMUsageStats {
    provider: LLMProvider['id'];
    totalRequests: number;
    successfulRequests: number;
    failedRequests: number;
    totalCost: number;
    averageResponseTime: number;
    tokensUsed: {
        input: number;
        output: number;
    };
}
export interface PromptTemplate {
    id: string;
    name: string;
    description: string;
    template: string;
    variables: string[];
    category: 'meal_analysis' | 'nutrition_extraction' | 'ingredient_identification';
    provider: LLMProvider['id'] | 'all';
}
export interface ImageProcessingOptions {
    maxWidth?: number;
    maxHeight?: number;
    quality?: number;
    format?: 'jpeg' | 'png' | 'webp';
    compress?: boolean;
}
export interface LLMConfig {
    providers: {
        openai?: {
            apiKey: string;
            model: string;
            maxTokens: number;
        };
        gemini?: {
            apiKey: string;
            model: string;
            maxTokens: number;
        };
        claude?: {
            apiKey: string;
            model: string;
            maxTokens: number;
        };
    };
    fallbackOrder: LLMProvider['id'][];
    costThresholds: {
        dailyLimit: number;
        perRequestLimit: number;
    };
    timeouts: {
        request: number;
        retry: number;
    };
}
//# sourceMappingURL=llm.d.ts.map