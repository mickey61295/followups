import sharp from 'sharp'
import { ImageProcessingOptions } from '@shared/types/llm'

export class ImageProcessor {
  private options: ImageProcessingOptions

  constructor(options: ImageProcessingOptions = {}) {
    this.options = {
      maxWidth: 1024,
      maxHeight: 1024,
      quality: 85,
      format: 'jpeg',
      compress: true,
      ...options
    }
  }

  /**
   * Process image for optimal AI analysis
   */
  async processImage(imageUrl: string): Promise<string> {
    try {
      // Download image
      const imageBuffer = await this.downloadImage(imageUrl)

      // Process the image
      const processedBuffer = await this.optimizeImage(imageBuffer)

      // Convert to base64 for LLM analysis
      const base64Image = processedBuffer.toString('base64')
      const mimeType = `image/${this.options.format}`

      return `data:${mimeType};base64,${base64Image}`
    } catch (error) {
      console.error('Image processing failed:', error)
      throw new Error(`Failed to process image: ${error}`)
    }
  }

  /**
   * Download image from URL
   */
  private async downloadImage(imageUrl: string): Promise<Buffer> {
    const response = await fetch(imageUrl)
    if (!response.ok) {
      throw new Error(`Failed to download image: ${response.statusText}`)
    }

    return Buffer.from(await response.arrayBuffer())
  }

  /**
   * Optimize image for AI analysis
   */
  private async optimizeImage(imageBuffer: Buffer): Promise<Buffer> {
    let processor = sharp(imageBuffer)

    // Get image metadata
    const metadata = await sharp(imageBuffer).metadata()

    // Resize if necessary
    if (this.options.maxWidth || this.options.maxHeight) {
      processor = processor.resize(
        this.options.maxWidth,
        this.options.maxHeight,
        {
          fit: 'inside',
          withoutEnlargement: true
        }
      )
    }

    // Convert format if needed
    if (this.options.format && metadata.format !== this.options.format) {
      processor = this.configureFormat(processor)
    }

    // Apply compression
    if (this.options.compress) {
      processor = processor.withMetadata()
        .jpeg({
          quality: this.options.quality,
          progressive: true,
          mozjpeg: true
        })
        .png({
          quality: this.options.quality,
          progressive: true,
          compressionLevel: 8
        })
        .webp({
          quality: this.options.quality
        })
    }

    return processor.toBuffer()
  }

  /**
   * Configure output format
   */
  private configureFormat(processor: sharp.Sharp): sharp.Sharp {
    switch (this.options.format) {
      case 'png':
        return processor.png()
      case 'webp':
        return processor.webp()
      case 'jpeg':
      default:
        return processor.jpeg()
    }
  }

  /**
   * Get image metadata
   */
  async getImageMetadata(imageUrl: string): Promise<{
    width: number
    height: number
    format: string
    size: number
    hasAlpha: boolean
  }> {
    try {
      const imageBuffer = await this.downloadImage(imageUrl)
      const metadata = await sharp(imageBuffer).metadata()

      return {
        width: metadata.width || 0,
        height: metadata.height || 0,
        format: metadata.format || 'unknown',
        size: imageBuffer.length,
        hasAlpha: metadata.hasAlpha || false
      }
    } catch (error) {
      throw new Error(`Failed to get image metadata: ${error}`)
    }
  }

  /**
   * Validate image format and size
   */
  async validateImage(imageUrl: string): Promise<{
    isValid: boolean
    errors: string[]
  }> {
    const errors: string[] = []

    try {
      const metadata = await this.getImageMetadata(imageUrl)

      // Check supported formats
      const supportedFormats = ['jpeg', 'jpg', 'png', 'webp', 'bmp', 'tiff']
      if (!supportedFormats.includes(metadata.format.toLowerCase())) {
        errors.push(`Unsupported image format: ${metadata.format}`)
      }

      // Check minimum dimensions
      if (metadata.width < 100 || metadata.height < 100) {
        errors.push('Image too small (minimum 100x100 pixels)')
      }

      // Check maximum dimensions
      if (metadata.width > 4096 || metadata.height > 4096) {
        errors.push('Image too large (maximum 4096x4096 pixels)')
      }

      // Check file size (10MB limit)
      if (metadata.size > 10 * 1024 * 1024) {
        errors.push('Image file too large (maximum 10MB)')
      }

      return {
        isValid: errors.length === 0,
        errors
      }
    } catch (error) {
      errors.push(`Failed to validate image: ${error}`)
      return {
        isValid: false,
        errors
      }
    }
  }

  /**
   * Generate thumbnail for preview
   */
  async generateThumbnail(imageUrl: string, size: number = 200): Promise<string> {
    try {
      const imageBuffer = await this.downloadImage(imageUrl)

      const thumbnailBuffer = await sharp(imageBuffer)
        .resize(size, size, {
          fit: 'cover',
          position: 'center'
        })
        .jpeg({
          quality: 80,
          progressive: true
        })
        .toBuffer()

      const base64Thumbnail = thumbnailBuffer.toString('base64')
      return `data:image/jpeg;base64,${base64Thumbnail}`
    } catch (error) {
      throw new Error(`Failed to generate thumbnail: ${error}`)
    }
  }

  /**
   * Extract dominant colors from image
   */
  async getDominantColors(imageUrl: string, colorCount: number = 5): Promise<string[]> {
    try {
      const imageBuffer = await this.downloadImage(imageUrl)

      const { dominant } = await sharp(imageBuffer)
        .resize(100, 100, { fit: 'inside' })
        .raw()
        .toBuffer({ resolveWithObject: true })

      // This is a simplified color extraction
      // In production, you might want to use a more sophisticated algorithm
      const colors = await this.extractColors(dominant as Buffer, colorCount)
      return colors
    } catch (error) {
      throw new Error(`Failed to extract colors: ${error}`)
    }
  }

  /**
   * Simple color extraction algorithm
   */
  private async extractColors(imageBuffer: Buffer, colorCount: number): Promise<string[]> {
    // This is a placeholder for a more sophisticated color extraction
    // In practice, you might use libraries like 'colorthief' or implement k-means clustering

    // For now, return some default colors
    return [
      '#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', '#FFEAA7'
    ].slice(0, colorCount)
  }

  /**
   * Check if image appears to be food
   */
  async isFoodImage(imageUrl: string): Promise<{
    isFood: boolean
    confidence: number
    reasoning: string
  }> {
    try {
      const metadata = await this.getImageMetadata(imageUrl)

      // Basic heuristics for food detection
      const foodIndicators = {
        aspectRatio: this.getFoodAspectRatioScore(metadata.width, metadata.height),
        colorVariance: await this.getColorVariance(imageUrl),
        brightness: await this.getBrightness(imageUrl)
      }

      // Simple scoring algorithm
      let foodScore = 0
      let reasoning = []

      if (foodIndicators.aspectRatio > 0.6) {
        foodScore += 0.3
        reasoning.push('Aspect ratio suggests food photography')
      }

      if (foodIndicators.colorVariance > 0.4) {
        foodScore += 0.4
        reasoning.push('High color variance typical of food')
      }

      if (foodIndicators.brightness > 0.3 && foodIndicators.brightness < 0.8) {
        foodScore += 0.3
        reasoning.push('Appropriate brightness for food photography')
      }

      const isFood = foodScore > 0.5
      const confidence = Math.min(0.9, foodScore + 0.1)

      return {
        isFood,
        confidence,
        reasoning: reasoning.join('; ')
      }
    } catch (error) {
      return {
        isFood: false,
        confidence: 0,
        reasoning: `Failed to analyze image: ${error}`
      }
    }
  }

  /**
   * Score aspect ratio for food photography
   */
  private getFoodAspectRatioScore(width: number, height: number): number {
    const aspectRatio = width / height
    // Food photos typically have aspect ratios between 0.75 and 1.5
    if (aspectRatio >= 0.75 && aspectRatio <= 1.5) {
      return 1
    }
    if (aspectRatio >= 0.5 && aspectRatio <= 2) {
      return 0.6
    }
    return 0.2
  }

  /**
   * Calculate color variance (simplified)
   */
  private async getColorVariance(imageUrl: string): Promise<number> {
    try {
      const imageBuffer = await this.downloadImage(imageUrl)
      const { data, info } = await sharp(imageBuffer)
        .resize(50, 50, { fit: 'inside' })
        .raw()
        .toBuffer({ resolveWithObject: true })

      // Simplified variance calculation
      const pixels = data as Buffer
      let totalVariance = 0
      const pixelCount = info.width * info.height

      for (let i = 0; i < pixelCount * 3; i += 3) {
        const r = pixels[i]
        const g = pixels[i + 1]
        const b = pixels[i + 2]
        const brightness = (r + g + b) / 3
        totalVariance += Math.abs(brightness - 128) // 128 is middle brightness
      }

      return Math.min(1, totalVariance / (pixelCount * 128))
    } catch (error) {
      return 0.5 // Default value on error
    }
  }

  /**
   * Calculate average brightness
   */
  private async getBrightness(imageUrl: string): Promise<number> {
    try {
      const imageBuffer = await this.downloadImage(imageUrl)
      const { data, info } = await sharp(imageBuffer)
        .resize(50, 50, { fit: 'inside' })
        .raw()
        .toBuffer({ resolveWithObject: true })

      const pixels = data as Buffer
      let totalBrightness = 0
      const pixelCount = info.width * info.height

      for (let i = 0; i < pixelCount * 3; i += 3) {
        const r = pixels[i]
        const g = pixels[i + 1]
        const b = pixels[i + 2]
        totalBrightness += (r + g + b) / 3
      }

      return (totalBrightness / pixelCount) / 255
    } catch (error) {
      return 0.5 // Default value on error
    }
  }
}