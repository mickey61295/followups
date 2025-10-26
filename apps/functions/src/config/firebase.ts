import * as admin from 'firebase-admin'
import { getFirestore } from 'firebase-admin/firestore'

// Initialize Firebase Admin SDK
if (!admin.apps.length) {
  admin.initializeApp({
    projectId: process.env.GCLOUD_PROJECT || 'diet-followup-app',
    storageBucket: process.env.STORAGE_BUCKET || 'diet-followup-app.appspot.com'
  })
}

// Export Firebase services
export const firestore = () => getFirestore()
export const auth = admin.auth()
export const storage = admin.storage()

// Export Firebase Admin for advanced use cases
export { admin }

// Environment configuration
export const config = {
  // LLM Provider Configuration
  openai: {
    apiKey: process.env.OPENAI_API_KEY,
    model: process.env.OPENAI_MODEL || 'gpt-4o',
    maxTokens: parseInt(process.env.OPENAI_MAX_TOKENS || '4000')
  },
  gemini: {
    apiKey: process.env.GEMINI_API_KEY,
    model: process.env.GEMINI_MODEL || 'gemini-pro-vision',
    maxTokens: parseInt(process.env.GEMINI_MAX_TOKENS || '4000')
  },
  claude: {
    apiKey: process.env.CLAUDE_API_KEY,
    model: process.env.CLAUDE_MODEL || 'claude-3-sonnet-20240229',
    maxTokens: parseInt(process.env.CLAUDE_MAX_TOKENS || '4000')
  },

  // Cost Thresholds
  costThresholds: {
    dailyLimit: parseFloat(process.env.DAILY_COST_LIMIT || '100'),
    weeklyLimit: parseFloat(process.env.WEEKLY_COST_LIMIT || '500'),
    monthlyLimit: parseFloat(process.env.MONTHLY_COST_LIMIT || '1500'),
    perRequestLimit: parseFloat(process.env.PER_REQUEST_COST_LIMIT || '10')
  },

  // Processing Timeouts
  timeouts: {
    request: parseInt(process.env.REQUEST_TIMEOUT || '30000'),
    retry: parseInt(process.env.RETRY_TIMEOUT || '5000')
  },

  // Provider Fallback Order
  fallbackOrder: (process.env.PROVIDER_FALLBACK_ORDER || 'openai,gemini,claude').split(','),

  // Image Processing
  imageProcessing: {
    maxWidth: parseInt(process.env.IMAGE_MAX_WIDTH || '1024'),
    maxHeight: parseInt(process.env.IMAGE_MAX_HEIGHT || '1024'),
    quality: parseInt(process.env.IMAGE_QUALITY || '85'),
    format: (process.env.IMAGE_FORMAT || 'jpeg') as 'jpeg' | 'png' | 'webp'
  },

  // Caching Configuration
  caching: {
    enabled: process.env.CACHE_ENABLED !== 'false',
    ttl: parseInt(process.env.CACHE_TTL || '3600') // 1 hour
  },

  // Analytics
  analytics: {
    enabled: process.env.ANALYTICS_ENABLED !== 'false'
  }
}

// Validate required environment variables
export function validateConfig(): void {
  const requiredVars = [
    'OPENAI_API_KEY',
    'GEMINI_API_KEY',
    'CLAUDE_API_KEY'
  ]

  const missingVars = requiredVars.filter(varName => !process.env[varName])

  if (missingVars.length > 0) {
    console.warn(`Warning: Missing environment variables: ${missingVars.join(', ')}`)
    console.warn('Some LLM providers may not be available')
  }
}

// Export helper function to get database reference
export function getDatabaseRef(path: string = '') {
  return firestore().doc(path)
}

// Export helper function for storage
export function getStorageRef(path: string) {
  return storage.bucket().file(path)
}