# Diet Follow-up App Fullstack Architecture Document

## Introduction

This document outlines the complete fullstack architecture for the Diet Follow-up App, including backend systems, frontend implementation, and their integration. It serves as the single source of truth for AI-driven development, ensuring consistency across the entire technology stack.

This unified approach combines what would traditionally be separate backend and frontend architecture documents, streamlining the development process for a modern fullstack application where these concerns are increasingly intertwined.

### Starter Template or Existing Project

**Status:** Greenfield project - No existing starter templates or codebases identified

Based on the PRD requirements for Firebase-based serverless architecture and PWA capabilities, this is a greenfield project that will be built from scratch following modern fullstack best practices.

### Change Log

| Date | Version | Description | Author |
|------|---------|-------------|--------|
| 2025-10-25 | 1.0 | Initial fullstack architecture creation based on PRD | Winston (Architect) |

## High Level Architecture

### Technical Summary

The Diet Follow-up App implements a Firebase-based serverless architecture with a React PWA frontend, leveraging AI vision technology for automated meal analysis. The system provides camera-first meal capture, real-time AI processing, and dual dashboard experiences for users and administrators. Key integrations include Google OAuth authentication, Firebase Functions for backend orchestration, and external LLM APIs for nutritional analysis. The architecture prioritizes mobile responsiveness through PWA capabilities while maintaining scalability through serverless components and CDN distribution.

### Platform and Infrastructure Choice

**Platform:** Google Firebase Ecosystem
**Key Services:** Firebase Authentication, Firestore Database, Firebase Storage, Firebase Functions, Google Cloud Functions, Google Cloud Vision API
**Deployment Host and Regions:** Global Firebase Hosting with edge CDN (Primary: us-central1 with multi-region fallback)

**Rationale:**
- **Native AI Integration:** Direct access to Google Vision API for superior image processing
- **Unified Ecosystem:** Seamless integration between auth, database, storage, and functions
- **Auto-scaling:** Serverless functions automatically handle traffic spikes
- **Cost Efficiency:** Pay-per-use model aligns with startup constraints
- **Global CDN:** Built-in edge distribution for optimal mobile performance
- **Development Velocity:** Reduced DevOps overhead allows focus on core features

### Repository Structure

**Structure:** Monorepo
**Monorepo Tool:** npm workspaces
**Package Organization:**
- `apps/web` - Frontend React PWA
- `apps/functions` - Firebase Functions backend
- `packages/shared` - Shared TypeScript types and utilities
- `packages/ui` - Reusable UI components

**Rationale:** Monorepo approach enables seamless type sharing between frontend and backend, consistent dependency management, and simplified CI/CD pipelines. npm workspaces provide lightweight tooling without the complexity of heavier solutions like Nx.

### High Level Architecture Diagram

```mermaid
graph TB
    subgraph "Client Layer"
        A[Mobile PWA]
        B[Desktop Browser]
    end

    subgraph "CDN & Edge"
        C[Firebase Hosting CDN]
    end

    subgraph "Authentication Layer"
        D[Firebase Auth]
        E[Google OAuth]
    end

    subgraph "Application Layer"
        F[Firebase Functions]
        G[API Gateway]
    end

    subgraph "AI Processing Layer"
        H[LLM Service<br/>GPT-4o/Gemini/Claude]
        I[Google Vision API]
    end

    subgraph "Data Layer"
        J[Firestore Database]
        K[Firebase Storage]
    end

    subgraph "Monitoring & Analytics"
        L[Firebase Analytics]
        M[Error Reporting]
    end

    A --> C
    B --> C
    C --> F
    F --> G
    G --> D
    D --> E
    F --> H
    F --> I
    F --> J
    F --> K
    F --> L
    F --> M
    A --> L

    style A fill:#e1f5fe
    style B fill:#e1f5fe
    style F fill:#f3e5f5
    style H fill:#fff3e0
    style I fill:#fff3e0
    style J fill:#e8f5e8
    style K fill:#e8f5e8
```

### Architectural Patterns

- **Serverless Architecture:** Firebase Functions for compute-intensive tasks with automatic scaling and pay-per-use billing
  - _Rationale:_ Eliminates infrastructure management overhead while providing enterprise-grade reliability and global distribution

- **Progressive Web App (PWA):** Service worker-based offline capabilities with installable mobile experience
  - _Rationale:_ Provides native app-like experience while maintaining web accessibility and reducing development costs

- **Camera-First Mobile Design:** Touch-optimized interface with gesture-based navigation and one-handed usage patterns
  - _Rationale:_ Reduces friction in meal capture, the primary user interaction pattern identified in requirements

- **Event-Driven AI Processing:** Asynchronous meal analysis with real-time status updates
  - _Rationale:_ Provides responsive user experience while managing resource-intensive AI operations efficiently

- **Repository Pattern:** Abstracted data access layer with Firebase SDK integration
  - _Rationale:_ Enables testing flexibility and potential future database migration without business logic changes

- **Component-Based UI Architecture:** Reusable React components with TypeScript interfaces
  - _Rationale:_ Ensures consistency across mobile and desktop interfaces while maintaining type safety

- **JWT-Based Authentication:** Firebase Auth tokens with role-based access control
  - _Rationale:_ Secure, stateless authentication that integrates seamlessly with Firebase ecosystem

- **Optimistic UI Updates:** Immediate UI feedback with server-side synchronization
  - _Rationale:_ Improves perceived performance for camera capture and upload operations

## Tech Stack

### Technology Stack Table

| Category | Technology | Version | Purpose | Rationale |
|----------|------------|----------|---------|-----------|
| Frontend Language | TypeScript | 5.0+ | Type safety for large codebase | Prevents runtime errors, enables better refactoring |
| Frontend Framework | React | 18.2+ | Component-based UI development | Large ecosystem, excellent PWA support |
| UI Component Library | Material-UI (MUI) | 5.14+ | Consistent design system | Accessible components, mobile-optimized |
| State Management | Zustand | 4.4+ | Lightweight state management | Simple API, TypeScript-friendly, no boilerplate |
| Backend Language | TypeScript | 5.0+ | Type-safe serverless functions | Consistency with frontend, better debugging |
| Backend Framework | Firebase Functions | 2nd Gen | Serverless compute platform | Integrated ecosystem, auto-scaling |
| API Style | REST with OpenAPI | 3.0 | Standardized API documentation | Clear contracts, easy testing |
| Database | Firestore | Native | NoSQL document database | Real-time sync, mobile-optimized |
| Cache | Service Worker Cache | Native | Offline data access | PWA requirements, performance |
| File Storage | Firebase Storage | Native | Image uploads and serving | Integrated auth, CDN distribution |
| Authentication | Firebase Auth | Native | User authentication | Google OAuth, session management |
| Frontend Testing | Vitest + React Testing Library | Latest | Unit/integration testing | Fast execution, modern API |
| Backend Testing | Jest | Latest | Function testing | Firebase Functions integration |
| E2E Testing | Playwright | Latest | Full user journey testing | Mobile browser support |
| Build Tool | Vite | 5.0+ | Frontend bundling | Fast development, optimized builds |
| Bundler | Rollup (via Vite) | Latest | Bundle optimization | Tree-shaking, code splitting |
| IaC Tool | Firebase CLI | Latest | Infrastructure as code | Firebase-specific deployment |
| CI/CD | GitHub Actions | Latest | Automated testing/deployment | Free tier, GitHub integration |
| Monitoring | Firebase Monitoring | Native | Performance and error tracking | Integrated ecosystem, mobile support |
| Logging | Firebase Crashlytics | Native | Error reporting and crash analysis | Mobile-optimized, real-time alerts |
| CSS Framework | Emotion (via MUI) | Latest | Styled components | CSS-in-JS, theme support |

## Data Models

### User Profile

**Purpose:** Central user identity and preferences management

**Key Attributes:**
- uid: string - Firebase Auth unique identifier
- email: string - User's email address (from Google OAuth)
- displayName: string - User's preferred display name
- photoURL: string - Profile picture URL from Google
- role: enum - User role (USER, ADMIN)
- preferences: object - User-specific settings and dietary restrictions
- createdAt: timestamp - Account creation date
- lastLoginAt: timestamp - Last successful login

#### TypeScript Interface
```typescript
interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  photoURL?: string;
  role: 'USER' | 'ADMIN';
  preferences: {
    dietaryRestrictions: string[];
    units: 'metric' | 'imperial';
    notifications: {
      mealReminders: boolean;
      analysisComplete: boolean;
      weeklyReports: boolean;
    };
    privacy: {
      dataSharing: boolean;
      publicProfile: boolean;
    };
  };
  createdAt: Timestamp;
  lastLoginAt: Timestamp;
}
```

#### Relationships
- One-to-many with Meal records
- One-to-many with AnalysisResult records
- References Firebase Auth user record

### Meal

**Purpose:** Core meal entity linking photos, analysis, and metadata

**Key Attributes:**
- id: string - Unique meal identifier
- userId: string - Foreign key to UserProfile
- imageUrl: string - Firebase Storage URL for meal photo
- thumbnailUrl: string - Optimized thumbnail for quick loading
- mealName: string - AI-identified meal name
- description: string - Optional user-added meal description
- mealTime: timestamp - When the meal was consumed
- location: object - Optional location data
- tags: array - User-defined or AI-suggested tags
- status: enum - Processing status (PENDING, PROCESSING, COMPLETED, FAILED)
- createdAt: timestamp - Record creation timestamp
- updatedAt: timestamp - Last modification timestamp

#### TypeScript Interface
```typescript
interface Meal {
  id: string;
  userId: string;
  imageUrl: string;
  thumbnailUrl: string;
  mealName?: string;
  description?: string;
  mealTime: Timestamp;
  location?: {
    latitude: number;
    longitude: number;
    address?: string;
  };
  tags: string[];
  status: 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED';
  createdAt: Timestamp;
  updatedAt: Timestamp;
}
```

#### Relationships
- Belongs-to UserProfile (userId)
- Has-one AnalysisResult
- Has-many UserNotes

### AnalysisResult

**Purpose:** AI-generated nutritional analysis and meal insights

**Key Attributes:**
- id: string - Unique analysis identifier
- mealId: string - Foreign key to Meal
- llmProvider: string - AI service used (GPT-4o, Gemini, Claude)
- confidence: number - AI confidence score (0-1)
- nutritionalData: object - Detailed nutritional breakdown
- ingredients: array - Identified ingredients list
- portion: object - Estimated portion size
- healthScore: number - Overall meal health rating
- insights: array - AI-generated health insights
- processingTime: number - AI processing duration in milliseconds
- modelVersion: string - AI model version used
- createdAt: timestamp - Analysis completion timestamp

#### TypeScript Interface
```typescript
interface AnalysisResult {
  id: string;
  mealId: string;
  llmProvider: 'GPT-4O' | 'GEMINI' | 'CLAUDE';
  confidence: number;
  nutritionalData: {
    calories: number;
    protein: number; // grams
    carbohydrates: number; // grams
    fats: number; // grams
    fiber: number; // grams
    sugar: number; // grams
    sodium: number; // mg
    vitamins: Record<string, number>;
    minerals: Record<string, number>;
  };
  ingredients: Array<{
    name: string;
    confidence: number;
    amount?: string;
  }>;
  portion: {
    estimated: string;
    confidence: number;
  };
  healthScore: number; // 0-100
  insights: string[];
  processingTime: number;
  modelVersion: string;
  createdAt: Timestamp;
}
```

#### Relationships
- Belongs-to Meal (mealId)
- Dependent on AI processing workflow

### UserNote

**Purpose:** User-generated notes and corrections for meal records

**Key Attributes:**
- id: string - Unique note identifier
- mealId: string - Foreign key to Meal
- userId: string - Foreign key to UserProfile
- note: string - Note content
- type: enum - Note classification (CORRECTION, OBSERVATION, REMINDER)
- createdAt: timestamp - Note creation timestamp

#### TypeScript Interface
```typescript
interface UserNote {
  id: string;
  mealId: string;
  userId: string;
  note: string;
  type: 'CORRECTION' | 'OBSERVATION' | 'REMINDER';
  createdAt: Timestamp;
}
```

#### Relationships
- Belongs-to Meal (mealId)
- Belongs-to UserProfile (userId)

## API Specification

### REST API Specification

```yaml
openapi: 3.0.0
info:
  title: Diet Follow-up App API
  version: 1.0.0
  description: RESTful API for diet tracking and AI-powered meal analysis
servers:
  - url: https://us-central1-diet-followup.cloudfunctions.net/api
    description: Production Firebase Functions endpoint
  - url: http://localhost:5001/diet-followup/us-central1/api
    description: Local development endpoint

components:
  securitySchemes:
    bearerAuth:
      type: http
      scheme: bearer
      bearerFormat: JWT

security:
  - bearerAuth: []

paths:
  /auth/user:
    get:
      summary: Get current user profile
      responses:
        '200':
          description: User profile retrieved successfully
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/UserProfile'
        '401':
          description: Unauthorized
        '404':
          description: User not found

  /meals:
    get:
      summary: Get user's meals with pagination
      parameters:
        - name: limit
          in: query
          schema:
            type: integer
            default: 20
        - name: offset
          in: query
          schema:
            type: integer
            default: 0
        - name: startDate
          in: query
          schema:
            type: string
            format: date
        - name: endDate
          in: query
          schema:
            type: string
            format: date
      responses:
        '200':
          description: Meals retrieved successfully
          content:
            application/json:
              schema:
                type: object
                properties:
                  meals:
                    type: array
                    items:
                      $ref: '#/components/schemas/Meal'
                  hasMore:
                    type: boolean
                  total:
                    type: integer

    post:
      summary: Create new meal record
      requestBody:
        required: true
        content:
          multipart/form-data:
            schema:
              type: object
              properties:
                image:
                  type: string
                  format: binary
                mealTime:
                  type: string
                  format: date-time
                description:
                  type: string
                tags:
                  type: array
                  items:
                    type: string
      responses:
        '201':
          description: Meal created successfully
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/Meal'
        '400':
          description: Invalid request data
        '401':
          description: Unauthorized

  /meals/{mealId}:
    get:
      summary: Get specific meal with analysis
      parameters:
        - name: mealId
          in: path
          required: true
          schema:
            type: string
      responses:
        '200':
          description: Meal retrieved successfully
          content:
            application/json:
              schema:
                type: object
                properties:
                  meal:
                    $ref: '#/components/schemas/Meal'
                  analysis:
                    $ref: '#/components/schemas/AnalysisResult'
        '404':
          description: Meal not found
        '401':
          description: Unauthorized

    delete:
      summary: Delete meal record
      parameters:
        - name: mealId
          in: path
          required: true
          schema:
            type: string
      responses:
        '204':
          description: Meal deleted successfully
        '404':
          description: Meal not found
        '401':
          description: Unauthorized

  /meals/{mealId}/analysis:
    get:
      summary: Get meal analysis results
      parameters:
        - name: mealId
          in: path
          required: true
          schema:
            type: string
      responses:
        '200':
          description: Analysis retrieved successfully
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/AnalysisResult'
        '404':
          description: Analysis not found
        '401':
          description: Unauthorized

  /meals/{mealId}/notes:
    post:
      summary: Add note to meal
      parameters:
        - name: mealId
          in: path
          required: true
          schema:
            type: string
      requestBody:
        required: true
        content:
          application/json:
            schema:
              type: object
              properties:
                note:
                  type: string
                type:
                  type: string
                  enum: [CORRECTION, OBSERVATION, REMINDER]
      responses:
        '201':
          description: Note added successfully
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/UserNote'

  /analytics/user:
    get:
      summary: Get user analytics and insights
      parameters:
        - name: period
          in: query
          schema:
            type: string
            enum: [week, month, quarter, year]
            default: month
        - name: startDate
          in: query
          schema:
            type: string
            format: date
        - name: endDate
          in: query
          schema:
            type: string
            format: date
      responses:
        '200':
          description: Analytics retrieved successfully
          content:
            application/json:
              schema:
                type: object
                properties:
                  nutritionalTrends:
                    type: object
                    properties:
                      calories:
                        type: array
                        items:
                          type: number
                      protein:
                        type: array
                        items:
                          type: number
                      carbohydrates:
                        type: array
                        items:
                          type: number
                      fats:
                        type: array
                        items:
                          type: number
                  mealFrequency:
                    type: object
                  healthScore:
                    type: object
                  totalMeals:
                    type: integer

  /admin/users:
    get:
      summary: Get all users (admin only)
      parameters:
        - name: limit
          in: query
          schema:
            type: integer
            default: 50
        - name: offset
          in: query
          schema:
            type: integer
            default: 0
        - name: search
          in: query
          schema:
            type: string
      responses:
        '200':
          description: Users retrieved successfully
        '403':
          description: Admin access required

  /admin/meals:
    get:
      summary: Get all meals across all users (admin only)
      parameters:
        - name: userId
          in: query
          schema:
            type: string
        - name: limit
          in: query
          schema:
            type: integer
            default: 50
        - name: offset
          in: query
          schema:
            type: integer
            default: 0
        - name: status
          in: query
          schema:
            type: string
            enum: [PENDING, PROCESSING, COMPLETED, FAILED]
      responses:
        '200':
          description: Meals retrieved successfully
        '403':
          description: Admin access required

components:
  schemas:
    UserProfile:
      type: object
      properties:
        uid:
          type: string
        email:
          type: string
        displayName:
          type: string
        photoURL:
          type: string
        role:
          type: string
          enum: [USER, ADMIN]
        preferences:
          $ref: '#/components/schemas/UserPreferences'
        createdAt:
          type: string
          format: date-time
        lastLoginAt:
          type: string
          format: date-time

    UserPreferences:
      type: object
      properties:
        dietaryRestrictions:
          type: array
          items:
            type: string
        units:
          type: string
          enum: [metric, imperial]
        notifications:
          type: object
          properties:
            mealReminders:
              type: boolean
            analysisComplete:
              type: boolean
            weeklyReports:
              type: boolean
        privacy:
          type: object
          properties:
            dataSharing:
              type: boolean
            publicProfile:
              type: boolean

    Meal:
      type: object
      properties:
        id:
          type: string
        userId:
          type: string
        imageUrl:
          type: string
        thumbnailUrl:
          type: string
        mealName:
          type: string
        description:
          type: string
        mealTime:
          type: string
          format: date-time
        location:
          $ref: '#/components/schemas/Location'
        tags:
          type: array
          items:
            type: string
        status:
          type: string
          enum: [PENDING, PROCESSING, COMPLETED, FAILED]
        createdAt:
          type: string
          format: date-time
        updatedAt:
          type: string
          format: date-time

    Location:
      type: object
      properties:
        latitude:
          type: number
        longitude:
          type: number
        address:
          type: string

    AnalysisResult:
      type: object
      properties:
        id:
          type: string
        mealId:
          type: string
        llmProvider:
          type: string
          enum: [GPT-4O, GEMINI, CLAUDE]
        confidence:
          type: number
          minimum: 0
          maximum: 1
        nutritionalData:
          $ref: '#/components/schemas/NutritionalData'
        ingredients:
          type: array
          items:
            $ref: '#/components/schemas/Ingredient'
        portion:
          $ref: '#/components/schemas/Portion'
        healthScore:
          type: number
          minimum: 0
          maximum: 100
        insights:
          type: array
          items:
            type: string
        processingTime:
          type: number
        modelVersion:
          type: string
        createdAt:
          type: string
          format: date-time

    NutritionalData:
      type: object
      properties:
        calories:
          type: number
        protein:
          type: number
        carbohydrates:
          type: number
        fats:
          type: number
        fiber:
          type: number
        sugar:
          type: number
        sodium:
          type: number
        vitamins:
          type: object
          additionalProperties:
            type: number
        minerals:
          type: object
          additionalProperties:
            type: number

    Ingredient:
      type: object
      properties:
        name:
          type: string
        confidence:
          type: number
          minimum: 0
          maximum: 1
        amount:
          type: string

    Portion:
      type: object
      properties:
        estimated:
          type: string
        confidence:
          type: number
          minimum: 0
          maximum: 1

    UserNote:
      type: object
      properties:
        id:
          type: string
        mealId:
          type: string
        userId:
          type: string
        note:
          type: string
        type:
          type: string
          enum: [CORRECTION, OBSERVATION, REMINDER]
        createdAt:
          type: string
          format: date-time
```

## Components

### Camera Capture Service

**Responsibility:** Handle device camera access, photo capture, and client-side image optimization

**Key Interfaces:**
- `capturePhoto(): Promise<Blob>` - Main photo capture function
- `switchCamera(): Promise<void>` - Toggle between front/rear cameras
- `optimizeImage(image: Blob): Promise<Blob>` - Client-side image optimization
- `generateThumbnail(image: Blob): Promise<Blob>` - Create optimized thumbnails

**Dependencies:** MediaDevices API, Canvas API, Image compression libraries

**Technology Stack:** Vanilla JavaScript with Web APIs, Canvas manipulation

### Image Upload Service

**Responsibility:** Manage file uploads to Firebase Storage with progress tracking

**Key Interfaces:**
- `uploadImage(file: File, onProgress: Function): Promise<string>` - Upload with progress callback
- `resumeUpload(uploadTask: string): Promise<string>` - Resume interrupted uploads
- `cancelUpload(uploadTask: string): Promise<void>` - Cancel ongoing uploads

**Dependencies:** Firebase Storage SDK

**Technology Stack:** Firebase Storage with multipart upload support

### AI Analysis Orchestrator

**Responsibility:** Coordinate AI processing pipeline across multiple LLM services

**Key Interfaces:**
- `analyzeMeal(imageUrl: string): Promise<AnalysisResult>` - Main analysis entry point
- `selectOptimalProvider(): string` - Choose AI provider based on load/availability
- `fallbackAnalysis(imageUrl: string): Promise<AnalysisResult>` - Fallback to secondary provider

**Dependencies:** Firebase Functions, External LLM APIs, Google Vision API

**Technology Stack:** Node.js TypeScript functions with HTTP client libraries

### Authentication Service

**Responsibility:** Manage user authentication, session handling, and role-based access control

**Key Interfaces:**
- `signInWithGoogle(): Promise<UserCredential>` - Google OAuth sign-in
- `signOut(): Promise<void>` - Sign out current user
- `getCurrentUser(): Promise<User | null>` - Get authenticated user
- `hasRole(role: string): boolean` - Check user role permissions

**Dependencies:** Firebase Auth SDK

**Technology Stack:** Firebase Authentication with Google OAuth provider

### Data Synchronization Service

**Responsibility:** Real-time data sync between client and Firestore

**Key Interfaces:**
- `syncUserMeals(): Observable<Meal[]>` - Real-time meal updates
- `syncUserProfile(): Observable<UserProfile>` - Profile updates
- `updateMeal(mealId: string, updates: Partial<Meal>): Promise<void>` - Optimistic updates
- `createMeal(meal: MealInput): Promise<Meal>` - Create new meal record

**Dependencies:** Firestore SDK, Observable patterns

**Technology Stack:** Firestore with real-time listeners

### Component Diagrams

```mermaid
graph TB
    subgraph "Frontend Components"
        A[Camera Capture]
        B[Upload Progress]
        C[Meal Timeline]
        D[Nutritional Dashboard]
        E[Admin Panel]
    end

    subgraph "Service Layer"
        F[Auth Service]
        G[Image Service]
        H[AI Service]
        I[Data Service]
        J[Storage Service]
    end

    subgraph "Backend Components"
        K[Auth Functions]
        L[Upload Functions]
        M[Analysis Functions]
        N[Data Functions]
        O[Admin Functions]
    end

    subgraph "External Services"
        P[Firebase Auth]
        Q[Firebase Storage]
        R[Firebase Firestore]
        S[LLM APIs]
        T[Google Vision API]
    end

    A --> G
    B --> G
    C --> I
    D --> I
    E --> I

    F --> K
    G --> L
    H --> M
    I --> N
    J --> Q

    K --> P
    L --> Q
    M --> S
    M --> T
    N --> R
    O --> R

    A --> F
    B --> F
    C --> F
    D --> F
    E --> F
```

## External APIs

### Google Vision API

- **Purpose:** Image analysis for food item identification and portion estimation
- **Documentation:** https://cloud.google.com/vision/docs
- **Base URL(s):** https://vision.googleapis.com/v1/
- **Authentication:** Service account with API key authentication
- **Rate Limits:** 1000 requests per minute, scaling available

**Key Endpoints Used:**
- `POST /images:annotate` - Object localization and label detection for food items

**Integration Notes:** Used as primary image analysis service before LLM processing. Provides bounding boxes and food item classifications that enhance LLM nutritional analysis accuracy.

### OpenAI GPT-4o API

- **Purpose:** Nutritional analysis and meal insights generation
- **Documentation:** https://platform.openai.com/docs/api-reference/chat
- **Base URL(s):** https://api.openai.com/v1/
- **Authentication:** Bearer token authentication
- **Rate Limits:** 200 requests per minute (can be increased)

**Key Endpoints Used:**
- `POST /chat/completions` - Generate nutritional analysis from image and food identification data

**Integration Notes:** Primary LLM provider for detailed nutritional breakdown. Used with structured prompts to ensure consistent JSON output format for nutritional data.

### Google Gemini API

- **Purpose:** Alternative LLM provider for nutritional analysis and insights
- **Documentation:** https://ai.google.dev/docs
- **Base URL(s):** https://generativelanguage.googleapis.com/v1/
- **Authentication:** API key authentication
- **Rate Limits:** 60 requests per minute

**Key Endpoints Used:**
- `POST /models/gemini-pro-vision:generateContent` - Vision-capable model for image analysis

**Integration Notes:** Secondary LLM provider used for load balancing and fallback scenarios. Strong multimodal capabilities make it suitable for direct image-to-nutrition analysis.

### Anthropic Claude API

- **Purpose:** Tertiary LLM provider for nutritional analysis
- **Documentation:** https://docs.anthropic.com/claude/reference
- **Base URL(s):** https://api.anthropic.com/v1/
- **Authentication:** API key authentication
- **Rate Limits:** 50 requests per minute

**Key Endpoints Used:**
- `POST /messages` - Generate nutritional analysis with vision capabilities

**Integration Notes:** Fallback LLM provider with strong accuracy for nutritional analysis. Used when primary providers are unavailable or rate-limited.

## Core Workflows

```mermaid
sequenceDiagram
    participant U as User
    participant F as Frontend
    participant S as Service Worker
    participant C as Camera Service
    participant UP as Upload Service
    participant FF as Firebase Functions
    participant AI as AI Service
    participant FS as Firebase Storage
    participant DB as Firestore

    Note over U,DB: Meal Capture & Analysis Workflow

    U->>F: Tap "Capture Meal"
    F->>C: Request camera access
    C->>U: Request camera permissions
    U->>C: Grant camera access
    C->>F: Camera stream ready
    F->>U: Show camera preview
    U->>F: Capture photo
    F->>C: processImage()
    C->>F: Optimized image blob
    F->>UP: uploadImage(image, onProgress)
    UP->>FS: Upload to Firebase Storage
    FS-->>UP: Upload progress
    UP-->>F: Progress updates
    FS-->>UP: Upload complete, image URL
    UP-->>F: Upload success with URL

    U->>F: Navigate to meal detail
    F->>FF: triggerAnalysis(imageUrl, mealId)
    FF->>AI: analyzeMeal(imageUrl)
    AI->>AI: Preprocess image
    AI->>AI: Call LLM for analysis
    AI-->>FF: Analysis results
    FF->>DB: saveAnalysisResult(analysis)
    FF->>FF: Send notification to user

    F->>S: Cache meal data offline
    F->>DB: Listen for analysis updates
    DB-->>F: Real-time analysis completion
    F->>U: Show nutritional breakdown
```

```mermaid
sequenceDiagram
    participant A as Admin
    participant F as Frontend
    participant FF as Firebase Functions
    participant DB as Firestore

    Note over A,DB: Admin Dashboard Access

    A->>F: Login with admin credentials
    F->>FF: validateAdmin(token)
    FF->>DB: Check user role
    DB-->>FF: User has ADMIN role
    FF-->>F: Admin access granted
    F->>A: Show admin dashboard

    A->>F: Request user analytics
    F->>FF: getAdminAnalytics(params)
    FF->>DB: Aggregate user data
    DB-->>FF: Analytics data
    FF-->>F: Processed analytics
    F->>A: Display user metrics

    A->>F: Filter by specific user
    F->>FF: getUserMeals(userId)
    FF->>DB: Query user meals
    DB-->>FF: Meal data with analysis
    FF-->>F: Formatted meal data
    F->>A: Display user meal details
```

## Database Schema

### Firestore Collection Structure

```sql
-- Users Collection
users/{userId}
{
  uid: string,
  email: string,
  displayName: string,
  photoURL?: string,
  role: string, // 'USER' | 'ADMIN'
  preferences: {
    dietaryRestrictions: array,
    units: string, // 'metric' | 'imperial'
    notifications: {
      mealReminders: boolean,
      analysisComplete: boolean,
      weeklyReports: boolean
    },
    privacy: {
      dataSharing: boolean,
      publicProfile: boolean
    }
  },
  createdAt: timestamp,
  lastLoginAt: timestamp
}

-- Indexes for users collection
CREATE INDEX users_by_email ON users(email);
CREATE INDEX users_by_role ON users(role);
CREATE INDEX users_by_createdAt ON users(createdAt);

-- Meals Collection
meals/{mealId}
{
  id: string,
  userId: string,
  imageUrl: string,
  thumbnailUrl: string,
  mealName?: string,
  description?: string,
  mealTime: timestamp,
  location?: {
    latitude: number,
    longitude: number,
    address?: string
  },
  tags: array,
  status: string, // 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED'
  createdAt: timestamp,
  updatedAt: timestamp
}

-- Indexes for meals collection
CREATE INDEX meals_by_userId ON meals(userId);
CREATE INDEX meals_by_userId_mealTime ON meals(userId, mealTime DESC);
CREATE INDEX meals_by_status ON meals(status);
CREATE INDEX meals_by_createdAt ON meals(createdAt DESC);

-- Analysis Results Collection
analysisResults/{analysisId}
{
  id: string,
  mealId: string,
  llmProvider: string, // 'GPT-4O' | 'GEMINI' | 'CLAUDE'
  confidence: number,
  nutritionalData: {
    calories: number,
    protein: number,
    carbohydrates: number,
    fats: number,
    fiber: number,
    sugar: number,
    sodium: number,
    vitamins: object,
    minerals: object
  },
  ingredients: array,
  portion: {
    estimated: string,
    confidence: number
  },
  healthScore: number,
  insights: array,
  processingTime: number,
  modelVersion: string,
  createdAt: timestamp
}

-- Indexes for analysis results collection
CREATE INDEX analysis_by_mealId ON analysisResults(mealId);
CREATE INDEX analysis_by_provider ON analysisResults(llmProvider);
CREATE INDEX analysis_by_createdAt ON analysisResults(createdAt DESC);

-- User Notes Collection
userNotes/{noteId}
{
  id: string,
  mealId: string,
  userId: string,
  note: string,
  type: string, // 'CORRECTION' | 'OBSERVATION' | 'REMINDER'
  createdAt: timestamp
}

-- Indexes for user notes collection
CREATE INDEX notes_by_mealId ON userNotes(mealId);
CREATE INDEX notes_by_userId ON userNotes(userId);
CREATE INDEX notes_by_createdAt ON userNotes(createdAt DESC);

-- Analytics Aggregation Collection (for performance)
userAnalytics/{userId}_${period}_${timestamp}
{
  userId: string,
  period: string, // 'week' | 'month' | 'quarter' | 'year'
  periodStart: timestamp,
  periodEnd: timestamp,
  nutritionalTrends: {
    calories: array,
    protein: array,
    carbohydrates: array,
    fats: array
  },
  mealFrequency: object,
  healthScore: object,
  totalMeals: number,
  updatedAt: timestamp
}

-- Indexes for analytics collection
CREATE INDEX analytics_by_userId_period ON userAnalytics(userId, period);
CREATE INDEX analytics_by_period ON userAnalytics(period);
```

## Frontend Architecture

### Component Architecture

#### Component Organization
```
src/
├── components/
│   ├── common/           # Reusable UI components
│   │   ├── Button/
│   │   ├── Input/
│   │   ├── Modal/
│   │   └── Loading/
│   ├── layout/           # Layout components
│   │   ├── Header/
│   │   ├── Sidebar/
│   │   ├── Footer/
│   │   └── Container/
│   ├── forms/           # Form components
│   │   ├── LoginForm/
│   │   ├── MealForm/
│   │   └── SettingsForm/
│   └── features/        # Feature-specific components
│       ├── Camera/
│       ├── MealTimeline/
│       ├── NutritionalDashboard/
│       └── AdminPanel/
├── pages/               # Route-level components
│   ├── Home/
│   ├── Camera/
│   ├── Dashboard/
│   ├── MealDetail/
│   ├── Admin/
│   └── Settings/
├── hooks/               # Custom React hooks
│   ├── useAuth.ts
│   ├── useCamera.ts
│   ├── useMeals.ts
│   └── useNotifications.ts
├── services/            # API client services
│   ├── api/
│   │   ├── auth.ts
│   │   ├── meals.ts
│   │   ├── analytics.ts
│   │   └── admin.ts
│   ├── storage/
│   │   └── imageUpload.ts
│   └── realtime/
│       └── firestore.ts
├── stores/              # State management
│   ├── authStore.ts
│   ├── mealsStore.ts
│   ├── uiStore.ts
│   └── adminStore.ts
├── utils/               # Utility functions
│   ├── imageUtils.ts
│   ├── formatters.ts
│   ├── validators.ts
│   └── constants.ts
├── styles/              # Global styles
│   ├── theme.ts
│   ├── globals.css
│   └── components.css
└── types/               # TypeScript interfaces
    ├── auth.ts
    ├── meals.ts
    ├── analytics.ts
    └── api.ts
```

#### Component Template
```typescript
import React from 'react';
import { styled } from '@mui/material/styles';

interface ComponentProps {
  // Define component props here
}

const StyledComponent = styled('div')(({ theme }) => ({
  // Styled-component styles
}));

export const Component: React.FC<ComponentProps> = ({ /* props */ }) => {
  // Component logic
  return (
    <StyledComponent>
      {/* JSX content */}
    </StyledComponent>
  );
};

export default Component;
```

### State Management Architecture

#### State Structure
```typescript
interface AppState {
  auth: {
    user: UserProfile | null;
    isAuthenticated: boolean;
    isLoading: boolean;
    error: string | null;
  };
  meals: {
    items: Meal[];
    loading: boolean;
    error: string | null;
    hasMore: boolean;
    lastVisible: any;
  };
  ui: {
    currentPage: string;
    theme: 'light' | 'dark';
    sidebarOpen: boolean;
    notifications: Notification[];
  };
  camera: {
    isCapturing: boolean;
    stream: MediaStream | null;
    error: string | null;
    device: 'front' | 'rear';
  };
  upload: {
    progress: number;
    isUploading: boolean;
    error: string | null;
  };
}
```

#### State Management Patterns
- **Zustand for Global State:** Lightweight state management with TypeScript support
- **Optimistic Updates:** Immediate UI feedback with server reconciliation
- **Real-time Synchronization:** Firestore listeners for live data updates
- **Local Storage Caching:** Service worker for offline data access
- **Error Boundary Integration:** Centralized error handling and recovery

### Routing Architecture

#### Route Organization
```typescript
const routes = [
  {
    path: '/',
    component: Home,
    public: true
  },
  {
    path: '/camera',
    component: Camera,
    protected: true
  },
  {
    path: '/dashboard',
    component: Dashboard,
    protected: true
  },
  {
    path: '/meals/:mealId',
    component: MealDetail,
    protected: true
  },
  {
    path: '/admin',
    component: AdminPanel,
    protected: true,
    role: 'ADMIN'
  },
  {
    path: '/settings',
    component: Settings,
    protected: true
  }
];
```

#### Protected Route Pattern
```typescript
interface ProtectedRouteProps {
  children: React.ReactNode;
  requiredRole?: 'USER' | 'ADMIN';
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({
  children,
  requiredRole = 'USER'
}) => {
  const { user, isAuthenticated } = useAuthStore();
  const location = useLocation();

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (requiredRole && user?.role !== requiredRole) {
    return <Navigate to="/unauthorized" replace />;
  }

  return <>{children}</>;
};
```

### Frontend Services Layer

#### API Client Setup
```typescript
import axios from 'axios';
import { getAuth } from 'firebase/auth';

const apiClient = axios.create({
  baseURL: process.env.REACT_APP_API_URL,
  timeout: 30000,
});

// Request interceptor for authentication
apiClient.interceptors.request.use(async (config) => {
  const auth = getAuth();
  if (auth.currentUser) {
    const token = await auth.currentUser.getIdToken();
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Response interceptor for error handling
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Handle unauthorized access
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export default apiClient;
```

#### Service Example
```typescript
import apiClient from './apiClient';
import { Meal, CreateMealRequest } from '../types/meals';

export class MealService {
  async getMeals(params: {
    limit?: number;
    offset?: number;
    startDate?: string;
    endDate?: string;
  }): Promise<{ meals: Meal[]; hasMore: boolean; total: number }> {
    const response = await apiClient.get('/meals', { params });
    return response.data;
  }

  async createMeal(mealData: CreateMealRequest): Promise<Meal> {
    const response = await apiClient.post('/meals', mealData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
    return response.data;
  }

  async deleteMeal(mealId: string): Promise<void> {
    await apiClient.delete(`/meals/${mealId}`);
  }
}

export const mealService = new MealService();
```

## Backend Architecture

### Service Architecture

#### Function Organization
```
functions/
├── src/
│   ├── auth/
│   │   ├── signIn.ts
│   │   ├── signOut.ts
│   │   └── getUser.ts
│   ├── meals/
│   │   ├── create.ts
│   │   ├── get.ts
│   │   ├── delete.ts
│   │   └── list.ts
│   ├── analysis/
│   │   ├── analyze.ts
│   │   ├── processQueue.ts
│   │   └── getResults.ts
│   ├── admin/
│   │   ├── getUsers.ts
│   │   ├── getMeals.ts
│   │   └── getAnalytics.ts
│   ├── middleware/
│   │   ├── auth.ts
│   │   ├── validation.ts
│   │   └── errorHandler.ts
│   ├── services/
│   │   ├── ai/
│   │   │   ├── openai.ts
│   │   │   ├── gemini.ts
│   │   │   └── claude.ts
│   │   ├── vision/
│   │   │   └── googleVision.ts
│   │   └── storage/
│   │       └── firebaseStorage.ts
│   ├── utils/
│   │   ├── logger.ts
│   │   ├── errors.ts
│   │   └── validators.ts
│   └── index.ts
└── package.json
```

#### Function Template
```typescript
import { functions, https } from 'firebase-functions/v2';
import { authMiddleware } from '../middleware/auth';
import { validateMealInput } from '../utils/validators';
import { errorHandler } from '../middleware/errorHandler';

export const createMeal = https.onCall(async (data, context) => {
  try {
    // Authentication check
    if (!context.auth) {
      throw new functions.https.HttpsError(
        'unauthenticated',
        'Authentication required'
      );
    }

    // Input validation
    const validatedData = validateMealInput(data);

    // Business logic
    const meal = await mealService.create(validatedData, context.auth.uid);

    return { success: true, meal };
  } catch (error) {
    return errorHandler(error);
  }
});
```

### Database Architecture

#### Schema Design
```typescript
// Firestore data models with proper typing
interface UserDocument {
  uid: string;
  email: string;
  displayName: string;
  photoURL?: string;
  role: 'USER' | 'ADMIN';
  preferences: UserPreferences;
  createdAt: FirebaseFirestore.Timestamp;
  lastLoginAt: FirebaseFirestore.Timestamp;
}

interface MealDocument {
  id: string;
  userId: string;
  imageUrl: string;
  thumbnailUrl: string;
  mealName?: string;
  description?: string;
  mealTime: FirebaseFirestore.Timestamp;
  location?: LocationData;
  tags: string[];
  status: 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED';
  createdAt: FirebaseFirestore.Timestamp;
  updatedAt: FirebaseFirestore.Timestamp;
}
```

#### Data Access Layer
```typescript
import { Firestore } from 'firebase-admin/firestore';
import { MealDocument, AnalysisResultDocument } from '../types';

export class MealRepository {
  private db: Firestore;

  constructor(db: Firestore) {
    this.db = db;
  }

  async create(mealData: Omit<MealDocument, 'id' | 'createdAt'>): Promise<string> {
    const docRef = await this.db.collection('meals').add({
      ...mealData,
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp()
    });
    return docRef.id;
  }

  async findByUserId(
    userId: string,
    options: {
      limit?: number;
      offset?: number;
      startDate?: Date;
      endDate?: Date;
    } = {}
  ): Promise<MealDocument[]> {
    let query = this.db
      .collection('meals')
      .where('userId', '==', userId)
      .orderBy('mealTime', 'desc');

    if (options.startDate) {
      query = query.where('mealTime', '>=', options.startDate);
    }

    if (options.endDate) {
      query = query.where('mealTime', '<=', options.endDate);
    }

    if (options.limit) {
      query = query.limit(options.limit);
    }

    const snapshot = await query.get();
    return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as MealDocument));
  }

  async update(mealId: string, updates: Partial<MealDocument>): Promise<void> {
    await this.db.collection('meals').doc(mealId).update({
      ...updates,
      updatedAt: FieldValue.serverTimestamp()
    });
  }
}
```

### Authentication and Authorization

#### Auth Flow
```mermaid
sequenceDiagram
    participant U as User
    participant F as Frontend
    participant FA as Firebase Auth
    participant FF as Firebase Functions
    participant DB as Firestore

    U->>F: Click "Sign in with Google"
    F->>FA: signInWithGoogle()
    FA->>U: Google OAuth popup
    U->>FA: Authorize app
    FA-->>F: User credential with ID token
    F->>FF: Call protected function with token
    FF->>FA: Verify ID token
    FA-->>FF: Token validation result
    FF->>DB: Check user role in database
    DB-->>FF: User role and profile
    FF-->>F: Response with user data
    F->>F: Update app state
```

#### Middleware/Guards
```typescript
import { functions } from 'firebase-functions/v2';
import { getAuth } from 'firebase-admin/auth';

export const authMiddleware = async (context: any) => {
  if (!context.auth) {
    throw new functions.https.HttpsError(
      'unauthenticated',
      'Authentication required'
    );
  }

  // Verify user exists in database
  const userDoc = await getAuth().getUser(context.auth.uid);
  if (!userDoc) {
    throw new functions.https.HttpsError(
      'not-found',
      'User not found'
    );
  }

  return context.auth;
};

export const adminGuard = async (context: any) => {
  const auth = await authMiddleware(context);

  const userDoc = await admin.firestore()
    .collection('users')
    .doc(auth.uid)
    .get();

  if (!userDoc.exists || userDoc.data()?.role !== 'ADMIN') {
    throw new functions.https.HttpsError(
      'permission-denied',
      'Admin access required'
    );
  }

  return auth;
};
```

## Unified Project Structure

```plaintext
diet-followup/
├── .github/                    # CI/CD workflows
│   └── workflows/
│       ├── ci.yaml
│       └── deploy.yaml
├── apps/                       # Application packages
│   ├── web/                    # Frontend application
│   │   ├── src/
│   │   │   ├── components/     # UI components
│   │   │   ├── pages/          # Page components/routes
│   │   │   ├── hooks/          # Custom React hooks
│   │   │   ├── services/       # API client services
│   │   │   ├── stores/         # State management
│   │   │   ├── styles/         # Global styles/themes
│   │   │   └── utils/          # Frontend utilities
│   │   ├── public/             # Static assets
│   │   ├── tests/              # Frontend tests
│   │   ├── package.json
│   │   └── vite.config.ts
│   └── api/                    # Backend application
│       ├── src/
│       │   ├── routes/         # API routes/controllers
│       │   ├── services/       # Business logic
│       │   ├── models/         # Data models
│       │   ├── middleware/     # Express/API middleware
│       │   ├── utils/          # Backend utilities
│       │   └── index.ts       # Firebase Functions entry
│       ├── tests/              # Backend tests
│       └── package.json
├── packages/                   # Shared packages
│   ├── shared/                 # Shared types/utilities
│   │   ├── src/
│   │   │   ├── types/          # TypeScript interfaces
│   │   │   ├── constants/      # Shared constants
│   │   │   └── utils/          # Shared utilities
│   │   └── package.json
│   ├── ui/                     # Shared UI components
│   │   ├── src/
│   │   └── package.json
│   └── config/                 # Shared configuration
│       ├── eslint/
│       ├── typescript/
│       └── jest/
├── infrastructure/             # IaC definitions
│   └── firebase/
│       ├── firestore.rules
│       ├── storage.rules
│       └── firebase.json
├── scripts/                    # Build/deploy scripts
│   ├── build.sh
│   ├── deploy.sh
│   └── test.sh
├── docs/                       # Documentation
│   ├── prd.md
│   ├── architecture.md
│   └── api.md
├── .env.example                # Environment template
├── package.json                # Root package.json
├── tsconfig.json              # TypeScript configuration
├── .eslintrc.js              # ESLint configuration
├── jest.config.js             # Jest testing configuration
└── README.md
```

## Development Workflow

### Local Development Setup

#### Prerequisites
```bash
# Node.js 18+ and npm
node --version  # Should be 18.x or higher
npm --version

# Firebase CLI
npm install -g firebase-tools
firebase --version

# Git
git --version
```

#### Initial Setup
```bash
# Clone repository
git clone <repository-url>
cd diet-followup

# Install dependencies
npm install

# Setup environment
cp .env.example .env.local
# Edit .env.local with your configuration

# Setup Firebase
firebase login
firebase use diet-followup

# Initialize local development environment
npm run dev:setup
```

#### Development Commands
```bash
# Start all services
npm run dev

# Start frontend only
npm run dev:web

# Start backend functions locally
npm run dev:functions

# Run tests
npm run test
npm run test:watch
npm run test:coverage
```

### Environment Configuration

#### Required Environment Variables
```bash
# Frontend (.env.local)
REACT_APP_API_URL=http://localhost:5001/diet-followup/us-central1/api
REACT_APP_FIREBASE_API_KEY=your_firebase_api_key
REACT_APP_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
REACT_APP_FIREBASE_PROJECT_ID=your_project_id
REACT_APP_FIREBASE_STORAGE_BUCKET=your_project.appspot.com

# Backend (.env)
OPENAI_API_KEY=your_openai_api_key
GEMINI_API_KEY=your_gemini_api_key
CLAUDE_API_KEY=your_claude_api_key
GOOGLE_VISION_API_KEY=your_google_vision_api_key
FIREBASE_SERVICE_ACCOUNT_KEY_PATH=./serviceAccount.json

# Shared
NODE_ENV=development
LOG_LEVEL=debug
```

## Deployment Architecture

### Deployment Strategy

**Frontend Deployment:**
- **Platform:** Firebase Hosting
- **Build Command:** `npm run build`
- **Output Directory:** `dist`
- **CDN/Edge:** Global Firebase CDN with edge caching

**Backend Deployment:**
- **Platform:** Firebase Functions (Gen 2)
- **Build Command:** `npm run build:functions`
- **Deployment Method:** `firebase deploy --only functions`

### CI/CD Pipeline
```yaml
name: CI/CD Pipeline

on:
  push:
    branches: [main, develop]
  pull_request:
    branches: [main]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: '18'
      - run: npm ci
      - run: npm run test:coverage
      - uses: codecov/codecov-action@v3

  build:
    needs: test
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
      with:
          node-version: '18'
      - run: npm ci
      - run: npm run build

  deploy:
    needs: build
    runs-on: ubuntu-latest
    if: github.ref == 'refs/heads/main'
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: '18'
      - run: npm ci
      - run: npm run build
      - uses: FirebaseExtended/action-hosting-deploy@v0
        with:
          repoToken: '${{ secrets.FIREBASE_TOKEN }}'
          firebaseServiceAccount: '${{ secrets.FIREBASE_SERVICE_ACCOUNT }}'
          channelId: live
          projectId: diet-followup
```

### Environments

| Environment | Frontend URL | Backend URL | Purpose |
|-------------|---------------|--------------|---------|
| Development | http://localhost:5173 | http://localhost:5001/diet-followup/us-central1/api | Local development |
| Staging | https://diet-followup-staging.web.app | https://diet-followup-staging.cloudfunctions.net/api | Pre-production testing |
| Production | https://diet-followup.web.app | https://diet-followup.cloudfunctions.net/api | Live environment |

## Security and Performance

### Security Requirements

**Frontend Security:**
- CSP Headers: `default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; connect-src 'self' https:`
- XSS Prevention: React auto-XSS protection + Content Security Policy
- Secure Storage: localStorage for non-sensitive data only, tokens in memory

**Backend Security:**
- Input Validation: Joi schemas for all API inputs
- Rate Limiting: Firebase Functions built-in rate limiting + custom logic
- CORS Policy: Production-only origin whitelist

**Authentication Security:**
- Token Storage: In-memory tokens with automatic refresh
- Session Management: Firebase Auth sessions with 1-hour refresh cycles
- Password Policy: N/A (Google OAuth only)

### Performance Optimization

**Frontend Performance:**
- Bundle Size Target: < 500KB gzipped initial load
- Loading Strategy: Code splitting by route + lazy loading
- Caching Strategy: Service worker with cache-first strategy for static assets

**Backend Performance:**
- Response Time Target: < 500ms for API calls
- Database Optimization: Firestore composite indexes for common queries
- Caching Strategy: Firebase Functions cold start mitigation + response caching

## Testing Strategy

### Testing Pyramid

```
E2E Tests
/        \
Integration Tests
/            \
Frontend Unit  Backend Unit
```

### Test Organization

#### Frontend Tests
```
tests/
├── unit/
│   ├── components/
│   ├── hooks/
│   ├── services/
│   └── utils/
├── integration/
│   ├── pages/
│   ├── workflows/
│   └── api/
└── e2e/
    ├── auth.spec.ts
    ├── camera.spec.ts
    ├── meals.spec.ts
    └── admin.spec.ts
```

#### Backend Tests
```
tests/
├── unit/
│   ├── functions/
│   ├── services/
│   ├── repositories/
│   └── utils/
├── integration/
│   ├── api/
│   ├── database/
│   └── external-services/
└── fixtures/
    ├── users.json
    ├── meals.json
    └── analysis.json
```

#### E2E Tests
```
e2e/
├── user-workflows/
│   ├── login.spec.ts
│   ├── capture-meal.spec.ts
│   ├── view-analysis.spec.ts
│   └── dashboard.spec.ts
├── admin-workflows/
│   ├── admin-login.spec.ts
│   ├── user-management.spec.ts
│   └── analytics.spec.ts
└── cross-device/
    ├── mobile.spec.ts
    ├── tablet.spec.ts
    └── desktop.spec.ts
```

### Test Examples

#### Frontend Component Test
```typescript
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { CameraCapture } from '../CameraCapture';

describe('CameraCapture', () => {
  const mockGetUserMedia = jest.fn();

  beforeEach(() => {
    Object.defineProperty(navigator, 'mediaDevices', {
      writable: true,
      value: {
        getUserMedia: mockGetUserMedia,
      },
    });
  });

  it('should request camera access on mount', async () => {
    mockGetUserMedia.mockResolvedValue(new MediaStream());

    render(<CameraCapture />);

    expect(mockGetUserMedia).toHaveBeenCalledWith({
      video: { facingMode: 'environment' },
      audio: false
    });
  });

  it('should show error when camera access denied', async () => {
    mockGetUserMedia.mockRejectedValue(new Error('Permission denied'));

    render(<CameraCapture />);

    await waitFor(() => {
      expect(screen.getByText(/camera access denied/i)).toBeInTheDocument();
    });
  });
});
```

#### Backend API Test
```typescript
import { wrapFunctions } from '../testUtils';
import { createMeal } from '../../src/meals/create';

describe('createMeal function', () => {
  const wrappedCreateMeal = wrapFunctions(createMeal);
  const mockUserId = 'test-user-id';
  const mockAuth = { uid: mockUserId };

  it('should create meal with valid data', async () => {
    const mealData = {
      imageUrl: 'https://example.com/image.jpg',
      mealTime: new Date().toISOString(),
      description: 'Test meal'
    };

    const result = await wrappedCreateMeal(mealData, { auth: mockAuth });

    expect(result.success).toBe(true);
    expect(result.meal).toBeDefined();
    expect(result.meal.userId).toBe(mockUserId);
  });

  it('should reject unauthenticated requests', async () => {
    const mealData = { imageUrl: 'test.jpg' };

    await expect(wrappedCreateMeal(mealData, {})).rejects.toThrow(
      'Authentication required'
    );
  });
});
```

#### E2E Test
```typescript
import { test, expect } from '@playwright/test';

test.describe('Meal Capture and Analysis', () => {
  test('should capture photo and get analysis results', async ({ page, context }) => {
    // Mock camera and API responses
    await context.route('**/api/meals*', async (route) => {
      await route.fulfill({
        status: 201,
        contentType: 'application/json',
        body: JSON.stringify({
          id: 'test-meal-id',
          status: 'PENDING',
          imageUrl: 'test-url.jpg'
        })
      });
    });

    await page.goto('/');

    // Sign in
    await page.click('[data-testid="google-sign-in"]');
    await page.waitForURL('/dashboard');

    // Capture photo
    await page.click('[data-testid="capture-button"]');
    await page.click('[data-testid="confirm-upload"]');

    // Wait for upload to complete
    await expect(page.locator('[data-testid="upload-success"]')).toBeVisible();

    // Navigate to meal detail
    await page.click('[data-testid="view-meal"]');

    // Verify meal is displayed
    await expect(page.locator('[data-testid="meal-image"]')).toBeVisible();
    await expect(page.locator('[data-testid="analysis-status"]')).toHaveText('Processing');
  });
});
```

## Coding Standards

### Critical Fullstack Rules

- **TypeScript First:** All new code must be written in TypeScript with strict mode enabled
- **Shared Types:** Always define types in packages/shared and import from there
- **API Calls:** Never make direct HTTP calls - use the service layer
- **Environment Variables:** Access only through config objects, never process.env directly
- **Error Handling:** All API routes must use the standard error handler
- **State Updates:** Never mutate state directly - use proper state management patterns
- **File Uploads:** Always optimize images client-side before uploading
- **Database Queries:** Use composite indexes for optimized Firestore queries
- **PWA Requirements:** All new features must work offline and be installable
- **Mobile First:** Design for mobile first, then enhance for larger screens

### Naming Conventions

| Element | Frontend | Backend | Example |
|----------|------------|-----------|---------|
| Components | PascalCase | - | `UserProfile.tsx` |
| Hooks | camelCase with 'use' | - | `useAuth.ts` |
| API Routes | - | kebab-case | `/api/user-profile` |
| Database Tables | - | snake_case | `user_profiles` |
| Functions | camelCase | camelCase | `createMeal()` |
| Constants | UPPER_SNAKE_CASE | UPPER_SNAKE_CASE | `API_BASE_URL` |
| Files | PascalCase | kebab-case | `UserProfile.ts`, `user-profile.service.ts` |

## Error Handling Strategy

### Error Flow

```mermaid
sequenceDiagram
    participant C as Client
    participant F as Frontend
    participant SW as Service Worker
    participant API as Backend API
    participant DB as Database
    participant M as Monitoring

    C->>F: User action
    F->>API: API request
    API->>DB: Database operation
    DB-->>API: Error response
    API-->>F: Structured error response
    F->>SW: Cache error state
    F->>M: Report error
    F->>C: User-friendly error message
    C->>F: Retry action
    F->>API: Retry request
```

### Error Response Format

```typescript
interface ApiError {
  error: {
    code: string;
    message: string;
    details?: Record<string, any>;
    timestamp: string;
    requestId: string;
  };
}
```

### Frontend Error Handling

```typescript
import { create } from 'zustand';

interface ErrorState {
  errors: ApiError[];
  addError: (error: ApiError) => void;
  clearErrors: () => void;
  retryAction: (actionId: string) => void;
}

export const useErrorStore = create<ErrorState>((set, get) => ({
  errors: [],

  addError: (error: ApiError) => set((state) => ({
    errors: [...state.errors, error]
  })),

  clearErrors: () => set({ errors: [] }),

  retryAction: (actionId: string) => {
    // Implement retry logic with exponential backoff
    const actionToRetry = get().errors.find(e => e.requestId === actionId);
    if (actionToRetry) {
      // Retry the original action
    }
  }
}));

// Error boundary component
export class ErrorBoundary extends React.Component {
  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    useErrorStore.getState().addError({
      error: {
        code: 'REACT_ERROR',
        message: error.message,
        details: errorInfo,
        timestamp: new Date().toISOString(),
        requestId: generateRequestId()
      }
    });
  }
}
```

### Backend Error Handling

```typescript
import { functions } from 'firebase-functions/v2';

export const errorHandler = (error: any) => {
  console.error('Error in function:', error);

  // Log to monitoring service
  logError(error);

  if (error instanceof functions.https.HttpsError) {
    // Re-throw Firebase Functions errors
    throw error;
  }

  // Convert other errors to HttpsError
  if (error.name === 'ValidationError') {
    throw new functions.https.HttpsError(
      'invalid-argument',
      error.message
    );
  }

  if (error.name === 'AuthError') {
    throw new functions.https.HttpsError(
      'unauthenticated',
      error.message
    );
  }

  // Default error
  throw new functions.https.HttpsError(
    'internal',
    'An unexpected error occurred'
  );
};

// Middleware for error handling
export const errorMiddleware = (handler: Function) => {
  return async (data: any, context: any) => {
    try {
      return await handler(data, context);
    } catch (error) {
      return errorHandler(error);
    }
  };
};
```

## Monitoring and Observability

### Monitoring Stack

- **Frontend Monitoring:** Firebase Performance Monitoring + Core Web Vitals
- **Backend Monitoring:** Firebase Functions monitoring + custom metrics
- **Error Tracking:** Firebase Crashlytics for frontend, Firebase Functions error reporting for backend
- **Performance Monitoring:** Real-time metrics for API response times and database query performance

### Key Metrics

**Frontend Metrics:**
- Core Web Vitals (LCP, FID, CLS)
- JavaScript errors and exception rates
- API response times by endpoint
- User interaction patterns and abandonment rates
- Camera capture success/failure rates
- Offline usage statistics

**Backend Metrics:**
- Request rate and patterns by endpoint
- Error rate by function and error type
- Response time percentiles (p50, p90, p99)
- Database query performance and hotspot identification
- AI processing latency and accuracy
- Cost metrics by service usage

## Checklist Results Report

_(This section will be populated after running the architect checklist)_