import React, { useState, useMemo } from 'react';
import {
  Grid,
  Card,
  CardContent,
  CardMedia,
  Typography,
  Chip,
  Box,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Button,
  CircularProgress,
  Alert,
  Pagination
} from '@mui/material';
import { Search, FilterList } from '@mui/icons-material';
import { useHistoryData } from '@/hooks/useHistoryData';
import { HistoryFilter, AnalysisResult } from '@/types';
import { format } from 'date-fns';

export interface HistoryListProps {
  onAnalysisSelect?: (analysis: AnalysisResult) => void;
  pageSize?: number;
}

export const HistoryList: React.FC<HistoryListProps> = ({
  onAnalysisSelect,
  pageSize = 12
}) => {
  const [filters, setFilters] = useState<HistoryFilter>({
    dateRange: 'all',
    scoreRange: 'all',
    searchTerm: ''
  });
  const [page, setPage] = useState(1);

  const {
    analyses,
    loading,
    error,
    hasMore,
    fetchAnalyses,
    loadMore
  } = useHistoryData();

  React.useEffect(() => {
    fetchAnalyses(filters, pageSize);
  }, [filters]);

  const filteredAnalyses = useMemo(() => {
    return analyses.filter(analysis => {
      // Search filter
      if (filters.searchTerm && !analysis.mealName?.toLowerCase().includes(filters.searchTerm.toLowerCase())) {
        return false;
      }

      // Score range filter
      if (filters.scoreRange !== 'all') {
        const score = analysis.score;
        if (filters.scoreRange === 'high' && score < 80) return false;
        if (filters.scoreRange === 'medium' && (score < 60 || score >= 80)) return false;
        if (filters.scoreRange === 'low' && score >= 60) return false;
      }

      return true;
    });
  }, [analyses, filters]);

  const paginatedAnalyses = useMemo(() => {
    const startIndex = (page - 1) * pageSize;
    return filteredAnalyses.slice(startIndex, startIndex + pageSize);
  }, [filteredAnalyses, page, pageSize]);

  const totalPages = Math.ceil(filteredAnalyses.length / pageSize);

  const handleFilterChange = (key: keyof HistoryFilter, value: any) => {
    setFilters(prev => ({ ...prev, [key]: value }));
    setPage(1);
  };

  const getScoreColor = (score: number) => {
    if (score >= 80) return 'success';
    if (score >= 60) return 'warning';
    return 'error';
  };

  const getScoreLabel = (score: number) => {
    if (score >= 80) return 'Excellent';
    if (score >= 60) return 'Good';
    return 'Needs Improvement';
  };

  if (loading && analyses.length === 0) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight={400}>
        <CircularProgress size={60} />
      </Box>
    );
  }

  if (error) {
    return (
      <Alert severity="error" sx={{ mb: 2 }}>
        {error}
      </Alert>
    );
  }

  return (
    <Box>
      {/* Filters Section */}
      <Box sx={{ mb: 3, p: 2, bgcolor: 'background.paper', borderRadius: 1 }}>
        <Grid container spacing={2} alignItems="center">
          <Grid item xs={12} md={4}>
            <TextField
              fullWidth
              placeholder="Search meals..."
              value={filters.searchTerm}
              onChange={(e) => handleFilterChange('searchTerm', e.target.value)}
              InputProps={{
                startAdornment: <Search sx={{ mr: 1, color: 'action.active' }} />
              }}
            />
          </Grid>

          <Grid item xs={12} md={3}>
            <FormControl fullWidth>
              <InputLabel>Date Range</InputLabel>
              <Select
                value={filters.dateRange}
                label="Date Range"
                onChange={(e) => handleFilterChange('dateRange', e.target.value)}
              >
                <MenuItem value="all">All Time</MenuItem>
                <MenuItem value="today">Today</MenuItem>
                <MenuItem value="week">Past Week</MenuItem>
                <MenuItem value="month">Past Month</MenuItem>
                <MenuItem value="custom">Custom Range</MenuItem>
              </Select>
            </FormControl>
          </Grid>

          <Grid item xs={12} md={3}>
            <FormControl fullWidth>
              <InputLabel>Score Range</InputLabel>
              <Select
                value={filters.scoreRange}
                label="Score Range"
                onChange={(e) => handleFilterChange('scoreRange', e.target.value)}
              >
                <MenuItem value="all">All Scores</MenuItem>
                <MenuItem value="high">High (80-100)</MenuItem>
                <MenuItem value="medium">Medium (60-79)</MenuItem>
                <MenuItem value="low">Low (0-59)</MenuItem>
              </Select>
            </FormControl>
          </Grid>

          <Grid item xs={12} md={2}>
            <Button
              fullWidth
              variant="outlined"
              startIcon={<FilterList />}
              onClick={() => setFilters({
                dateRange: 'all',
                scoreRange: 'all',
                searchTerm: ''
              })}
            >
              Clear
            </Button>
          </Grid>
        </Grid>
      </Box>

      {/* Results Count */}
      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
        Showing {filteredAnalyses.length} of {analyses.length} analyses
      </Typography>

      {/* History Grid */}
      {paginatedAnalyses.length === 0 ? (
        <Box textAlign="center" py={8}>
          <Typography variant="h6" color="text.secondary" gutterBottom>
            No analyses found
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Try adjusting your filters or capture your first meal to get started
          </Typography>
        </Box>
      ) : (
        <>
          <Grid container spacing={3}>
            {paginatedAnalyses.map((analysis) => (
              <Grid item xs={12} sm={6} md={4} key={analysis.id}>
                <Card
                  sx={{
                    cursor: 'pointer',
                    transition: 'transform 0.2s, box-shadow 0.2s',
                    '&:hover': {
                      transform: 'translateY(-4px)',
                      boxShadow: 4
                    }
                  }}
                  onClick={() => onAnalysisSelect?.(analysis)}
                >
                  <CardMedia
                    component="img"
                    height="160"
                    image={analysis.imageUrl}
                    alt={analysis.mealName}
                    sx={{ objectFit: 'cover' }}
                  />
                  <CardContent>
                    <Typography variant="h6" noWrap gutterBottom>
                      {analysis.mealName || 'Unknown Meal'}
                    </Typography>

                    <Box display="flex" alignItems="center" mb={1}>
                      <Chip
                        label={`${analysis.score}/100`}
                        color={getScoreColor(analysis.score) as any}
                        size="small"
                        sx={{ mr: 1 }}
                      />
                      <Typography variant="caption" color="text.secondary">
                        {getScoreLabel(analysis.score)}
                      </Typography>
                    </Box>

                    <Typography variant="body2" color="text.secondary" gutterBottom>
                      {format(analysis.createdAt, 'MMM dd, yyyy " h:mm a')}
                    </Typography>

                    {analysis.analysisData?.calories && (
                      <Typography variant="body2" color="text.secondary">
                        {analysis.analysisData.calories} calories
                      </Typography>
                    )}

                    {analysis.analysisData?.nutrition && (
                      <Box display="flex" gap={1} mt={1}>
                        <Typography variant="caption" color="text.secondary">
                          P: {analysis.analysisData.nutrition.protein || 0}g
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          C: {analysis.analysisData.nutrition.carbs || 0}g
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          F: {analysis.analysisData.nutrition.fat || 0}g
                        </Typography>
                      </Box>
                    )}
                  </CardContent>
                </Card>
              </Grid>
            ))}
          </Grid>

          {/* Pagination */}
          {totalPages > 1 && (
            <Box display="flex" justifyContent="center" mt={4}>
              <Pagination
                count={totalPages}
                page={page}
                onChange={(_, newPage) => setPage(newPage)}
                color="primary"
                size="large"
              />
            </Box>
          )}

          {/* Load More for infinite scroll */}
          {hasMore && (
            <Box display="flex" justifyContent="center" mt={3}>
              <Button
                variant="outlined"
                onClick={loadMore}
                disabled={loading}
                startIcon={loading ? <CircularProgress size={16} /> : null}
              >
                {loading ? 'Loading...' : 'Load More'}
              </Button>
            </Box>
          )}
        </>
      )}
    </Box>
  );
};