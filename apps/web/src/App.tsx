import React from 'react';
import {
  Container,
  Typography,
  Box,
  Paper,
  Button,
  Grid,
  Card,
  CardContent
} from '@mui/material';
import { Routes, Route } from 'react-router-dom';
import { HistoryPage } from '@/pages/History/HistoryPage';
import { MealDetailPage } from '@/pages/MealDetail/MealDetailPage';

function App() {
  return (
    <Box sx={{ minHeight: '100vh', bgcolor: 'background.default' }}>
      {/* Header */}
      <Paper elevation={2} sx={{ mb: 2 }}>
        <Container maxWidth="xl">
          <Box sx={{ py: 2, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <Typography variant="h4" component="h1" color="primary">
              🥗 Diet Follow-up App
            </Typography>
            <Button variant="outlined" color="primary">
              Sign In
            </Button>
          </Box>
        </Container>
      </Paper>

      {/* Main Content */}
      <Container maxWidth="xl">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/history" element={<HistoryPage />} />
          <Route path="/meal/:mealId" element={<MealDetailPage />} />
        </Routes>
      </Container>
    </Box>
  );
}

function HomePage() {
  return (
    <Box sx={{ py: 4 }}>
      <Typography variant="h3" gutterBottom>
        Welcome to Diet Follow-up
      </Typography>
      <Typography variant="body1" paragraph color="text.secondary">
        Track your nutritional journey with AI-powered meal analysis.
      </Typography>

      <Grid container spacing={3} sx={{ mt: 4 }}>
        <Grid item xs={12} md={4}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                📸 Capture Meals
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Take photos of your meals for instant AI analysis
              </Typography>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} md={4}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                📊 Track History
              </Typography>
              <Typography variant="body2" color="text.secondary">
                View your complete meal analysis history and trends
              </Typography>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} md={4}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Get Insights
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Receive personalized nutritional recommendations
              </Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      <Box sx={{ mt: 4, textAlign: 'center' }}>
        <Button
          variant="contained"
          size="large"
          href="/history"
          sx={{ mr: 2 }}
        >
          View History
        </Button>
        <Button variant="outlined" size="large">
          Capture Meal
        </Button>
      </Box>
    </Box>
  );
}

export default App;