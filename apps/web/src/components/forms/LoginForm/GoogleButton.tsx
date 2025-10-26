import React from 'react'
import { Button, CircularProgress, Box } from '@mui/material'
import { useAuth } from '@/contexts/AuthContext'

const GoogleButton: React.FC = () => {
  const { signInWithGoogle, loading, error } = useAuth()

  const handleSignIn = async () => {
    try {
      await signInWithGoogle()
    } catch (err: any) {
      console.error('Google sign in error:', err)
    }
  }

  return (
    <Box sx={{ display: 'flex', justifyContent: 'center', my: 2 }}>
      <Button
        variant="contained"
        color="primary"
        size="large"
        onClick={handleSignIn}
        disabled={loading}
        startIcon={
          loading ? <CircularProgress size={20} color="inherit" /> : undefined
        }
        sx={{
          minWidth: 200,
          py: 1.5,
          textTransform: 'none',
          fontSize: '1.1rem'
        }}
      >
        {loading ? 'Signing in...' : 'Sign in with Google'}
      </Button>

      {error && (
        <Box sx={{ mt: 2, color: 'error.main', textAlign: 'center' }}>
          {error}
        </Box>
      )}
    </Box>
  )
}

export default GoogleButton