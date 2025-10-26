import React from 'react'
import {
  Box,
  Card,
  CardContent,
  Typography,
  Grid,
  List,
  ListItem,
  ListItemText,
  Divider,
  Chip
} from '@mui/material'
import { NutrientItem } from './NutrientItem'
import { NutritionalAnalysis } from '../../../types/analysis'

interface NutritionalBreakdownProps {
  analysis: NutritionalAnalysis
}

export const NutritionalBreakdown: React.FC<NutritionalBreakdownProps> = ({ analysis }) => {
  return (
    <Card>
      <CardContent>
        <Typography variant="h6" gutterBottom>
          Detailed Nutritional Analysis
        </Typography>

        <Grid container spacing={3}>
          {/* Macronutrients */}
          <Grid item xs={12} md={6}>
            <Box>
              <Typography variant="subtitle1" gutterBottom sx={{ fontWeight: 'bold' }}>
                Macronutrients
              </Typography>
              <List>
                <NutrientItem
                  name="Protein"
                  value={analysis.macronutrients.protein.grams}
                  unit="g"
                  calories={analysis.macronutrients.protein.calories}
                  percentage={analysis.macronutrients.protein.percentage}
                  color="primary"
                />
                <NutrientItem
                  name="Carbohydrates"
                  value={analysis.macronutrients.carbs.grams}
                  unit="g"
                  calories={analysis.macronutrients.carbs.calories}
                  percentage={analysis.macronutrients.carbs.percentage}
                  color="info"
                />
                <NutrientItem
                  name="Fat"
                  value={analysis.macronutrients.fat.grams}
                  unit="g"
                  calories={analysis.macronutrients.fat.calories}
                  percentage={analysis.macronutrients.fat.percentage}
                  color="secondary"
                />
                <NutrientItem
                  name="Fiber"
                  value={analysis.macronutrients.fiber.grams}
                  unit="g"
                  calories={analysis.macronutrients.fiber.calories}
                  percentage={analysis.macronutrients.fiber.percentage}
                  color="success"
                />
              </List>
            </Box>
          </Grid>

          {/* Micronutrients */}
          <Grid item xs={12} md={6}>
            <Box>
              <Typography variant="subtitle1" gutterBottom sx={{ fontWeight: 'bold' }}>
                Key Micronutrients
              </Typography>
              <List>
                {analysis.micronutrients.vitamins.slice(0, 4).map((vitamin, index) => (
                  <ListItem key={index}>
                    <ListItemText
                      primary={vitamin.name}
                      secondary={`${vitamin.amount} ${vitamin.unit} (${vitamin.rdiPercentage}% DV)`}
                    />
                    <Chip
                      label={`${Math.round(vitamin.rdiPercentage)}% DV`}
                      size="small"
                      color={vitamin.rdiPercentage >= 100 ? 'success' : 'warning'}
                      variant="outlined"
                    />
                  </ListItem>
                ))}
                {analysis.micronutrients.vitamins.length > 4 && (
                  <ListItem>
                    <ListItemText
                      primary={`+${analysis.micronutrients.vitamins.length - 4} more vitamins`}
                      secondary="See detailed breakdown for complete list"
                    />
                  </ListItem>
                )}
              </List>

              <Divider sx={{ my: 2 }} />

              <Typography variant="subtitle2" gutterBottom>
                Minerals
              </Typography>
              <List>
                {analysis.micronutrients.minerals.slice(0, 3).map((mineral, index) => (
                  <ListItem key={index}>
                    <ListItemText
                      primary={mineral.name}
                      secondary={`${mineral.amount} ${mineral.unit} (${mineral.rdiPercentage}% DV)`}
                    />
                    <Chip
                      label={`${Math.round(mineral.rdiPercentage)}% DV`}
                      size="small"
                      color={mineral.rdiPercentage >= 100 ? 'success' : 'warning'}
                      variant="outlined"
                    />
                  </ListItem>
                ))}
              </List>
            </Box>
          </Grid>

          {/* Food Groups */}
          <Grid item xs={12} md={6}>
            <Box>
              <Typography variant="subtitle1" gutterBottom sx={{ fontWeight: 'bold' }}>
                Food Group Distribution
              </Typography>
              <List>
                {analysis.foodGroups.map((foodGroup, index) => (
                  <ListItem key={index}>
                    <ListItemText
                      primary={foodGroup.category}
                      secondary={`${foodGroup.servings} estimated servings`}
                    />
                    <Box sx={{ minWidth: 100 }}>
                      <Typography variant="body2" textAlign="right" fontWeight="bold">
                        {foodGroup.percentage}%
                      </Typography>
                    </Box>
                  </ListItem>
                ))}
              </List>
            </Box>
          </Grid>

          {/* Allergens */}
          <Grid item xs={12} md={6}>
            <Box>
              <Typography variant="subtitle1" gutterBottom sx={{ fontWeight: 'bold' }}>
                Potential Allergens
              </Typography>
              <List>
                {analysis.allergens.filter(allergen => allergen.present).map((allergen, index) => (
                  <ListItem key={index}>
                    <ListItemText
                      primary={allergen.name}
                      secondary={`Detection confidence: ${Math.round(allergen.confidence * 100)}%`}
                    />
                    <Chip
                      label={allergen.severity}
                      size="small"
                      color={
                        allergen.severity === 'high' ? 'error' :
                        allergen.severity === 'medium' ? 'warning' : 'default'
                      }
                      variant="outlined"
                    />
                  </ListItem>
                ))}
                {analysis.allergens.filter(allergen => !allergen.present).length > 0 && (
                  <ListItem>
                    <ListItemText
                      primary={`${analysis.allergens.filter(a => !a.present).length} allergens not detected`}
                      secondary="Good news for those with allergies"
                    />
                  </ListItem>
                )}
              </List>
            </Box>
          </Grid>
        </Grid>
      </CardContent>
    </Card>
  )
}

export default NutritionalBreakdown