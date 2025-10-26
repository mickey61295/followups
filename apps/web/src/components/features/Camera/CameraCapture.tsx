import React, { useState, useRef, useEffect, useCallback } from 'react'
import {
  Box,
  Paper,
  Typography,
  IconButton,
  CircularProgress,
  Button
} from '@mui/material'

interface CameraState {
  stream: MediaStream | null;
  device: 'front' | 'rear';
  error: string | null;
  isCapturing: boolean;
  isCaptured: boolean;
  preview: string | null;
}

const CameraCapture: React.FC = () => {
  const [state, setState] = useState<CameraState>({
    stream: null,
    device: 'front',
    error: null,
    isCapturing: false,
    isCaptured: false,
    preview: null
  })

  const videoRef = useRef<HTMLVideoElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)

  // Start camera stream
  useEffect(() => {
    const startCamera = async () => {
      try {
        const constraints = {
          video: { facingMode: state.device, width: { ideal: 1280, height: 720 } },
          audio: false
        }

        const stream = await navigator.mediaDevices.getUserMedia(constraints)
        setState({ stream, error: null })
      } catch (err: any) {
        console.error('Camera access error:', err)
        setState({ error: err.message || 'Camera access denied' })
      }
    }

    startCamera()
  }, [])

  // Stop camera stream
  const stopCamera = useCallback(() => {
    if (state.stream) {
      state.stream.getTracks().forEach(track => track.stop())
      setState(prev => ({ ...prev, stream: null }))
    }
  }, [state.stream])

  // Switch camera
  const switchCamera = useCallback(() => {
    const newDevice = state.device === 'front' ? 'rear' : 'front'
    setState(prev => ({ ...prev, device: newDevice }))
    stopCamera()
    setTimeout(startCamera, 100)
  }, [state.device])

  // Capture photo
  const capturePhoto = useCallback(() => {
    if (!state.stream || state.isCapturing || state.isCaptured) return

    setState(prev => ({ ...prev, isCapturing: true }))

    const video = videoRef.current
    const canvas = canvasRef.current

    if (!video || !canvas) return

    // Set video source
    video.srcObject = state.stream

    // Draw video frame to canvas
    const context = canvas.getContext('2d')
    if (context) {
      canvas.width = video.videoWidth
      canvas.height = video.videoHeight
      context.drawImage(video, 0, 0, canvas.width, canvas.height)
    }

    // Get image data
    const imageData = canvas.toDataURL('image/jpeg', 0.8)

    setState(prev => ({
      ...prev,
      preview: imageData,
      isCaptured: true,
      isCapturing: false
    }))

    // Reset for next capture
    setTimeout(() => {
      setState(prev => ({
        ...prev,
        isCapturing: false,
        preview: null
      }))
    }, 100)
  }, [state.stream])

  return (
    <Box sx={{ width: '100%', maxWidth: 600, margin: '0 auto' }}>
      <Paper elevation={3} sx={{ p: 2 }}>
        <Typography variant="h6" gutterBottom>
          Camera Capture
        </Typography>

        <Box sx={{ position: 'relative', backgroundColor: '#000', borderRadius: 2 }}>
          <video
            ref={videoRef}
            autoPlay
            muted
            playsInline
            style={{
              width: '100%',
              height: 'auto',
              objectFit: 'cover',
              borderRadius: 2
            }}
          />

          <canvas
            ref={canvasRef}
            style={{ display: 'none' }}
          />
        </Box>

        <Box sx={{ display: 'flex', justifyContent: 'center', my: 2, py: 2 }}>
          {state.error && (
            <Typography color="error.main" align="center">
              {state.error}
            </Typography>
          )}

          <Button
            variant="contained"
            color="primary"
            size="large"
            onClick={capturePhoto}
            disabled={state.isCapturing}
            startIcon={state.isCapturing ? <CircularProgress size={24} color="inherit" /> : undefined}
            sx={{
              minWidth: 200,
              py: 1.5,
              textTransform: 'none',
              fontSize: '1.1rem'
            }}
          >
            {state.isCapturing ? 'Capturing...' : 'Take Photo'}
          </Button>

          <Button
            variant="outlined"
            onClick={switchCamera}
            sx={{ ml: 2 }}
          >
            Switch to {state.device === 'front' ? 'Rear' : 'Front'}
          </Button>
        </Box>
      </Paper>
    </Box>
  );
}

export default CameraCapture;