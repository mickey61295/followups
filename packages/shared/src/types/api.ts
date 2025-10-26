export interface ApiResponse<T = any> {
  data: T;
  success: boolean;
  error?: {
    code: string;
    message: string;
    details?: Record<string, any>;
    timestamp: string;
    requestId: string;
  };
}

export interface PaginatedResponse<T> {
  items: T[];
  hasMore: boolean;
  total: number;
}

export interface CreateMealRequest {
  image: File;
  mealTime: string;
  description?: string;
  tags?: string[];
}