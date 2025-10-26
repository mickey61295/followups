import React from 'react'
import {
  Box,
  Card,
  CardContent,
  Typography,
  Grid,
  Chip,
  Button,
  IconButton
} from '@mui/material'
import { History, Visibility, TrendingUp, DateRange } from '@mui/icons-material'
import { useAnalysisResults } from '../../hooks/useAnalysisResults'
import { AnalysisResult } from '../../../types/analysis'

interface MealHistoryProps {
  userId: string
  onSelectResult?: (result: AnalysisResult) => void
}

export const MealHistory: React.FC<MealHistoryProps> = ({ userId, onSelectResult }) => {
  const { results, loading, error, refreshResults } = useAnalysisResults(userId)

  const formatDate = (date: Date) => {
    return new Intl.DateTimeFormat('en-US', {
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

  const getScoreIcon = (score: number) => {
    if (score >= 80) return <TrendingUp color="success" />
    if (score >= 60) return <TrendingUp color="warning" />
    return <TrendingUp color="error" />
  }

  const groupResultsByDate = (results: AnalysisResult[]) => {
    const groups: { [key: string]: AnalysisResult[] } = {}

    results.forEach(result => {
      const dateKey = new Date(result.processedAt).toDateString()
      if (!groups[dateKey]) {
        groups[dateKey] = []
      }
      groups[dateKey].push(result)
    })

    return groups
  }

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight={400}>
        <Typography variant="h6">Loading meal history...</Typography>
      </Box>
    )
  }

  if (error) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight={400}>
        <Card sx={{ p: 3, textAlign: 'center', maxWidth: 500 }}>
          <Typography variant="h6" color="error" gutterBottom>
            Failed to Load History
          </Typography>
          <Typography variant="body2" color="textSecondary">
            {error}
          </Typography>
          <Button onClick={refreshResults} variant="outlined" sx={{ mt: 2 }}>
            Try Again
          </Button>
        </Card>
      </Box>
    )
  }

  const groupedResults = groupResultsByDate(results)

  return (
    <Card>
      <CardContent>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
          <Typography variant="h6">
            Meal Analysis History
          </Typography>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            <Chip
              icon={<DateRange />}
              label={`${results.length} Analyses`}
              variant="outlined"
              size="small"
            />
            <Button
              startIcon={<History />}
              onClick={refreshResults}
              size="small"
              variant="outlined"
            >
              Refresh
            </Button>
          </Box>
        </Box>

        <Box sx={{ maxHeight: 600, overflowY: 'auto' }}>
          {Object.entries(groupedResults).map(([date, dateResults]) => (
            <Box key={date} sx={{ mb: 3 }}>
              <Typography variant="subtitle1" gutterBottom sx={{ fontWeight: 'bold' }}>
                {date}
              </Typography>
              <Grid container spacing={2}>
                {dateResults.map((result) => (
                  <Grid item xs={12} sm={6} md={4} key={result.id}>
                    <Card
                      sx={{
                        cursor: 'pointer',
                        transition: 'transform 0.2s, box-shadow 0.2s',
                        '&:hover': {
                          transform: 'translateY(-2px)',
                          boxShadow: 3
                        }
                      }}
                      onClick={() => onSelectResult?.(result)}
                    >
                      <CardContent sx={{ pb: 2 }}>
                        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                          <Typography variant="body2" fontWeight="medium" noWrap>
                            {new Date(result.processedAt).toLocaleTimeString('en-US', {
                              hour: '2-digit',
                              minute: '2-digit'
                            })}
                          </Typography>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                            {getScoreIcon(result.score.overall)}
                            <Chip
                              label={`${result.score.overall}/100`}
                              size="small"
                              color={getScoreColor(result.score.overall) as any}
                              variant="outlined"
                            />
                          </Box>
                        </Box>

                        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                          <Typography variant="caption" color="textSecondary">
                            {result.analysisData.totalCalories} calories
                          </Typography>
                          <Chip
                            icon={<Visibility />}
                            label={`${Math.round(result.confidence * 100)}% confidence`}
                            size="small"
                            variant="outlined"
                          />
                        </Box>

                        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5, mb: 1 }}>
                          {result.analysisData.ingredients.slice(0, 3).map((ingredient, index) => (
                            <Chip
                              key={index}
                              label={ingredient.name}
                              size="small"
                              variant="filled"
                              color="primary"
                              sx={{ fontSize: '0.7rem', height: 20 }}
                            />
                          ))}
                          {result.analysisData.ingredients.length > 3 && (
                            <Chip
                              label={`+${result.analysisData.ingredients.length - 3} more`}
                              size="small"
                              variant="outlined"
                              sx={{ fontSize: '0.7rem', height: 20 }}
                            />
                          )}
                        </Box>

                        <Typography variant="caption" color="textSecondary">
                          {result.analysisData.macronutrients.protein.grams}g protein • {result.analysisData.macronutrients.carbs.grams}g carbs
                        </Typography>
                      </CardContent>
                    </Card>
                  </Grid>
                ))}
              </Grid>
            </Box>
          ))}
        </Box>

        {results.length === 0 && (
          <Box sx={{ textAlign: 'center', py: 8 }}>
            <Typography variant="h6" color="textSecondary" gutterBottom>
              No Analysis History
            </Typography>
            <Typography variant="body2" color="textSecondary">
              Start analyzing meals to build your nutritional history and track your progress over time.
            </Typography>
          </Box>
        )}
      </CardContent>
    </Card>
  )
}

export default MealHistory