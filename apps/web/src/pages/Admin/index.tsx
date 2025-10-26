import React from 'react'
import { Box, Container, Typography, Paper } from '@mui/material'
import AdminLoginButton from '@/components/forms/AdminLoginForm/AdminLoginButton'

const AdminDashboard: React.FC = () => {
  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <Paper elevation={3} sx={{ p: 4 }}>
        <Typography variant="h4" component="h1" gutterBottom>
          Admin Dashboard
        </Typography>

        <Typography variant="body1" paragraph>
          Welcome to the administrative dashboard. Admin functionality will be implemented in future stories.
        </Typography>

        <Box sx={{ mt: 4, display: 'flex', justifyContent: 'center' }}>
          <AdminLoginButton />
        </Box>
      </Paper>
    </Container>
  )
}

export default AdminDashboard