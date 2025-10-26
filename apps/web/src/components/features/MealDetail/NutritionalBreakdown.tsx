import React from 'react';
import {
  Card,
  CardContent,
  Typography,
  Box,
  Grid,
  LinearProgress,
  Chip,
  List,
  ListItem,
  ListItemText,
  ListItemIcon,
  Divider,
  useTheme
} from '@mui/material';
import {
  Restaurant,
  LocalFireDepartment,
  FitnessCenter,
  Grain,
  Opacity,
  Egg,
  WaterDrop
} from '@mui/icons-material';
import { MealDetail } from '@/types';

export interface NutritionalBreakdownProps {
  meal: MealDetail;
  showInsights?: boolean;
}

export const NutritionalBreakdown: React.FC<NutritionalBreakdownProps> = ({
  meal,
  showInsights = true
}) => {
  const theme = useTheme();

  const nutrition = meal.analysisData?.nutrition || {};
  const calories = meal.analysisData?.calories || 0;

  const getDailyValuePercentage = (amount: number, dailyValue: number) => {
    return Math.min(Math.round((amount / dailyValue) * 100), 100);
  };

  const getProgressColor = (percentage: number) => {
    if (percentage <= 50) return 'success';
    if (percentage <= 80) return 'warning';
    return 'error';
  };

  const dailyValues = {
    protein: 50, // grams
    carbs: 300, // grams
    fat: 65, // grams
    fiber: 25, // grams
    sodium: 2300, // mg
    sugar: 50 // grams
  };

  const macronutrients = [
    {
      name: 'Protein',
      value: nutrition.protein || 0,
      unit: 'g',
      dailyValue: dailyValues.protein,
      icon: <FitnessCenter />,
      color: 'primary',
      description: 'Builds and repairs tissues'
    },
    {
      name: 'Carbohydrates',
      value: nutrition.carbs || 0,
      unit: 'g',
      dailyValue: dailyValues.carbs,
      icon: <Grain />,
      color: 'secondary',
      description: 'Primary energy source'
    },
    {
      name: 'Fat',
      value: nutrition.fat || 0,
      unit: 'g',
      dailyValue: dailyValues.fat,
      icon: <Opacity />,
      color: 'warning',
      description: 'Energy storage and hormone production'
    }
  ];

  const micronutrients = [
    {
      name: 'Fiber',
      value: nutrition.fiber || 0,
      unit: 'g',
      dailyValue: dailyValues.fiber,
      icon: <Grain />,
      description: 'Digestive health'
    },
    {
      name: 'Sugar',
      value: nutrition.sugar || 0,
      unit: 'g',
      dailyValue: dailyValues.sugar,
      icon: <Egg />,
      description: 'Quick energy source'
    },
    {
      name: 'Sodium',
      value: nutrition.sodium || 0,
      unit: 'mg',
      dailyValue: dailyValues.sodium,
      icon: <WaterDrop />,
      description: 'Fluid balance'
    }
  ];

  const totalMacronutrients = macronutrients.reduce((sum, macro) => sum + macro.value, 0);
  const proteinPercentage = totalMacronutrients > 0 ? (nutrition.protein || 0) / totalMacronutrients * 100 : 0;
  const carbsPercentage = totalMacronutrients > 0 ? (nutrition.carbs || 0) / totalMacronutrients * 100 : 0;
  const fatPercentage = totalMacronutrients > 0 ? (nutrition.fat || 0) / totalMacronutrients * 100 : 0;

  const getInsight = () => {
    if (meal.score >= 80) {
      return "Excellent nutritional balance! This meal provides a great mix of macronutrients with appropriate calorie content.";
    } else if (meal.score >= 60) {
      return "Good nutritional profile with room for improvement. Consider adjusting portion sizes or adding more vegetables.";
    } else {
      return "This meal could benefit from nutritional improvements. Try reducing processed ingredients and adding more whole foods.";
    }
  };

  return (
    <Grid container spacing={3}>
      {/* Overview Cards */}
      <Grid item xs={12} md={4}>
        <Card>
          <CardContent>
            <Box display="flex" alignItems="center" mb={2}>
              <LocalFireDirectory color="error" sx={{ mr: 1 }} />
              <Typography variant="h6">Calories</Typography>
            </Box>
            <Typography variant="h3" color="error.main" gutterBottom>
              {calories}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Total Energy
            </Typography>
          </CardContent>
        </Card>
      </Grid>

      <Grid item xs={12} md={4}>
        <Card>
          <CardContent>
            <Box display="flex" alignItems="center" mb={2}>
              <Restaurant color="primary" sx={{ mr: 1 }} />
              <Typography variant="h6">Health Score</Typography>
            </Box>
            <Typography variant="h3" color="primary.main" gutterBottom>
              {meal.score}/100
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Nutritional Quality
            </Typography>
          </CardContent>
        </Card>
      </Grid>

      <Grid item xs={12} md={4}>
        <Card>
          <CardContent>
            <Box display="flex" alignItems="center" mb={2}>
              <FitnessCenter color="success" sx={{ mr: 1 }} />
              <Typography variant="h6">Protein</Typography>
            </Box>
            <Typography variant="h3" color="success.main" gutterBottom>
              {nutrition.protein || 0}g
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Building Blocks
            </Typography>
          </CardContent>
        </Card>
      </Grid>

      {/* Macronutrients */}
      <Grid item xs={12} md={6}>
        <Card>
          <CardContent>
            <Typography variant="h6" gutterBottom>
              Macronutrients
            </Typography>

            {macronutrients.map((macro) => {
              const percentage = getDailyValuePercentage(macro.value, macro.dailyValue);
              return (
                <Box key={macro.name} mb={3}>
                  <Box display="flex" justifyContent="space-between" alignItems="center" mb={1}>
                    <Box display="flex" alignItems="center">
                      <Box color={`${macro.color}.main`} mr={1}>
                        {macro.icon}
                      </Box>
                      <Typography variant="body1" fontWeight="medium">
                        {macro.name}
                      </Typography>
                    </Box>
                    <Box textAlign="right">
                      <Typography variant="body1" fontWeight="bold">
                        {macro.value}{macro.unit}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {percentage}% DV
                      </Typography>
                    </Box>
                  </Box>

                  <LinearProgress
                    variant="determinate"
                    value={percentage}
                    color={getProgressColor(percentage) as any}
                    sx={{
                      height: 8,
                      borderRadius: 4,
                      backgroundColor: 'grey.200',
                      '& .MuiLinearProgress-bar': {
                        borderRadius: 4
                      }
                    }}
                  />

                  <Typography variant="caption" color="text.secondary" sx={{ mt: 0.5, display: 'block' }}>
                    {macro.description}
                  </Typography>
                </Box>
              );
            })}

            {/* Macronutrient Distribution */}
            <Box mt={3}>
              <Typography variant="subtitle2" gutterBottom>
                Macronutrient Distribution
              </Typography>
              <Box display="flex" gap={1}>
                <Chip
                  label={`Protein ${Math.round(proteinPercentage)}%`}
                  size="small"
                  color="primary"
                />
                <Chip
                  label={`Carbs ${Math.round(carbsPercentage)}%`}
                  size="small"
                  color="secondary"
                />
                <Chip
                  label={`Fat ${Math.round(fatPercentage)}%`}
                  size="small"
                  color="warning"
                />
              </Box>
            </Box>
          </CardContent>
        </Card>
      </Grid>

      {/* Micronutrients */}
      <Grid item xs={12} md={6}>
        <Card>
          <CardContent>
            <Typography variant="h6" gutterBottom>
              Additional Nutrients
            </Typography>

            <List>
              {micronutrients.map((nutrient, index) => {
                const percentage = getDailyValuePercentage(nutrient.value, nutrient.dailyValue);
                return (
                  <React.Fragment key={nutrient.name}>
                    <ListItem>
                      <ListItemIcon>
                        <Box color="text.secondary">{nutrient.icon}</Box>
                      </ListItemIcon>
                      <ListItemText
                        primary={
                          <Box display="flex" justifyContent="space-between" alignItems="center">
                            <Typography variant="body1">{nutrient.name}</Typography>
                            <Box textAlign="right">
                              <Typography variant="body2" fontWeight="bold">
                                {nutrient.value}{nutrient.unit}
                              </Typography>
                              <Typography variant="caption" color="text.secondary">
                                {percentage}% DV
                              </Typography>
                            </Box>
                          </Box>
                        }
                        secondary={nutrient.description}
                      />
                    </ListItem>
                    {index < micronutrients.length - 1 && <Divider />}
                  </React.Fragment>
                );
              })}
            </List>
          </CardContent>
        </Card>
      </Grid>

      {/* Insights */}
      {showInsights && (
        <Grid item xs={12}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Nutritional Insights
              </Typography>

              <Box mb={2}>
                <Chip
                  label={meal.score >= 80 ? 'Excellent Choice' : meal.score >= 60 ? 'Good Option' : 'Consider Alternatives'}
                  color={meal.score >= 80 ? 'success' : meal.score >= 60 ? 'warning' : 'error'}
                  sx={{ mb: 2 }}
                />
              </Box>

              <Typography variant="body1" paragraph>
                {getInsight()}
              </Typography>

              {/* Recommendations */}
              <Box mt={2}>
                <Typography variant="subtitle2" gutterBottom>
                  Recommendations
                </Typography>
                <List dense>
                  {nutrition.protein && nutrition.protein < 20 && (
                    <ListItem>
                      <ListItemText
                        primary="Add more protein-rich foods like lean meat, fish, beans, or tofu."
                      />
                    </ListItem>
                  )}
                  {nutrition.fiber && nutrition.fiber < 5 && (
                    <ListItem>
                      <ListItemText
                        primary="Include more fiber-rich vegetables, whole grains, or legumes."
                      />
                    </ListItem>
                  )}
                  {calories > 800 && (
                    <ListItem>
                      <ListItemText
                        primary="Consider portion control as this meal is high in calories."
                      />
                    </ListItem>
                  )}
                  {nutrition.sodium && nutrition.sodium > 600 && (
                    <ListItem>
                      <ListItemText
                        primary="Reduce sodium by using less salt and processed ingredients."
                      />
                    </ListItem>
                  )}
                </List>
              </Box>
            </CardContent>
          </Card>
        </Grid>
      )}
    </Grid>
  );
};