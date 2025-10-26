import { storage } from '../config/firebase'
import { Storage } from '@google-cloud/storage'
import * as admin from 'firebase-admin'
import { WorkflowOrchestrator } from '../services/workflow/workflowOrchestrator'
import { ImageProcessor } from '../utils/imageProcessor'
import { ImageMetadata } from '../models/workflow'

const storageClient = new Storage()

/**
 * Firebase Cloud Function triggered by new image uploads
 * Automatically initiates AI analysis workflow
 */
export const onImageUpload = async (object: any, context: any) => {
  try {
    // Validate the object and context
    if (!isValidUploadEvent(object, context)) {
      console.log('Invalid upload event, skipping')
      return null
    }

    const { bucketName, name, contentType, size, timeCreated } = object
    const userId = extractUserIdFromPath(name)

    if (!userId) {
      console.log('No user ID found in path:', name)
      return null
    }

    // Get image metadata
    const imageMetadata = await generateImageMetadata(object)

    // Get download URL
    const imageUrl = await getDownloadUrl(bucketName, name)

    // Create analysis request
    const analysisRequest = {
      userId,
      imageUrl,
      imageMetadata,
      status: 'pending' as const,
      priority: determinePriority(object, context),
      createdAt: new Date(),
      updatedAt: new Date(),
      retryCount: 0,
      provider: 'auto', // Will be determined by workflow orchestrator
      options: {}
    }

    // Store analysis request in database
    await storeAnalysisRequest(analysisRequest)

    // Trigger workflow orchestrator
    const workflowOrchestrator = new WorkflowOrchestrator()
    await workflowOrchestrator.startAnalysis(analysisRequest.id)

    console.log(`Analysis workflow started for image: ${name}, user: ${userId}`)

    return null
  } catch (error) {
    console.error('Error in image upload trigger:', error)
    await handleTriggerError(error, object, context)
    return null
  }
}

/**
 * Validates that the upload event is for image analysis
 */
function isValidUploadEvent(object: any, context: any): boolean {
  // Check if it's an object creation event
  if (context.eventType !== 'google.storage.object.finalize') {
    return false
  }

  // Check if it's an image file
  const validContentTypes = [
    'image/jpeg',
    'image/jpg',
    'image/png',
    'image/webp',
    'image/bmp',
    'image/tiff'
  ]

  if (!object.contentType || !validContentTypes.includes(object.contentType)) {
    return false
  }

  // Check file size (prevent processing of extremely large files)
  const maxSize = 50 * 1024 * 1024 // 50MB
  if (object.size > maxSize) {
    return false
  }

  // Check if path is correct (should be in user uploads)
  const pathPattern = /^uploads\/([^\/]+)\/images\/(.+)$/
  return pathPattern.test(object.name)
}

/**
 * Extract user ID from storage path
 * Path pattern: uploads/{userId}/images/{filename}
 */
function extractUserIdFromPath(filePath: string): string | null {
  const match = filePath.match(/^uploads\/([^\/]+)\/images\/(.+)$/)
  return match ? match[1] : null
}

/**
 * Generate metadata for the uploaded image
 */
async function generateImageMetadata(object: any): Promise<ImageMetadata> {
  const { name, size, contentType, timeCreated, generation } = object

  // Get additional image properties if available
  let dimensions, dominantColors, foodImageCheck

  try {
    // Try to get image dimensions
    dimensions = await getImageDimensions(object)
  } catch (error) {
    console.log('Could not get image dimensions:', error)
  }

  try {
    // Generate thumbnail for preview
    const thumbnailUrl = await generateThumbnail(object)

    imageMetadata = {
      filename: name.split('/').pop() || 'unknown',
      size,
      format: contentType?.split('/')[1] || 'unknown',
      dimensions,
      uploadedAt: new Date(timeCreated || generation),
      thumbnailUrl,
      dominantColors: dominantColors || [],
      isFoodImage: foodImageCheck?.isFood || null,
      foodConfidence: foodImageCheck?.confidence || null
    }
  } catch (error) {
    console.log('Could not generate thumbnail:', error)

    imageMetadata = {
      filename: name.split('/').pop() || 'unknown',
      size,
      format: contentType?.split('/')[1] || 'unknown',
      uploadedAt: new Date(timeCreated || generation),
      dimensions,
      dominantColors: [],
      isFoodImage: null,
      foodConfidence: null
    }
  }

  return imageMetadata
}

/**
 * Get image dimensions from storage object
 */
async function getImageDimensions(object: any): Promise<{ width: number; height: number } | null> {
  try {
    // For now, return null. In a real implementation, you would:
    // 1. Download a small portion of the image
    // 2. Use a library like 'sharp' to get dimensions
    // 3. Cache the results
    return null
  } catch (error) {
    return null
  }
}

/**
 * Generate thumbnail for preview
 */
async function generateThumbnail(object: any): Promise<string | null> {
  try {
    const { bucket, name } = object

    // Generate thumbnail filename
    const thumbnailName = `thumbnails/${name.replace(/^uploads\//, '')}`

    // For now, return the original URL. In a real implementation:
    // 1. Download the image
    // 2. Resize using 'sharp'
    // 3. Upload thumbnail to storage
    // 4. Return thumbnail URL

    return `gs://${bucket}/${thumbnailName}`
  } catch (error) {
    console.error('Error generating thumbnail:', error)
    return null
  }
}

/**
 * Get download URL for the uploaded image
 */
async function getDownloadUrl(bucketName: string, fileName: string): Promise<string> {
  const file = storageClient.bucket(bucketName).file(fileName)

  // Generate a signed URL that's valid for 1 hour
  const [url] = await file.getSignedUrl({
    action: 'read',
    expires: Date.now() + 60 * 60 * 1000, // 1 hour
  })

  return url
}

/**
 * Determine processing priority based on upload context
 */
function determinePriority(object: any, context: any): 'low' | 'normal' | 'high' {
  const { size, contentType } = object

  // High priority for small images (likely quick processing)
  if (size < 2 * 1024 * 1024) { // < 2MB
    return 'high'
  }

  // Normal priority for medium images
  if (size < 10 * 1024 * 1024) { // < 10MB
    return 'normal'
  }

  // Low priority for large images
  return 'low'
}

/**
 * Store analysis request in Firestore
 */
async function storeAnalysisRequest(request: any): Promise<string> {
  const analysisId = generateAnalysisId()

  const analysisRequest = {
    ...request,
    id: analysisId
  }

  await admin.firestore()
    .collection('analysis_requests')
    .doc(analysisId)
    .set(analysisRequest)

  return analysisId
}

/**
 * Generate unique analysis request ID
 */
function generateAnalysisId(): string {
  return `analysis_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
}

/**
 * Handle errors in the trigger function
 */
async function handleTriggerError(error: Error, object: any, context: any): Promise<void> {
  console.error('Image upload trigger error:', {
    error: error.message,
    stack: error.stack,
    object: {
      name: object.name,
      size: object.size,
      contentType: object.contentType
    },
    context: {
      eventType: context.eventType,
      timestamp: context.timestamp
    }
  })

  // Create error record for monitoring
  await admin.firestore()
    .collection('trigger_errors')
    .add({
      type: 'image_upload',
      error: error.message,
      stack: error.stack,
      objectData: object,
      context,
      timestamp: admin.firestore.FieldValue.serverTimestamp()
    })
}

/**
 * Initialize the image processor
 */
const imageProcessor = new ImageProcessor({
  maxWidth: 1024,
  maxHeight: 1024,
  quality: 85,
  format: 'jpeg',
  compress: true
})

let imageMetadata: ImageMetadata = {
  filename: '',
  size: 0,
  format: '',
  uploadedAt: new Date(),
  dominantColors: [],
  isFoodImage: null,
  foodConfidence: null
}

/**
 * Trigger function for image deletion events
 */
export const onImageDelete = async (object: any, context: any): Promise<void> => {
  try {
    // Only handle delete events
    if (context.eventType !== 'google.storage.object.delete') {
      return
    }

    const { name } = object
    const userId = extractUserIdFromPath(name)

    if (!userId) {
      console.log('No user ID found in path:', name)
      return
    }

    // Find and cancel any pending analysis for this image
    const analysisQuery = await admin.firestore()
      .collection('analysis_requests')
      .where('imageUrl', '>=', name) // Find analyses that include this image
      .where('status', '==', 'pending')
      .get()

    const batch = admin.firestore().batch()
    analysisQuery.forEach(doc => {
      const analysisData = doc.data()
      if (analysisData.imageUrl.includes(name)) {
        batch.update(doc.ref, {
          status: 'cancelled',
          updatedAt: admin.firestore.FieldValue.serverTimestamp(),
          error: {
            type: 'image_deleted',
            message: 'Image was deleted before analysis completed'
          }
        })
      }
    })

    await batch.commit()
    console.log(`Cancelled analysis for deleted image: ${name}`)
  } catch (error) {
    console.error('Error in image delete trigger:', error)
  }
}

/**
 * Trigger function for image metadata updates
 */
export const onImageMetadataUpdate = async (object: any, context: any): Promise<void> => {
  try {
    // Only handle finalize events (no-op for now, could be extended)
    if (context.eventType !== 'google.storage.object.finalize') {
      return
    }

    console.log('Image metadata updated:', object.name)
    // Could be used to update search indexes or metadata caches
  } catch (error) {
    console.error('Error in image metadata update trigger:', error)
  }
}