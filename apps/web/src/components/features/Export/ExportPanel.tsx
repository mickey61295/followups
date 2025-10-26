import React, { useState } from 'react'
import {
  Box,
  Card,
  CardContent,
  Typography,
  Button,
  Grid,
  Menu,
  MenuItem,
  ListItemIcon,
  ListItemText,
  Divider,
  Snackbar,
  Alert
} from '@mui/material'
import {
  Download,
  Share,
  PictureAsPdf,
  FileDownload,
  Mail,
  ContentCopy
} from '@mui/icons-material'
import { AnalysisResult } from '../../../types/analysis'

interface ExportPanelProps {
  result: AnalysisResult
  onClose?: () => void
}

export const ExportPanel: React.FC<ExportPanelProps> = ({ result, onClose }) => {
  const [exportMenu, setExportMenu] = useState<HTMLButtonElement | null>(null)
  const [shareMenu, setShareMenu] = useState<HTMLButtonElement | null>(null)
  const [notification, setNotification] = useState<{ open: boolean; message: string }>({
    open: false,
    message: ''
  })

  const handleExportPDF = async () => {
    try {
      // In a real implementation, this would generate and download a PDF
      const pdfContent = generatePDFContent(result)
      downloadFile(pdfContent, `meal-analysis-${result.id}.pdf`, 'application/pdf')
      setNotification({ open: true, message: 'PDF exported successfully!' })
    } catch (error) {
      console.error('Error exporting PDF:', error)
      setNotification({ open: true, message: 'Failed to export PDF' })
    }
    setExportMenu(null)
  }

  const handleExportCSV = async () => {
    try {
      const csvContent = generateCSVContent(result)
      downloadFile(csvContent, `meal-analysis-${result.id}.csv`, 'text/csv')
      setNotification({ open: true, message: 'CSV exported successfully!' })
    } catch (error) {
      console.error('Error exporting CSV:', error)
      setNotification({ open: true, message: 'Failed to export CSV' })
    }
    setExportMenu(null)
  }

  const handleExportJSON = async () => {
    try {
      const jsonContent = JSON.stringify(result, null, 2)
      downloadFile(jsonContent, `meal-analysis-${result.id}.json`, 'application/json')
      setNotification({ open: true, message: 'JSON exported successfully!' })
    } catch (error) {
      console.error('Error exporting JSON:', error)
      setNotification({ open: true, message: 'Failed to export JSON' })
    }
    setExportMenu(null)
  }

  const handleShareEmail = async () => {
    try {
      const shareUrl = generateShareURL(result.id)
      await navigator.clipboard.writeText(shareUrl)
      setNotification({ open: true, message: 'Share link copied to clipboard!' })
    } catch (error) {
      console.error('Error sharing via email:', error)
      setNotification({ open: true, message: 'Failed to generate share link' })
    }
    setShareMenu(null)
  }

  const handleShareSocial = (platform: string) => {
    try {
      const shareUrl = generateShareURL(result.id)
      const socialUrl = getSocialShareURL(platform, shareUrl, result.score.overall)
      window.open(socialUrl, '_blank')
    } catch (error) {
      console.error('Error sharing to social:', error)
      setNotification({ open: true, message: 'Failed to share on social media' })
    }
    setShareMenu(null)
  }

  const generatePDFContent = (result: AnalysisResult): string => {
    // Simplified PDF content generation
    return `
Meal Analysis Report - ${result.id}
=====================================

Overall Score: ${result.score.overall}/100

Macronutrients:
- Protein: ${result.analysisData.macronutrients.protein.grams}g (${result.analysisData.macronutrients.protein.calories} cal)
- Carbohydrates: ${result.analysisData.macronutrients.carbs.grams}g (${result.analysisData.macronutrients.carbs.calories} cal)
- Fat: ${result.analysisData.macronutrients.fat.grams}g (${result.analysisData.macronutrients.fat.calories} cal)
- Fiber: ${result.analysisData.macronutrients.fiber.grams}g (${result.analysisData.macronutrients.fiber.calories} cal)

Total Calories: ${result.analysisData.totalCalories}

Ingredients:
${result.analysisData.ingredients.map(ing => `- ${ing.name} (${Math.round(ing.confidence * 100)}% confidence)`).join('\n')}

Recommendations:
${result.recommendations.map(rec => `- ${rec.title}: ${rec.description}`).join('\n')}

Generated on: ${result.processedAt.toLocaleDateString()}
Confidence: ${Math.round(result.confidence * 100)}%
    `.trim()
  }

  const generateCSVContent = (result: AnalysisResult): string => {
    const headers = [
      'Category',
      'Item',
      'Amount',
      'Unit',
      'Confidence',
      'Calories'
    ]

    const rows = [
      ...result.analysisData.macronutrients ? [
        ['Macronutrient', 'Protein', result.analysisData.macronutrients.protein.grams, 'g', Math.round(result.analysisData.macronutrients.protein.confidence * 100) + '%', result.analysisData.macronutrients.protein.calories],
        ['Macronutrient', 'Carbohydrates', result.analysisData.macronutrients.carbs.grams, 'g', Math.round(result.analysisData.macronutrients.carbs.confidence * 100) + '%', result.analysisData.macronutrients.carbs.calories],
        ['Macronutrient', 'Fat', result.analysisData.macronutrients.fat.grams, 'g', Math.round(result.analysisData.macronutrients.fat.confidence * 100) + '%', result.analysisData.macronutrients.fat.calories],
        ['Macronutrient', 'Fiber', result.analysisData.macronutrients.fiber.grams, 'g', Math.round(result.analysisData.macronutrients.fiber.confidence * 100) + '%', result.analysisData.macronutrients.fiber.calories]
      ] : [],
      ...result.analysisData.ingredients.map(ing => [
        'Ingredient', ing.name, 'N/A', 'N/A', Math.round(ing.confidence * 100) + '%', 'N/A'
      ])
    ]

    return [headers, ...rows].map(row => row.join(',')).join('\n')
  }

  const generateShareURL = (resultId: string): string => {
    return `${window.location.origin}/analysis/${resultId}`
  }

  const getSocialShareURL = (platform: string, url: string, score: number): string => {
    const text = `I just scored ${score}/100 on my meal analysis! Check out my nutritional insights.`
    const encodedText = encodeURIComponent(text)
    const encodedUrl = encodeURIComponent(url)

    switch (platform) {
      case 'twitter':
        return `https://twitter.com/intent/tweet?text=${encodedText}&url=${encodedUrl}`
      case 'facebook':
        return `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`
      case 'linkedin':
        return `https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}&summary=${encodedText}`
      default:
        return url
    }
  }

  const downloadFile = (content: string, filename: string, mimeType: string) => {
    const blob = new Blob([content], { type: mimeType })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = filename
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
  }

  return (
    <Card>
      <CardContent>
        <Typography variant="h6" gutterBottom>
          Export & Share Analysis
        </Typography>

        <Grid container spacing={2}>
          {/* Export Options */}
          <Grid item xs={12} md={6}>
            <Box>
              <Typography variant="subtitle1" gutterBottom sx={{ fontWeight: 'bold' }}>
                Export Results
              </Typography>

              <Button
                fullWidth
                variant="outlined"
                startIcon={<PictureAsPdf />}
                onClick={(e) => setExportMenu(e.currentTarget)}
                sx={{ mb: 1 }}
              >
                Export as PDF
              </Button>

              <Button
                fullWidth
                variant="outlined"
                startIcon={<FileDownload />}
                onClick={handleExportCSV}
                sx={{ mb: 1 }}
              >
                Export as CSV
              </Button>

              <Button
                fullWidth
                variant="outlined"
                startIcon={<FileDownload />}
                onClick={handleExportJSON}
              >
                Export as JSON
              </Button>

              <Menu
                anchorEl={exportMenu}
                open={Boolean(exportMenu)}
                onClose={() => setExportMenu(null)}
              >
                <MenuItem onClick={handleExportPDF}>
                  <ListItemIcon>
                    <PictureAsPdf />
                  </ListItemIcon>
                  <ListItemText primary="PDF Report" />
                </MenuItem>
                <MenuItem onClick={handleExportCSV}>
                  <ListItemIcon>
                    <FileDownload />
                  </ListItemIcon>
                  <ListItemText primary="CSV Data" />
                </MenuItem>
                <MenuItem onClick={handleExportJSON}>
                  <ListItemIcon>
                    <FileDownload />
                  </ListItemIcon>
                  <ListItemText primary="JSON Data" />
                </MenuItem>
              </Menu>
            </Box>
          </Grid>

          {/* Share Options */}
          <Grid item xs={12} md={6}>
            <Box>
              <Typography variant="subtitle1" gutterBottom sx={{ fontWeight: 'bold' }}>
                Share Results
              </Typography>

              <Button
                fullWidth
                variant="outlined"
                startIcon={<Mail />}
                onClick={handleShareEmail}
                sx={{ mb: 1 }}
              >
                Copy Share Link
              </Button>

              <Button
                fullWidth
                variant="outlined"
                startIcon={<Share />}
                onClick={(e) => setShareMenu(e.currentTarget)}
                sx={{ mb: 1 }}
              >
                Share on Social
              </Button>

              <Menu
                anchorEl={shareMenu}
                open={Boolean(shareMenu)}
                onClose={() => setShareMenu(null)}
              >
                <MenuItem onClick={() => handleShareSocial('twitter')}>
                  <ListItemText primary="Share on Twitter" />
                </MenuItem>
                <MenuItem onClick={() => handleShareSocial('facebook')}>
                  <ListItemText primary="Share on Facebook" />
                </MenuItem>
                <MenuItem onClick={() => handleShareSocial('linkedin')}>
                  <ListItemText primary="Share on LinkedIn" />
                </MenuItem>
              </Menu>
            </Box>
          </Grid>
        </Grid>

        <Divider sx={{ my: 2 }} />

        <Typography variant="body2" color="textSecondary">
          Export formats include detailed nutritional analysis, scores, and recommendations for personal records or sharing with healthcare providers.
        </Typography>
      </CardContent>

      {/* Notification Snackbar */}
      <Snackbar
        open={notification.open}
        autoHideDuration={6000}
        onClose={() => setNotification({ open: false, message: '' })}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert
          onClose={() => setNotification({ open: false, message: '' })}
          severity="success"
          sx={{ width: '100%' }}
        >
          {notification.message}
        </Alert>
      </Snackbar>
    </Card>
  )
}

export default ExportPanel