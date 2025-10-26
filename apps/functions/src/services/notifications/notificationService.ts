import {
  StatusNotification,
  ConfigurationSettings
} from '../../models/workflow'
import { firestore } from '../../config/firebase'
import * as admin from 'firebase-admin'

export interface NotificationPreferences {
  userId: string
  email: {
    enabled: boolean
    address: string
    analysisCompletion: boolean
    failures: boolean
    summary: boolean
  }
  push: {
    enabled: boolean
    token: string
    analysisCompletion: boolean
    failures: boolean
    progress: boolean
  }
  inApp: {
    enabled: boolean
    analysisCompletion: boolean
    failures: boolean
    progress: boolean
    insights: boolean
  }
  frequency: {
    immediate: boolean
    batched: boolean
    batchInterval: number // minutes
  }
  quietHours: {
    enabled: boolean
    start: string // HH:mm
    end: string // HH:mm
  }
}

export interface NotificationMessage {
  id: string
  type: 'success' | 'error' | 'warning' | 'info'
  title: string
  message: string
  data?: any
  priority: 'low' | 'normal' | 'high' | 'urgent'
  channels: ('email' | 'push' | 'inapp')[]
  userId: string
  requestId?: string
  timestamp: Date
  expiresAt?: Date
  metadata?: any
}

export interface EmailTemplate {
  id: string
  name: string
  subject: string
  template: string
  variables: string[]
  html: boolean
}

export interface PushNotificationPayload {
  title: string
  body: string
  icon?: string
  badge?: number
  data?: any
  sound?: string
  actions?: NotificationAction[]
}

export interface NotificationAction {
  action: string
  title: string
  icon?: string
}

interface RateLimit {
  count: number
  resetTime: number
  maxCount: number
}

export class NotificationService {
  private config: ConfigurationSettings
  private emailTemplates: Map<string, EmailTemplate> = new Map()
  private rateLimits: Map<string, RateLimit>

  constructor(config: ConfigurationSettings) {
    this.config = config
    this.initializeTemplates()
    this.rateLimits = new Map()
  }

  /**
   * Send completion notification
   */
  async sendCompletionNotification(
    userId: string,
    data: {
      requestId: string
      result: any
      processingTime: number
      fromCache?: boolean
    }
  ): Promise<void> {
    try {
      const preferences = await this.getUserPreferences(userId)

      if (!this.shouldSendNotification(preferences, 'analysisCompletion')) {
        return
      }

      const baseMessage = {
        id: this.generateNotificationId(),
        type: 'success' as const,
        title: 'Analysis Complete!',
        message: this.generateCompletionMessage(data),
        data,
        priority: 'normal' as const,
        userId,
        requestId: data.requestId,
        timestamp: new Date(),
        channels: ['email', 'push', 'inapp'] as NotificationMessage['channels']
      }

      const promises = []

      // Email notification
      if (preferences.email.enabled && preferences.email.analysisCompletion) {
        promises.push(this.sendEmailNotification(userId, baseMessage, preferences))
      }

      // Push notification
      if (preferences.push.enabled && preferences.push.analysisCompletion) {
        promises.push(this.sendPushNotification(userId, baseMessage, preferences))
      }

      // In-app notification
      if (preferences.inApp.enabled && preferences.inApp.analysisCompletion) {
        promises.push(this.sendInAppNotification(userId, baseMessage))
      }

      await Promise.allSettled(promises)

      // Log notification sent
      await this.logNotification(userId, baseMessage, 'completion')

    } catch (error) {
      console.error('Failed to send completion notification:', error)
      await this.logNotificationError(userId, error, 'completion')
    }
  }

  /**
   * Send status update notification
   */
  async sendStatusUpdate(
    requestId: string,
    status: {
      type: string
      progress: number
      currentStep: string
      message: string
    }
  ): Promise<void> {
    try {
      const userId = await this.getUserIdFromRequest(requestId)
      if (!userId) {
        return
      }

      const preferences = await this.getUserPreferences(userId)

      if (!this.shouldSendNotification(preferences, 'progress')) {
        return
      }

      const message: NotificationMessage = {
        id: this.generateNotificationId(),
        type: 'info' as const,
        title: 'Analysis Progress',
        message: status.message,
        data: { requestId, status },
        priority: 'low' as const,
        userId,
        requestId,
        timestamp: new Date(),
        channels: ['push', 'inapp'] as NotificationMessage['channels']
      }

      // Only send push and in-app for progress updates (no email to avoid spam)
      const promises = []

      if (preferences.push.enabled && preferences.push.progress) {
        promises.push(this.sendPushNotification(userId, message, preferences))
      }

      if (preferences.inApp.enabled && preferences.inApp.progress) {
        promises.push(this.sendInAppNotification(userId, message))
      }

      await Promise.allSettled(promises)

      await this.logNotification(userId, message, 'status')

    } catch (error) {
      console.error('Failed to send status update:', error)
    }
  }

  /**
   * Send error notification
   */
  async sendErrorNotification(
    requestId: string,
    error: {
      type: string
      message: string
      retryable: boolean
      recommendedAction?: string
    }
  ): Promise<void> {
    try {
      const userId = await this.getUserIdFromRequest(requestId)
      if (!userId) {
        return
      }

      const preferences = await this.getUserPreferences(userId)

      if (!this.shouldSendNotification(preferences, 'failures')) {
        return
      }

      const message: NotificationMessage = {
        id: this.generateNotificationId(),
        type: 'error' as const,
        title: 'Analysis Failed',
        message: this.generateErrorMessage(error),
        data: { requestId, error },
  priority: (error.type === 'network' ? 'high' : 'normal'),
        userId,
        requestId,
  timestamp: new Date(),
        channels: ['email', 'push', 'inapp'] as NotificationMessage['channels']
      }

      const promises = []

      // Email notification
      if (preferences.email.enabled && preferences.email.failures) {
        promises.push(this.sendEmailNotification(userId, message, preferences))
      }

      // Push notification
      if (preferences.push.enabled && preferences.push.failures) {
        promises.push(this.sendPushNotification(userId, message, preferences))
      }

      // In-app notification
      if (preferences.inApp.enabled && preferences.inApp.failures) {
        promises.push(this.sendInAppNotification(userId, message))
      }

      await Promise.allSettled(promises)

      await this.logNotification(userId, message, 'error')

    } catch (notificationError) {
      console.error('Failed to send error notification:', notificationError)
    }
  }

  /**
   * Send batch summary notification
   */
  async sendBatchSummary(
    userId: string,
    data: {
      period: 'daily' | 'weekly' | 'monthly'
      totalAnalyses: number
      successfulAnalyses: number
      averageProcessingTime: number
      totalCost: number
      insights: string[]
    }
  ): Promise<void> {
    try {
      const preferences = await this.getUserPreferences(userId)

      if (!this.shouldSendNotification(preferences, 'summary')) {
        return
      }

      const message: NotificationMessage = {
        id: this.generateNotificationId(),
        type: 'info' as const,
        title: `${data.period.charAt(0).toUpperCase() + data.period.slice(1)} Summary`,
        message: this.generateSummaryMessage(data),
        data,
        priority: 'low' as const,
        userId,
            timestamp: new Date(),
            channels: ['email', 'inapp'] as NotificationMessage['channels']
      }

      const promises = []

      if (preferences.email.enabled && preferences.email.summary) {
        promises.push(this.sendEmailNotification(userId, message, preferences))
      }

      await Promise.allSettled(promises)

      await this.logNotification(userId, message, 'summary')

    } catch (error) {
      console.error('Failed to send batch summary:', error)
    }
  }

  /**
   * Send in-app notification
   */
  private async sendInAppNotification(
    userId: string,
    message: NotificationMessage
  ): Promise<void> {
    try {
      await firestore()
        .collection('in_app_notifications')
        .doc(message.id)
        .set({
          ...message,
          read: false,
          createdAt: admin.firestore.FieldValue.serverTimestamp()
        })
    } catch (error) {
      throw new Error(`Failed to send in-app notification: ${error}`)
    }
  }

  /**
   * Send push notification
   */
  private async sendPushNotification(
    userId: string,
    message: NotificationMessage,
    preferences: NotificationPreferences
  ): Promise<void> {
    try {
      if (!preferences.push.token) {
        console.log('No push token for user:', userId)
        return
      }

      const payload: PushNotificationPayload = {
        title: message.title,
        body: message.message,
        icon: this.getNotificationIcon(message.type),
        data: message.data,
        sound: this.getNotificationSound(message.priority),
        actions: this.getNotificationActions(message)
      }

      // This would integrate with push notification service (FCM, APNs, etc.)
      console.log(`Push notification sent to ${userId}:`, payload)

    } catch (error) {
      throw new Error(`Failed to send push notification: ${error}`)
    }
  }

  /**
   * Send email notification
   */
  private async sendEmailNotification(
    userId: string,
    message: NotificationMessage,
    preferences: NotificationPreferences
  ): Promise<void> {
    try {
      if (!preferences.email.address) {
        console.log('No email address for user:', userId)
        return
      }

      // Check rate limits
      if (!this.checkRateLimit('email', userId)) {
        console.log('Email rate limit exceeded for user:', userId)
        return
      }

      const template = this.emailTemplates.get(message.type) || this.emailTemplates.get('info')
      if (!template) {
        throw new Error(`No email template available for type ${message.type}`)
      }

      const emailContent = this.renderEmailTemplate(template, {
        title: message.title,
        message: message.message,
        data: message.data,
        userId,
        requestId: message.requestId
      })

      // This would integrate with email service (SendGrid, AWS SES, etc.)
      console.log(`Email notification sent to ${preferences.email.address}:`, emailContent)

    } catch (error) {
      throw new Error(`Failed to send email notification: ${error}`)
    }
  }

  /**
   * Get user notification preferences
   */
  private async getUserPreferences(userId: string): Promise<NotificationPreferences> {
    try {
      const doc = await firestore()
        .collection('notification_preferences')
        .doc(userId)
        .get()

      if (doc.exists) {
        return doc.data() as NotificationPreferences
      }

      // Return default preferences
      return {
        userId,
        email: {
          enabled: true,
          address: '',
          analysisCompletion: true,
          failures: true,
          summary: false
        },
        push: {
          enabled: true,
          token: '',
          analysisCompletion: true,
          failures: true,
          progress: false
        },
        inApp: {
          enabled: true,
          analysisCompletion: true,
          failures: true,
          progress: true,
          insights: true
        },
        frequency: {
          immediate: true,
          batched: false,
          batchInterval: 60
        },
        quietHours: {
          enabled: false,
          start: '22:00',
          end: '08:00'
        }
      }
    } catch (error) {
      console.error('Failed to get user preferences:', error)
      return this.getDefaultPreferences(userId)
    }
  }

  /**
   * Get default notification preferences
   */
  private getDefaultPreferences(userId: string): NotificationPreferences {
    return {
      userId,
      email: {
        enabled: true,
        address: '',
        analysisCompletion: true,
        failures: true,
        summary: false
      },
      push: {
        enabled: true,
        token: '',
        analysisCompletion: true,
        failures: true,
        progress: false
      },
      inApp: {
        enabled: true,
        analysisCompletion: true,
        failures: true,
        progress: true,
        insights: true
      },
      frequency: {
        immediate: true,
        batched: false,
        batchInterval: 60
      },
      quietHours: {
        enabled: false,
        start: '22:00',
        end: '08:00'
      }
    }
  }

  /**
   * Check if notification should be sent based on preferences
   */
  private shouldSendNotification(
    preferences: NotificationPreferences,
    type: string
  ): boolean {
    // Check if user is in quiet hours
    if (preferences.quietHours.enabled && this.isInQuietHours(preferences.quietHours)) {
      return false
    }

    switch (type) {
      case 'analysisCompletion':
        return preferences.inApp.analysisCompletion
      case 'progress':
        return preferences.inApp.progress
      case 'failures':
        return preferences.inApp.failures
      case 'summary':
        return preferences.frequency.batched || false
      default:
        return true
    }
  }

  /**
   * Check if current time is in quiet hours
   */
  private isInQuietHours(quietHours: {
    enabled: boolean
    start: string
    end: string
  }): boolean {
    if (!quietHours.enabled) {
      return false
    }

    const now = new Date()
    const currentTime = now.getHours() * 60 + now.getMinutes()

    const [startHour, startMinute] = quietHours.start.split(':').map(Number)
    const [endHour, endMinute] = quietHours.end.split(':').map(Number)

    const startTime = startHour * 60 + startMinute
    const endTime = endHour * 60 + endMinute

    if (startTime <= endTime) {
      return currentTime >= startTime && currentTime <= endTime
    } else {
      return currentTime >= startTime || currentTime <= endTime
    }
  }

  /**
   * Generate completion message
   */
  private generateCompletionMessage(data: any): string {
    const processingTime = data.processingTime / 1000

    if (data.fromCache) {
      return 'Your meal analysis is complete! Results were retrieved from cache.'
    }

    let message = `Your meal analysis is complete!`

    if (processingTime > 5) {
      message += ` Processing took ${processingTime.toFixed(1)} seconds.`
    }

    if (data.result?.meals?.length > 0) {
      const mealNames = data.result.meals.slice(0, 3).map((m: any) => m.name).join(', ')
      message += ` Identified: ${mealNames}${data.result.meals.length > 3 ? '...' : ''}.`
    }

    if (data.result?.nutrition?.totalCalories) {
      message += ` Total calories: ${data.result.nutrition.totalCalories}.`
    }

    return message
  }

  /**
   * Generate error message
   */
  private generateErrorMessage(error: any): string {
    if (error.retryable) {
      return `Analysis failed: ${error.message}. We'll retry automatically. ${error.recommendedAction ? ' ' + error.recommendedAction : ''}`
    }

    return `Analysis failed: ${error.message}. ${error.recommendedAction || 'Please try again.'}`
  }

  /**
   * Generate summary message
   */
  private generateSummaryMessage(data: any): string {
    const { period, totalAnalyses, successfulAnalyses, averageProcessingTime } = data

    let message = `Your ${period} summary:\n`
    message += `• Total analyses: ${totalAnalyses}\n`
    message += `• Successful: ${successfulAnalyses} (${((successfulAnalyses / totalAnalyses) * 100).toFixed(1)}%)\n`
    message += `• Average processing time: ${(averageProcessingTime / 1000).toFixed(1)}s\n`

    if (data.insights?.length > 0) {
      message += `• Key insights: ${data.insights.slice(0, 2).join(', ')}${data.insights.length > 2 ? '...' : ''}`
    }

    return message
  }

  /**
   * Initialize email templates
   */
  private initializeTemplates(): void {
    this.emailTemplates = new Map([
      ['success', {
        id: 'success',
        name: 'Success Notification',
        subject: '🎉 Your meal analysis is complete!',
        template: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 20px; text-align: center;">
              <h1>{{title}}</h1>
            </div>
            <div style="padding: 20px; background: #f8f9fa;">
              <h2>Hello!</h2>
              <p>{{message}}</p>
              {{#if data.result.meals}}
              <div style="margin: 20px 0; padding: 15px; background: white; border-radius: 8px; border-left: 4px solid #28a745;">
                <h3>🍽 Identified Meals</h3>
                {{#each data.result.meals}}
                <p><strong>{{name}}</strong> ({{#if confidence}}Confidence: {{confidence}}%{{/if}})</p>
                {{/each}}
              </div>
              {{/if}}
              {{#if data.result.nutrition}}
              <div style="margin: 20px 0; padding: 15px; background: white; border-radius: 8px; border-left: 4px solid #17a2b8;">
                <h3>📊 Nutritional Information</h3>
                <p><strong>Total Calories:</strong> {{data.result.nutrition.totalCalories}}</p>
                <p><strong>Protein:</strong> {{data.result.nutrition.macronutrients.protein}}g</p>
                <p><strong>Carbohydrates:</strong> {{data.result.nutrition.macronutrients.carbohydrates}}g</p>
                <p><strong>Fat:</strong> {{data.result.nutrition.macronutrients.fat}}g</p>
              </div>
              {{/if}}
            </div>
            <div style="background: #f1f3f4; padding: 15px; text-align: center; font-size: 12px;">
              <p>You can view detailed results in your app.</p>
              <p>Best regards,<br>The Diet Follow-up Team</p>
            </div>
          </div>
        `,
        variables: ['title', 'message', 'data'],
        html: true
      }],
      ['error', {
        id: 'error',
        name: 'Error Notification',
        subject: '⚠️ Analysis Issue',
        template: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <div style="background: linear-gradient(135deg, #ff6b6b 0%, #ee5a6f 100%); color: white; padding: 20px; text-align: center;">
              <h1>{{title}}</h1>
            </div>
            <div style="padding: 20px; background: #f8f9fa;">
              <h2>Hello!</h2>
              <p>{{message}}</p>
              {{#if data.error.retryable}}
              <div style="margin: 20px 0; padding: 15px; background: #fff3cd; border-radius: 8px; border-left: 4px solid #856404;">
                <p><strong>🔄 Auto-Retry:</strong> We're automatically retrying your analysis.</p>
              </div>
              {{/if}}
              {{#if data.error.recommendedAction}}
              <div style="margin: 20px 0; padding: 15px; background: #d1ecf1; border-radius: 8px; border-left: 4px solid #0c5460;">
                <p><strong>💡 Recommendation:</strong> {{data.error.recommendedAction}}</p>
              </div>
              {{/if}}
            </div>
            <div style="background: #f1f3f4; padding: 15px; text-align: center; font-size: 12px;">
              <p>If the problem persists, please contact our support team.</p>
              <p>Best regards,<br>The Diet Follow-up Team</p>
            </div>
          </div>
        `,
        variables: ['title', 'message', 'data'],
        html: true
      }]
    ])
  }

  /**
   * Render email template with variables
   */
  private renderEmailTemplate(template: EmailTemplate, variables: any): string {
    let content = template.template

    // Replace variables
    Object.entries(variables).forEach(([key, value]) => {
      const regex = new RegExp(`{{${key}}}`, 'g')
      content = content.replace(regex, String(value))
    })

    // Handle basic conditionals
    content = content.replace(/{{#if\s+(\w+)}}([\s\S]*?){{\/if}}/g, (match, condition, content_inside) => {
      const conditionValue = this.getNestedValue(variables, condition)
      return conditionValue ? content_inside : ''
    })

    content = content.replace(/{{#each\s+(\w+)}}([\s\S]*?){{\/each}}/g, (match, arrayVar, content_inside) => {
      const arrayValue = this.getNestedValue(variables, arrayVar)
      if (!Array.isArray(arrayValue)) return ''

      return arrayValue.map(item => {
        let itemContent = content_inside
        Object.entries(item).forEach(([key, value]) => {
          const regex = new RegExp(`{{${key}}}`, 'g')
          itemContent = itemContent.replace(regex, String(value))
        })
        return itemContent
      }).join('')
    })

    return content
  }

  /**
   * Get nested value from object
   */
  private getNestedValue(obj: any, path: string): any {
    return path.split('.').reduce((current, key) => current?.[key], obj)
  }

  /**
   * Check rate limits
   */
  private checkRateLimit(type: string, userId: string): boolean {
    const limitKey = `${type}:${userId}`
    const now = Date.now()

    if (!this.rateLimits.has(limitKey)) {
      this.rateLimits.set(limitKey, {
        count: 0,
        resetTime: now + (60 * 60 * 1000), // 1 hour
        maxCount: type === 'email' ? 10 : 50
      })
    }

    const limit = this.rateLimits.get(limitKey)!

    // Reset if time has passed
    if (now > limit.resetTime) {
      limit.count = 0
      limit.resetTime = now + (60 * 60 * 1000)
    }

    limit.count++
    return limit.count <= limit.maxCount
  }

  /**
   * Get notification icon
   */
  private getNotificationIcon(type: NotificationMessage['type']): string {
    const icons = {
      success: '/icons/success.png',
      error: '/icons/error.png',
      warning: '/icons/warning.png',
      info: '/icons/info.png'
    }
    return icons[type] ?? icons.info
  }

  /**
   * Get notification sound
   */
  private getNotificationSound(priority: NotificationMessage['priority']): string {
    const sounds = {
      urgent: 'urgent.wav',
      high: 'high.wav',
      normal: 'default.wav',
      low: 'soft.wav'
    }
    return sounds[priority] ?? sounds.normal
  }

  /**
   * Get notification actions
   */
  private getNotificationActions(message: NotificationMessage): NotificationAction[] {
    if (message.type === 'error' && message.data?.error?.retryable) {
      return [
        {
          action: 'retry',
          title: 'Retry',
          icon: '/icons/retry.png'
        }
      ]
    }

    return []
  }

  /**
   * Generate notification ID
   */
  private generateNotificationId(): string {
    return `notif_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
  }

  /**
   * Get user ID from request ID
   */
  private async getUserIdFromRequest(requestId: string): Promise<string | null> {
    try {
      const doc = await firestore()
        .collection('analysis_requests')
        .doc(requestId)
        .get()

      return doc.exists ? doc.data()?.userId : null
    } catch (error) {
      console.error('Failed to get user ID from request:', error)
      return null
    }
  }

  /**
   * Log notification
   */
  private async logNotification(userId: string, message: NotificationMessage, type: string): Promise<void> {
    try {
      await firestore()
        .collection('notification_logs')
        .add({
          userId,
          notificationId: message.id,
          type,
          message: message.message,
          channels: message.channels,
          priority: message.priority,
          requestId: message.requestId,
          data: message.data,
          createdAt: new Date()
        })
    } catch (error) {
      console.error('Failed to log notification:', error)
    }
  }

  /**
   * Log notification error
   */
  private async logNotificationError(userId: string, error: any, type: string): Promise<void> {
    try {
      await firestore()
        .collection('notification_errors')
        .add({
          userId,
          type,
          error: error.message,
          stack: error.stack,
          timestamp: new Date()
        })
    } catch (logError) {
      console.error('Failed to log notification error:', logError)
    }
  }

  /**
   * Mark notification as read
   */
  async markAsRead(userId: string, notificationId: string): Promise<void> {
    try {
      await firestore()
        .collection('in_app_notifications')
        .doc(notificationId)
        .update({
          read: true,
          readAt: admin.firestore.FieldValue.serverTimestamp()
        })
    } catch (error) {
      throw new Error(`Failed to mark notification as read: ${error}`)
    }
  }

  /**
   * Get unread notifications for user
   */
  async getUnreadNotifications(userId: string, limit: number = 50): Promise<any[]> {
    try {
      const snapshot = await firestore()
        .collection('in_app_notifications')
        .where('userId', '==', userId)
        .where('read', '==', false)
        .orderBy('createdAt', 'desc')
        .limit(limit)
        .get()

      return snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }))
    } catch (error) {
      throw new Error(`Failed to get unread notifications: ${error}`)
    }
  }

  /**
   * Delete old notifications
   */
  async deleteOldNotifications(olderThanDays: number = 30): Promise<void> {
    try {
      const cutoffDate = new Date()
      cutoffDate.setDate(cutoffDate.getDate() - olderThanDays)

      const oldNotifications = await firestore()
        .collection('in_app_notifications')
        .where('createdAt', '<', cutoffDate)
        .get()

      const batch = admin.firestore().batch()
      oldNotifications.forEach(doc => {
        batch.delete(doc.ref)
      })

      await batch.commit()

      console.log(`Deleted ${oldNotifications.size} old notifications`)

    } catch (error) {
      console.error('Failed to delete old notifications:', error)
    }
  }
}