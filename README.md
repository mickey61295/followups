# Diet Follow-up App

AI-powered diet tracking application that enables users to effortlessly track dietary intake through photo analysis and receive personalized nutritional insights.

## 🚀 Getting Started

### Prerequisites

- **Node.js** 18+ and npm 9+
- **Firebase CLI** for deployment
- **Git** for version control

### Installation

```bash
# Clone repository
git clone <repository-url>
cd diet-followup

# Install dependencies
npm install

# Copy environment template
cp .env.example .env.local
# Edit .env.local with your configuration

# Start development
npm run dev
```

### Development

```bash
# Start all services (frontend + functions)
npm run dev

# Start frontend only
npm run dev:web

# Start backend functions only
npm run dev:functions

# Run tests
npm run test

# Build for production
npm run build
```

## 📋 Project Structure

```
diet-followup/
├── apps/                    # Application packages
│   ├── web/               # React frontend PWA
│   └── functions/         # Firebase Functions backend
├── packages/                  # Shared packages
│   ├── shared/             # Shared types and utilities
│   └── ui/                 # Reusable UI components
├── docs/                      # Documentation
│   ├── prd.md               # Product Requirements Document
│   ├── architecture.md        # Full-Stack Architecture
│   └── stories/              # User Stories and Epics
└── .bmad-core/               # BMAD Core configuration
```

## 🏗️ Technology Stack

### Frontend
- **React 18.2+** with TypeScript
- **Vite** for build tooling and development
- **Material-UI (MUI)** component library
- **Zustand** for state management
- **Firebase SDK** for authentication and data sync

### Backend
- **Firebase Functions** (Gen 2) serverless
- **Google Gemini Flash** for AI meal analysis
- **Firestore** for database
- **Firebase Storage** for image uploads

### Development Tools
- **Vitest** for testing
- **ESLint + Prettier** for code quality
- **TypeScript** for type safety
- **Husky** for git hooks

## 🚀 Deployment

### Frontend
```bash
npm run build:web
firebase deploy --only hosting
```

### Backend
```bash
npm run build:functions
firebase deploy --only functions
```

## 📱 PWA Features

- **Installable** on mobile devices
- **Offline support** with service worker
- **Responsive design** for all screen sizes
- **Push notifications** for meal reminders

## 🤖 Development

### Running Tests
```bash
# Run all tests
npm test

# Run tests with UI
npm run test:ui

# Run tests with coverage
npm run test:coverage
```

### Code Quality
```bash
# Lint code
npm run lint

# Format code
npm run format

# Type checking
npm run type-check
```

## 📚 Documentation

- **PRD**: `docs/prd.md`
- **Architecture**: `docs/architecture.md`
- **User Stories**: `docs/stories/`
- **API Reference**: Generated from OpenAPI specs

## 🔐 Security

- **Authentication**: Firebase Auth with Google OAuth
- **Data Validation**: Input sanitization and type checking
- **CORS**: Properly configured for API access
- **Environment Variables**: Secure configuration management

## 📄 License

Private project - All rights reserved