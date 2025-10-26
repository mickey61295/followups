import React from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '@/contexts/AuthContext'
import { LinearProgress } from '@mui/material'

interface ProtectedRouteProps {
  children: React.ReactNode
  requiredRole?: 'USER' | 'ADMIN'
  fallbackPath?: string
}

const ProtectedRoute: React.FC<ProtectedRouteProps> = ({
  children,
  requiredRole = 'USER',
  fallbackPath = '/login'
}) => {
  const { user, loading } = useAuth()
  const location = useLocation()

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}>
        <LinearProgress />
      </Box>
    )
  }

  if (!user) {
    return <Navigate to={fallbackPath} state={{ from: location }} replace />
  }

  if (requiredRole && user.role !== requiredRole) {
    return (
      <Box sx={{
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        alignItems: 'center',
        height: '100vh',
        backgroundColor: '#f5f5f5'
      }}>
        <Typography variant="h4" color="error.main" align="center">
          Access Denied
        </Typography>

        <Typography variant="body1" color="text.secondary" align="center" paragraph>
          You don't have permission to access this page.
        </Typography>

        <Typography variant="body2" color="text.secondary" align="center" paragraph>
          Required role: {requiredRole}
          Your current role: {user.role}
        </Typography>
      </Box>
    )
  }

  return <>{children}</>
}

export default ProtectedRoute