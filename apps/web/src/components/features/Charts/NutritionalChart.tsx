import React from 'react'
import {
  Box,
  Card,
  CardContent,
  Typography
} from '@mui/material'
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  BarElement,
  Title,
  Tooltip,
  Legend
} from 'chart.js'
import { Bar } from 'react-chartjs-2'
import { NutritionalAnalysis } from '../../../types/analysis'

interface NutritionalChartProps {
  analysis: NutritionalAnalysis
}

export const NutritionalChart: React.FC<NutritionalChartProps> = ({ analysis }) => {
  ChartJS.register(
    CategoryScale,
    LinearScale,
    BarElement,
    PointElement,
    Title,
    Tooltip,
    Legend
  )

  const macronutrientData = {
    labels: ['Protein', 'Carbohydrates', 'Fat', 'Fiber'],
    datasets: [
      {
        label: 'Grams',
        data: [
          analysis.macronutrients.protein.grams,
          analysis.macronutrients.carbs.grams,
          analysis.macronutrients.fat.grams,
          analysis.macronutrients.fiber.grams
        ],
        backgroundColor: [
          'rgba(54, 162, 235, 0.8)',
          'rgba(33, 150, 243, 0.8)',
          'rgba(156, 39, 176, 0.8)',
          'rgba(76, 175, 80, 0.8)'
        ],
        borderColor: [
          'rgba(54, 162, 235, 1)',
          'rgba(33, 150, 243, 1)',
          'rgba(156, 39, 176, 1)',
          'rgba(76, 175, 80, 1)'
        ],
        borderWidth: 1
      },
      {
        label: 'Calories',
        data: [
          analysis.macronutrients.protein.calories,
          analysis.macronutrients.carbs.calories,
          analysis.macronutrients.fat.calories,
          analysis.macronutrients.fiber.calories
        ],
        backgroundColor: 'rgba(255, 99, 132, 0.5)',
        borderColor: 'rgba(255, 99, 132, 1)',
        borderWidth: 1,
        yAxisID: 'y1'
      }
    ]
  }

  const micronutrientData = {
    labels: analysis.micronutrients.vitamins.slice(0, 5).map(v => v.name),
    datasets: [
      {
        label: '% Daily Value',
        data: analysis.micronutrients.vitamins.slice(0, 5).map(v => v.rdiPercentage),
        backgroundColor: 'rgba(25, 118, 210, 0.8)',
        borderColor: 'rgba(25, 118, 210, 1)',
        borderWidth: 1
      }
    ]
  }

  const foodGroupData = {
    labels: analysis.foodGroups.map(fg => fg.category),
    datasets: [
      {
        label: 'Percentage of Meal',
        data: analysis.foodGroups.map(fg => fg.percentage),
        backgroundColor: [
          'rgba(255, 206, 86, 0.8)',
          'rgba(237, 117, 23, 0.8)',
          'rgba(95, 39, 205, 0.8)',
          'rgba(94, 234, 212, 0.8)'
        ],
        borderColor: [
          'rgba(255, 206, 86, 1)',
          'rgba(237, 117, 23, 1)',
          'rgba(95, 39, 205, 1)',
          'rgba(94, 234, 212, 1)'
        ],
        borderWidth: 1
      }
    ]
  }

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'top' as const,
      },
      title: {
        display: true,
        text: 'Nutritional Analysis',
        font: {
          size: 16
        }
      },
      tooltip: {
        mode: 'index' as const,
        intersect: false
      }
    },
    scales: {
      y: {
        beginAtZero: true,
        type: 'linear' as const,
        display: true,
        position: 'left' as const
      },
      y1: {
        beginAtZero: true,
        type: 'linear' as const,
        display: false,
        grid: {
          drawOnChartArea: false
        },
        position: 'right' as const
      }
    }
  }

  const pieData = {
    labels: analysis.foodGroups.map(fg => fg.category),
    datasets: [
      {
        data: analysis.foodGroups.map(fg => fg.percentage),
        backgroundColor: [
          'rgba(255, 206, 86, 0.8)',
          'rgba(237, 117, 23, 0.8)',
          'rgba(95, 39, 205, 0.8)',
          'rgba(94, 234, 212, 0.8)'
        ],
        borderColor: '#ffffff',
        borderWidth: 2
      }
    ]
  }

  const pieOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'right' as const
      },
      title: {
        display: true,
        text: 'Food Group Distribution',
        font: {
          size: 16
        }
      },
      tooltip: {
        callbacks: {
          label: (context) => {
            const label = context.label || ''
            const value = context.parsed || 0
            return `${label}: ${value}%`
          }
        }
      }
    }
  }

  return (
    <Box>
      {/* Macronutrients Chart */}
      <Card sx={{ mb: 3 }}>
        <CardContent>
          <Typography variant="h6" gutterBottom>
            Macronutrient Breakdown
          </Typography>
          <Box sx={{ height: 300, position: 'relative' }}>
            <Bar data={macronutrientData} options={chartOptions} />
          </Box>
        </CardContent>
      </Card>

      {/* Micronutrients Chart */}
      <Card sx={{ mb: 3 }}>
        <CardContent>
          <Typography variant="h6" gutterBottom>
            Key Vitamins (% Daily Value)
          </Typography>
          <Box sx={{ height: 300, position: 'relative' }}>
            <Bar data={micronutrientData} options={chartOptions} />
          </Box>
        </CardContent>
      </Card>

      {/* Food Groups Pie Chart */}
      <Card>
        <CardContent>
          <Typography variant="h6" gutterBottom>
            Food Group Distribution
          </Typography>
          <Box sx={{ height: 300, position: 'relative' }}>
            <Bar data={foodGroupData} options={chartOptions} />
          </Box>
        </CardContent>
      </Card>
    </Box>
  )
}

export default NutritionalChart