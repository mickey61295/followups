import React from 'react'
import {
  Box,
  Card,
  CardContent,
  Typography,
  Grid,
  Chip,
  Button,
  LinearProgress,
  Avatar
} from '@mui/material'
import {
  TrendingUp,
  TrendingDown,
  TrendingFlat,
  RestaurantMenu,
  Assessment,
  Timeline,
  Notifications,
  Person,
  Settings,
  Analytics
} from '@mui/icons-material'
import { useAnalysisResults } from '../../hooks/useAnalysisResults'
import { useAuth } from '../../contexts/AuthContext'

interface DashboardOverviewProps {
  userId: string
}

interface MetricCard {
  title: string
  value: string | number
  subtitle?: string
  icon: React.ReactNode
  trend?: 'up' | 'down' | 'stable'
  trendValue?: number
  color: 'primary' | 'success' | 'warning' | 'error' | 'info'
  onClick?: () => void
}

export const DashboardOverview: React.FC<DashboardOverviewProps> = ({ userId }) => {
  const { user } = useAuth()
  const { results, loading, error } = useAnalysisResults(userId)

  const recentAnalyses = results.slice(0, 6)
  const totalAnalyses = results.length

  // Calculate dashboard metrics
  const calculateMetrics = () => {
    if (results.length === 0) {
      return {
        averageScore: 0,
        totalCalories: 0,
        thisWeekAnalyses: 0,
        improvementRate: 0,
        currentStreak: 0
      }
    }

    const averageScore = Math.round(
      results.reduce((sum, result) => sum + result.score.overall, 0) / results.length
    )

    const totalCalories = results.reduce((sum, result) => sum + result.analysisData.totalCalories, 0)

    const thisWeekStart = new Date()
    thisWeekStart.setDate(thisWeekStart.getDate() - 7)
    const thisWeekAnalyses = results.filter(
      result => new Date(result.processedAt) >= thisWeekStart
    ).length

    // Simple improvement rate calculation (comparing to previous average)
    const improvementRate = results.length > 1 ?
      Math.round(((averageScore - (results[results.length - 1]?.score.overall || 0)) / (results[results.length - 1]?.score.overall || 0)) * 100) : 0

    return {
      averageScore,
      totalCalories,
      thisWeekAnalyses,
      improvementRate,
      currentStreak: 0 // Simplified - would need streak tracking logic
    }
  }

  const metrics = calculateMetrics()

  const metricCards: MetricCard[] = [
    {
      title: 'Overall Score',
      value: `${metrics.averageScore}/100`,
      subtitle: `${totalAnalyses} analyses`,
      icon: <Assessment color="primary" />,
      trend: metrics.improvementRate > 5 ? 'up' : metrics.improvementRate < -5 ? 'down' : 'stable',
      color: metrics.averageScore >= 80 ? 'success' : metrics.averageScore >= 60 ? 'warning' : 'error'
    },
    {
      title: 'This Week',
      value: metrics.thisWeekAnalyses,
      subtitle: 'Meal analyses',
      icon: <Timeline color="info" />,
      color: 'primary'
    },
    {
      title: 'Total Calories',
      value: metrics.totalCalories.toLocaleString(),
      subtitle: 'All time',
      icon: <RestaurantMenu color="secondary" />,
      color: 'secondary'
    },
    {
      title: 'Improvement',
      value: `${metrics.improvementRate > 0 ? '+' : ''}${metrics.improvementRate}%`,
      subtitle: 'vs last period',
      icon: metrics.improvementRate > 0 ? <TrendingUp color="success" /> :
             metrics.improvementRate < 0 ? <TrendingDown color="error" /> : <TrendingFlat color="action" />,
      color: metrics.improvementRate > 5 ? 'success' : metrics.improvementRate < -5 ? 'error' : 'warning'
    },
    {
      title: 'Profile Complete',
      value: user?.profileComplete ? '100%' : '0%',
      subtitle: 'Setup progress',
      icon: <Person color="info" />,
      color: 'info'
    }
  ]

  const getTrendIcon = (trend: string) => {
    switch (trend) {
      case 'up': return <TrendingUp color="success" />
      case 'down': return <TrendingDown color="error" />
      default: return <TrendingFlat color="action" />
    }
  }

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight={400}>
        <Typography variant="h6">Loading dashboard...</Typography>
        <LinearProgress sx={{ width: '100%', maxWidth: 300 }} />
      </Box>
    )
  }

  if (error) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight={400}>
        <Card sx={{ p: 3, textAlign: 'center', maxWidth: 500 }}>
          <Typography variant="h6" color="error" gutterBottom>
            Dashboard Error
          </Typography>
          <Typography variant="body2" color="textSecondary">
            {error}
          </Typography>
          <Button onClick={() => window.location.reload()} variant="outlined" sx={{ mt: 2 }}>
            Try Again
          </Button>
        </Card>
      </Box>
    )
  }

  if (totalAnalyses === 0) {
    return (
      <Box sx={{ p: 3 }}>
        <Typography variant="h4" gutterBottom>
          Welcome to Your Dashboard
        </Typography>
        <Card sx={{ textAlign: 'center', p: 4 }}>
          <CardContent>
            <Avatar sx={{ mb: 2, width: 64, height: 64, bgcolor: 'primary.main', mx: 'auto' }}>
              <Analytics fontSize={32} color="white" />
            </Avatar>
            <Typography variant="h6" gutterBottom>
              Start Your Nutritional Journey
            </Typography>
            <Typography variant="body1" color="textSecondary" sx={{ mb: 3 }}>
              Take photos of your meals to get AI-powered nutritional analysis. Your dashboard will show detailed insights, track your progress, and help you make informed dietary decisions.
            </Typography>
            <Button
              variant="contained"
              size="large"
              startIcon={<RestaurantMenu />}
              onClick={() => window.location.href = '/camera'}
            >
              Analyze Your First Meal
            </Button>
          </CardContent>
        </Card>
      </Box>
    )
  }

  return (
    <Box sx={{ p: 3 }}>
      <Typography variant="h4" gutterBottom>
        Welcome back, {user?.displayName || 'User'}!
      </Typography>

      <Grid container spacing={3}>
        {/* Metrics Cards */}
        <Grid item xs={12}>
          <Grid container spacing={2}>
            {metricCards.map((metric, index) => (
              <Grid item xs={12} sm={6} md={3} key={index}>
                <Card
                  sx={{
                    cursor: metric.onClick ? 'pointer' : 'default',
                    transition: 'transform 0.2s, box-shadow 0.2s',
                    '&:hover': {
                      transform: 'translateY(-2px)',
                      boxShadow: 3
                    }
                  }}
                  onClick={metric.onClick}
                >
                  <CardContent>
                    <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                      <Avatar sx={{ bgcolor: `${metric.color}.main`, mr: 2 }}>
                        {metric.icon}
                      </Avatar>
                      <Box sx={{ textAlign: 'center' }}>
                        <Typography variant="h4" color={`${metric.color}.main`}>
                          {metric.value}
                        </Typography>
                        <Typography variant="body2" color="textSecondary">
                          {metric.title}
                        </Typography>
                      </Box>
                      {metric.trend && (
                        <Box sx={{ mt: 1, display: 'flex', alignItems: 'center', gap: 1 }}>
                          {getTrendIcon(metric.trend)}
                          <Typography variant="caption" color={`${metric.color}.main`}>
                            {metric.trend === 'up' ? 'Improving' :
                             metric.trend === 'down' ? 'Declining' : 'Stable'}
                          </Typography>
                        </Box>
                      )}
                    </Box>
                  </CardContent>
                </Card>
              </Grid>
            ))}
          </Grid>
        </Grid>

        {/* Recent Analyses */}
        <Grid item xs={12} md={8}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                <Typography variant="h6">
                  Recent Analyses
                </Typography>
                <Button
                  size="small"
                  variant="outlined"
                  onClick={() => window.location.href = '/history'}
                >
                  View All
                </Button>
              </Box>

              {recentAnalyses.length > 0 ? (
                <Box>
                  {recentAnalyses.map((analysis, index) => (
                    <Box
                      key={analysis.id}
                      sx={{
                        display: 'flex',
                        alignItems: 'center',
                        py: 1,
                        borderBottom: index < recentAnalyses.length - 1 ? '1px solid' : 'none',
                        borderColor: 'grey.200'
                      }}
                    >
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <Typography variant="body2" fontWeight="medium">
                          {new Date(analysis.processedAt).toLocaleDateString()}
                        </Typography>
                        <Chip
                          label={`${analysis.score.overall}/100`}
                          size="small"
                          color={analysis.score.overall >= 80 ? 'success' :
                                 analysis.score.overall >= 60 ? 'warning' : 'error'}
                          variant="outlined"
                        />
                      </Box>
                      <Box sx={{ textAlign: 'right', ml: 'auto' }}>
                        <Typography variant="caption" color="textSecondary">
                          {analysis.analysisData.totalCalories} cal
                        </Typography>
                      </Box>
                    </Box>
                  ))}
                </Box>
              ) : (
                <Box sx={{ textAlign: 'center', py: 4, color: 'textSecondary' }}>
                  <Typography variant="body1">
                    No recent analyses. Start analyzing meals to see your nutritional trends here!
                  </Typography>
                </Box>
              )}
            </CardContent>
          </Card>
        </Grid>

        {/* Quick Actions */}
        <Grid item xs={12} md={4}>
          <Card>
            <CardContent>
                <Typography variant="h6" gutterBottom>
                  Quick Actions
                </Typography>

                <Button
                  fullWidth
                  variant="outlined"
                  startIcon={<RestaurantMenu />}
                  onClick={() => window.location.href = '/camera'}
                  sx={{ mb: 2 }}
                >
                  Analyze Meal
                </Button>

                <Button
                  fullWidth
                  variant="outlined"
                  startIcon={<Analytics />}
                  onClick={() => window.location.href = '/history'}
                  sx={{ mb: 2 }}
                >
                  View History
                </Button>

                <Button
                  fullWidth
                  variant="outlined"
                  startIcon={<Settings />}
                  onClick={() => window.location.href = '/profile'}
                  sx={{ mb: 2 }}
                >
                  Settings
                </Button>

                <Button
                  fullWidth
                  variant="outlined"
                  startIcon={<Notifications />}
                  onClick={() => window.location.href = '/notifications'}
                >
                  Notifications
                </Button>
              </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  )
}

export default DashboardOverview