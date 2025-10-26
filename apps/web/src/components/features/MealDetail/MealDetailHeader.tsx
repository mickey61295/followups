import React, { useState } from 'react';
import {
  Box,
  Card,
  CardMedia,
  CardContent,
  Typography,
  IconButton,
  Chip,
  Dialog,
  DialogContent,
  Button,
  useTheme,
  useMediaQuery
} from '@mui/material';
import {
  Favorite,
  FavoriteBorder,
  Edit,
  Share,
  ZoomIn,
  ArrowBack
} from '@mui/icons-material';
import { MealDetail } from '@/types';
import { format } from 'date-fns';

export interface MealDetailHeaderProps {
  meal: MealDetail;
  onEdit?: () => void;
  onShare?: () => void;
  onToggleFavorite?: () => void;
  onNavigateBack?: () => void;
  editable?: boolean;
}

export const MealDetailHeader: React.FC<MealDetailHeaderProps> = ({
  meal,
  onEdit,
  onShare,
  onToggleFavorite,
  onNavigateBack,
  editable = true
}) => {
  const [imageDialogOpen, setImageDialogOpen] = useState(false);
  const theme = useTheme();
  const fullScreen = useMediaQuery(theme.breakpoints.down('md'));

  const handleImageClick = () => {
    setImageDialogOpen(true);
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

  return (
    <>
      <Card sx={{ mb: 3 }}>
        {/* Back Button and Actions */}
        <Box sx={{ p: 2, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <Box sx={{ display: 'flex', alignItems: 'center' }}>
            {onNavigateBack && (
              <IconButton onClick={onNavigateBack} sx={{ mr: 1 }}>
                <ArrowBack />
              </IconButton>
            )}
            <Typography variant="h4" component="h1" noWrap>
              {meal.mealName || 'Unknown Meal'}
            </Typography>
          </Box>

          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            {editable && onEdit && (
              <IconButton onClick={onEdit} color="primary">
                <Edit />
              </IconButton>
            )}

            <IconButton onClick={onToggleFavorite} color="error">
              {meal.isFavorite ? <Favorite /> : <FavoriteBorder />}
            </IconButton>

            {onShare && (
              <IconButton onClick={onShare} color="primary">
                <Share />
              </IconButton>
            )}
          </Box>
        </Box>

        {/* Meal Image */}
        <Box sx={{ position: 'relative', cursor: 'pointer' }} onClick={handleImageClick}>
          <CardMedia
            component="img"
            height={300}
            image={meal.imageUrl}
            alt={meal.mealName}
            sx={{ objectFit: 'cover' }}
          />

          {/* Zoom Indicator */}
          <Box
            sx={{
              position: 'absolute',
              bottom: 16,
              right: 16,
              bgcolor: 'rgba(0, 0, 0, 0.6)',
              color: 'white',
              borderRadius: 1,
              p: 1,
              display: 'flex',
              alignItems: 'center',
              gap: 0.5
            }}
          >
            <ZoomIn fontSize="small" />
            <Typography variant="caption">Click to zoom</Typography>
          </Box>

          {/* Score Badge */}
          <Box
            sx={{
              position: 'absolute',
              top: 16,
              right: 16,
              bgcolor: 'rgba(255, 255, 255, 0.9)',
              borderRadius: 2,
              p: 1
            }}
          >
            <Chip
              label={`${meal.score}/100`}
              color={getScoreColor(meal.score) as any}
              size="small"
              sx={{ fontWeight: 'bold' }}
            />
          </Box>
        </Box>

        {/* Basic Information */}
        <CardContent>
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2, mb: 2 }}>
            <Box>
              <Typography variant="caption" color="text.secondary">
                Health Score
              </Typography>
              <Typography variant="h6" color={getScoreColor(meal.score) + '.main'}>
                {getScoreLabel(meal.score)} ({meal.score}/100)
              </Typography>
            </Box>

            <Box>
              <Typography variant="caption" color="text.secondary">
                Analysis Date
              </Typography>
              <Typography variant="h6">
                {format(meal.createdAt, 'MMM dd, yyyy')}
              </Typography>
            </Box>

            <Box>
              <Typography variant="caption" color="text.secondary">
                Analysis Time
              </Typography>
              <Typography variant="h6">
                {format(meal.createdAt, 'h:mm a')}
              </Typography>
            </Box>

            {meal.analysisData?.calories && (
              <Box>
                <Typography variant="caption" color="text.secondary">
                  Calories
                </Typography>
                <Typography variant="h6">
                  {meal.analysisData.calories}
                </Typography>
              </Box>
            )}

            {meal.confidence && (
              <Box>
                <Typography variant="caption" color="text.secondary">
                  Confidence
                </Typography>
                <Typography variant="h6">
                  {Math.round(meal.confidence * 100)}%
                </Typography>
              </Box>
            )}
          </Box>

          {/* Meal Description */}
          {meal.mealDescription && (
            <Box sx={{ mt: 2 }}>
              <Typography variant="h6" gutterBottom>
                Description
              </Typography>
              <Typography variant="body1" color="text.secondary">
                {meal.mealDescription}
              </Typography>
            </Box>
          )}

          {/* Tags or Categories */}
          {(meal.mealType || meal.ingredients) && (
            <Box sx={{ mt: 2 }}>
              <Typography variant="h6" gutterBottom>
                Categories
              </Typography>
              <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                {meal.mealType && (
                  <Chip
                    label={meal.mealType}
                    variant="outlined"
                    size="small"
                    color="primary"
                  />
                )}
                {meal.ingredients?.slice(0, 3).map((ingredient, index) => (
                  <Chip
                    key={index}
                    label={ingredient.name}
                    variant="outlined"
                    size="small"
                  />
                ))}
                {meal.ingredients && meal.ingredients.length > 3 && (
                  <Chip
                    label={`+${meal.ingredients.length - 3} more`}
                    variant="outlined"
                    size="small"
                    color="secondary"
                  />
                )}
              </Box>
            </Box>
          )}
        </CardContent>
      </Card>

      {/* Image Zoom Dialog */}
      <Dialog
        open={imageDialogOpen}
        onClose={() => setImageDialogOpen(false)}
        maxWidth={fullScreen ? 'sm' : 'lg'}
        fullWidth
        PaperProps={{
          sx: {
            bgcolor: 'transparent',
            boxShadow: 'none',
            overflow: 'hidden'
          }
        }}
      >
        <DialogContent sx={{ p: 0, position: 'relative' }}>
          <img
            src={meal.imageUrl}
            alt={meal.mealName}
            style={{
              width: '100%',
              height: 'auto',
              maxHeight: fullScreen ? '70vh' : '90vh',
              objectFit: 'contain'
            }}
          />

          <Button
            onClick={() => setImageDialogOpen(false)}
            sx={{
              position: 'absolute',
              top: 16,
              right: 16,
              minWidth: 'auto',
              p: 1,
              bgcolor: 'rgba(0, 0, 0, 0.6)',
              color: 'white',
              '&:hover': {
                bgcolor: 'rgba(0, 0, 0, 0.8)'
              }
            }}
          >
            
          </Button>
        </DialogContent>
      </Dialog>
    </>
  );
};