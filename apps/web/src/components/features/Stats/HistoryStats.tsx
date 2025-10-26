import React from 'react';
import {
  Grid,
  Card,
  CardContent,
  Typography,
  Box,
  LinearProgress,
  Chip
} from '@mui/material';
import {
  TrendingUp,
  Restaurant,
  LocalFireDepartment,
  Assessment
} from '@mui/icons-material';
import { HistoryStats as HistoryStatsType } from '@/types';

export interface HistoryStatsProps {
  stats: HistoryStatsType;
  loading?: boolean;
}

export const HistoryStats: React.FC<HistoryStatsProps> = ({ stats, loading }) => {
  if (loading) {
    return (
      <Grid container spacing={3}>
        {[1, 2, 3, 4].map((item) => (
          <Grid item xs={12} sm={6} md={3} key={item}>
            <Card>
              <CardContent>
                <Box sx={{ pt: 1 }}>
                  <LinearProgress />
                </Box>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>
    );
  }

  const StatCard: React.FC<{
    title: string;
    value: string | number;
    subtitle?: string;
    icon: React.ReactNode;
    color?: 'primary' | 'secondary' | 'success' | 'error' | 'warning' | 'info';
    progress?: number;
  }> = ({ title, value, subtitle, icon, color = 'primary', progress }) => (
    <Card sx={{ height: '100%' }}>
      <CardContent>
        <Box display="flex" alignItems="center" mb={2}>
          <Box color={`${color}.main`} mr={1}>
            {icon}
          </Box>
          <Typography variant="h6" component="div" color="text.secondary">
            {title}
          </Typography>
        </Box>
        <Typography variant="h4" component="div" gutterBottom>
          {value}
        </Typography>
        {subtitle && (
          <Typography variant="body2" color="text.secondary">
            {subtitle}
          </Typography>
        )}
        {progress !== undefined && (
          <Box mt={2}>
            <LinearProgress
              variant="determinate"
              value={progress}
              sx={{
                height: 8,
                borderRadius: 4,
                backgroundColor: 'grey.200',
                '& .MuiLinearProgress-bar': {
                  borderRadius: 4
                }
              }}
            />
          </Box>
        )}
      </CardContent>
    </Card>
  );

  const scoreColor = stats.averageScore >= 80 ? 'success' : stats.averageScore >= 60 ? 'warning' : 'error';

  return (
    <Grid container spacing={3}>
      <Grid item xs={12} sm={6} md={3}>
        <StatCard
          title="Total Analyses"
          value={stats.totalAnalyses.toLocaleString()}
          subtitle="Meals analyzed"
          icon={<Assessment />}
          color="primary"
        />
      </Grid>

      <Grid item xs={12} sm={6} md={3}>
        <StatCard
          title="Average Score"
          value={stats.averageScore}
          subtitle="/ 100"
          icon={<TrendingUp />}
          color={scoreColor}
          progress={stats.averageScore}
        />
      </Grid>

      <Grid item xs={12} sm={6} md={3}>
        <StatCard
          title="Total Calories"
          value={stats.totalCalories.toLocaleString()}
          subtitle="Across all meals"
          icon={<LocalFireDepartment />}
          color="secondary"
        />
      </Grid>

      <Grid item xs={12} sm={6} md={3}>
        <StatCard
          title="Favorite Meal"
          value={stats.mostAnalyzedMeal || 'None'}
          subtitle="Most analyzed"
          icon={<Restaurant />}
          color="info"
        />
      </Grid>

      {/* Nutrient Breakdown */}
      <Grid item xs={12}>
        <Card>
          <CardContent>
            <Typography variant="h6" gutterBottom>
              Top Nutrients Overview
            </Typography>
            <Grid container spacing={2}>
              <Grid item xs={12} md={4}>
                <Box textAlign="center">
                  <Typography variant="h4" color="primary.main">
                    {stats.topNutrients.protein.toFixed(0)}g
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Protein
                  </Typography>
                  <Box mt={1}>
                    <Chip
                      label={`${Math.round((stats.topNutrients.protein / (stats.topNutrients.protein + stats.topNutrients.carbs + stats.topNutrients.fat)) * 100)}%`}
                      size="small"
                      color="primary"
                    />
                  </Box>
                </Box>
              </Grid>

              <Grid item xs={12} md={4}>
                <Box textAlign="center">
                  <Typography variant="h4" color="secondary.main">
                    {stats.topNutrients.carbs.toFixed(0)}g
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Carbohydrates
                  </Typography>
                  <Box mt={1}>
                    <Chip
                      label={`${Math.round((stats.topNutrients.carbs / (stats.topNutrients.protein + stats.topNutrients.carbs + stats.topNutrients.fat)) * 100)}%`}
                      size="small"
                      color="secondary"
                    />
                  </Box>
                </Box>
              </Grid>

              <Grid item xs={12} md={4}>
                <Box textAlign="center">
                  <Typography variant="h4" color="warning.main">
                    {stats.topNutrients.fat.toFixed(0)}g
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Fat
                  </Typography>
                  <Box mt={1}>
                    <Chip
                      label={`${Math.round((stats.topNutrients.fat / (stats.topNutrients.protein + stats.topNutrients.carbs + stats.topNutrients.fat)) * 100)}%`}
                      size="small"
                      color="warning"
                    />
                  </Box>
                </Box>
              </Grid>
            </Grid>
          </CardContent>
        </Card>
      </Grid>

      {/* Additional Stats */}
      <Grid item xs={12} md={6}>
        <Card>
          <CardContent>
            <Typography variant="h6" gutterBottom>
              Progress Tracking
            </Typography>
            <Box mb={2}>
              <Typography variant="body2" color="text.secondary" gutterBottom>
                Current Streak
              </Typography>
              <Typography variant="h4">
                {stats.streakDays} days
              </Typography>
            </Box>
            <Box>
              <Typography variant="body2" color="text.secondary" gutterBottom>
                Improvement Rate
              </Typography>
              <Typography variant="h4">
                {stats.improvementRate > 0 ? '+' : ''}{stats.improvementRate}%
              </Typography>
              <Chip
                label={stats.improvementRate > 0 ? 'Improving' : stats.improvementRate < 0 ? 'Declining' : 'Stable'}
                size="small"
                color={stats.improvementRate > 0 ? 'success' : stats.improvementRate < 0 ? 'error' : 'default'}
                sx={{ mt: 1 }}
              />
            </Box>
          </CardContent>
        </Card>
      </Grid>

      <Grid item xs={12} md={6}>
        <Card>
          <CardContent>
            <Typography variant="h6" gutterBottom>
              Quick Insights
            </Typography>
            <Box>
              <Typography variant="body2" color="text.secondary" gutterBottom>
                Average Calories per Meal
              </Typography>
              <Typography variant="h4">
                {stats.totalAnalyses > 0 ? Math.round(stats.totalCalories / stats.totalAnalyses) : 0}
              </Typography>
            </Box>
            <Box mt={2}>
              <Typography variant="body2" color="text.secondary">
                Health Score Distribution
              </Typography>
              <Box display="flex" gap={1} mt={1}>
                <Chip label="Excellent" size="small" color="success" />
                <Chip label="Good" size="small" color="warning" />
                <Chip label="Needs Work" size="small" color="error" />
              </Box>
            </Box>
          </CardContent>
        </Card>
      </Grid>
    </Grid>
  );
};