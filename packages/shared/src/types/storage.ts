export { UploadProgress } from './api'

export interface StorageConfig {
  accessControl: 'public' | 'private'
  securityRules: string[]
}

export interface FileUploadResponse {
  filename: string
  url: string
  timestamp: string
  size: number
}