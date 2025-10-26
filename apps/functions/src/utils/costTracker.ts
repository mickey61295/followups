import {
  LLMAnalysisResponse,
  LLMUsageStats,
  LLMProvider
} from '@shared/types/llm'
import { firestore } from '../config/firebase'
import * as admin from 'firebase-admin'

export interface CostAnalytics {
  provider: LLMProvider['id']
  dailyCost: number
  weeklyCost: number
  monthlyCost: number
  totalCost: number
  requestCount: number
  averageCostPerRequest: number
  costTrend: 'increasing' | 'decreasing' | 'stable'
  predictedMonthlyCost: number
  budgetAlerts: BudgetAlert[]
}

export interface BudgetAlert {
  type: 'warning' | 'critical' | 'info'
  message: string
  threshold: number
  current: number
}

export interface CostThresholds {
  dailyLimit: number
  weeklyLimit: number
  monthlyLimit: number
  alertThresholds: {
    warning: number  // 80% of limit
    critical: number // 95% of limit
  }
}

export class CostTracker {
  private enabled: boolean
  private thresholds: CostThresholds
  private cache: Map<string, any> = new Map()
  private cacheTTL = 5 * 60 * 1000 // 5 minutes

  constructor(enabled: boolean = true, thresholds?: Partial<CostThresholds>) {
    this.enabled = enabled
    this.thresholds = {
      dailyLimit: 100,    // $100 per day
      weeklyLimit: 500,   // $500 per week
      monthlyLimit: 1500, // $1500 per month
      alertThresholds: {
        warning: 0.8,
        critical: 0.95
      },
      ...thresholds
    }
  }

  /**
   * Track analysis cost and update usage statistics
   */
  async trackAnalysis(response: LLMAnalysisResponse): Promise<void> {
    if (!this.enabled) return

    try {
      const now = new Date()
      const dateKey = this.getDateKey(now)
      const weekKey = this.getWeekKey(now)
      const monthKey = this.getMonthKey(now)

      // Update usage statistics
      await this.updateUsageStats(response.provider, response.cost, response.processingTime)

      // Update cost tracking
      await Promise.all([
        this.updateCostTracking(dateKey, response.provider, response.cost),
        this.updateCostTracking(weekKey, response.provider, response.cost),
        this.updateCostTracking(monthKey, response.provider, response.cost)
      ])

      // Check for budget alerts
      await this.checkBudgetAlerts(dateKey, weekKey, monthKey)

      // Clear relevant cache entries
      this.invalidateCache(response.provider)

    } catch (error) {
      console.error('Failed to track analysis cost:', error)
    }
  }

  /**
   * Get cost analytics for a specific provider or all providers
   */
  async getCostAnalytics(provider?: LLMProvider['id']): Promise<CostAnalytics[]> {
    if (!this.enabled) {
      return []
    }

    try {
      const providers = provider ? [provider] : ['openai', 'gemini', 'claude']
      const analytics: CostAnalytics[] = []

      for (const providerId of providers) {
        const analyticsData = await this.calculateAnalytics(providerId)
        analytics.push(analyticsData)
      }

      return analytics
    } catch (error) {
      console.error('Failed to get cost analytics:', error)
      return []
    }
  }

  /**
   * Get current cost status
   */
  async getCurrentCostStatus(): Promise<{
    dailyUsage: number
    weeklyUsage: number
    monthlyUsage: number
    dailyLimit: number
    weeklyLimit: number
    monthlyLimit: number
    alerts: BudgetAlert[]
    status: 'healthy' | 'warning' | 'critical'
  }> {
    try {
      const now = new Date()
      const dateKey = this.getDateKey(now)
      const weekKey = this.getWeekKey(now)
      const monthKey = this.getMonthKey(now)

      const [dailyUsage, weeklyUsage, monthlyUsage] = await Promise.all([
        this.getTotalCost(dateKey),
        this.getTotalCost(weekKey),
        this.getTotalCost(monthKey)
      ])

      const alerts = await this.generateBudgetAlerts(
        dailyUsage,
        weeklyUsage,
        monthlyUsage
      )

      const status = this.determineStatus(alerts)

      return {
        dailyUsage,
        weeklyUsage,
        monthlyUsage,
        dailyLimit: this.thresholds.dailyLimit,
        weeklyLimit: this.thresholds.weeklyLimit,
        monthlyLimit: this.thresholds.monthlyLimit,
        alerts,
        status
      }
    } catch (error) {
      console.error('Failed to get current cost status:', error)
      throw error
    }
  }

  /**
   * Update usage statistics in database
   */
  private async updateUsageStats(
    provider: LLMProvider['id'],
    cost: number,
    processingTime: number
  ): Promise<void> {
    const docRef = firestore()
      .collection('usage_stats')
      .doc(provider)
      .collection('daily')
      .doc(this.getDateKey())

    await docRef.set({
      provider,
      date: admin.firestore.FieldValue.serverTimestamp(),
      totalCost: admin.firestore.FieldValue.increment(cost),
      requestCount: admin.firestore.FieldValue.increment(1),
      totalProcessingTime: admin.firestore.FieldValue.increment(processingTime),
      lastUpdated: admin.firestore.FieldValue.serverTimestamp()
    }, { merge: true })
  }

  /**
   * Update cost tracking
   */
  private async updateCostTracking(
    periodKey: string,
    provider: LLMProvider['id'],
    cost: number
  ): Promise<void> {
    const docRef = firestore()
      .collection('cost_tracking')
      .doc(periodKey)
      .collection('providers')
      .doc(provider)

    await docRef.set({
      provider,
      cost: admin.firestore.FieldValue.increment(cost),
      requestCount: admin.firestore.FieldValue.increment(1),
      lastUpdated: admin.firestore.FieldValue.serverTimestamp()
    }, { merge: true })
  }

  /**
   * Check for budget alerts
   */
  private async checkBudgetAlerts(
    dateKey: string,
    weekKey: string,
    monthKey: string
  ): Promise<void> {
    const [dailyCost, weeklyCost, monthlyCost] = await Promise.all([
      this.getTotalCost(dateKey),
      this.getTotalCost(weekKey),
      this.getTotalCost(monthKey)
    ])

    const alerts = await this.generateBudgetAlerts(
      dailyCost,
      weeklyCost,
      monthlyCost
    )

    // Store significant alerts
    const criticalAlerts = alerts.filter(alert => alert.type === 'critical')
    if (criticalAlerts.length > 0) {
      await this.storeCriticalAlerts(criticalAlerts)
    }
  }

  /**
   * Generate budget alerts based on current usage
   */
  private async generateBudgetAlerts(
    dailyUsage: number,
    weeklyUsage: number,
    monthlyUsage: number
  ): Promise<BudgetAlert[]> {
    const alerts: BudgetAlert[] = []

    // Daily alerts
    const dailyRatio = dailyUsage / this.thresholds.dailyLimit
    if (dailyRatio >= this.thresholds.alertThresholds.critical) {
      alerts.push({
        type: 'critical',
        message: `Daily cost limit almost reached: $${dailyUsage.toFixed(2)} / $${this.thresholds.dailyLimit}`,
        threshold: this.thresholds.dailyLimit,
        current: dailyUsage
      })
    } else if (dailyRatio >= this.thresholds.alertThresholds.warning) {
      alerts.push({
        type: 'warning',
        message: `Daily cost warning: $${dailyUsage.toFixed(2)} / $${this.thresholds.dailyLimit}`,
        threshold: this.thresholds.dailyLimit,
        current: dailyUsage
      })
    }

    // Weekly alerts
    const weeklyRatio = weeklyUsage / this.thresholds.weeklyLimit
    if (weeklyRatio >= this.thresholds.alertThresholds.critical) {
      alerts.push({
        type: 'critical',
        message: `Weekly cost limit almost reached: $${weeklyUsage.toFixed(2)} / $${this.thresholds.weeklyLimit}`,
        threshold: this.thresholds.weeklyLimit,
        current: weeklyUsage
      })
    } else if (weeklyRatio >= this.thresholds.alertThresholds.warning) {
      alerts.push({
        type: 'warning',
        message: `Weekly cost warning: $${weeklyUsage.toFixed(2)} / $${this.thresholds.weeklyLimit}`,
        threshold: this.thresholds.weeklyLimit,
        current: weeklyUsage
      })
    }

    // Monthly alerts
    const monthlyRatio = monthlyUsage / this.thresholds.monthlyLimit
    if (monthlyRatio >= this.thresholds.alertThresholds.critical) {
      alerts.push({
        type: 'critical',
        message: `Monthly cost limit almost reached: $${monthlyUsage.toFixed(2)} / $${this.thresholds.monthlyLimit}`,
        threshold: this.thresholds.monthlyLimit,
        current: monthlyUsage
      })
    } else if (monthlyRatio >= this.thresholds.alertThresholds.warning) {
      alerts.push({
        type: 'warning',
        message: `Monthly cost warning: $${monthlyUsage.toFixed(2)} / $${this.thresholds.monthlyLimit}`,
        threshold: this.thresholds.monthlyLimit,
        current: monthlyUsage
      })
    }

    return alerts
  }

  /**
   * Calculate analytics for a specific provider
   */
  private async calculateAnalytics(provider: LLMProvider['id']): Promise<CostAnalytics> {
    const cacheKey = `analytics_${provider}_${this.getDateKey(new Date())}`
    const cached = this.cache.get(cacheKey)

    if (cached && Date.now() - cached.timestamp < this.cacheTTL) {
      return cached.data
    }

    const now = new Date()
    const dateKey = this.getDateKey(now)
    const weekKey = this.getWeekKey(now)
    const monthKey = this.getMonthKey(now)

    const [dailyCost, weeklyCost, monthlyCost, requestCount] = await Promise.all([
      this.getProviderCost(dateKey, provider),
      this.getProviderCost(weekKey, provider),
      this.getProviderCost(monthKey, provider),
      this.getProviderRequestCount(dateKey, provider)
    ])

    const totalCost = await this.getProviderTotalCost(provider)
    const averageCostPerRequest = requestCount > 0 ? dailyCost / requestCount : 0
    const costTrend = await this.calculateCostTrend(provider)
    const predictedMonthlyCost = await this.predictMonthlyCost(provider)
    const budgetAlerts = await this.generateBudgetAlerts(
      provider === 'openai' ? dailyCost : 0, // Simplified for single provider
      weeklyCost,
      monthlyCost
    )

    const analytics: CostAnalytics = {
      provider,
      dailyCost,
      weeklyCost,
      monthlyCost,
      totalCost,
      requestCount,
      averageCostPerRequest,
      costTrend,
      predictedMonthlyCost,
      budgetAlerts
    }

    this.cache.set(cacheKey, {
      data: analytics,
      timestamp: Date.now()
    })

    return analytics
  }

  /**
   * Get total cost for a period
   */
  private async getTotalCost(periodKey: string): Promise<number> {
    try {
      const snapshot = await firestore()
        .collection('cost_tracking')
        .doc(periodKey)
        .collection('providers')
        .get()

      return snapshot.docs.reduce((total, doc) => {
        const data = doc.data()
        return total + (data.cost || 0)
      }, 0)
    } catch (error) {
      return 0
    }
  }

  /**
   * Get cost for a specific provider in a period
   */
  private async getProviderCost(periodKey: string, provider: LLMProvider['id']): Promise<number> {
    try {
      const doc = await firestore()
        .collection('cost_tracking')
        .doc(periodKey)
        .collection('providers')
        .doc(provider)
        .get()

      return doc.exists ? (doc.data()?.cost || 0) : 0
    } catch (error) {
      return 0
    }
  }

  /**
   * Get total cost for a provider
   */
  private async getProviderTotalCost(provider: LLMProvider['id']): Promise<number> {
    try {
      const snapshot = await firestore()
        .collection('usage_stats')
        .doc(provider)
        .collection('daily')
        .limit(30) // Last 30 days
        .get()

      return snapshot.docs.reduce((total, doc) => {
        const data = doc.data()
        return total + (data.totalCost || 0)
      }, 0)
    } catch (error) {
      return 0
    }
  }

  /**
   * Get request count for a provider in a period
   */
  private async getProviderRequestCount(
    periodKey: string,
    provider: LLMProvider['id']
  ): Promise<number> {
    try {
      const doc = await firestore()
        .collection('cost_tracking')
        .doc(periodKey)
        .collection('providers')
        .doc(provider)
        .get()

      return doc.exists ? (doc.data()?.requestCount || 0) : 0
    } catch (error) {
      return 0
    }
  }

  /**
   * Calculate cost trend
   */
  private async calculateCostTrend(provider: LLMProvider['id']): Promise<'increasing' | 'decreasing' | 'stable'> {
    try {
      const last7Days = []
      const now = new Date()

      for (let i = 6; i >= 0; i--) {
        const date = new Date(now)
        date.setDate(date.getDate() - i)
        const cost = await this.getProviderCost(this.getDateKey(date), provider)
        last7Days.push(cost)
      }

      if (last7Days.length < 3) return 'stable'

      const firstHalf = last7Days.slice(0, 3).reduce((a, b) => a + b, 0) / 3
      const secondHalf = last7Days.slice(3).reduce((a, b) => a + b, 0) / 3

      const change = (secondHalf - firstHalf) / firstHalf

      if (change > 0.1) return 'increasing'
      if (change < -0.1) return 'decreasing'
      return 'stable'
    } catch (error) {
      return 'stable'
    }
  }

  /**
   * Predict monthly cost based on current usage
   */
  private async predictMonthlyCost(provider: LLMProvider['id']): Promise<number> {
    try {
      const last7Days = []
      const now = new Date()

      for (let i = 6; i >= 0; i--) {
        const date = new Date(now)
        date.setDate(date.getDate() - i)
        const cost = await this.getProviderCost(this.getDateKey(date), provider)
        last7Days.push(cost)
      }

      if (last7Days.length === 0) return 0

      const dailyAverage = last7Days.reduce((a, b) => a + b, 0) / last7Days.length
      const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate()

      return dailyAverage * daysInMonth
    } catch (error) {
      return 0
    }
  }

  /**
   * Store critical alerts for monitoring
   */
  private async storeCriticalAlerts(alerts: BudgetAlert[]): Promise<void> {
    try {
      const batch = firestore().batch()

      alerts.forEach((alert, index) => {
        const docRef = firestore()
          .collection('cost_alerts')
          .doc(`${Date.now()}_${index}`)

        batch.set(docRef, {
          ...alert,
          timestamp: admin.firestore.FieldValue.serverTimestamp(),
          resolved: false
        })
      })

      await batch.commit()
    } catch (error) {
      console.error('Failed to store critical alerts:', error)
    }
  }

  /**
   * Determine overall status from alerts
   */
  private determineStatus(alerts: BudgetAlert[]): 'healthy' | 'warning' | 'critical' {
    const hasCritical = alerts.some(alert => alert.type === 'critical')
    const hasWarning = alerts.some(alert => alert.type === 'warning')

    if (hasCritical) return 'critical'
    if (hasWarning) return 'warning'
    return 'healthy'
  }

  /**
   * Invalidate cache for a provider
   */
  private invalidateCache(provider: LLMProvider['id']): void {
    const keysToDelete = []
    for (const key of this.cache.keys()) {
      if (key.includes(provider)) {
        keysToDelete.push(key)
      }
    }
    keysToDelete.forEach(key => this.cache.delete(key))
  }

  /**
   * Generate date key for database storage
   */
  private getDateKey(date: Date): string {
    return date.toISOString().split('T')[0] // YYYY-MM-DD
  }

  /**
   * Generate week key for database storage
   */
  private getWeekKey(date: Date): string {
    const year = date.getFullYear()
    const week = Math.ceil((date.getTime() - new Date(year, 0, 1).getTime()) / (7 * 24 * 60 * 60 * 1000))
    return `${year}-W${week}`
  }

  /**
   * Generate month key for database storage
   */
  private getMonthKey(date: Date): string {
    return `${date.getFullYear()}-${(date.getMonth() + 1).toString().padStart(2, '0')}`
  }
}