import axios from 'axios'
import { FIREBASE_CONFIG, API_ENDPOINTS } from '@/constants'
import { CreateMealRequest, ApiResponse } from '@/types/api'

const apiClient = axios.create({
  baseURL: API_ENDPOINTS.BASE_URL,
  timeout: API_ENDPOINTS.TIMEOUT,
  headers: {
    'Content-Type': 'application/json'
  }
})

// Request interceptor for authentication
apiClient.interceptors.request.use(async (config) => {
  // Get token from localStorage or implement token management
  const token = localStorage.getItem('authToken')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

// Response interceptor for error handling
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Handle unauthorized access
      localStorage.removeItem('authToken')
      window.location.href = '/login'
    }
    return Promise.reject(error)
  }
)

export const authAPI = {
  getCurrentUser: async () => {
    try {
      const response = await apiClient.get('/auth/user')
      return response.data
    } catch (error) {
      console.error('Failed to get current user:', error)
      throw error
    }
  },

  signInWithGoogle: async (idToken: string) => {
    try {
      const response = await apiClient.post('/auth/google', { idToken })
      return response.data
    } catch (error) {
      console.error('Google sign in failed:', error)
      throw error
    }
  },

  signOut: async () => {
    try {
      await apiClient.post('/auth/logout')
      localStorage.removeItem('authToken')
    } catch (error) {
      console.error('Sign out failed:', error)
      throw error
    }
  }
}