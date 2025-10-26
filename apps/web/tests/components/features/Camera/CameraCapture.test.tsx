import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { vi } from 'vitest'
import CameraCapture from '../CameraCapture'

// Mock getUserMedia
const mockGetUserMedia = vi.fn()
const mockStream = {
  getTracks: vi.fn(() => []),
  getVideoTracks: vi.fn(() => [])
}

vi.mock(navigator, 'mediaDevices', () => ({
  getUserMedia: mockGetUserMedia.mockResolvedValue({
    video: mockStream
  })
}))

describe('CameraCapture', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('requests camera permissions on mount', () => {
    render(<CameraCapture />)

    // Wait for useEffect to run
    await waitFor(() => {
      expect(mockGetUserMedia).toHaveBeenCalledWith({
        video: { facingMode: 'environment', width: { ideal: 1280, height: 720 } },
        audio: false
      })
    })
  })

  it('displays camera preview', () => {
    const video = screen.getByRole('video')
    expect(video).toBeInTheDocument()
    expect(video).toHaveAttribute('autoplay')
    expect(video).toHaveAttribute('playsinline')
  })

  it('shows capture button', () => {
    render(<CameraCapture />)

    const button = screen.getByRole('button')
    expect(button).toBeInTheDocument()
    expect(screen.getByText('Take Photo')).toBeInTheDocument()
  })

  it('shows switch camera button', () => {
    render(<CameraCapture />)

    const switchButton = screen.getByText(/Switch to \w+/)
    expect(switchButton).toBeInTheDocument()
  })

  it('captures photo when button clicked', async () => {
    const mockCanvas = {
      getContext: vi.fn(() => ({
        drawImage: vi.fn(),
        toDataURL: vi.fn(() => 'data:image/jpeg;base64,test')
      })),
      width: 640,
      height: 480
    }

    // Mock canvas ref
    vi.mock('react', 'useRef', () => ({
      current: { current: mockCanvas }
    }))

    render(<CameraCapture />)

    const button = screen.getByRole('button')
    fireEvent.click(button)

    await waitFor(() => {
      expect(mockCanvas.getContext).toHaveBeenCalled()
      expect(mockCanvas.current.width).toBe(640)
      expect(mockCanvas.current.height).toBe(480)
    })
  })

  it('handles camera capture success', async () => {
    const mockCanvas = {
      getContext: vi.fn(() => ({
        drawImage: vi.fn(),
        toDataURL: vi.fn(() => 'data:image/jpeg;base64,captured')
      }))
    }

    // Mock canvas ref
    vi.mock('react', 'useRef', () => ({
      current: { current: mockCanvas }
    }))

    render(<CameraCapture />)

    const button = screen.getByRole('button')
    fireEvent.click(button)

    await waitFor(() => {
      expect(mockCanvas.getContext()).toHaveBeenCalled()
      expect(mockCanvas.current.width).toBe(640)
      expect(mockCanvas.current.height).toBe(480)
    })
  })

  it('displays captured photo preview', async () => {
    const mockCanvas = {
      getContext: vi.fn(() => ({
        drawImage: vi.fn(),
        toDataURL: vi.fn(() => 'data:image/jpeg;base64,captured')
      }))
    }

    // Mock canvas ref
    vi.mock('react', 'useRef', () => ({
      current: { current: mockCanvas }
    }))

    render(<CameraCapture />)

    const button = screen.getByRole('button')
    fireEvent.click(button)

    await waitFor(() => {
      // The preview should be set with the captured image
      // In a real implementation, this would check if a preview element shows the captured image
      expect(mockCanvas.toDataURL).toHaveBeenCalledWith('image/jpeg', 0.8)
    })
  })
})