import { UploadProgress } from '@/types/api'

// Image compression and optimization utilities
export const compressImage = async (file: File, quality: number = 0.8): Promise<Blob> => {
  return new Promise((resolve) => {
    const canvas = document.createElement('canvas')
    const ctx = canvas.getContext('2d')

    const img = new Image()
    img.src = URL.createObjectURL(file)

    img.onload = () => {
      canvas.width = img.width
      canvas.height = img.height

      // Calculate new dimensions to maintain aspect ratio
      const aspectRatio = img.width / img.height
      const maxWidth = 800
      const maxHeight = 600

      let newWidth = img.width
      let newHeight = img.height

      if (newWidth > maxWidth) {
        newWidth = maxWidth
        newHeight = Math.round(maxWidth / aspectRatio)
      }

      if (newHeight > maxHeight) {
        newHeight = maxHeight
        newWidth = Math.round(maxHeight * aspectRatio)
      }

      ctx?.drawImage(img, 0, 0, newWidth, newHeight)
    }

    canvas.toBlob(canvas.toBlob((blob) => {
      if (blob.size < file.size * 0.5) {
        // Compressed image is significantly smaller, use compressed version
        resolve(blob)
      } else {
        resolve(file) // Original image if compression doesn't help much
      }
    }), (error) => {
      reject(new Error('Image compression failed'))
    })
  })
}

export const generateThumbnail = async (file: File, maxWidth: number = 200, maxHeight: number = 150): Promise<Blob> => {
  return new Promise((resolve) => {
    const canvas = document.createElement('canvas')
    const ctx = canvas.getContext('2d')

    const img = new Image()
    img.src = URL.createObjectURL(file)

    img.onload = () => {
      canvas.width = maxWidth
      canvas.height = maxHeight

      // Calculate dimensions to fit within constraints while maintaining aspect ratio
      const aspectRatio = img.width / img.height
      let newWidth = maxWidth
      let newHeight = maxHeight

      if (newWidth / aspectRatio > maxHeight) {
        newHeight = maxHeight
        newWidth = Math.round(maxHeight * aspectRatio)
      }

      ctx?.drawImage(img, 0, 0, newWidth, newHeight)
    }

    canvas.toBlob((blob) => {
      if (blob) {
        resolve(blob)
      } else {
        reject(new Error('Thumbnail generation failed'))
      }
    }, 'image/jpeg', 0.8)
  })
}

export const formatFileSize = (bytes: number): string => {
  if (bytes < 1024) {
    return `${bytes} B`
  } else if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`
  } else if (bytes < 1024 * 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
  } else {
    return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`
  }
}