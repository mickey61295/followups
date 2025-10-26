import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { vi } from 'vitest'
import AdminLoginButton from '../AdminLoginButton'

// Mock admin auth context
const mockAdminAuthContext = {
  user: null,
  loading: false,
  error: null,
  signInWithGoogle: vi.fn(),
  signOut: vi.fn()
}

vi.mock('@/contexts/AuthContext', () => ({
  useAuth: () => mockAdminAuthContext
}))

describe('AdminLoginButton', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders admin login button', () => {
    render(<AdminLoginButton />)

    expect(screen.getByRole('button')).toBeInTheDocument()
    expect(screen.getByText('Admin Dashboard')).toBeInTheDocument()
  })

  it('shows loading state', async () => {
    mockAdminAuthContext.loading.value = true

    render(<AdminLoginButton />)

    expect(screen.getByText('Admin Sign In...')).toBeInTheDocument()
    expect(screen.queryByRole('progressbar')).toBeInTheDocument()
  })

  it('displays error when present', async () => {
    const errorMessage = 'Admin login failed'
    mockAdminAuthContext.error.value = errorMessage

    render(<AdminLoginButton />)

    expect(screen.getByText(errorMessage)).toBeInTheDocument()
  })

  it('calls admin signIn when clicked', async () => {
    render(<AdminLoginButton />)

    const button = screen.getByRole('button')
    fireEvent.click(button)

    await waitFor(() => {
      expect(mockAdminAuthContext.signInWithGoogle).toHaveBeenCalledWith('admin')
    })
  })
})