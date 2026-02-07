# Financial AI Investment App

## Overview
A financial AI application imported from a Figma design (QPay Digital Wallet Finance UI Kit). The app is being built for a hackathon focused on creating an autonomous AI-powered investment platform that uses multiple AI agents to make real-time investment decisions.

## Project Architecture
- **Frontend**: React 18 + TypeScript + Vite + Tailwind CSS + shadcn/ui components
- **Backend**: Express.js (TypeScript) with Drizzle ORM
- **Database**: PostgreSQL (Neon serverless)
- **Routing**: wouter (client-side), Express (server-side API)
- **State Management**: TanStack React Query

### Directory Structure
- `client/` - Frontend React application
  - `client/src/pages/` - Page components (Cover.tsx, not-found.tsx)
  - `client/src/components/ui/` - shadcn/ui component library
  - `client/src/lib/` - Utilities and query client
  - `client/src/hooks/` - Custom React hooks
  - `client/public/figmaAssets/` - Imported Figma assets
- `server/` - Backend Express server
  - `server/index.ts` - Server entry point (port 5000)
  - `server/routes.ts` - API routes (prefix with /api)
  - `server/storage.ts` - Data storage interface
  - `server/vite.ts` - Vite dev server integration
- `shared/` - Shared types and schemas (Drizzle + Zod)

### Key Configuration
- Server binds to `0.0.0.0:5000`
- Vite serves frontend in development via Express middleware
- Build: `vite build` for client, `esbuild` for server

## Hackathon Context
- Team of 3 people
- Uses AgentField API (Python) for AI agents
- Integrates with Interactive Brokers API for trading
- Multiple AI agents: companies analysis, country analysis, politics, etc.
- User features: investment amount control, risk/reward ratio slider

## Recent Changes
- 2025-02-07: Initial Figma import and Replit environment setup

## User Preferences
- Hackathon project - speed of development is priority
- Backend-focused development
- Python for AI agent code (AgentField API)
- TypeScript/React for frontend UI
