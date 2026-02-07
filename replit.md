# InvestAI - Autonomous AI-Powered Investment Platform

## Overview
An autonomous AI-powered investment app built for a hackathon. Super simple: users invest money, set their risk tolerance (0-10), and AI agents handle everything. One page, no complexity. Built with AgentField multi-agent architecture and Interactive Brokers API for trade execution.

## Project Architecture
- **Frontend**: React 18 + TypeScript + Vite + Tailwind CSS + shadcn/ui
- **Backend**: Express.js (TypeScript) with Drizzle ORM
- **Database**: PostgreSQL (local)
- **State**: TanStack React Query
- **AI Backend**: AgentField-inspired multi-agent architecture (https://github.com/agent-field/agentfield)
- **Trading**: Interactive Brokers API integration
- **Data APIs**: Finnhub (stocks, news, crypto, sectors), Alpha Vantage (sentiment, economics)

### Directory Structure
- `client/src/pages/Home.tsx` - Single-page app (balance, invested, earned, invest form, AI predictions)
- `client/src/components/AnalysisPanel.tsx` - Live AI agent analysis panel with SSE streaming
- `client/src/components/` - ThemeProvider, ThemeToggle, shadcn/ui
- `server/agents.ts` - Multi-agent system (8 mini-agents + director) with real API connections
- `server/routes.ts` - Express API routes including SSE /api/analyze endpoint
- `server/` - db.ts, storage.ts
- `shared/schema.ts` - Drizzle schema + Zod validation

### Multi-Agent Architecture
**Investment Director** (main agent) coordinates 8 specialized mini-agents:
1. **Market Pulse** - Stock market indices and trends (Finnhub quotes API)
2. **News Scanner** - Breaking financial news with sentiment (Finnhub news API)
3. **Company Analyst** - Company fundamentals and earnings (Finnhub profile + recommendations)
4. **Geopolitical Monitor** - Global political events (Finnhub news with keyword filtering)
5. **Economic Tracker** - GDP, inflation, interest rates (Finnhub economic calendar)
6. **Sentiment Radar** - Market sentiment analysis (Alpha Vantage news sentiment)
7. **Crypto Watch** - Cryptocurrency market movements (Finnhub crypto quotes)
8. **Sector Rotator** - Sector rotation patterns (Finnhub sector ETF quotes)

Each agent streams findings in real-time via SSE, then the Director synthesizes everything into an investment recommendation.

### Design
- Single-page app - no sidebar, no multi-page navigation
- Purple/blue gradient theme (dark by default)
- "Invest Now" button opens inline card with amount input + risk slider + AI predictions
- "Run AI Analysis" button opens full-screen analysis panel showing agents working live
- AgentField branding throughout

### Database Tables
- `portfolios` - User portfolio with invested amount, current value, risk level, returns
- `investments` - Individual investment records
- `ai_agents` - AI agent definitions
- `agent_activities` - Agent signal/action log
- `transactions` - Deposit/withdrawal/profit history

### API Endpoints
- `GET /api/portfolio/:userId` - Get or create portfolio
- `PATCH /api/portfolio/:id` - Update portfolio settings
- `GET /api/investments/:userId` - List investments
- `POST /api/investments` - Create investment
- `GET /api/agents` - List AI agents
- `GET /api/analyze?amount=X&riskLevel=Y` - SSE endpoint for live multi-agent analysis
- `POST /api/simulate` - Simulate agent activity (demo)

### Environment Variables (Optional for enhanced data)
- `FINNHUB_API_KEY` - Free key from finnhub.io for live stock/news/crypto data
- `ALPHA_VANTAGE_API_KEY` - Free key from alphavantage.co for sentiment analysis

## Hackathon Context
- Team of 3 people
- Uses AgentField architecture (https://github.com/agent-field/agentfield)
- Integrates with Interactive Brokers API for trading
- Sponsored by AgentField - must use their API
- Demo user ID: "demo-user"

## Recent Changes
- 2025-02-07: Added multi-agent analysis panel with SSE streaming, 8 mini-agents connected to real APIs
- 2025-02-07: Simplified to single-page app with invest form, risk slider, AI predictions
- 2025-02-07: Purple/blue gradient theme, removed sidebar/multi-page navigation

## User Preferences
- Wants SIMPLE app - invest and boom, it invests
- No portfolio breakdown, no company-level details
- Just: amount invested, amount earned, invest button with risk slider
- AI predictions on each risk level
- Live agent analysis showing how agents work together
- Hackathon project - speed is priority
