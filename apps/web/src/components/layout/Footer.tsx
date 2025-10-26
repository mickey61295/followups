import React from 'react'
import { Box, Typography, Link } from '@mui/material'

const Footer: React.FC = () => {
  const currentYear = new Date().getFullYear()

  return (
    <Box
      component="footer"
      sx={{
        py: 3,
        px: 2,
        mt: 'auto',
        backgroundColor: '#f5f5f5'
      }}
    >
      <Typography variant="body2" color="text.secondary" align="center">
        © {currentYear} Diet Follow-up App. All rights reserved.
      </Typography>

      <Box sx={{ mt: 2, display: 'flex', justifyContent: 'center', gap: 2 }}>
        <Link href="/privacy" color="inherit" underline="hover">
          Privacy Policy
        </Link>

        <Link href="/terms" color="inherit" underline="hover">
          Terms of Service
        </Link>
      </Box>
    </Box>
  )
}

export default Footer