# replit.md

## Overview

This is a 3D container designer application that allows users to create customizable container models with adjustable dimensions (width, length, depth, corner radius, wall thickness) and colors. Users can preview their designs in real-time using a 3D canvas, save designs to a database, and export them as STL files for 3D printing.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React with TypeScript, using Vite as the build tool
- **Routing**: Wouter for lightweight client-side routing
- **State Management**: TanStack React Query for server state management
- **3D Rendering**: React Three Fiber (@react-three/fiber) with Three.js for 3D visualization, @react-three/drei for helper components
- **UI Components**: Shadcn/ui component library built on Radix UI primitives
- **Styling**: Tailwind CSS with custom CSS variables for theming (light/dark mode support)
- **Animations**: Framer Motion for UI animations

### Backend Architecture
- **Runtime**: Node.js with Express.js
- **Language**: TypeScript with ESM modules
- **API Design**: RESTful API with typed routes defined in `shared/routes.ts`
- **Validation**: Zod schemas for request/response validation shared between client and server

### Data Storage
- **Database**: PostgreSQL
- **ORM**: Drizzle ORM with drizzle-kit for migrations
- **Schema Location**: `shared/schema.ts` contains table definitions and Zod schemas
- **Connection**: Uses `pg` Pool with DATABASE_URL environment variable

### Project Structure
```
client/           # React frontend
  src/
    components/   # UI components including 3D canvas and sidebar
    pages/        # Page components (Designer, not-found)
    hooks/        # Custom React hooks for API calls
    lib/          # Utilities and query client setup
server/           # Express backend
  index.ts        # Server entry point
  routes.ts       # API route handlers
  storage.ts      # Database operations
  db.ts           # Database connection
shared/           # Shared code between client and server
  schema.ts       # Drizzle schema definitions
  routes.ts       # API route contracts with Zod validation
```

### Key Design Patterns
- **Shared Types**: Schema and route definitions are shared between frontend and backend via the `shared/` directory
- **Type-Safe API**: Routes are defined with input/output Zod schemas, ensuring type safety across the stack
- **Storage Abstraction**: Database operations are abstracted through an `IStorage` interface in `storage.ts`

## External Dependencies

### Database
- **PostgreSQL**: Primary data store, connected via `DATABASE_URL` environment variable
- **Drizzle ORM**: Schema management and query building
- **connect-pg-simple**: Session storage (included but may not be actively used)

### 3D Graphics
- **Three.js**: Core 3D rendering library
- **three-stdlib**: Provides STLExporter for 3D model export functionality

### UI Framework
- **Radix UI**: Headless UI primitives (dialog, popover, select, tabs, etc.)
- **Shadcn/ui**: Pre-configured component library using Radix primitives
- **Lucide React**: Icon library

### Build Tools
- **Vite**: Frontend development server and bundler
- **esbuild**: Server-side bundling for production
- **tsx**: TypeScript execution for development