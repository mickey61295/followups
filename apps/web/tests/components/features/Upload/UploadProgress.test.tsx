import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { vi } from 'vitest'
import UploadProgress from '../UploadProgress'

// Mock the upload context
const mockUploadContext = {
  user: null,
  uploadProgress: { progress: 0, bytesTransferred: 0, totalBytes: 1000, status: 'pending' },
  onProgress: vi.fn()
}

vi.mock('@/contexts/AuthContext', () => ({
  useAuth: () => mockUploadContext
}))

describe('UploadProgress Integration', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('integrates with upload service', async () => {
    const mockService = {
      uploadImage: vi.fn().mockResolvedValue({
        url: 'https://test-image-url',
        filename: 'test-image.jpg'
        size: 1024000
      }),
      uploadImageFromBlob: vi.fn().mockResolvedValue({ url: 'https://test-blob-url', filename: 'test-blob-image.jpg' }),
      resumeUpload: vi.fn().mockResolvedValue({ url: 'https://test-resume-url', filename: 'test-resume-image.jpg' })
    }

    // Mock the upload service
    vi.mock('@/services/storage/imageUpload', () => ({
      ImageUploadService: vi.fn().mockImplementation({
        uploadImage: mockService.uploadImage,
        uploadImageFromBlob: mockService.uploadImageFromBlob,
        resumeUpload: mockService.resumeUpload
      }),
      default: new ImageUploadService()
    }))

    render(
      <div>
        <UploadProgress
          onProgress={vi.fn()}
          progress={25}
          bytesTransferred={2500}
          totalBytes={10000}
          status="uploading"
        />
      </UploadProgress>
    </div>
    )

  it('uploads image and tracks progress', async () => {
      const button = screen.getByRole('button')
      fireEvent.click(button)

      await waitFor(() => {
        expect(mockService.uploadImage).toHaveBeenCalledWith(expect.any(Blob), 'test-filename.jpg')
        expect(mockService.uploadImage).toHaveBeenCalledWith(expect.any(Blob), expect.any(File), expect.any(FormData))
      })

      await waitFor(() => {
        // Check if onProgress was called
        expect(mockUploadContext.onProgress).toHaveBeenCalledWith()
        const calls = mockUploadContext.onProgress.mock.calls
        expect(calls.length).toBeGreaterThan(0)
        expect(calls[calls.length - 1].args[0]).toBe('progress')
        expect(calls[calls.length - 1].args[1]).toBe(25)
      })
    })
  })

  it('resumes interrupted upload', async () => {
    mockService.uploadImage.mockImplementation.uploadImage.mock.calls[0][1].push({ id: 'test-upload-1' })
    mockService.uploadImage.mockImplementation.uploadImage.mock.calls[1][2].push({ reason: 'network_error', uploadTaskId: 'test-upload-1' })

    render(<div>
      <UploadProgress
        onProgress={vi.fn()}
        progress={50}
        bytesTransferred={2500}
        totalBytes={10000}
        status="error"
        error="Network error - upload failed"
      />
      </UploadProgress>
    </div>

    const resumeButton = screen.getByText('Resume')
    fireEvent.click(resumeButton)

    await waitFor(() => {
      expect(mockService.resumeUpload).toHaveBeenCalledWith('test-upload-1', 'Network error')
    })
  })
  })

  it('shows completion state', async () => {
    const completionProgress = { progress: 100, bytesTransferred: 10000, totalBytes: 10000, status: 'completed' }

    mockUploadContext.uploadProgress.value = completionProgress

    render(<UploadProgress
        progress={progress}
        bytesTransferred={bytesTransferred}
        totalBytes={totalBytes}
        status={status}
      />
      </UploadProgress>
    </div>

    await waitFor(() => {
      expect(screen.getByText('Upload completed!')).toBeInTheDocument()
    })
  })

  it('handles upload errors appropriately', async () => {
    const errorProgress = { progress: 25, bytesTransferred: 2500, totalBytes: 10000, status: 'error', error: 'Storage quota exceeded' }

    mockUploadContext.uploadProgress.value = errorProgress

    render(<UploadProgress
        progress={progress}
        bytesTransferred={bytesTransferred}
        totalBytes={totalBytes}
        status={status}
        error={error}
      />
      </UploadProgress>
    await waitFor(() => {
      expect(screen.getByText('Storage quota exceeded')).toBeInTheDocument()
    })
  })
  })
})