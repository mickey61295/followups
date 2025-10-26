import React from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { AppBar, Toolbar, Typography, Button, Box, IconButton, Menu, MenuItem } from '@mui/material'
import { Menu as MenuIcon, AccountCircle, Dashboard, Home } from '@mui/icons-material'

const Header: React.FC = () => {
  const { user } = useAuth()

  const handleSignOut = () => {
    // This will be implemented with the auth context
    console.log('Sign out clicked')
  }

  return (
    <AppBar position="static" sx={{ mb: 2 }}>
      <Toolbar>
        <Typography variant="h6" component="div" sx={{ flexGrow: 1 }}>
          Diet Follow-up App
        </Typography>

        {user && (
          <Box sx={{ display: 'flex', alignItems: 'center' }}>
            <Typography variant="subtitle1" sx={{ mr: 2 }}>
              Welcome, {user.displayName}
            </Typography>

            <IconButton color="inherit" onClick={handleSignOut}>
              <AccountCircle />
            </IconButton>
          </Box>
        )}

        <Button color="inherit" href="/login">
          Sign In
        </Button>

        <Box sx={{ ml: 'auto' }}>
          <IconButton
            size="large"
            edge="start"
            color="inherit"
            sx={{ mr: 2 }}
          >
            <MenuIcon />
          </IconButton>

          <Menu
            id="menu-appbar"
            anchorEl={null}
            open={false}
          >
            <MenuItem component={Link} to="/dashboard">
              <Home sx={{ mr: 1 }} />
              Dashboard
            </MenuItem>
            {user?.role === 'ADMIN' && (
              <MenuItem component={Link} to="/admin">
                <Dashboard sx={{ mr: 1 }} />
                Admin Panel
              </MenuItem>
            )}
          </Menu>
        </Box>
      </Toolbar>
    </AppBar>
  )
}

export default Header