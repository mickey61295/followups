import axios from 'axios'
import { FIREBASE_CONFIG, API_ENDPOINTS } from '@/constants'
import { ApiResponse } from '@/types/api'

const apiClient = axios.create({
  baseURL: API_ENDPOINTS.BASE_URL,
  timeout: API_ENDPOINTS.TIMEOUT,
  headers: {
    'Content-Type': 'application/json'
  }
})

export const adminAuthAPI = {
  signInWithGoogle: async (role: string = 'admin'): Promise<any> => {
    try {
      const response = await apiClient.post('/auth/admin/login', { role })
      return response.data
    } catch (error) {
      console.error('Admin sign in failed:', error)
      throw error
    }
  },

  getUsers: async (options: {
    limit?: number;
    offset?: number;
    search?: string;
  } = {}): Promise<any> => {
    try {
      const response = await apiClient.get('/admin/users', { params: options })
      return response.data
    } catch (error) {
      console.error('Failed to get users:', error)
      throw error
    }
  },

  getMeals: async (options: {
    limit?: number;
    offset?: number;
    userId?: string;
    status?: string;
  } = {}): Promise<any> => {
    try {
      const response = await apiClient.get('/admin/meals', { params: options })
      return response.data
    } catch (error) {
      console.error('Failed to get admin meals:', error)
      throw error
    }
  }
}