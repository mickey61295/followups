import { create } from 'zustand'
import { UserProfile } from '@/types/auth'

interface AuthState {
  user: UserProfile | null
  isAuthenticated: boolean
  isLoading: boolean
  error: string | null
}

interface AuthActions {
  setUser: (user: UserProfile | null) => void
  setLoading: (loading: boolean) => void
  setError: (error: string | null) => void
  clearError: () => void
  signOut: () => void
}

export const useAuthStore = create<AuthState & AuthActions>((set, get) => ({
  user: get().user,
  isAuthenticated: !!get().user,
  isLoading: get().isLoading,
  error: get().error,

  setUser: (user) => set({ user, isAuthenticated: !!user }),
  setLoading: (isLoading) => set({ isLoading }),
  setError: (error) => set({ error }),
  clearError: () => set({ error: null }),
  signOut: () => set({ user: null, isAuthenticated: false, error: null })
}))