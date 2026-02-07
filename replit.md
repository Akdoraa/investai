# InvestAI - Autonomous AI-Powered Investment Platform

## Overview
An autonomous AI-powered investment app built for a hackathon. Users deposit money, set their risk tolerance, and AI agents analyze different market sectors to make investment decisions automatically. Built with AgentField API integration and Interactive Brokers API for trade execution.

## Project Architecture
- **Frontend**: React 18 + TypeScript + Vite + Tailwind CSS + shadcn/ui
- **Backend**: Express.js (TypeScript) with Drizzle ORM
- **Database**: PostgreSQL (local)
- **Routing**: wouter (client), Express (server API)
- **State**: TanStack React Query
- **AI Backend**: AgentField API (Python) - multi-agent architecture
- **Trading**: Interactive Brokers API integration

### Directory Structure
- `client/src/pages/` - Dashboard, Invest, Agents, History, Cover
- `client/src/components/` - ThemeProvider, ThemeToggle, AppSidebar, shadcn/ui
- `server/` - Express backend (db.ts, storage.ts, routes.ts)
- `shared/schema.ts` - Drizzle schema + Zod validation

### Database Tables
- `users` - User accounts
- `portfolios` - User portfolio with invested amount, current value, risk level, returns
- `investments` - Individual investment records
- `ai_agents` - 6 AI agent definitions (Market Sentinel, Corporate Oracle, Macro Strategist, Geopolitical Radar, Crypto Navigator, Sector Rotator)
- `agent_activities` - Agent signal/action log
- `transactions` - Deposit/withdrawal/profit history

### Key Features
- Dashboard with portfolio value, monthly/yearly returns, agent status
- Investment page with amount presets and risk/reward slider (1-10)
- AI Agents page showing 6 agents monitoring different market sectors
- Transaction history page
- Dark/light theme toggle
- Sidebar navigation
- Agent simulation endpoint for demo

### API Endpoints
- `GET /api/portfolio/:userId` - Get or create portfolio
- `PATCH /api/portfolio/:id` - Update portfolio settings
- `GET /api/investments/:userId` - List investments
- `POST /api/investments` - Create investment
- `GET /api/agents` - List AI agents
- `GET /api/agent-activities` - List agent activities
- `GET /api/transactions/:userId` - List transactions
- `POST /api/simulate` - Simulate agent activity (demo)

## Hackathon Context
- Team of 3 people
- Uses AgentField API (Python) for AI agents
- Integrates with Interactive Brokers API for trading
- Sponsored by AgentField - must use their API
- Demo user ID: "demo-user"

## Recent Changes
- 2025-02-07: Full app build - schema, storage, routes, all pages, sidebar, dark theme

## User Preferences
- Hackathon project - speed is priority
- Backend-focused development
- Python for AI agent code (AgentField API)
- TypeScript/React for frontend UI
