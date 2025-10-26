import {
  StoredNutritionalAnalysis,
  StoredMacronutrients,
  StoredMicronutrients,
  ProteinQualityMetrics,
  CarbohydrateProfile,
  FatProfile,
  VitaminCompleteness,
  MineralCompleteness,
  VitaminProfile,
  MineralProfile,
  AntioxidantProfile,
  PhytonutrientProfile,
  MicronutrientDetail
} from '../models/nutrition'
import { NutritionalAnalysis } from '@shared/types/llm'

export interface DailyValues {
  calories: number
  protein: number
  carbohydrates: number
  fat: number
  fiber: number
  sodium: number
  vitamins: {
    [key: string]: number
  }
  minerals: {
    [key: string]: number
  }
}

export class NutritionalCalculator {
  private readonly dailyValues: DailyValues

  constructor() {
    this.dailyValues = this.initializeDailyValues()
  }

  /**
   * Calculate detailed macronutrients from basic nutrition data
   */
  calculateDetailedMacronutrients(nutrition: NutritionalAnalysis): StoredMacronutrients {
    const totalCalories = nutrition.totalCalories || 0

    // Calculate calories and percentages for each macro
    const proteinCalories = (nutrition.macronutrients.protein || 0) * 4
    const carbCalories = (nutrition.macronutrients.carbohydrates || 0) * 4
    const fatCalories = (nutrition.macronutrients.fat || 0) * 9

    const totalMacroCalories = proteinCalories + carbCalories + fatCalories

    return {
      protein: {
        grams: nutrition.macronutrients.protein || 0,
        calories: proteinCalories,
        percentageOfTotal: totalCalories > 0 ? (proteinCalories / totalCalories) * 100 : 0,
        recommendedPercentage: 25,
        status: this.getMacroStatus(proteinCalories, totalMacroCalories, 20, 35) // 20-35% for protein
      },
      carbohydrates: {
        grams: nutrition.macronutrients.carbohydrates || 0,
        calories: carbCalories,
        percentageOfTotal: totalCalories > 0 ? (carbCalories / totalCalories) * 100 : 0,
        recommendedPercentage: 45,
        status: this.getMacroStatus(carbCalories, totalMacroCalories, 40, 65) // 40-65% for carbs
      },
      fat: {
        grams: nutrition.macronutrients.fat || 0,
        calories: fatCalories,
        percentageOfTotal: totalCalories > 0 ? (fatCalories / totalCalories) * 100 : 0,
        recommendedPercentage: 30,
        status: this.getMacroStatus(fatCalories, totalMacroCalories, 20, 35) // 20-35% for fat
      },
      fiber: {
        grams: nutrition.macronutrients.fiber || 0,
        calories: (nutrition.macronutrients.fiber || 0) * 2, // Fiber has ~2 calories/gram
        percentageOfTotal: totalCalories > 0 ? ((nutrition.macronutrients.fiber || 0) * 2 / totalCalories) * 100 : 0,
        recommendedPercentage: 5,
        status: this.getFiberStatus(nutrition.macronutrients.fiber || 0, totalCalories)
      },
      sugar: {
        grams: nutrition.macronutrients.sugar || 0,
        calories: (nutrition.macronutrients.sugar || 0) * 4,
        percentageOfTotal: totalCalories > 0 ? ((nutrition.macronutrients.sugar || 0) * 4 / totalCalories) * 100 : 0,
        recommendedPercentage: 10,
        status: this.getSugarStatus(nutrition.macronutrients.sugar || 0, totalCalories)
      },
      sodium: nutrition.macronutrients.sodium || 0,
      cholesterol: nutrition.micronutrients?.cholesterol || 0,
      transFat: 0, // Would need to be provided or estimated
      omega3: 0, // Would need to be provided or estimated
      omega6: 0 // Would need to be provided or estimated
    }
  }

  /**
   * Calculate detailed micronutrients
   */
  calculateDetailedMicronutrients(nutrition: NutritionalAnalysis): StoredMicronutrients {
    const micros = nutrition.micronutrients || {}

    return {
      vitamins: this.calculateVitaminProfile(micros),
      minerals: this.calculateMineralProfile(micros),
      antioxidants: this.calculateAntioxidantProfile(micros),
      phytonutrients: this.calculatePhytonutrientProfile(micros)
    }
  }

  /**
   * Calculate protein quality metrics
   */
  calculateProteinQuality(nutrition: NutritionalAnalysis): ProteinQualityMetrics | undefined {
    const protein = nutrition.macronutrients.protein || 0
    if (protein === 0) return undefined

    // Simplified protein quality calculation
    // In practice, this would require detailed amino acid analysis
    return {
      biologicalValue: this.estimateBiologicalValue(nutrition),
      pdcaas: this.estimatePdcaas(nutrition),
      digestibleIndispensableAminoAcidScore: this.estimateDias(nutrition),
      completeProtein: this.isCompleteProtein(nutrition),
      limitingAminoAcid: this.identifyLimitingAminoAcid(nutrition),
      aminoAcidProfile: this.estimateAminoAcidProfile(nutrition)
    }
  }

  /**
   * Calculate carbohydrate profile
   */
  calculateCarbohydrateProfile(nutrition: NutritionalAnalysis): CarbohydrateProfile {
    const totalCarbs = nutrition.macronutrients.carbohydrates || 0
    const fiber = nutrition.macronutrients.fiber || 0
    const sugar = nutrition.macronutrients.sugar || 0

    // Estimate complex carbs and starch
    const complexCarbs = Math.max(0, totalCarbs - fiber - sugar)
    const starch = complexCarbs * 0.7 // Rough estimate

    // Estimate glycemic index based on food composition
    const glycemicIndex = this.estimateGlycemicIndex(nutrition)
    const glycemicLoad = (glycemicIndex * totalCarbs) / 100

    return {
      total: totalCarbs,
      complex: complexCarbs,
      simple: sugar,
      fiber: fiber,
      starch: starch,
      glycemicIndex: glycemicIndex,
      glycemicLoad: glycemicLoad,
      resistantStarch: this.estimateResistantStarch(totalCarbs, fiber),
      prebioticFiber: this.estimatePrebioticFiber(fiber)
    }
  }

  /**
   * Calculate fat profile
   */
  calculateFatProfile(nutrition: NutritionalAnalysis): FatProfile | undefined {
    const totalFat = nutrition.macronutrients.fat || 0
    if (totalFat === 0) return undefined

    // Estimate fat composition based on typical food sources
    const saturated = this.estimateSaturatedFat(nutrition)
    const monounsaturated = this.estimateMonounsaturatedFat(nutrition)
    const polyunsaturated = this.estimatePolyunsaturatedFat(nutrition)

    const omega3 = polyunsaturated * 0.2 // Rough estimate
    const omega6 = polyunsaturated * 0.8
    const omega3to6Ratio = omega6 > 0 ? omega3 / omega6 : 0

    return {
      total: totalFat,
      saturated: saturated,
      monounsaturated: monounsaturated,
      polyunsaturated: polyunsaturated,
      trans: 0, // Would need detailed analysis
      cholesterol: nutrition.micronutrients?.cholesterol || 0,
      omega3to6Ratio: omega3to6Ratio,
      essentialFattyAcids: {
        omega3: omega3,
        omega6: omega6,
        ratioStatus: this.getOmegaRatioStatus(omega3to6Ratio)
      }
    }
  }

  /**
   * Calculate vitamin completeness score
   */
  calculateVitaminCompleteness(nutrition: NutritionalAnalysis): VitaminCompleteness {
    const vitamins = nutrition.micronutrients || {}
    const vitaminEntries = Object.entries(vitamins).filter(([key]) =>
      key.toLowerCase().includes('vitamin')
    )

    const completeVitamins: string[] = []
    const deficientVitamins: string[] = []
    const optimalVitamins: string[] = []
    const excessVitamins: string[] = []

    let totalScore = 0
    let vitaminCount = 0

    vitaminEntries.forEach(([name, amount]) => {
      const dailyValue = this.dailyValues.vitamins[name] || 100
      const percentage = (amount / dailyValue) * 100
      vitaminCount++

      const vitaminName = this.formatVitaminName(name)

      if (percentage >= 90) {
        completeVitamins.push(vitaminName)
        totalScore += 100
      } else if (percentage >= 100 && percentage <= 200) {
        optimalVitamins.push(vitaminName)
        totalScore += 100
      } else if (percentage > 200) {
        excessVitamins.push(vitaminName)
        totalScore += 100
      } else {
        deficientVitamins.push(vitaminName)
        totalScore += percentage
      }
    })

    const score = vitaminCount > 0 ? totalScore / vitaminCount : 0

    return {
      score: Math.min(100, score),
      completeVitamins,
      deficientVitamins,
      optimalVitamins,
      excessVitamins
    }
  }

  /**
   * Calculate mineral completeness score
   */
  calculateMineralCompleteness(nutrition: NutritionalAnalysis): MineralCompleteness {
    const minerals = nutrition.micronutrients || {}
    const mineralEntries = Object.entries(minerals).filter(([key]) =>
      !key.toLowerCase().includes('vitamin') && !key.toLowerCase().includes('cholesterol')
    )

    const completeMinerals: string[] = []
    const deficientMinerals: string[] = []
    const optimalMinerals: string[] = []
    const excessMinerals: string[] = []

    let totalScore = 0
    let mineralCount = 0

    mineralEntries.forEach(([name, amount]) => {
      const dailyValue = this.dailyValues.minerals[name] || 100
      const percentage = (amount / dailyValue) * 100
      mineralCount++

      const mineralName = this.formatMineralName(name)

      if (percentage >= 90 && percentage <= 150) {
        completeMinerals.push(mineralName)
        totalScore += 100
      } else if (percentage >= 70 && percentage < 90) {
        optimalMinerals.push(mineralName)
        totalScore += percentage
      } else if (percentage > 200) {
        excessMinerals.push(mineralName)
        totalScore += 100
      } else {
        deficientMinerals.push(mineralName)
        totalScore += percentage
      }
    })

    const score = mineralCount > 0 ? totalScore / mineralCount : 0

    return {
      score: Math.min(100, score),
      completeMinerals,
      deficientMinerals,
      optimalMinerals,
      excessMinerals
    }
  }

  /**
   * Calculate nutritional density score
   */
  calculateNutritionalDensity(nutrition: NutritionalAnalysis): number {
    const totalCalories = nutrition.totalCalories || 0
    if (totalCalories === 0) return 0

    // Calculate nutrient density based on vitamins, minerals, and fiber per calorie
    const micros = nutrition.micronutrients || {}
    const fiber = nutrition.macronutrients.fiber || 0

    // Sum up key nutrients per 100 calories
    const nutrientsPer100Cal = this.calculateNutrientsPer100Cal(nutrition)

    // Score based on average daily value percentage per 100 calories
    let totalScore = 0
    let nutrientCount = 0

    Object.values(nutrientsPer100Cal).forEach(percentage => {
      if (percentage > 0) {
        totalScore += Math.min(100, percentage * 2) // Cap at 100%, weight by 2
        nutrientCount++
      }
    })

    // Include fiber score
    const fiberPer100Cal = (fiber / totalCalories) * 100
    const fiberScore = Math.min(100, fiberPer100Cal * 10) // 10g fiber per 1000 cal = 100% score
    totalScore += fiberScore
    nutrientCount++

    return nutrientCount > 0 ? totalScore / nutrientCount : 0
  }

  /**
   * Estimate water content
   */
  estimateWaterContent(nutrition: NutritionalAnalysis): number {
    // Basic water content estimation based on food composition
    const totalCalories = nutrition.totalCalories || 0
    const fiber = nutrition.macronutrients.fiber || 0

    // Estimate based on typical water content per calorie for different food types
    // This is a simplified calculation - in practice, you'd need food-specific data
    let waterContent = 70 // Base assumption: 70% water

    // Adjust based on fiber content (high fiber usually means more plant-based foods with higher water content)
    if (totalCalories > 0) {
      const fiberRatio = (fiber / totalCalories) * 1000 // fiber per 1000 calories
      waterContent += fiberRatio * 2 // Increase water content estimate
    }

    return Math.min(95, Math.max(50, waterContent))
  }

  /**
   * Calculate fiber ratio
   */
  calculateFiberRatio(nutrition: NutritionalAnalysis): number {
    const totalCarbs = nutrition.macronutrients.carbohydrates || 0
    const fiber = nutrition.macronutrients.fiber || 0

    return totalCarbs > 0 ? (fiber / totalCarbs) * 100 : 0
  }

  // Private helper methods

  private initializeDailyValues(): DailyValues {
    return {
      calories: 2000,
      protein: 50,
      carbohydrates: 300,
      fat: 65,
      fiber: 25,
      sodium: 2300,
      vitamins: {
        vitaminA: 900, // mcg
        vitaminC: 90, // mg
        vitaminD: 20, // mcg
        vitaminE: 15, // mg
        vitaminK: 120, // mcg
        thiamine: 1.2, // mg
        riboflavin: 1.3, // mg
        niacin: 16, // mg
        vitaminB6: 1.3, // mg
        folate: 400, // mcg
        vitaminB12: 2.4, // mcg
        biotin: 30, // mcg
        pantothenicAcid: 5 // mg
      },
      minerals: {
        calcium: 1300, // mg
        iron: 18, // mg
        magnesium: 420, // mg
        phosphorus: 1250, // mg
        potassium: 3400, // mg
        sodium: 2300, // mg
        zinc: 11, // mg
        copper: 0.9, // mg
        manganese: 2.3, // mg
        selenium: 55, // mcg
        iodine: 150, // mcg
        chromium: 35, // mcg
        molybdenum: 45 // mcg
      }
    }
  }

  private getMacroStatus(
    calories: number,
    totalCalories: number,
    minPercent: number,
    maxPercent: number
  ): 'deficient' | 'adequate' | 'excessive' | 'optimal' {
    if (totalCalories === 0) return 'deficient'

    const percentage = (calories / totalCalories) * 100

    if (percentage < minPercent * 0.8) return 'deficient'
    if (percentage < minPercent) return 'adequate'
    if (percentage <= maxPercent) return 'optimal'
    if (percentage <= maxPercent * 1.2) return 'adequate'
    return 'excessive'
  }

  private getFiberStatus(fiber: number, totalCalories: number): 'deficient' | 'adequate' | 'optimal' | 'excessive' {
    const fiberPer1000Cal = (fiber / totalCalories) * 1000

    if (fiberPer1000Cal < 12.5) return 'deficient'
    if (fiberPer1000Cal < 14) return 'adequate'
    if (fiberPer1000Cal <= 17.5) return 'optimal'
    return 'excessive'
  }

  private getSugarStatus(sugar: number, totalCalories: number): 'low' | 'moderate' | 'high' {
    const sugarPer1000Cal = (sugar / totalCalories) * 1000

    if (sugarPer1000Cal < 25) return 'low'
    if (sugarPer1000Cal < 50) return 'moderate'
    return 'high'
  }

  private calculateVitaminProfile(micros: any): VitaminProfile {
    const vitamins = ['vitaminA', 'vitaminC', 'vitaminD', 'vitaminE', 'vitaminK',
                      'thiamine', 'riboflavin', 'niacin', 'vitaminB6', 'folate', 'vitaminB12',
                      'biotin', 'pantothenicAcid']

    const profile: any = {}
    vitamins.forEach(vitamin => {
      const amount = micros[vitamin] || 0
      const dailyValue = this.dailyValues.vitamins[vitamin] || 100
      const percentage = (amount / dailyValue) * 100

      profile[vitamin] = {
        amount,
        unit: this.getUnitForNutrient(vitamin),
        dailyValue,
        percentageOfDailyValue: percentage,
        status: this.getMicronutrientStatus(percentage),
        bioavailability: this.estimateBioavailability(vitamin, amount)
      }
    })

    return profile as VitaminProfile
  }

  private calculateMineralProfile(micros: any): MineralProfile {
    const minerals = ['calcium', 'iron', 'magnesium', 'phosphorus', 'potassium', 'zinc',
                     'copper', 'manganese', 'selenium', 'iodine']

    const profile: any = {}
    minerals.forEach(mineral => {
      const amount = micros[mineral] || 0
      const dailyValue = this.dailyValues.minerals[mineral] || 100
      const percentage = (amount / dailyValue) * 100

      profile[mineral] = {
        amount,
        unit: this.getUnitForNutrient(mineral),
        dailyValue,
        percentageOfDailyValue: percentage,
        status: this.getMicronutrientStatus(percentage),
        bioavailability: this.estimateBioavailability(mineral, amount)
      }
    })

    return profile as MineralProfile
  }

  private calculateAntioxidantProfile(micros: any): AntioxidantProfile {
    // Simplified antioxidant calculation based on vitamins C and E, plus selenium
    const vitaminC = micros.vitaminC || 0
    const vitaminE = micros.vitaminE || 0
    const selenium = micros.selenium || 0

    return {
      flavonoids: {
        amount: 0, // Would need specific analysis
        unit: 'mg',
        dailyValue: 100,
        percentageOfDailyValue: 0,
        status: 'deficient' as const,
        bioavailability: 0
      },
      carotenoids: {
        amount: micros.vitaminA ? micros.vitaminA / 2 : 0, // Rough estimate
        unit: 'mcg',
        dailyValue: 2500,
        percentageOfDailyValue: (micros.vitaminA || 0) / 50,
        status: this.getMicronutrientStatus((micros.vitaminA || 0) / 50),
        bioavailability: 60
      },
      vitaminCAsAntioxidant: {
        amount: vitaminC,
        unit: 'mg',
        dailyValue: 90,
        percentageOfDailyValue: (vitaminC / 90) * 100,
        status: this.getMicronutrientStatus((vitaminC / 90) * 100),
        bioavailability: 90
      },
      vitaminEAsAntioxidant: {
        amount: vitaminE,
        unit: 'mg',
        dailyValue: 15,
        percentageOfDailyValue: (vitaminE / 15) * 100,
        status: this.getMicronutrientStatus((vitaminE / 15) * 100),
        bioavailability: 30
      },
      seleniumAsAntioxidant: {
        amount: selenium,
        unit: 'mcg',
        dailyValue: 55,
        percentageOfDailyValue: (selenium / 55) * 100,
        status: this.getMicronutrientStatus((selenium / 55) * 100),
        bioavailability: 85
      },
      polyphenols: {
        amount: 0,
        unit: 'mg',
        dailyValue: 100,
        percentageOfDailyValue: 0,
        status: 'deficient' as const,
        bioavailability: 0
      },
      anthocyanins: {
        amount: 0,
        unit: 'mg',
        dailyValue: 50,
        percentageOfDailyValue: 0,
        status: 'deficient' as const,
        bioavailability: 0
      }
    }
  }

  private calculatePhytonutrientProfile(micros: any): PhytonutrientProfile {
    // Simplified phytonutrient calculation
    return {
      betaCarotene: {
        amount: (micros.vitaminA || 0) * 0.6, // Rough conversion
        unit: 'mcg',
        dailyValue: 3000,
        percentageOfDailyValue: ((micros.vitaminA || 0) * 0.6 / 3000) * 100,
        status: this.getMicronutrientStatus(((micros.vitaminA || 0) * 0.6 / 3000) * 100),
        bioavailability: 25
      },
      lutein: {
        amount: 0,
        unit: 'mcg',
        dailyValue: 10000,
        percentageOfDailyValue: 0,
        status: 'deficient' as const,
        bioavailability: 0
      },
      lycopene: {
        amount: 0,
        unit: 'mcg',
        dailyValue: 15000,
        percentageOfDailyValue: 0,
        status: 'deficient' as const,
        bioavailability: 0
      },
      resveratrol: {
        amount: 0,
        unit: 'mg',
        dailyValue: 100,
        percentageOfDailyValue: 0,
        status: 'deficient' as const,
        bioavailability: 0
      },
      quercetin: {
        amount: 0,
        unit: 'mg',
        dailyValue: 100,
        percentageOfDailyValue: 0,
        status: 'deficient' as const,
        bioavailability: 0
      },
      catechins: {
        amount: 0,
        unit: 'mg',
        dailyValue: 100,
        percentageOfDailyValue: 0,
        status: 'deficient' as const,
        bioavailability: 0
      },
      chlorophyll: {
        amount: 0,
        unit: 'mg',
        dailyValue: 100,
        percentageOfDailyValue: 0,
        status: 'deficient' as const,
        bioavailability: 0
      }
    }
  }

  private getMicronutrientStatus(percentage: number): 'deficient' | 'adequate' | 'excessive' | 'optimal' {
    if (percentage < 50) return 'deficient'
    if (percentage < 80) return 'adequate'
    if (percentage <= 120) return 'optimal'
    return 'excessive'
  }

  private getUnitForNutrient(nutrient: string): string {
    if (nutrient.toLowerCase().includes('vitamin') && nutrient.toLowerCase() !== 'vitaminc') {
      return nutrient.toLowerCase() === 'vitamind' || nutrient.toLowerCase() === 'vitamina' ? 'IU' : 'mcg'
    }
    if (['iron', 'magnesium', 'calcium', 'zinc', 'copper', 'manganese'].includes(nutrient.toLowerCase())) {
      return 'mg'
    }
    if (['selenium', 'iodine', 'chromium', 'molybdenum'].includes(nutrient.toLowerCase())) {
      return 'mcg'
    }
    return 'mg'
  }

  private estimateBioavailability(nutrient: string, amount: number): number {
    // Simplified bioavailability estimation
    const bioavailabilityMap: { [key: string]: number } = {
      vitaminC: 90,
      vitaminD: 80,
      vitaminE: 30,
      iron: 15,
      calcium: 30,
      zinc: 40,
      magnesium: 40,
      selenium: 85
    }

    return bioavailabilityMap[nutrient] || 70 // Default estimate
  }

  private formatVitaminName(name: string): string {
    return name.replace(/vitamin/i, 'Vitamin ').replace(/([A-Z])/g, ' $1').trim()
  }

  private formatMineralName(name: string): string {
    return name.charAt(0).toUpperCase() + name.slice(1)
  }

  private calculateNutrientsPer100Cal(nutrition: NutritionalAnalysis): { [key: string]: number } {
    const totalCalories = nutrition.totalCalories || 0
    if (totalCalories === 0) return {}

    const multiplier = 100 / totalCalories
    const micros = nutrition.micronutrients || {}
    const result: { [key: string]: number } = {}

    Object.entries(micros).forEach(([key, value]) => {
      const dailyValue = this.dailyValues.vitamins[key] || this.dailyValues.minerals[key] || 100
      result[key] = ((value * multiplier) / dailyValue) * 100
    })

    return result
  }

  // Estimation methods (simplified - in practice would use food databases)
  private estimateBiologicalValue(nutrition: NutritionalAnalysis): number {
    return 75 // Average estimate
  }

  private estimatePdcaas(nutrition: NutritionalAnalysis): number {
    return 0.8 // Average estimate
  }

  private estimateDias(nutrition: NutritionalAnalysis): number {
    return 0.85 // Average estimate
  }

  private isCompleteProtein(nutrition: NutritionalAnalysis): boolean {
    return (nutrition.macronutrients.protein || 0) > 20 // Simplified logic
  }

  private identifyLimitingAminoAcid(nutrition: NutritionalAnalysis): string | undefined {
    return 'lysine' // Simplified - would need actual amino acid analysis
  }

  private estimateAminoAcidProfile(nutrition: NutritionalAnalysis): any {
    return {
      leucine: 8,
      isoleucine: 6,
      valine: 5,
      lysine: 7,
      methionine: 3,
      threonine: 4,
      tryptophan: 1,
      phenylalanine: 6,
      histidine: 2
    }
  }

  private estimateGlycemicIndex(nutrition: NutritionalAnalysis): number {
    const fiber = nutrition.macronutrients.fiber || 0
    const sugar = nutrition.macronutrients.sugar || 0
    const totalCarbs = nutrition.macronutrients.carbohydrates || 0

    if (totalCarbs === 0) return 0

    const fiberRatio = fiber / totalCarbs
    const sugarRatio = sugar / totalCarbs

    // Base GI modified by fiber (lowers) and sugar (raises)
    let gi = 60 // Base estimate
    gi -= fiberRatio * 40 // Fiber reduces GI
    gi += sugarRatio * 20 // Sugar increases GI

    return Math.max(0, Math.min(100, gi))
  }

  private estimateResistantStarch(totalCarbs: number, fiber: number): number {
    return Math.max(0, totalCarbs * 0.05) // 5% of carbs as resistant starch estimate
  }

  private estimatePrebioticFiber(fiber: number): number {
    return Math.max(0, fiber * 0.3) // 30% of fiber as prebiotic estimate
  }

  private estimateSaturatedFat(nutrition: NutritionalAnalysis): number {
    const totalFat = nutrition.macronutrients.fat || 0
    return totalFat * 0.3 // 30% saturated estimate
  }

  private estimateMonounsaturatedFat(nutrition: NutritionalAnalysis): number {
    const totalFat = nutrition.macronutrients.fat || 0
    return totalFat * 0.4 // 40% monounsaturated estimate
  }

  private estimatePolyunsaturatedFat(nutrition: NutritionalAnalysis): number {
    const totalFat = nutrition.macronutrients.fat || 0
    return totalFat * 0.3 // 30% polyunsaturated estimate
  }

  private getOmegaRatioStatus(ratio: number): 'optimal' | 'high_omega6' | 'deficient' {
    if (ratio >= 0.2 && ratio <= 0.5) return 'optimal'
    if (ratio < 0.2) return 'deficient'
    return 'high_omega6'
  }
}