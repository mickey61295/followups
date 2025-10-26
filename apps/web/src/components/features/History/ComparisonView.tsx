import React from 'react'
import {
  Box,
  Card,
  CardContent,
  Typography,
  Grid,
  Chip,
  Select,
  MenuItem,
  FormControl,
  InputLabel
} from '@mui/material'
import { Compare, TrendingUp, TrendingDown, Timeline } from '@mui/icons-material'
import { AnalysisResult } from '../../../types/analysis'

interface ComparisonViewProps {
  results: AnalysisResult[]
  selectedResults: string[]
  onSelectionChange: (selectedIds: string[]) => void
}

export const ComparisonView: React.FC<ComparisonViewProps> = ({
  results,
  selectedResults,
  onSelectionChange
}) => {
  const [comparisonMetric, setComparisonMetric] = React.useState<'score' | 'calories' | 'confidence'>('score')

  const availableResults = results.slice(0, 10) // Limit to last 10 results for comparison

  const handleResultToggle = (resultId: string) => {
    const newSelection = selectedResults.includes(resultId)
      ? selectedResults.filter(id => id !== resultId)
      : [...selectedResults, resultId]

    if (newSelection.length <= 4) {
      onSelectionChange(newSelection)
    }
  }

  const getComparisonData = () => {
    const selected = results.filter(r => selectedResults.includes(r.id))

    return selected.map(result => {
      switch (comparisonMetric) {
        case 'score':
          return {
            label: result.processedAt.toLocaleDateString(),
            value: result.score.overall,
            display: `${result.score.overall}/100`
          }
        case 'calories':
          return {
            label: result.processedAt.toLocaleDateString(),
            value: result.analysisData.totalCalories,
            display: `${result.analysisData.totalCalories} cal`
          }
        case 'confidence':
          return {
            label: result.processedAt.toLocaleDateString(),
            value: Math.round(result.confidence * 100),
            display: `${Math.round(result.confidence * 100)}%`
          }
        default:
          return {
            label: result.processedAt.toLocaleDateString(),
            value: 0,
            display: 'N/A'
          }
      }
    })
  }

  const getTrendAnalysis = () => {
    const comparisonData = getComparisonData()
    if (comparisonData.length < 2) return null

    const sorted = [...comparisonData].sort((a, b) => a.value - b.value)
    const latest = sorted[sorted.length - 1]
    const previous = sorted[sorted.length - 2]

    if (!latest || !previous) return null

    const trend = latest.value - previous.value
    const trendPercentage = previous.value !== 0 ? (trend / previous.value) * 100 : 0

    return {
      trend: trend > 0 ? 'improving' : trend < 0 ? 'declining' : 'stable',
      percentage: Math.abs(trendPercentage),
      direction: trend > 0 ? 'up' : trend < 0 ? 'down' : 'stable'
    }
  }

  const comparisonData = getComparisonData()
  const trendAnalysis = getTrendAnalysis()

  return (
    <Card>
      <CardContent>
        <Typography variant="h6" gutterBottom>
          Analysis Comparison
        </Typography>

        {/* Metric Selector */}
        <Box sx={{ mb: 3 }}>
          <FormControl fullWidth>
            <InputLabel>Comparison Metric</InputLabel>
            <Select
              value={comparisonMetric}
              onChange={(e) => setComparisonMetric(e.target.value as 'score' | 'calories' | 'confidence')}
              fullWidth
            >
              <MenuItem value="score">Overall Score</MenuItem>
              <MenuItem value="calories">Total Calories</MenuItem>
              <MenuItem value="confidence">Confidence Level</MenuItem>
            </Select>
          </FormControl>
        </Box>

        {/* Results Selection */}
        <Box sx={{ mb: 3 }}>
          <Typography variant="subtitle1" gutterBottom sx={{ fontWeight: 'bold' }}>
            Select Analyses to Compare (Max 4)
          </Typography>
          <Grid container spacing={2}>
            {availableResults.map((result) => (
              <Grid item xs={12} sm={6} md={3} key={result.id}>
                <Card
                  sx={{
                    cursor: 'pointer',
                    border: selectedResults.includes(result.id) ? '2px solid' : '1px solid',
                    borderColor: selectedResults.includes(result.id) ? 'primary.main' : 'grey.300',
                    bgcolor: selectedResults.includes(result.id) ? 'primary.50' : 'background.paper',
                    transition: 'all 0.2s'
                  }}
                  onClick={() => handleResultToggle(result.id)}
                >
                  <CardContent sx={{ pb: 2, textAlign: 'center' }}>
                    <Typography variant="body2" fontWeight="medium" gutterBottom>
                      {result.processedAt.toLocaleDateString()}
                    </Typography>
                    <Typography variant="h6" color="primary" gutterBottom>
                      {comparisonMetric === 'score' && `${result.score.overall}/100`}
                      {comparisonMetric === 'calories' && `${result.analysisData.totalCalories} cal`}
                      {comparisonMetric === 'confidence' && `${Math.round(result.confidence * 100)}%`}
                    </Typography>
                    {selectedResults.includes(result.id) && (
                      <Chip
                        label="Selected"
                        size="small"
                        color="primary"
                        variant="filled"
                      />
                    )}
                  </CardContent>
                </Card>
              </Grid>
            ))}
          </Grid>
        </Box>

        {/* Comparison Results */}
        {selectedResults.length >= 2 && (
          <Box>
            <Typography variant="subtitle1" gutterBottom sx={{ fontWeight: 'bold' }}>
              Comparison Results
            </Typography>

            {/* Trend Analysis */}
            {trendAnalysis && (
              <Card sx={{ mb: 2, bgcolor: 'grey.50' }}>
                <CardContent>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                    <Typography variant="body2" fontWeight="bold">
                      Trend:
                    </Typography>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      {trendAnalysis.direction === 'up' && <TrendingUp color="success" />}
                      {trendAnalysis.direction === 'down' && <TrendingDown color="error" />}
                      {trendAnalysis.direction === 'stable' && <Timeline color="info" />}
                    </Box>
                    <Typography
                      variant="body2"
                      color={
                        trendAnalysis.direction === 'up' ? 'success.main' :
                        trendAnalysis.direction === 'down' ? 'error.main' : 'info.main'
                      }
                    >
                      {trendAnalysis.trend} ({trendAnalysis.percentage.toFixed(1)}%)
                    </Typography>
                  </Box>
                </CardContent>
              </Card>
            )}

            {/* Comparison Chart */}
            <Card>
              <CardContent>
                <Typography variant="subtitle2" gutterBottom>
                  {comparisonMetric === 'score' ? 'Score Over Time' :
                   comparisonMetric === 'calories' ? 'Calorie Intake Over Time' :
                   'Confidence Levels Over Time'}
                </Typography>
                <Box sx={{ height: 300, position: 'relative' }}>
                  {/* Simple bar chart representation */}
                  <Box sx={{ display: 'flex', alignItems: 'flex-end', height: '100%', gap: 1, px: 2 }}>
                    {comparisonData.map((data, index) => (
                      <Box
                        key={index}
                        sx={{
                          flex: 1,
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: 'center',
                          justifyContent: 'flex-end'
                        }}
                      >
                        <Box
                          sx={{
                            width: '100%',
                            bgcolor: 'primary.main',
                            borderRadius: 1,
                            transition: 'height 0.3s',
                            height: `${(data.value / Math.max(...comparisonData.map(d => d.value))) * 80}%`
                          }}
                        />
                        <Typography variant="caption" sx={{ mt: 1, textAlign: 'center' }}>
                          {data.display}
                        </Typography>
                      </Box>
                    ))}
                  </Box>
                </Box>
              </CardContent>
            </Card>

            {/* Statistical Summary */}
            <Grid container spacing={2} sx={{ mt: 2 }}>
              <Grid item xs={12} sm={6} md={3}>
                <Card>
                  <CardContent>
                    <Typography variant="subtitle2" gutterBottom>
                      Average
                    </Typography>
                    <Typography variant="h5" color="primary">
                      {comparisonMetric === 'score' &&
                        (comparisonData.reduce((sum, d) => sum + d.value, 0) / comparisonData.length).toFixed(1)
                      }
                      {comparisonMetric === 'calories' &&
                        Math.round(comparisonData.reduce((sum, d) => sum + d.value, 0) / comparisonData.length)
                      }
                      {comparisonMetric === 'confidence' &&
                        Math.round(comparisonData.reduce((sum, d) => sum + d.value, 0) / comparisonData.length)
                      }
                      {comparisonMetric === 'score' && '/100'}
                      {comparisonMetric === 'calories' && ' cal'}
                      {comparisonMetric === 'confidence' && '%'}
                    </Typography>
                  </CardContent>
                </Card>
              </Grid>

              <Grid item xs={12} sm={6} md={3}>
                <Card>
                  <CardContent>
                    <Typography variant="subtitle2" gutterBottom>
                      Best
                    </Typography>
                    <Typography variant="h5" color="success.main">
                      {comparisonMetric === 'score' &&
                        Math.max(...comparisonData.map(d => d.value)).toFixed(1)
                      }
                      {comparisonMetric === 'calories' &&
                        Math.max(...comparisonData.map(d => d.value))
                      }
                      {comparisonMetric === 'confidence' &&
                        Math.max(...comparisonData.map(d => d.value))
                      }
                      {comparisonMetric === 'score' && '/100'}
                      {comparisonMetric === 'calories' && ' cal'}
                      {comparisonMetric === 'confidence' && '%'}
                    </Typography>
                  </CardContent>
                </Card>
              </Grid>

              <Grid item xs={12} sm={6} md={3}>
                <Card>
                  <CardContent>
                    <Typography variant="subtitle2" gutterBottom>
                      Worst
                    </Typography>
                    <Typography variant="h5" color="error.main">
                      {comparisonMetric === 'score' &&
                        Math.min(...comparisonData.map(d => d.value)).toFixed(1)
                      }
                      {comparisonMetric === 'calories' &&
                        Math.min(...comparisonData.map(d => d.value))
                      }
                      {comparisonMetric === 'confidence' &&
                        Math.min(...comparisonData.map(d => d.value))
                      }
                      {comparisonMetric === 'score' && '/100'}
                      {comparisonMetric === 'calories' && ' cal'}
                      {comparisonMetric === 'confidence' && '%'}
                    </Typography>
                  </CardContent>
                </Card>
              </Grid>
            </Grid>
          </Box>
        )}

        {selectedResults.length < 2 && (
          <Box sx={{ textAlign: 'center', py: 4, bgcolor: 'grey.50', borderRadius: 1 }}>
            <Compare sx={{ fontSize: 48, color: 'textSecondary', mb: 2 }} />
            <Typography variant="h6" color="textSecondary" gutterBottom>
              Select 2 or more analyses to compare
            </Typography>
            <Typography variant="body2" color="textSecondary">
              Choose multiple meal analyses to see trends and compare your nutritional patterns over time.
            </Typography>
          </Box>
        )}
      </CardContent>
    </Card>
  )
}

export default ComparisonView