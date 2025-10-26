import { useState, useEffect, useMemo } from 'react';
import { collection, query, orderBy, limit, startAfter, where, getDocs } from 'firebase/firestore';
import { db } from '@/services/firebase';
import { AnalysisResult, HistoryFilter, HistoryStats, TimelineData } from '@/types';

export const useHistoryData = () => {
  const [analyses, setAnalyses] = useState<AnalysisResult[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(true);
  const [lastVisible, setLastVisible] = useState<any>(null);

  const fetchAnalyses = async (filters: HistoryFilter, pageSize = 20) => {
    try {
      setLoading(true);
      setError(null);

      let q = query(
        collection(db, 'analyses'),
        orderBy('createdAt', 'desc'),
        limit(pageSize)
      );

      // Apply date range filter
      if (filters.dateRange !== 'all') {
        const now = new Date();
        let startDate: Date;

        switch (filters.dateRange) {
          case 'today':
            startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
            break;
          case 'week':
            startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
            break;
          case 'month':
            startDate = new Date(now.getFullYear(), now.getMonth(), 1);
            break;
          case 'custom':
            startDate = filters.startDate!;
            break;
        }

        q = query(q, where('createdAt', '>=', startDate));

        if (filters.endDate) {
          q = query(q, where('createdAt', '<=', filters.endDate));
        }
      }

      // Apply score range filter
      if (filters.scoreRange !== 'all') {
        const minScore = filters.scoreRange === 'high' ? 80 : filters.scoreRange === 'medium' ? 60 : 0;
        const maxScore = filters.scoreRange === 'high' ? 100 : filters.scoreRange === 'medium' ? 79 : 59;
        q = query(q, where('score', '>=', minScore), where('score', '<=', maxScore));
      }

      // Apply search filter
      if (filters.searchTerm) {
        q = query(q, where('mealName', '>=', filters.searchTerm));
      }

      if (lastVisible && analyses.length > 0) {
        q = query(q, startAfter(lastVisible));
      }

      const querySnapshot = await getDocs(q);
      const newAnalyses = querySnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        createdAt: doc.data().createdAt?.toDate(),
      })) as AnalysisResult[];

      if (newAnalyses.length < pageSize) {
        setHasMore(false);
      } else {
        setLastVisible(querySnapshot.docs[querySnapshot.docs.length - 1]);
      }

      setAnalyses(prev => lastVisible ? [...prev, ...newAnalyses] : newAnalyses);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch analyses');
    } finally {
      setLoading(false);
    }
  };

  const loadMore = () => {
    if (hasMore && !loading) {
      // This would need to track current filters
      // fetchAnalyses(currentFilters, pageSize);
    }
  };

  const historyStats = useMemo((): HistoryStats => {
    if (analyses.length === 0) {
      return {
        totalAnalyses: 0,
        averageScore: 0,
        totalCalories: 0,
        mostAnalyzedMeal: '',
        improvementRate: 0,
        streakDays: 0,
        topNutrients: { protein: 0, carbs: 0, fat: 0 }
      };
    }

    const totalAnalyses = analyses.length;
    const averageScore = analyses.reduce((sum, a) => sum + a.score, 0) / totalAnalyses;
    const totalCalories = analyses.reduce((sum, a) => sum + (a.analysisData?.calories || 0), 0);

    const mealCounts = analyses.reduce((acc, a) => {
      const mealName = a.mealName || 'Unknown';
      acc[mealName] = (acc[mealName] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    const mostAnalyzedMeal = Object.entries(mealCounts)
      .sort(([,a], [,b]) => b - a)[0]?.[0] || '';

    const topNutrients = analyses.reduce((acc, a) => {
      const nutrition = a.analysisData?.nutrition || {};
      acc.protein += nutrition.protein || 0;
      acc.carbs += nutrition.carbs || 0;
      acc.fat += nutrition.fat || 0;
      return acc;
    }, { protein: 0, carbs: 0, fat: 0 });

    return {
      totalAnalyses,
      averageScore: Math.round(averageScore),
      totalCalories,
      mostAnalyzedMeal,
      improvementRate: 0, // Would need calculation based on time periods
      streakDays: 0, // Would need calculation based on consecutive days
      topNutrients
    };
  }, [analyses]);

  const timelineData = useMemo((): TimelineData[] => {
    const groupedByDate = analyses.reduce((acc, analysis) => {
      const date = new Date(analysis.createdAt);
      const dateKey = date.toISOString().split('T')[0];

      if (!acc[dateKey]) {
        acc[dateKey] = {
          date,
          analyses: [],
          dailyStats: {
            totalCalories: 0,
            averageScore: 0,
            mealCount: 0
          }
        };
      }

      acc[dateKey].analyses.push(analysis);
      return acc;
    }, {} as Record<string, TimelineData>);

    return Object.values(groupedByDate)
      .sort((a, b) => b.date.getTime() - a.date.getTime())
      .map(day => {
        const totalCalories = day.analyses.reduce((sum, a) =>
          sum + (a.analysisData?.calories || 0), 0);
        const averageScore = day.analyses.reduce((sum, a) => sum + a.score, 0) / day.analyses.length;

        return {
          ...day,
          dailyStats: {
            totalCalories,
            averageScore: Math.round(averageScore),
            mealCount: day.analyses.length
          }
        };
      });
  }, [analyses]);

  return {
    analyses,
    loading,
    error,
    hasMore,
    historyStats,
    timelineData,
    fetchAnalyses,
    loadMore,
    refetch: () => {
      setAnalyses([]);
      setLastVisible(null);
      setHasMore(true);
      // fetchAnalyses(currentFilters);
    }
  };
};