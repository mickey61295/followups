import React from 'react'
import { Button, CircularProgress, Box } from '@mui/material'
import { useAuth } from '@/contexts/AuthContext'

const AdminLoginButton: React.FC = () => {
  const { signInWithGoogle, loading, error } = useAuth()

  const handleAdminLogin = async () => {
    try {
      await signInWithGoogle('admin') // Custom admin identifier
    } catch (err: any) {
      console.error('Admin login error:', err)
    }
  }

  return (
    <Box sx={{ display: 'flex', justifyContent: 'center', my: 2 }}>
      <Button
        variant="contained"
        color="secondary"
        size="large"
        onClick={handleAdminLogin}
        disabled={loading}
        startIcon={
          loading ? <CircularProgress size={20} color="inherit" /> : undefined
        }
        sx={{
          minWidth: 200,
          py: 1.5,
          textTransform: 'none',
          fontSize: '1.1rem',
          backgroundColor: '#4caf50',
          '&:hover': {
            backgroundColor: '#45a049'
          }
        }}
      >
        {loading ? 'Admin Sign In...' : 'Admin Dashboard'}
      </Button>
    </Box>
  )
}

export default AdminLoginButton