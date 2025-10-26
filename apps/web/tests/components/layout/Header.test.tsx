import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { ThemeProvider, createTheme } from '@mui/material/styles'
import { CssBaseline } from '@mui/material/CssBaseline'
import { AuthProvider } from '@/contexts/AuthContext'
import Header from '../Header'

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

describe('Header', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders header with branding', () => {
    render(
      <ThemeProvider theme={createTheme()}>
        <CssBaseline />
        <AuthProvider value={mockAuthContext}>
          <Header />
        </AuthProvider>
        </ThemeProvider>
    )

    expect(screen.getByText('Diet Follow-up App')).toBeInTheDocument()
  })

  it('shows navigation menu', () => {
    render(
      <ThemeProvider theme={createTheme()}>
        <CssBaseline />
        <AuthProvider value={mockAuthContext}>
          <Header />
        </AuthProvider>
        </ThemeProvider>
    )

    expect(screen.getByRole('navigation')).toBeInTheDocument()
  })

  it('displays user info when logged in', () => {
    const user = {
      displayName: 'Test User',
      email: 'test@example.com'
    }

    mockAuthContext.user.value = user

    render(
      <ThemeProvider theme={createTheme()}>
        <CssBaseline />
        <AuthProvider value={mockAuthContext}>
          <Header />
        </AuthProvider>
        </ThemeProvider>
    )

    expect(screen.getByText('Welcome, Test User')).toBeInTheDocument()
  })

  it('shows sign out button when user is logged in', () => {
    const user = { displayName: 'Test User' }

    mockAuthContext.user.value = user

    render(
      <ThemeProvider theme={createTheme()}>
        <CssBaseline />
        <AuthProvider value={mockAuthContext}>
          <Header />
        </AuthProvider>
        </ThemeProvider>
    )

    const signOutButton = screen.getByRole('button')

    expect(signOutButton).toBeInTheDocument()
    expect(signOutButton).toHaveAttribute('aria-label', 'Sign out')
  })
})