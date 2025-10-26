import React from 'react'
import {
  Box,
  Typography,
  LinearProgress,
  Chip
} from '@mui/material'

interface NutrientItemProps {
  name: string
  value: number
  unit: string
  calories?: number
  percentage?: number
  color?: 'primary' | 'secondary' | 'success' | 'info' | 'warning' | 'error'
}

export const NutrientItem: React.FC<NutrientItemProps> = ({
  name,
  value,
  unit,
  calories,
  percentage,
  color = 'primary'
}) => {
  return (
    <Box sx={{ mb: 2, p: 1, border: '1px solid', borderColor: 'grey.200', borderRadius: 1 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
        <Typography variant="body2" fontWeight="medium">
          {name}
        </Typography>
        <Typography variant="body2" fontWeight="bold" color={`${color}.main`}>
          {value} {unit}
        </Typography>
      </Box>

      {percentage && (
        <Box sx={{ mb: 1 }}>
          <LinearProgress
            variant="determinate"
            value={Math.min(percentage, 100)}
            color={color}
            sx={{ height: 6, borderRadius: 3 }}
          />
        </Box>
      )}

      {calories && (
        <Typography variant="caption" color="textSecondary">
          {calories} calories
          {percentage && ` • ${percentage}% of total`}
        </Typography>
      )}
    </Box>
  )
}

export default NutrientItem