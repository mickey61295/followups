import React, { useState, useEffect } from 'react';
import {
  Container,
  Typography,
  Box,
  CircularProgress,
  Alert,
  Tabs,
  Tab,
  Paper,
  useTheme
} from '@mui/material';
import { useParams, useNavigate } from 'react-router-dom';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '@/services/firebase';
import { MealDetailHeader } from '@/components/features/MealDetail/MealDetailHeader';
import { NutritionalBreakdown } from '@/components/features/MealDetail/NutritionalBreakdown';
import { MealDetail } from '@/types';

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
      id={`meal-detail-tabpanel-${index}`}
      aria-labelledby={`meal-detail-tab-${index}`}
    >
      {value === index && <Box sx={{ py: 3 }}>{children}</Box>}
    </div>
  );
};

export const MealDetailPage: React.FC = () => {
  const { mealId } = useParams<{ mealId: string }>();
  const navigate = useNavigate();
  const theme = useTheme();

  const [meal, setMeal] = useState<MealDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tabValue, setTabValue] = useState(0);
  const [isEditing, setIsEditing] = useState(false);

  useEffect(() => {
    const fetchMeal = async () => {
      if (!mealId) {
        setError('Meal ID not provided');
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setError(null);

        const mealDoc = await getDoc(doc(db, 'meals', mealId));

        if (!mealDoc.exists()) {
          setError('Meal not found');
          return;
        }

        const mealData = {
          id: mealDoc.id,
          ...mealDoc.data(),
          createdAt: mealDoc.data().createdAt?.toDate(),
        } as MealDetail;

        // Set default values for optional fields
        setMeal({
          ...mealData,
          notes: mealData.notes || [],
          isFavorite: mealData.isFavorite || false,
          shareSettings: mealData.shareSettings || {
            isPublic: false,
            socialNetworks: []
          },
          editHistory: mealData.editHistory || [],
          ingredients: mealData.ingredients || [],
          substitutions: mealData.substitutions || []
        });

      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to fetch meal details');
      } finally {
        setLoading(false);
      }
    };

    fetchMeal();
  }, [mealId]);

  const handleTabChange = (_event: React.SyntheticEvent, newValue: number) => {
    setTabValue(newValue);
  };

  const handleEdit = () => {
    setIsEditing(true);
    // Navigate to edit mode or open edit dialog
  };

  const handleShare = () => {
    // Implement share functionality
    console.log('Share meal:', meal?.id);
  };

  const handleToggleFavorite = async () => {
    if (!meal) return;

    try {
      // Update favorite status in Firestore
      const updatedMeal = { ...meal, isFavorite: !meal.isFavorite };
      setMeal(updatedMeal);

      // Here you would also update the database
      // await updateDoc(doc(db, 'meals', meal.id), {
      //   isFavorite: !meal.isFavorite
      // });
    } catch (err) {
      setError('Failed to update favorite status');
    }
  };

  const handleNavigateBack = () => {
    navigate('/history');
  };

  if (loading) {
    return (
      <Container maxWidth="xl">
        <Box display="flex" justifyContent="center" alignItems="center" minHeight={400}>
          <CircularProgress size={60} />
        </Box>
      </Container>
    );
  }

  if (error) {
    return (
      <Container maxWidth="xl">
        <Alert severity="error" sx={{ mt: 2 }}>
          {error}
        </Alert>
      </Container>
    );
  }

  if (!meal) {
    return (
      <Container maxWidth="xl">
        <Alert severity="info" sx={{ mt: 2 }}>
          Meal not found
        </Alert>
      </Container>
    );
  }

  return (
    <Container maxWidth="xl">
      <Box sx={{ py: 3 }}>
        {/* Header */}
        <MealDetailHeader
          meal={meal}
          onEdit={handleEdit}
          onShare={handleShare}
          onToggleFavorite={handleToggleFavorite}
          onNavigateBack={handleNavigateBack}
          editable={true}
        />

        {/* Tab Navigation */}
        <Paper elevation={1}>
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
              aria-label="meal detail tabs"
              variant="scrollable"
              scrollButtons="auto"
            >
              <Tab label="Nutrition" id="meal-tab-0" aria-controls="meal-tabpanel-0" />
              <Tab label="Ingredients" id="meal-tab-1" aria-controls="meal-tabpanel-1" />
              <Tab label="Notes" id="meal-tab-2" aria-controls="meal-tabpanel-2" />
              <Tab label="History" id="meal-tab-3" aria-controls="meal-tabpanel-3" />
              <Tab label="Share" id="meal-tab-4" aria-controls="meal-tabpanel-4" />
            </Tabs>
          </Box>

          {/* Tab Panels */}
          <TabPanel value={tabValue} index={0}>
            <NutritionalBreakdown meal={meal} showInsights={true} />
          </TabPanel>

          <TabPanel value={tabValue} index={1}>
            <Box>
              <Typography variant="h6" gutterBottom>
                Ingredients
              </Typography>
              {meal.ingredients && meal.ingredients.length > 0 ? (
                <Box>
                  {meal.ingredients.map((ingredient, index) => (
                    <Box key={index} sx={{ mb: 2, p: 2, bgcolor: 'background.paper', borderRadius: 1 }}>
                      <Typography variant="subtitle1">{ingredient.name}</Typography>
                      <Typography variant="body2" color="text.secondary">
                        {ingredient.amount} {ingredient.unit}
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        {ingredient.calories} calories
                      </Typography>
                    </Box>
                  ))}
                </Box>
              ) : (
                <Typography variant="body2" color="text.secondary">
                  No ingredients data available
                </Typography>
              )}
            </Box>
          </TabPanel>

          <TabPanel value={tabValue} index={2}>
            <Box>
              <Typography variant="h6" gutterBottom>
                Notes & Observations
              </Typography>
              {meal.notes && meal.notes.length > 0 ? (
                <Box>
                  {meal.notes.map((note, index) => (
                    <Box key={index} sx={{ mb: 2, p: 2, bgcolor: 'background.paper', borderRadius: 1 }}>
                      <Typography variant="body1">{note.content}</Typography>
                      <Typography variant="caption" color="text.secondary">
                        {new Date(note.createdAt).toLocaleDateString()}
                      </Typography>
                    </Box>
                  ))}
                </Box>
              ) : (
                <Typography variant="body2" color="text.secondary">
                  No notes yet. Add your observations about this meal.
                </Typography>
              )}
            </Box>
          </TabPanel>

          <TabPanel value={tabValue} index={3}>
            <Box>
              <Typography variant="h6" gutterBottom>
                Edit History
              </Typography>
              {meal.editHistory && meal.editHistory.length > 0 ? (
                <Box>
                  {meal.editHistory.map((edit, index) => (
                    <Box key={index} sx={{ mb: 2, p: 2, bgcolor: 'background.paper', borderRadius: 1 }}>
                      <Typography variant="subtitle2">
                        Edited on {new Date(edit.timestamp).toLocaleDateString()}
                      </Typography>
                      {edit.reason && (
                        <Typography variant="body2" color="text.secondary">
                          Reason: {edit.reason}
                        </Typography>
                      )}
                      <Typography variant="body2">
                        {edit.changes.length} changes made
                      </Typography>
                    </Box>
                  ))}
                </Box>
              ) : (
                <Typography variant="body2" color="text.secondary">
                  No edit history available
                </Typography>
              )}
            </Box>
          </TabPanel>

          <TabPanel value={tabValue} index={4}>
            <Box>
              <Typography variant="h6" gutterBottom>
                Share Meal
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Share functionality coming soon...
              </Typography>
            </Box>
          </TabPanel>
        </Paper>
      </Box>
    </Container>
  );
};