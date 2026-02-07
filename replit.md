# InvestAI - Autonomous AI-Powered Investment Platform

## Overview
An autonomous AI-powered investment app built for a hackathon. Super simple: users invest money, set their risk tolerance (0-10), and AI agents handle everything. One page, no complexity. Built with AgentField API integration and Interactive Brokers API for trade execution.

## Project Architecture
- **Frontend**: React 18 + TypeScript + Vite + Tailwind CSS + shadcn/ui
- **Backend**: Express.js (TypeScript) with Drizzle ORM
- **Database**: PostgreSQL (local)
- **State**: TanStack React Query
- **AI Backend**: AgentField API (Python) - multi-agent architecture
- **Trading**: Interactive Brokers API integration

### Directory Structure
- `client/src/pages/Home.tsx` - Single-page app (balance, invested, earned, invest form, AI predictions)
- `client/src/components/` - ThemeProvider, ThemeToggle, shadcn/ui
- `server/` - Express backend (db.ts, storage.ts, routes.ts)
- `shared/schema.ts` - Drizzle schema + Zod validation

### Design
- Single-page app - no sidebar, no multi-page navigation
- Purple/blue gradient theme (dark by default)
- "Invest Now" button opens inline card with amount input + risk slider + AI predictions
- AI predictions show monthly/yearly best/worst case based on amount and risk level

### Database Tables
- `portfolios` - User portfolio with invested amount, current value, risk level, returns
- `investments` - Individual investment records
- `ai_agents` - 6 AI agent definitions
- `agent_activities` - Agent signal/action log
- `transactions` - Deposit/withdrawal/profit history

### API Endpoints
- `GET /api/portfolio/:userId` - Get or create portfolio
- `PATCH /api/portfolio/:id` - Update portfolio settings
- `GET /api/investments/:userId` - List investments
- `POST /api/investments` - Create investment
- `GET /api/agents` - List AI agents
- `POST /api/simulate` - Simulate agent activity (demo)

## Hackathon Context
- Team of 3 people
- Uses AgentField API (Python) for AI agents
- Integrates with Interactive Brokers API for trading
- Sponsored by AgentField - must use their API
- Demo user ID: "demo-user"

## Recent Changes
- 2025-02-07: Simplified to single-page app with invest form, risk slider, AI predictions
- 2025-02-07: Purple/blue gradient theme, removed sidebar/multi-page navigation

## User Preferences
- Wants SIMPLE app - invest and boom, it invests
- No portfolio breakdown, no company-level details
- Just: amount invested, amount earned, invest button with risk slider
- AI predictions on each risk level
- Hackathon project - speed is priority
