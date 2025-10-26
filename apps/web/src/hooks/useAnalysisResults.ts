import { useState, useEffect } from 'react'
import { doc, getDoc, collection, query, orderBy, limit, getDocs } from 'firebase/firestore'
import { db } from '../../config/firebase'
import { AnalysisResult } from '../types/analysis'

export const useAnalysisResults = (userId: string | undefined) => {
  const [results, setResults] = useState<AnalysisResult[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!userId) {
      setLoading(false)
      return
    }

    const fetchResults = async () => {
      try {
        setLoading(true)
        setError(null)

        const resultsQuery = query(
          collection(db, 'analysis_results'),
          orderBy('processedAt', 'desc'),
          limit(20)
        )

        const querySnapshot = await getDocs(resultsQuery)
        const analysisResults: AnalysisResult[] = []

        querySnapshot.forEach((doc) => {
          const data = doc.data()
          if (data.userId === userId) {
            analysisResults.push({
              id: doc.id,
              userId: data.userId,
              imageUrl: data.imageUrl,
              imageMetadata: data.imageMetadata,
              analysisData: data.analysisData,
              score: data.score,
              recommendations: data.recommendations || [],
              createdAt: data.createdAt?.toDate() || new Date(),
              processedAt: data.processedAt?.toDate() || new Date(),
              confidence: data.confidence || 0
            })
          }
        })

        setResults(analysisResults)
      } catch (err) {
        console.error('Error fetching analysis results:', err)
        setError('Failed to load analysis results')
      } finally {
        setLoading(false)
      }
    }

    fetchResults()
  }, [userId])

  const getResultById = async (resultId: string): Promise<AnalysisResult | null> => {
    try {
      const resultDoc = await getDoc(doc(db, 'analysis_results', resultId))
      if (resultDoc.exists()) {
        const data = resultDoc.data()
        return {
          id: resultDoc.id,
          userId: data.userId,
          imageUrl: data.imageUrl,
          imageMetadata: data.imageMetadata,
          analysisData: data.analysisData,
          score: data.score,
          recommendations: data.recommendations || [],
          createdAt: data.createdAt?.toDate() || new Date(),
          processedAt: data.processedAt?.toDate() || new Date(),
          confidence: data.confidence || 0
        }
      }
      return null
    } catch (err) {
      console.error('Error fetching result by ID:', err)
      return null
    }
  }

  const refreshResults = () => {
    if (!userId) return

    const fetchResults = async () => {
      try {
        setLoading(true)
        setError(null)

        const resultsQuery = query(
          collection(db, 'analysis_results'),
          orderBy('processedAt', 'desc'),
          limit(20)
        )

        const querySnapshot = await getDocs(resultsQuery)
        const analysisResults: AnalysisResult[] = []

        querySnapshot.forEach((doc) => {
          const data = doc.data()
          if (data.userId === userId) {
            analysisResults.push({
              id: doc.id,
              userId: data.userId,
              imageUrl: data.imageUrl,
              imageMetadata: data.imageMetadata,
              analysisData: data.analysisData,
              score: data.score,
              recommendations: data.recommendations || [],
              createdAt: data.createdAt?.toDate() || new Date(),
              processedAt: data.processedAt?.toDate() || new Date(),
              confidence: data.confidence || 0
            })
          }
        })

        setResults(analysisResults)
      } catch (err) {
        console.error('Error refreshing analysis results:', err)
        setError('Failed to refresh analysis results')
      } finally {
        setLoading(false)
      }
    }

    fetchResults()
  }

  return {
    results,
    loading,
    error,
    getResultById,
    refreshResults
  }
}