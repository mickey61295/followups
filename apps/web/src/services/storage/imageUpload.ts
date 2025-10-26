import axios from 'axios'
import { FIREBASE_CONFIG, API_ENDPOINTS } from '@/constants'
import { CreateMealRequest, ApiResponse } from '@/types/api'

export class ImageUploadService {
  private apiClient

  constructor() {
    this.apiClient = axios.create({
      baseURL: API_ENDPOINTS.BASE_URL,
      timeout: API_ENDPOINTS.TIMEOUT,
      headers: {
        'Content-Type': 'application/json'
      }
    })
  }

  async uploadImage(
    file: File,
    onProgress: (progress: UploadProgress) => void,
    signal?: AbortSignal
  ): Promise<{ url: string; filename: string }> {
    try {
      // Generate unique filename
      const timestamp = new Date().getTime()
      const fileExtension = file.name.split('.').pop()
      const filename = `${timestamp}_${fileExtension}`

      // Create FormData for multipart upload
      const formData = new FormData()
      formData.append('image', file)
      formData.append('filename', filename)

      const response = await this.apiClient.post('/meals/upload', formData, {
        onUploadProgress,
        headers: {
          'Content-Type': 'multipart/form-data'
        },
        signal
      })

      if (response.data.success) {
        return {
          url: response.data.url,
          filename: response.data.filename
        }
      } else {
        throw new Error(response.data.error?.message || 'Upload failed')
      }
    } catch (error) {
      console.error('Image upload error:', error)
      throw error
    }
  }

  async uploadImageFromBlob(
    imageBlob: Blob,
    filename: string,
    onProgress: (progress: UploadProgress) => void,
    signal?: AbortSignal
  ): Promise<{ url: string; filename: string }> {
    try {
      // Create a File object from the blob
      const file = new File([imageBlob], filename)

      return this.uploadImage(file, onProgress, signal)
    } catch (error) {
      console.error('Error creating file from blob:', error)
      throw error
    }
  }

  async resumeUpload(uploadTaskId: string): Promise<{ url: string; filename: string }> {
    try {
      const response = await this.apiClient.post(`/meals/resume/${uploadTaskId}`)

      if (response.data.success) {
        return {
          url: response.data.url,
          filename: response.data.filename
        }
      } else {
        throw new Error(response.data.error?.message || 'Upload resume failed')
      }
    } catch (error) {
      console.error('Upload resume error:', error)
      throw error
    }
  }
}