import { AnalysisResult } from '@/types';

export interface HistoryFilter {
  dateRange: 'all' | 'today' | 'week' | 'month' | 'custom';
  startDate?: Date;
  endDate?: Date;
  scoreRange: 'all' | 'high' | 'medium' | 'low';
  mealType?: string;
  searchTerm: string;
}

export interface HistoryStats {
  totalAnalyses: number;
  averageScore: number;
  totalCalories: number;
  mostAnalyzedMeal: string;
  improvementRate: number;
  streakDays: number;
  topNutrients: {
    protein: number;
    carbs: number;
    fat: number;
  };
}

export interface TimelineData {
  date: Date;
  analyses: AnalysisResult[];
  dailyStats: {
    totalCalories: number;
    averageScore: number;
    mealCount: number;
  };
}

export interface ComparisonData {
  analyses: AnalysisResult[];
  comparisonMetrics: {
    nutritionalDelta: NutritionalDelta;
    scoreDifference: number;
    trendAnalysis: string;
  };
}

export interface NutritionalDelta {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber: number;
  sugar: number;
}

export interface ExportOptions {
  format: 'csv' | 'json' | 'pdf';
  dateRange: {
    start: Date;
    end: Date;
  };
  includeCharts: boolean;
  includeNotes: boolean;
}