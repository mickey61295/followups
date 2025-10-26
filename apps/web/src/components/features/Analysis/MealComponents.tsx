import React from 'react'
import {
  Box,
  Card,
  CardContent,
  Typography,
  Grid,
  Chip,
  List,
  ListItem,
  ListItemText,
  Divider,
  Avatar,
  IconButton
} from '@mui/material'
import { Info, ExpandMore } from '@mui/icons-material'
import { NutritionalAnalysis } from '../../../types/analysis'

interface MealComponentsProps {
  analysis: NutritionalAnalysis
}

export const MealComponents: React.FC<MealComponentsProps> = ({ analysis }) => {
  const [expandedIngredient, setExpandedIngredient] = React.useState<string | null>(null)

  const getProcessingColor = (processing: string) => {
    switch (processing) {
      case 'whole': return 'success'
      case 'processed': return 'warning'
      default: return 'default'
    }
  }

  const getProcessingLabel = (processing: string) => {
    switch (processing) {
      case 'whole': return 'Whole Food'
      case 'processed': return 'Processed'
      default: return 'Unknown'
    }
  }

  const getIngredientIcon = (category: string) => {
    // Simple icon mapping based on food category
    const firstLetter = category.charAt(0).toUpperCase()
    return firstLetter
  }

  return (
    <Card>
      <CardContent>
        <Typography variant="h6" gutterBottom>
          Meal Component Analysis
        </Typography>

        <Grid container spacing={2}>
          {/* Main Ingredients */}
          <Grid item xs={12} md={8}>
            <Box>
              <Typography variant="subtitle1" gutterBottom sx={{ fontWeight: 'bold' }}>
                Identified Ingredients ({analysis.ingredients.length})
              </Typography>
              <List>
                {analysis.ingredients.slice(0, 8).map((ingredient, index) => (
                  <ListItem
                    key={index}
                    sx={{
                      border: '1px solid',
                      borderColor: 'grey.200',
                      borderRadius: 1,
                      mb: 1
                    }}
                  >
                    <Avatar sx={{ mr: 2, bgcolor: 'primary.main' }}>
                      {getIngredientIcon(ingredient.category)}
                    </Avatar>
                    <ListItemText
                      primary={
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                          <Typography variant="body2" fontWeight="medium">
                            {ingredient.name}
                          </Typography>
                          <Chip
                            label={`${Math.round(ingredient.confidence * 100)}%`}
                            size="small"
                            color={ingredient.confidence > 0.8 ? 'success' : ingredient.confidence > 0.6 ? 'warning' : 'default'}
                            variant="outlined"
                          />
                        </Box>
                      }
                      secondary={
                        <Box>
                          <Typography variant="caption" display="block">
                            Category: {ingredient.category}
                          </Typography>
                          <Typography variant="caption" display="block">
                            Processing: {getProcessingLabel(ingredient.processing)}
                          </Typography>
                        </Box>
                      }
                    />
                    <IconButton
                      edge="end"
                      onClick={() => setExpandedIngredient(expandedIngredient === ingredient.name ? null : ingredient.name)}
                    >
                      <ExpandMore />
                    </IconButton>
                  </ListItem>
                ))}
              </List>

              {analysis.ingredients.length > 8 && (
                <Box sx={{ textAlign: 'center', mt: 2 }}>
                  <Typography variant="body2" color="textSecondary">
                    +{analysis.ingredients.length - 8} more ingredients detected
                  </Typography>
                </Box>
              )}

              {/* Expanded Ingredient Details */}
              {expandedIngredient && (
                <Box sx={{ mt: 2, p: 2, bgcolor: 'grey.50', borderRadius: 1 }}>
                  <Typography variant="subtitle2" gutterBottom>
                    {expandedIngredient} Details
                  </Typography>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                    <Info color="info" />
                    <Typography variant="body2">
                      Confidence: {Math.round(
                        analysis.ingredients.find(i => i.name === expandedIngredient)?.confidence || 0
                      ) * 100}%
                    </Typography>
                  </Box>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <Chip
                      label={getProcessingLabel(
                        analysis.ingredients.find(i => i.name === expandedIngredient)?.processing || 'unknown'
                      )}
                      size="small"
                      color={getProcessingColor(
                        analysis.ingredients.find(i => i.name === expandedIngredient)?.processing || 'unknown'
                      ) as any}
                      variant="outlined"
                    />
                  </Box>
                </Box>
              )}
            </Box>
          </Grid>

          {/* Processing Summary */}
          <Grid item xs={12} md={4}>
            <Box>
              <Typography variant="subtitle1" gutterBottom sx={{ fontWeight: 'bold' }}>
                Processing Analysis
              </Typography>

              <Box sx={{ mb: 3 }}>
                <Typography variant="body2" gutterBottom>
                  Food Processing Breakdown
                </Typography>
                {Object.entries(
                  analysis.ingredients.reduce((acc, ingredient) => {
                    acc[ingredient.processing] = (acc[ingredient.processing] || 0) + 1
                    return acc
                  }, {} as Record<string, number>)
                ).map(([processing, count]) => (
                  <Box key={processing} sx={{ mb: 2, display: 'flex', justifyContent: 'space-between' }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <Chip
                        label={getProcessingLabel(processing)}
                        size="small"
                        color={getProcessingColor(processing) as any}
                        variant="outlined"
                      />
                      <Typography variant="body2">
                        {count} items
                      </Typography>
                    </Box>
                    <Typography variant="body2" fontWeight="bold">
                      {Math.round((count / analysis.ingredients.length) * 100)}%
                    </Typography>
                  </Box>
                ))}
              </Box>

              <Box sx={{ mb: 3 }}>
                <Typography variant="body2" gutterBottom>
                  Confidence Distribution
                </Typography>
                <Box>
                  {[
                    { range: 'High (80%+)', count: 0, color: 'success' },
                    { range: 'Medium (60-79%)', count: 0, color: 'warning' },
                    { range: 'Low (below 60%)', count: 0, color: 'error' }
                  ].map((bucket, index) => {
                    const bucketCount = analysis.ingredients.filter(
                      i => bucket.range === 'High (80%+)' && i.confidence >= 0.8 ||
                      bucket.range === 'Medium (60-79%)' && i.confidence >= 0.6 && i.confidence < 0.8 ||
                      bucket.range === 'Low (below 60%)' && i.confidence < 0.6
                    ).length

                    return (
                      <Box key={index} sx={{ mb: 1 }}>
                        <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                          <Typography variant="caption">{bucket.range}</Typography>
                          <Typography variant="body2" fontWeight="bold" color={`${bucket.color}.main`}>
                            {bucketCount} items
                          </Typography>
                        </Box>
                        <Box
                          sx={{
                            height: 8,
                            bgcolor: `${bucket.color}.main`,
                            borderRadius: 1,
                            width: `${(bucketCount / analysis.ingredients.length) * 100}%`
                          }}
                        />
                      </Box>
                    )
                  })}
                </Box>
              </Box>
            </Box>
          </Grid>
        </Grid>
      </CardContent>
    </Card>
  );
}

export default MealComponents;