import React from 'react'
import {
  Box,
  Paper,
  Typography,
  Grid,
  Card,
  CardContent,
  Chip,
  LinearProgress
} from '@mui/material'
import { AccessTime, CheckCircle, Error } from '@mui/icons-material'
import { AnalysisResult } from '../../../types/analysis'

interface AnalysisResultDisplayProps {
  result: AnalysisResult
  loading?: boolean
  error?: string
}

export const AnalysisResultDisplay: React.FC<AnalysisResultDisplayProps> = ({
  result,
  loading = false,
  error
}) => {
  const formatDate = (date: Date) => {
    return new Intl.DateTimeFormat('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    }).format(date)
  }

  const getScoreColor = (score: number) => {
    if (score >= 80) return 'success'
    if (score >= 60) return 'warning'
    return 'error'
  }

  const getScoreLabel = (score: number) => {
    if (score >= 80) return 'Excellent'
    if (score >= 60) return 'Good'
    if (score >= 40) return 'Fair'
    return 'Needs Improvement'
  }

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight={400}>
        <Box textAlign="center">
          <Typography variant="h6" gutterBottom>
            Processing your meal analysis...
          </Typography>
          <LinearProgress sx={{ width: '100%', maxWidth: 400 }} />
        </Box>
      </Box>
    )
  }

  if (error) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight={400}>
        <Paper sx={{ p: 3, textAlign: 'center', maxWidth: 500 }}>
          <Error color="error" sx={{ fontSize: 48, mb: 2 }} />
          <Typography variant="h6" color="error" gutterBottom>
            Analysis Failed
          </Typography>
          <Typography variant="body2" color="textSecondary">
            {error}
          </Typography>
        </Paper>
      </Box>
    )
  }

  return (
    <Box sx={{ p: 3 }}>
      {/* Header */}
      <Box sx={{ mb: 3, display: 'flex', alignItems: 'center', gap: 2 }}>
        <Typography variant="h4" component="h1" sx={{ flexGrow: 1 }}>
          Meal Analysis Results
        </Typography>
        <Chip
          icon={<AccessTime />}
          label={formatDate(result.processedAt)}
          variant="outlined"
          size="small"
        />
        <Chip
          icon={<CheckCircle />}
          label={`${Math.round(result.confidence * 100)}% Confidence`}
          color={getScoreColor(result.score.overall) as any}
          variant="outlined"
          size="small"
        />
      </Box>

      {/* Overall Score */}
      <Card sx={{ mb: 3 }}>
        <CardContent>
          <Typography variant="h6" gutterBottom>
            Overall Nutrition Score
          </Typography>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            <Typography variant="h3" color={`${getScoreColor(result.score.overall)}.main`}>
              {result.score.overall}/100
            </Typography>
            <Typography variant="subtitle1" color="textSecondary">
              {getScoreLabel(result.score.overall)}
            </Typography>
          </Box>
        </CardContent>
      </Card>

      <Grid container spacing={3}>
        {/* Nutritional Breakdown */}
        <Grid item xs={12} md={6}>
          <Card sx={{ height: '100%' }}>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Nutritional Breakdown
              </Typography>

              <Box sx={{ mb: 2 }}>
                <Typography variant="subtitle2" gutterBottom>
                  Macronutrients
                </Typography>
                <Box sx={{ pl: 2 }}>
                  <Typography variant="body2" color="textSecondary">
                    Protein: {result.analysisData.macronutrients.protein.grams}g
                    ({result.analysisData.macronutrients.protein.calories} cal)
                  </Typography>
                  <Typography variant="body2" color="textSecondary">
                    Carbs: {result.analysisData.macronutrients.carbs.grams}g
                    ({result.analysisData.macronutrients.carbs.calories} cal)
                  </Typography>
                  <Typography variant="body2" color="textSecondary">
                    Fat: {result.analysisData.macronutrients.fat.grams}g
                    ({result.analysisData.macronutrients.fat.calories} cal)
                  </Typography>
                  <Typography variant="body2" color="textSecondary">
                    Fiber: {result.analysisData.macronutrients.fiber.grams}g
                    ({result.analysisData.macronutrients.fiber.calories} cal)
                  </Typography>
                </Box>
              </Box>

              <Box>
                <Typography variant="subtitle2" gutterBottom>
                  Total Calories
                </Typography>
                <Typography variant="h5" color="primary">
                  {result.analysisData.totalCalories} cal
                </Typography>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        {/* Score Categories */}
        <Grid item xs={12} md={6}>
          <Card sx={{ height: '100%' }}>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Score Breakdown
              </Typography>
              <Box>
                {Object.entries(result.score.categories).map(([category, score]) => (
                  <Box key={category} sx={{ mb: 2 }}>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                      <Typography variant="body2" sx={{ textTransform: 'capitalize' }}>
                        {category}
                      </Typography>
                      <Typography variant="body2" fontWeight="bold">
                        {score}/100
                      </Typography>
                    </Box>
                    <LinearProgress
                      variant="determinate"
                      value={score}
                      color={score >= 70 ? 'success' : score >= 40 ? 'warning' : 'error'}
                      sx={{ height: 8, borderRadius: 4 }}
                    />
                  </Box>
                ))}
              </Box>
            </CardContent>
          </Card>
        </Grid>

        {/* Meal Components */}
        <Grid item xs={12} md={6}>
          <Card sx={{ height: '100%' }}>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Identified Meal Components
              </Typography>
              <Box>
                {result.analysisData.ingredients.slice(0, 5).map((ingredient, index) => (
                  <Box key={index} sx={{ mb: 1, p: 1, border: '1px solid', borderColor: 'grey.200', borderRadius: 1 }}>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <Typography variant="body2" fontWeight="medium">
                        {ingredient.name}
                      </Typography>
                      <Chip
                        label={`${Math.round(ingredient.confidence * 100)}%`}
                        size="small"
                        variant="outlined"
                      />
                    </Box>
                    <Typography variant="caption" color="textSecondary">
                      Category: {ingredient.category} • Processing: {ingredient.processing}
                    </Typography>
                  </Box>
                ))}
                {result.analysisData.ingredients.length > 5 && (
                  <Typography variant="caption" color="textSecondary" sx={{ mt: 1 }}>
                    +{result.analysisData.ingredients.length - 5} more ingredients
                  </Typography>
                )}
              </Box>
            </CardContent>
          </Card>
        </Grid>

        {/* Portion Estimates */}
        <Grid item xs={12} md={6}>
          <Card sx={{ height: '100%' }}>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Portion Estimates
              </Typography>
              <Box>
                {result.analysisData.portions.map((portion, index) => (
                  <Box key={index} sx={{ mb: 1, p: 1, bgcolor: 'grey.50', borderRadius: 1 }}>
                    <Typography variant="body2" fontWeight="medium">
                      {portion.foodItem}
                    </Typography>
                    <Typography variant="body2" color="textSecondary">
                      ~{portion.estimatedAmount} {portion.unit}
                      <Typography component="span" variant="caption" sx={{ ml: 1 }}>
                        ({Math.round(portion.confidence * 100)}% confidence)
                      </Typography>
                    </Typography>
                  </Box>
                ))}
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  )
}

export default AnalysisResultDisplay