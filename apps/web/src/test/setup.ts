import '@testing-library/jest-dom';
import { vi } from 'vitest';

// Mock Firebase services
vi.mock('@/services/firebase', () => ({
  db: {},
  auth: {},
  storage: {}
}));

// Mock React Router
vi.mock('react-router-dom', () => ({
  ...vi.importActual('react-router-dom'),
  useNavigate: () => vi.fn(),
  useParams: () => ({ mealId: 'test-meal-id' }),
  useLocation: () => ({ pathname: '/test' })
}));

// Mock date-fns
vi.mock('date-fns', () => ({
  format: vi.fn(() => 'Jan 15, 2024'),
  parseISO: vi.fn(() => new Date('2024-01-15')),
  startOfDay: vi.fn(() => new Date('2024-01-15')),
  endOfDay: vi.fn(() => new Date('2024-01-15')),
  subDays: vi.fn(() => new Date('2024-01-14')),
  addDays: vi.fn(() => new Date('2024-01-16'))
}));