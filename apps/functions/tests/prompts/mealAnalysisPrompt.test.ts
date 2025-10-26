import { describe, it, expect, beforeEach } from 'vitest'
import { PromptEngine, PromptVariables } from '../../../src/prompts/mealAnalysisPrompt'

describe('PromptEngine', () => {
  let promptEngine: PromptEngine

  beforeEach(() => {
    promptEngine = new PromptEngine()
  })

  describe('constructor', () => {
    it('should initialize with default templates', () => {
      const templates = promptEngine.getAvailableTemplates()

      expect(templates).toContainEqual(
        expect.objectContaining({
          id: 'meal_analysis',
          name: 'Comprehensive Meal Analysis',
          category: 'meal_analysis'
        })
      )

      expect(templates).toContainEqual(
        expect.objectContaining({
          id: 'quick_identification',
          name: 'Quick Meal Identification',
          category: 'meal_analysis'
        })
      )

      expect(templates).toContainEqual(
        expect.objectContaining({
          id: 'dietary_analysis',
          name: 'Dietary Restriction Analysis',
          category: 'meal_analysis'
        })
      )
    })
  })

  describe('generateMealAnalysisPrompt', () => {
    it('should generate comprehensive meal analysis prompt', async () => {
      const variables: PromptVariables = {
        mealType: 'lunch',
        dietaryPreferences: ['vegetarian'],
        allergies: ['nuts'],
        timeOfDay: 'afternoon',
        healthGoals: ['weight_loss']
      }

      const prompt = await promptEngine.generateMealAnalysisPrompt(variables)

      expect(prompt).toContain('expert nutritionist and food analyst')
      expect(prompt).toContain('Meal Type: lunch')
      expect(prompt).toContain('Dietary Preferences: vegetarian')
      expect(prompt).toContain('Known Allergies to Note: nuts')
      expect(prompt).toContain('Time of Day: afternoon')
      expect(prompt).toContain('Health Goals: weight_loss')
    })

    it('should generate prompt without variables when none provided', async () => {
      const prompt = await promptEngine.generateMealAnalysisPrompt()

      expect(prompt).toContain('expert nutritionist and food analyst')
      expect(prompt).toContain('TASK: Analyze the provided meal image')
      expect(prompt).toContain('JSON object following this exact structure')
    })

    it('should handle arrays in variables correctly', async () => {
      const variables: PromptVariables = {
        dietaryPreferences: ['vegan', 'gluten-free'],
        allergies: ['dairy', 'eggs', 'fish']
      }

      const prompt = await promptEngine.generateMealAnalysisPrompt(variables)

      expect(prompt).toContain('Dietary Preferences: vegan, gluten-free')
      expect(prompt).toContain('Known Allergies to Note: dairy, eggs, fish')
    })
  })

  describe('generateCustomPrompt', () => {
    it('should generate quick identification prompt', async () => {
      const prompt = await promptEngine.generateCustomPrompt('quick_identification')

      expect(prompt).toContain('Quickly identify the main food items')
      expect(prompt).toContain('simple JSON response')
      expect(prompt).toContain('totalCalories')
      expect(prompt).toContain('confidence')
    })

    it('should generate dietary restriction analysis prompt', async () => {
      const variables: PromptVariables = {
        dietaryPreferences: ['keto'],
        allergies: ['shellfish']
      }

      const prompt = await promptEngine.generateCustomPrompt('dietary_analysis', variables)

      expect(prompt).toContain('dietary compatibility and restrictions')
      expect(prompt).toContain('Restrictions: keto')
      expect(prompt).toContain('Allergies: shellfish')
      expect(prompt).toContain('compatible')
      expect(prompt).toContain('restrictedIngredients')
    })

    it('should throw error for unknown template', async () => {
      await expect(
        promptEngine.generateCustomPrompt('unknown_template')
      ).rejects.toThrow('Template unknown_template not found')
    })
  })

  describe('generateContextualPrompt', () => {
    it('should generate morning context prompt', async () => {
      const userPreferences = {
        dietaryRestrictions: ['vegetarian'],
        healthGoals: ['muscle_gain'],
        allergies: ['dairy']
      }

      // Mock current time to 8 AM
      const mockDate = new Date(2024, 0, 15, 8, 0, 0)
      vi.setSystemTime(mockDate)

      const prompt = await promptEngine.generateContextualPrompt(
        'https://example.com/breakfast.jpg',
        'user-123',
        userPreferences
      )

      expect(prompt).toContain('Meal Type: breakfast')
      expect(prompt).toContain('Time of Day: morning')
      expect(prompt).toContain('Dietary Preferences: vegetarian')
      expect(prompt).toContain('Known Allergies to Note: dairy')
      expect(prompt).toContain('Health Goals: muscle_gain')

      vi.useRealTimers()
    })

    it('should generate evening context prompt', async () => {
      const userPreferences = {}

      // Mock current time to 7 PM
      const mockDate = new Date(2024, 0, 15, 19, 0, 0)
      vi.setSystemTime(mockDate)

      const prompt = await promptEngine.generateContextualPrompt(
        'https://example.com/dinner.jpg',
        'user-456',
        userPreferences
      )

      expect(prompt).toContain('Meal Type: dinner')
      expect(prompt).toContain('Time of Day: evening')

      vi.useRealTimers()
    })

    it('should handle empty user preferences', async () => {
      const prompt = await promptEngine.generateContextualPrompt(
        'https://example.com/meal.jpg',
        'user-789',
        {}
      )

      expect(prompt).toContain('expert nutritionist and food analyst')
      expect(prompt).toContain('Meal Type:') // Should have some meal type based on time
    })
  })

  describe('template management', () => {
    it('should add custom template', () => {
      const customTemplate = {
        id: 'custom_template',
        name: 'Custom Template',
        description: 'A custom test template',
        template: 'This is a custom template with {{variable}}',
        variables: ['variable'],
        category: 'custom' as const,
        provider: 'all' as const
      }

      promptEngine.addTemplate(customTemplate)

      const retrievedTemplate = promptEngine.getTemplate('custom_template')
      expect(retrievedTemplate).toEqual(customTemplate)
    })

    it('should get template by ID', () => {
      const template = promptEngine.getTemplate('meal_analysis')

      expect(template).toBeDefined()
      expect(template?.id).toBe('meal_analysis')
      expect(template?.name).toBe('Comprehensive Meal Analysis')
    })

    it('should return undefined for non-existent template', () => {
      const template = promptEngine.getTemplate('non_existent')
      expect(template).toBeUndefined()
    })
  })

  describe('generateValidationPrompt', () => {
    it('should generate validation prompt for response review', () => {
      const originalResponse = JSON.stringify({
        meals: [{ name: 'Salad', confidence: 0.9 }],
        nutrition: { totalCalories: 200 },
        confidence: 0.85
      })

      const validationPrompt = promptEngine.generateValidationPrompt(originalResponse)

      expect(validationPrompt).toContain('Review this nutritional analysis')
      expect(validationPrompt).toContain('ORIGINAL ANALYSIS:')
      expect(validationPrompt).toContain(originalResponse)
      expect(validationPrompt).toContain('validationScores')
      expect(validationPrompt).toContain('identificationAccuracy')
      expect(validationPrompt).toContain('averageScore')
    })
  })

  describe('conditional processing', () => {
    it('should process conditional blocks correctly', async () => {
      const variables: PromptVariables = {
        mealType: 'lunch',
        dietaryPreferences: ['vegan']
      }

      const prompt = await promptEngine.generateMealAnalysisPrompt(variables)

      // Should include content for mealType and dietaryPreferences
      expect(prompt).toContain('Meal Type: lunch')
      expect(prompt).toContain('Dietary Preferences: vegan')

      // Should not include content for variables not provided
      expect(prompt).not.toContain('Allergies to Note:')
      expect(prompt).not.toContain('Health Goals:')
    })

    it('should handle empty conditional variables', async () => {
      const variables: PromptVariables = {
        dietaryPreferences: [], // Empty array
        allergies: undefined // Undefined
      }

      const prompt = await promptEngine.generateMealAnalysisPrompt(variables)

      expect(prompt).not.toContain('Dietary Preferences:')
      expect(prompt).not.toContain('Allergies to Note:')
    })

    it('should handle boolean-like variables correctly', async () => {
      // Test with variables that evaluate to falsy but should be included if provided
      const variables: PromptVariables = {
        healthGoals: [''], // Array with empty string
        mealType: 'snack' // Normal string
      }

      const prompt = await promptEngine.generateMealAnalysisPrompt(variables)

      expect(prompt).toContain('Meal Type: snack')
      expect(prompt).toContain('Health Goals: ')
    })
  })

  describe('format consistency', () => {
    it('should maintain consistent JSON structure in analysis prompt', async () => {
      const prompt = await promptEngine.generateMealAnalysisPrompt()

      // Check for required JSON structure elements
      expect(prompt).toContain('"meals": [')
      expect(prompt).toContain('"name": "meal name"')
      expect(prompt).toContain('"ingredients": [')
      expect(prompt).toContain('"quantity": estimated_quantity_in_grams')
      expect(prompt).toContain('"confidence": confidence_score')
      expect(prompt).toContain('"nutrition": {')
      expect(prompt).toContain('"totalCalories": total_calories')
      expect(prompt).toContain('"macronutrients": {')
      expect(prompt).toContain('"protein": grams_protein')
      expect(prompt).toContain('"allergens": ["milk", "eggs"')
      expect(prompt).toContain('"healthScore": score_1_to_10')
    })

    it('should include accuracy standards in analysis prompt', async () => {
      const prompt = await promptEngine.generateMealAnalysisPrompt()

      expect(prompt).toContain('ACCURACY STANDARDS:')
      expect(prompt).toContain('Ingredient identification: 80%+ confidence')
      expect(prompt).toContain('Portion size estimates: ±20% accuracy')
      expect(prompt).toContain('Calorie estimates: ±15% accuracy')
    })
  })

  describe('error handling', () => {
    it('should handle template with missing variables gracefully', async () => {
      const variables: PromptVariables = {
        mealType: undefined as any // Undefined variable
      }

      // Should not throw error
      const prompt = await promptEngine.generateMealAnalysisPrompt(variables)
      expect(prompt).toBeDefined()
    })

    it('should handle complex variable types', async () => {
      const variables: PromptVariables = {
        dietaryPreferences: ['vegan', 'gluten-free', 'low-sodium'],
        allergies: ['nuts', 'shellfish', 'soy', 'dairy'],
        healthGoals: ['weight_loss', 'muscle_gain', 'better_sleep']
      }

      const prompt = await promptEngine.generateMealAnalysisPrompt(variables)

      expect(prompt).toContain('vegan, gluten-free, low-sodium')
      expect(prompt).toContain('nuts, shellfish, soy, dairy')
      expect(prompt).toContain('weight_loss, muscle_gain, better_sleep')
    })
  })
})