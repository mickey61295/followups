import React, { useState } from 'react';
import {
  Container,
  Typography,
  Box,
  Tabs,
  Tab,
  Paper,
  useTheme,
  useMediaQuery
} from '@mui/material';
import { useHistoryData } from '@/hooks/useHistoryData';
import { HistoryList } from '@/components/features/History/HistoryList';
import { HistoryStats } from '@/components/features/Stats/HistoryStats';
import { AnalysisResult } from '@/types';
import { useNavigate } from 'react-router-dom';

interface TabPanelProps {
  children?: React.ReactNode;
  index: number;
  value: number;
}

const TabPanel: React.FC<TabPanelProps> = ({ children, value, index }) => {
  return (
    <div
      role="tabpanel"
      hidden={value !== index}
      id={`history-tabpanel-${index}`}
      aria-labelledby={`history-tab-${index}`}
    >
      {value === index && <Box sx={{ py: 3 }}>{children}</Box>}
    </div>
  );
};

export const HistoryPage: React.FC = () => {
  const [tabValue, setTabValue] = useState(0);
  const [selectedAnalysis, setSelectedAnalysis] = useState<AnalysisResult | null>(null);
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const navigate = useNavigate();

  const { historyStats, loading, refetch } = useHistoryData();

  const handleTabChange = (_event: React.SyntheticEvent, newValue: number) => {
    setTabValue(newValue);
  };

  const handleAnalysisSelect = (analysis: AnalysisResult) => {
    setSelectedAnalysis(analysis);
    // Navigate to meal detail page
    navigate(`/meal/${analysis.id}`);
  };

  return (
    <Container maxWidth="xl">
      <Box sx={{ py: 3 }}>
        {/* Header */}
        <Box mb={4}>
          <Typography variant="h3" component="h1" gutterBottom>
            Meal History
          </Typography>
          <Typography variant="body1" color="text.secondary" paragraph>
            Track your nutritional journey with detailed analysis history, trends, and insights
          </Typography>
        </Box>

        {/* Stats Overview */}
        <Box mb={4}>
          <HistoryStats stats={historyStats} loading={loading} />
        </Box>

        {/* Main Content with Tabs */}
        <Paper elevation={1}>
          {/* Tabs */}
          <Box
            sx={{
              borderBottom: 1,
              borderColor: 'divider',
              bgcolor: 'background.paper'
            }}
          >
            <Tabs
              value={tabValue}
              onChange={handleTabChange}
              aria-label="history tabs"
              variant={isMobile ? 'scrollable' : 'standard'}
              scrollButtons={isMobile ? 'auto' : false}
            >
              <Tab label="All Analyses" id="history-tab-0" aria-controls="history-tabpanel-0" />
              <Tab label="Timeline View" id="history-tab-1" aria-controls="history-tabpanel-1" />
              <Tab label="Comparison" id="history-tab-2" aria-controls="history-tabpanel-2" />
              <Tab label="Export Data" id="history-tab-3" aria-controls="history-tabpanel-3" />
            </Tabs>
          </Box>

          {/* Tab Panels */}
          <TabPanel value={tabValue} index={0}>
            <HistoryList
              onAnalysisSelect={handleAnalysisSelect}
              pageSize={isMobile ? 8 : 12}
            />
          </TabPanel>

          <TabPanel value={tabValue} index={1}>
            <Box>
              <Typography variant="h6" gutterBottom>
                Timeline View
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Interactive timeline visualization coming soon...
              </Typography>
              {/* Timeline component would go here */}
            </Box>
          </TabPanel>

          <TabPanel value={tabValue} index={2}>
            <Box>
              <Typography variant="h6" gutterBottom>
                Comparison Tools
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Side-by-side meal comparison coming soon...
              </Typography>
              {/* Comparison component would go here */}
            </Box>
          </TabPanel>

          <TabPanel value={tabValue} index={3}>
            <Box>
              <Typography variant="h6" gutterBottom>
                Export Data
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Export your meal history in various formats coming soon...
              </Typography>
              {/* Export component would go here */}
            </Box>
          </TabPanel>
        </Paper>

        {/* Mobile-specific adjustments */}
        {isMobile && (
          <Box sx={{ mt: 2, textAlign: 'center' }}>
            <Typography variant="caption" color="text.secondary">
              Swipe horizontally to view more tabs
            </Typography>
          </Box>
        )}
      </Box>
    </Container>
  );
};