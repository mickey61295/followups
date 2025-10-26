import React from 'react'
import {
  Box,
  Card,
  CardContent,
  Typography,
  Grid,
  LinearProgress,
  Chip,
  List,
  ListItem,
  ListItemText,
  Divider
} from '@mui/material'
import { TrendingUp, Warning, Error, Info } from '@mui/icons-material'
import { NutritionScore, HealthRecommendation } from '../../../types/analysis'

interface NutritionScoreProps {
  score: NutritionScore
  recommendations: HealthRecommendation[]
}

export const NutritionScore: React.FC<NutritionScoreProps> = ({ score, recommendations }) => {
  const getScoreColor = (score: number) => {
    if (score >= 80) return { color: 'success', icon: <TrendingUp />, label: 'Excellent' }
    if (score >= 60) return { color: 'warning', icon: <Warning />, label: 'Good' }
    return { color: 'error', icon: <Error />, label: 'Needs Improvement' }
  }

  const getCategoryProgress = (category: string, value: number) => {
    if (value >= 70) return { color: 'success' as const, label: 'Strong' }
    if (value >= 40) return { color: 'warning' as const, label: 'Moderate' }
    return { color: 'error' as const, label: 'Needs Attention' }
  }

  const scoreInfo = getScoreColor(score.overall)

  return (
    <Card>
      <CardContent>
        <Typography variant="h6" gutterBottom>
          Nutrition Score & Recommendations
        </Typography>

        {/* Overall Score Display */}
        <Box sx={{ textAlign: 'center', mb: 4, p: 3, bgcolor: 'grey.50', borderRadius: 2 }}>
          <Box sx={{ color: `${scoreInfo.color}.main`, mb: 1 }}>
            {scoreInfo.icon}
          </Box>
          <Typography variant="h3" color={`${scoreInfo.color}.main`} sx={{ fontWeight: 'bold' }}>
            {score.overall}/100
          </Typography>
          <Typography variant="h6" color={`${scoreInfo.color}.main`}>
            {scoreInfo.label}
          </Typography>
        </Box>

        {/* Score Categories */}
        <Grid container spacing={3}>
          {Object.entries(score.categories).map(([category, value]) => {
            const progressInfo = getCategoryProgress(category, value)
            return (
              <Grid item xs={12} sm={6} key={category}>
                <Box sx={{ p: 2, border: '1px solid', borderColor: 'grey.200', borderRadius: 1 }}>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                    <Typography variant="body2" sx={{ textTransform: 'capitalize' }}>
                      {category}
                    </Typography>
                    <Chip
                      label={`${value}/100`}
                      size="small"
                      color={progressInfo.color}
                      variant="outlined"
                    />
                  </Box>
                  <LinearProgress
                    variant="determinate"
                    value={value}
                    color={progressInfo.color}
                    sx={{ height: 8, borderRadius: 4, mb: 1 }}
                  />
                  <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                    <Typography variant="caption" color="textSecondary">
                      Progress
                    </Typography>
                    <Typography variant="caption" fontWeight="bold" color={`${progressInfo.color}.main`}>
                      {progressInfo.label}
                    </Typography>
                  </Box>
                </Box>
              </Grid>
            )
          })}
        </Grid>

        <Divider sx={{ my: 3 }} />

        {/* Score Factors */}
        <Box>
          <Typography variant="subtitle1" gutterBottom sx={{ fontWeight: 'bold' }}>
            Key Factors Affecting Your Score
          </Typography>
          <List>
            {score.factors.slice(0, 5).map((factor, index) => (
              <ListItem key={index} sx={{ pl: 0 }}>
                <Box sx={{ width: '100%' }}>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                    <Typography variant="body2" fontWeight="medium">
                      {factor.factor}
                    </Typography>
                    <Typography variant="body2" fontWeight="bold">
                      {factor.score}/100
                    </Typography>
                  </Box>
                  <Typography variant="caption" color="textSecondary">
                    {factor.description}
                  </Typography>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mt: 1 }}>
                    <Typography variant="caption" color="textSecondary">
                      Weight:
                    </Typography>
                    <Chip
                      label={`${factor.weight}`}
                      size="small"
                      variant="outlined"
                    />
                  </Box>
                  <LinearProgress
                    variant="determinate"
                    value={factor.score}
                    sx={{ height: 4, borderRadius: 2 }}
                  />
                </Box>
              </ListItem>
            ))}
            {score.factors.length > 5 && (
              <ListItem sx={{ pl: 0 }}>
                <Typography variant="caption" color="textSecondary">
                  +{score.factors.length - 5} more factors considered
                </Typography>
              </ListItem>
            )}
          </List>
        </Box>

        <Divider sx={{ my: 3 }} />

        {/* Health Recommendations */}
        <Box>
          <Typography variant="subtitle1" gutterBottom sx={{ fontWeight: 'bold' }}>
            Health Recommendations
          </Typography>
          <List>
            {recommendations.map((recommendation, index) => (
              <ListItem key={index} sx={{ pl: 0, mb: 2 }}>
                <Card sx={{ width: '100%' }}>
                  <CardContent sx={{ pb: 2 }}>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 2 }}>
                      <Typography variant="body2" fontWeight="bold">
                        {recommendation.title}
                      </Typography>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <Chip
                          label={recommendation.type}
                          size="small"
                          color={
                            recommendation.type === 'improvement' ? 'warning' :
                            recommendation.type === 'concern' ? 'error' : 'info'
                          }
                          variant="outlined"
                        />
                        <Chip
                          label={recommendation.priority}
                          size="small"
                          color={
                            recommendation.priority === 'high' ? 'error' :
                            recommendation.priority === 'medium' ? 'warning' : 'default'
                          }
                          variant="filled"
                        />
                      </Box>
                    </Box>
                    <Typography variant="body2" color="textSecondary" sx={{ mb: 2 }}>
                      {recommendation.description}
                    </Typography>
                    {recommendation.actionItems.length > 0 && (
                      <Box>
                        <Typography variant="subtitle2" gutterBottom sx={{ fontWeight: 'bold' }}>
                          Action Items:
                        </Typography>
                        {recommendation.actionItems.map((action, actionIndex) => (
                          <Box key={actionIndex} sx={{ display: 'flex', alignItems: 'flex-start', gap: 1, mb: 1 }}>
                            <Info color="info" sx={{ fontSize: 16, mt: 0.5 }} />
                            <Typography variant="body2">
                              {action}
                            </Typography>
                          </Box>
                        ))}
                      </Box>
                    )}
                  </CardContent>
                </Card>
              </ListItem>
            ))}
          </List>
        </Box>
      </CardContent>
    </Card>
  )
}

export default NutritionScore