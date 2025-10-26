import { NutritionalAnalysis } from '@shared/types/llm'
import { ImageMetadata } from './nutrition'

export interface AnalysisRequest {
  id: string
  userId: string
  imageUrl: string
  imageMetadata: ImageMetadata
  status: AnalysisStatus
  priority: AnalysisPriority
  createdAt: Date
  updatedAt: Date
  startedAt?: Date
  completedAt?: Date
  error?: AnalysisError
  retryCount: number
  provider: string
  options: AnalysisOptions
  result?: AnalysisResult
  estimatedProcessingTime?: number
  actualProcessingTime?: number
}

export interface AnalysisOptions {
  preferredProvider?: string
  dietaryPreferences?: string[]
  allergies?: string[]
  healthGoals?: string[]
  mealType?: string
  customPrompt?: string
  enableCache?: boolean
  highPriority?: boolean
  skipValidation?: boolean
}

export interface AnalysisResult {
  id: string
  requestId: string
  meals: any[]
  nutrition: NutritionalAnalysis
  confidence: number
  processingTime: number
  provider: string
  cost: number
  timestamp: Date
  metadata: AnalysisResultMetadata
}

export interface AnalysisResultMetadata {
  promptVersion: string
  model: string
  apiVersion: string
  dataQualityScore: number
  validationChecks: ValidationCheck[]
  processingSteps: ProcessingStep[]
  performanceMetrics: PerformanceMetrics
}

export interface ProcessingStep {
  step: string
  status: 'pending' | 'in_progress' | 'completed' | 'failed'
  startedAt?: Date
  completedAt?: Date
  duration?: number
  error?: string
  metadata?: any
}

export interface PerformanceMetrics {
  imageProcessingTime: number
  queueWaitTime: number
  analysisTime: number
  databaseWriteTime: number
  totalTime: number
  memoryUsage?: number
  apiCallCount: number
  cacheHit?: boolean
}

export interface AnalysisStatus {
  type: 'pending' | 'processing' | 'completed' | 'failed' | 'cancelled' | 'timeout'
  progress: number // 0-100
  message: string
  lastUpdate: Date
}

export interface AnalysisPriority {
  level: 'low' | 'normal' | 'high' | 'urgent'
  score: number
  reason?: string
}

export interface AnalysisError {
  type: 'network' | 'api' | 'validation' | 'processing' | 'timeout' | 'unknown'
  code?: string
  message: string
  details?: any
  retryable: boolean
  recommendedAction?: string
}

export interface ValidationCheck {
  type: 'structural' | 'nutritional' | 'logical' | 'security'
  passed: boolean
  message: string
  severity: 'info' | 'warning' | 'error'
  timestamp: Date
  rule?: string
}

export interface AnalysisQueue {
  id: string
  name: string
  description: string
  maxConcurrency: number
  timeoutMs: number
  retryPolicy: RetryPolicy
  priorityWeights: {
    urgent: number
    high: number
    normal: number
    low: number
  }
  processingLimits: {
    maxRequestsPerUser: number
    maxRequestsPerMinute: number
    maxRequestsPerHour: number
    cooldownPeriodMs: number
  }
  createdAt: Date
  updatedAt: Date
}

export interface RetryPolicy {
  maxAttempts: number
  backoffStrategy: 'exponential' | 'linear' | 'fixed'
  baseDelayMs: number
  maxDelayMs: number
  jitter: boolean
  retryableErrors: string[]
}

export interface QueueItem {
  id: string
  requestId: string
  userId: string
  priority: AnalysisPriority
  payload: AnalysisRequest
  createdAt: Date
  updatedAt: Date
  attempts: number
  nextRetryAt?: Date
  lock?: QueueLock
  processingStartedAt?: Date
  estimatedDuration?: number
  deadline?: Date
}

export interface QueueLock {
  id: string
  workerId: string
  acquiredAt: Date
  expiresAt: Date
}

export interface ProcessingStatus {
  requestId: string
  status: AnalysisStatus['type']
  progress: number
  currentStep: string
  totalSteps: number
  completedSteps: number
  estimatedTimeRemaining?: number
  message: string
  lastUpdate: Date
  notifications: StatusNotification[]
}

export interface StatusNotification {
  id: string
  type: 'info' | 'warning' | 'error' | 'success'
  channel: 'realtime' | 'push' | 'email'
  title: string
  message: string
  timestamp: Date
  delivered: boolean
  read: boolean
}

export interface ProcessingLimit {
  userId: string
  type: 'daily' | 'hourly' | 'per_minute'
  count: number
  limit: number
  resetAt: Date
  exceeded: boolean
}

export interface CacheEntry {
  id: string
  key: string
  data: any
  metadata: {
    createdAt: Date
    expiresAt: Date
    size: number
    tags: string[]
    version: string
    source: string
    userId?: string
    lastAccessedAt?: Date
    requestMetadata?: AnalysisRequest
  }
}

export interface WorkflowMetrics {
  period: {
    start: Date
    end: Date
  }
  totalRequests: number
  successfulRequests: number
  failedRequests: number
  averageProcessingTime: number
  totalCost: number
  queueStatistics: QueueStatistics
  providerStatistics: ProviderStatistics
  errorStatistics: ErrorStatistics
}

export interface QueueStatistics {
  averageWaitTime: number
  maximumWaitTime: number
  queueLength: {
    current: number
    average: number
    maximum: number
  }
  throughput: {
    requestsPerMinute: number
    requestsPerHour: number
  }
}

export interface ProviderStatistics {
  [provider: string]: {
    requests: number
    successes: number
    failures: number
    averageTime: number
    totalCost: number
    successRate: number
  }
}

export interface ErrorStatistics {
  [errorType: string]: {
    count: number
    percentage: number
    lastOccurrence: Date
    commonCauses: string[]
  }
}

export interface ConfigurationSettings {
  providers: {
    [provider: string]: {
      enabled: boolean
      priority: number
      maxConcurrency: number
      timeoutMs: number
    }
  }
  queues: {
    [queueName: string]: AnalysisQueue
  }
  cache: {
    enabled: boolean
    ttlSeconds: number
    maxSize: number
    cleanupIntervalSeconds: number
  }
  monitoring: {
    metricsEnabled: boolean
    alertThresholds: {
      failureRate: number
      processingTime: number
      queueLength: number
    }
    retentionDays: number
  }
  notifications: {
    realTimeEnabled: boolean
    pushEnabled: boolean
    emailEnabled: boolean
    channels: {
      [channel: string]: {
        enabled: boolean
        template: string
        settings: any
      }
    }
  }
}

export type AnalysisEventType =
  | 'request_created'
  | 'request_started'
  | 'request_progress'
  | 'request_completed'
  | 'request_failed'
  | 'request_cancelled'
  | 'request_timeout'
  | 'queue_item_added'
  | 'queue_item_processed'
  | 'cache_hit'
  | 'cache_miss'
  | 'retry_attempted'
  | 'limit_exceeded'

export interface AnalysisEvent {
  id: string
  type: AnalysisEventType
  requestId: string
  userId: string
  timestamp: Date
  data?: any
  metadata?: {
    source: string
    version: string
    environment: string
  }
}

export interface SystemHealth {
  status: 'healthy' | 'degraded' | 'unhealthy'
  timestamp: Date
  checks: HealthCheck[]
  metrics: SystemMetrics
  recommendations: string[]
}

export interface HealthCheck {
  name: string
  status: 'pass' | 'fail' | 'warn'
  message: string
  details?: any
  timestamp: Date
  responseTime?: number
}

export interface SystemMetrics {
  queueLength: number
  processingActive: number
  memoryUsage: {
    used: number
    total: number
    percentage: number
  }
  processingTimes: {
    current: number
    average1min: number
    average5min: number
    average1hour: number
  }
  errorRates: {
    current1min: number
    current1hour: number
    last24hours: number
  }
}