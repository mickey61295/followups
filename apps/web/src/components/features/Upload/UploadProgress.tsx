import React from 'react'
import { Box, LinearProgress, Typography } from '@mui/material'

interface UploadProgressProps {
  progress: number;
  bytesTransferred: number;
  totalBytes: number;
  status: 'pending' | 'uploading' | 'completed' | 'error';
  error?: string;
}

const UploadProgress: React.FC<UploadProgressProps> = ({
  progress,
  bytesTransferred,
  totalBytes,
  status,
  error
}) => {
  const progressPercentage = totalBytes > 0 ? (progress / totalBytes) * 100 : 0

  const getStatusColor = () => {
    switch (status) {
      case 'pending': return 'info.main'
      case 'uploading': return 'warning.main'
      case 'completed': return 'success.main'
      case 'error': return 'error.main'
      default: return 'info.main'
    }
  }

  const getStatusMessage = () => {
    switch (status) {
      case 'pending': return 'Preparing upload...'
      case 'uploading': return `Uploading... ${Math.round(progressPercentage)}%`
      case 'completed': return 'Upload completed!'
      case 'error': return error || 'Upload failed'
      default: return 'Ready to upload'
    }
  }

  return (
    <Box sx={{ width: '100%', mb: 2 }}>
      <Typography variant="body2" paragraph>
        {getStatusMessage()}
      </Typography>

      <Box sx={{ mt: 1, display: 'flex', alignItems: 'center' }}>
        <LinearProgress
          variant="determinate"
          value={progressPercentage}
          color={getStatusColor()}
          sx={{ width: '100%' }}
        />
      </Box>

      {error && (
        <Typography variant="body2" color="error.main" align="center" paragraph>
          {error}
        </Typography>
      )}
    </Box>
  )
}

export default UploadProgress