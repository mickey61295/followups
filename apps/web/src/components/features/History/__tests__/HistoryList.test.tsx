import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { HistoryList } from '../HistoryList';
import { AnalysisResult } from '@/types';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import { vi, describe, it, expect, beforeEach } from 'vitest';
import { useHistoryData } from '@/hooks/useHistoryData';

// Mock the useHistoryData hook
vi.mock('@/hooks/useHistoryData', () => ({
  useHistoryData: () => ({
    analyses: mockAnalyses,
    loading: false,
    error: null,
    hasMore: true,
    historyStats: {
      totalAnalyses: 2,
      averageScore: 85,
      totalCalories: 850,
      mostAnalyzedMeal: 'Test Salad',
      improvementRate: 5,
      streakDays: 3,
      topNutrients: { protein: 120, carbs: 200, fat: 80 }
    },
    fetchAnalyses: vi.fn(),
    loadMore: vi.fn(),
    refetch: vi.fn()
  })
}));

const mockAnalyses: AnalysisResult[] = [
  {
    id: '1',
    userId: 'user1',
    imageUrl: 'test-image-1.jpg',
    mealName: 'Test Salad',
    analysisData: {
      calories: 400,
      nutrition: {
        protein: 30,
        carbs: 50,
        fat: 15
      }
    },
    score: 90,
    createdAt: new Date('2024-01-15T12:00:00Z'),
    confidence: 0.95
  },
  {
    id: '2',
    userId: 'user1',
    imageUrl: 'test-image-2.jpg',
    mealName: 'Test Pasta',
    analysisData: {
      calories: 450,
      nutrition: {
        protein: 25,
        carbs: 60,
        fat: 20
      }
    },
    score: 80,
    createdAt: new Date('2024-01-14T19:00:00Z'),
    confidence: 0.88
  }
];

const theme = createTheme();

const renderWithTheme = (component: React.ReactElement) => {
  return render(
    <ThemeProvider theme={theme}>
      {component}
    </ThemeProvider>
  );
};

describe('HistoryList', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders history list with analyses', () => {
    renderWithTheme(<HistoryList />);

    expect(screen.getByText('Test Salad')).toBeInTheDocument();
    expect(screen.getByText('Test Pasta')).toBeInTheDocument();
    expect(screen.getByText('90/100')).toBeInTheDocument();
    expect(screen.getByText('80/100')).toBeInTheDocument();
  });

  it('displays loading state', () => {
    const mockUseHistoryData = vi.hoisted(() => vi.fn());
    mockUseHistoryData.mockReturnValue({
      analyses: [],
      loading: true,
      error: null,
      hasMore: true,
      fetchAnalyses: vi.fn(),
      loadMore: vi.fn(),
      refetch: vi.fn()
    });

    renderWithTheme(<HistoryList />);

    expect(screen.getByRole('progressbar')).toBeInTheDocument();
  });

  it('displays error state', () => {
    vi.mocked(useHistoryData).mockReturnValue({
      analyses: [],
      loading: false,
      error: 'Failed to fetch data',
      hasMore: false,
      fetchAnalyses: vi.fn(),
      loadMore: vi.fn(),
      refetch: vi.fn()
    });

    renderWithTheme(<HistoryList />);

    expect(screen.getByText('Failed to fetch data')).toBeInTheDocument();
  });

  it('displays empty state when no analyses', () => {
    const mockUseHistoryData = jest.requireMock('@/hooks/useHistoryData');
    mockUseHistoryData.useHistoryData.mockReturnValue({
      analyses: [],
      loading: false,
      error: null,
      hasMore: false,
      fetchAnalyses: jest.fn(),
      loadMore: jest.fn(),
      refetch: jest.fn()
    });

    renderWithTheme(<HistoryList />);

    expect(screen.getByText('No analyses found')).toBeInTheDocument();
    expect(screen.getByText('Try adjusting your filters or capture your first meal to get started')).toBeInTheDocument();
  });

  it('filters analyses by search term', async () => {
    renderWithTheme(<HistoryList />);

    const searchInput = screen.getByPlaceholderText('Search meals...');
    fireEvent.change(searchInput, { target: { value: 'Salad' } });

    await waitFor(() => {
      expect(screen.getByText('Test Salad')).toBeInTheDocument();
      expect(screen.queryByText('Test Pasta')).not.toBeInTheDocument();
    });
  });

  it('filters analyses by score range', async () => {
    renderWithTheme(<HistoryList />);

    const scoreRangeSelect = screen.getByLabelText('Score Range');
    fireEvent.mouseDown(scoreRangeSelect);

    const highScoreOption = screen.getByText('High (80-100)');
    fireEvent.click(highScoreOption);

    await waitFor(() => {
      expect(screen.getByText('Test Salad')).toBeInTheDocument(); // 90 score
      expect(screen.queryByText('Test Pasta')).not.toBeInTheDocument(); // 80 score (boundary)
    });
  });

  it('calls onAnalysisSelect when analysis card is clicked', () => {
    const mockOnAnalysisSelect = jest.fn();
    renderWithTheme(<HistoryList onAnalysisSelect={mockOnAnalysisSelect} />);

    const firstCard = screen.getByText('Test Salad').closest('[role="button"]');
    fireEvent.click(firstCard!);

    expect(mockOnAnalysisSelect).toHaveBeenCalledWith(mockAnalyses[0]);
  });

  it('shows correct results count', () => {
    renderWithTheme(<HistoryList />);

    expect(screen.getByText('Showing 2 of 2 analyses')).toBeInTheDocument();
  });

  it('clears filters when clear button is clicked', async () => {
    renderWithTheme(<HistoryList />);

    // Set a search filter
    const searchInput = screen.getByPlaceholderText('Search meals...');
    fireEvent.change(searchInput, { target: { value: 'Test' } });

    // Click clear button
    const clearButton = screen.getByText('Clear');
    fireEvent.click(clearButton);

    await waitFor(() => {
      expect(searchInput).toHaveValue('');
    });
  });

  it('shows load more button when more data available', () => {
    renderWithTheme(<HistoryList />);

    expect(screen.getByText('Load More')).toBeInTheDocument();
  });

  it('shows pagination when multiple pages', () => {
    renderWithTheme(<HistoryList pageSize={1} />);

    // With 2 analyses and page size 1, should show pagination
    expect(screen.getByRole('navigation')).toBeInTheDocument();
  });
});