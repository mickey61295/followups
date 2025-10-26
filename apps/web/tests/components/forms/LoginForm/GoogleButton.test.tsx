import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { vi } from 'vitest'
import GoogleButton from '../GoogleButton'

// Mock the auth context
const mockAuthContext = {
  user: null,
  loading: false,
  error: null,
  signInWithGoogle: vi.fn(),
  signOut: vi.fn()
}

vi.mock('@/contexts/AuthContext', () => ({
  useAuth: () => mockAuthContext
}))

describe('GoogleButton', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders sign in button', () => {
    render(<GoogleButton />)

    expect(screen.getByRole('button')).toBeInTheDocument()
    expect(screen.getByText('Sign in with Google')).toBeInTheDocument()
  })

  it('shows loading state', async () => {
    mockAuthContext.loading.value = true

    render(<GoogleButton />)

    expect(screen.getByText('Signing in...')).toBeInTheDocument()
    expect(screen.queryByRole('progressbar')).toBeInTheDocument()
  })

  it('displays error when present', async () => {
    const errorMessage = 'Authentication failed'
    mockAuthContext.error.value = errorMessage

    render(<GoogleButton />)

    expect(screen.getByText(errorMessage)).toBeInTheDocument()
  })

  it('calls signInWithGoogle when clicked', async () => {
    render(<GoogleButton />)

    const button = screen.getByRole('button')
    fireEvent.click(button)

    await waitFor(() => {
      expect(mockAuthContext.signInWithGoogle).toHaveBeenCalledTimes(1)
    })
  })
})