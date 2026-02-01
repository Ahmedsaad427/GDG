# GDG on Campus BNU - Student Management System

## Overview

This is a full-stack web application for managing Google Developer Groups (GDG) on Campus at BNU (Bahria National University). The system allows students to track session attendance, submit assignments, earn points, and view their community rankings. Administrators can manage sessions, assignments, and review student submissions.

The application uses a React frontend with an Express.js backend, PostgreSQL database (hosted on Supabase), and Supabase Auth for authentication.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript
- **Routing**: Wouter (lightweight alternative to React Router)
- **State Management**: TanStack React Query for server state management
- **UI Components**: shadcn/ui component library built on Radix UI primitives
- **Styling**: Tailwind CSS with CSS custom properties for theming (light/dark mode support)
- **Form Handling**: React Hook Form with Zod validation
- **Build Tool**: Vite for fast development and optimized production builds
- **Authentication Client**: Supabase Auth (@supabase/supabase-js)

### Backend Architecture
- **Runtime**: Node.js with Express.js
- **Language**: TypeScript with ES modules
- **API Design**: RESTful JSON API endpoints under `/api/*`
- **Authentication**: Supabase Auth with JWT token verification
- **Database**: Supabase PostgreSQL (connection pooler)

### Database Layer
- **Database**: PostgreSQL hosted on Supabase
- **ORM**: Drizzle ORM with drizzle-zod for schema validation
- **Schema Location**: `shared/schema.ts` contains all table definitions
- **Migrations**: Drizzle Kit for database migrations (`db:push` command)
- **Connection**: Uses Supabase connection pooler for reliability

### Key Data Models
- **Users**: Managed by Supabase Auth, stored in `users` table
- **Sessions**: GDG events/workshops with points values (each has a track)
- **Attendance**: Tracks user check-ins to sessions (one check-in per student per session)
- **Assignments**: Tasks with due dates and point values (each has a track)
- **Submissions**: Student assignment submissions with review status
- **UserPoints**: Aggregated point totals per user
- **StudentProfiles**: Student onboarding data including track selection
- **StaffRoles**: Role-based access control for staff members

### Role-Based Access Control
The system supports multiple staff roles:
- **Leader (Main Admin)**: Full access to all features, can assign any role
- **Head of Track**: Can manage sessions/assignments for their track, can add instructors
- **Instructor**: Same as Head of Track but cannot add other instructors
- **HR**: Can change student track assignments

### Online Session Attendance
For online sessions, staff can generate temporary attendance codes:
- Generate codes via admin panel or staff panel
- Codes expire after configurable time (default 30 minutes)
- Students enter the code to check in to online sessions
- Duplicate check-in prevention enforced

### Admin Dashboard
Leader-only dashboard showing:
- Total sessions, students, assignments, submissions
- Total points awarded across all students
- Attendance count and active staff count

### Partner Ads System
Leaders can manage partner/sponsor ads:
- Create ads with title, description, image, link
- Toggle ads active/inactive
- Ads displayed in a slider on student dashboard

### Project Structure
```
├── client/           # React frontend
│   └── src/
│       ├── components/  # UI components (shadcn/ui)
│       ├── contexts/    # React contexts (auth-context.tsx)
│       ├── hooks/       # Custom React hooks
│       ├── lib/         # Utilities, API client, and Supabase client
│       └── pages/       # Page components
├── server/           # Express backend
│   ├── routes.ts     # API route definitions
│   ├── storage.ts    # Database operations
│   ├── supabaseAuth.ts  # Supabase Auth middleware
│   └── replit_integrations/  # Legacy auth integration (deprecated)
├── shared/           # Shared types and schemas
│   ├── schema.ts     # Drizzle database schema
│   └── models/       # Auth-related models
└── migrations/       # Database migrations
```

### Authentication Flow
The application uses Supabase Auth which provides:
- Email/password authentication
- Google OAuth login
- Password reset functionality
- JWT-based session management
- User profile information (name, email, avatar)

Authentication is handled entirely client-side with Supabase JS client. The backend verifies JWT tokens on each request using the `isAuthenticated` middleware in `server/supabaseAuth.ts`.

### Build and Development
- **Development**: `npm run dev` - Runs Express with Vite middleware for HMR
- **Production Build**: `npm run build` - Bundles frontend with Vite, backend with esbuild
- **Type Checking**: `npm run check` - TypeScript compilation check

## External Dependencies

### Database
- **Supabase PostgreSQL**: Primary data store, connection via `SUPABASE_DATABASE_URL` or `DATABASE_URL` environment variable
- Uses Supabase connection pooler (port 6543) for reliable connections
- Database includes all application data

### Authentication
- **Supabase Auth**: Authentication provider
- Required secrets:
  - `SUPABASE_URL`: Supabase project URL
  - `SUPABASE_ANON_KEY`: Supabase anonymous/public key
  - `VITE_SUPABASE_URL`: Same URL for frontend access
  - `VITE_SUPABASE_ANON_KEY`: Same key for frontend access

### Third-Party UI Libraries
- **Radix UI**: Accessible component primitives
- **shadcn/ui**: Pre-built component collection
- **Lucide React**: Icon library
- **Embla Carousel**: Carousel component
- **Vaul**: Drawer component
- **CMDK**: Command menu component

### Development Tools
- **Vite**: Frontend build tool with React plugin
- **Drizzle Kit**: Database migration tooling
- **esbuild**: Backend bundling for production

## Recent Changes

### January 2026 - Database & Auth Migration to Supabase
- Migrated database from built-in PostgreSQL to Supabase PostgreSQL
- Migrated authentication from Replit Auth to Supabase Auth
- Added email/password and Google OAuth login options
- Updated all API routes to use JWT token verification
- Created AuthProvider context for frontend auth state management
