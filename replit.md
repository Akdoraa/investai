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
- `server/agents.ts` - 4-level multi-agent hierarchy (53 agents) with real API connections
- `server/routes.ts` - Express API routes including SSE /api/analyze endpoint
- `server/` - db.ts, storage.ts
- `shared/schema.ts` - Drizzle schema + Zod validation

### Multi-Agent Architecture (4-Level Hierarchy)
53 total agents organized in a hierarchical tree:

**Level 1 - Boss** (Investment Director): Synthesizes all category conclusions into final recommendation

**Level 2 - Category Bosses** (4 agents):
1. **Human Affairs** - Politics, demographics, social trends
2. **Natural Resources** - Precious metals, energy, agriculture
3. **Conflicts & Security** - Armed conflicts, civil unrest, cyber threats
4. **Financial Markets** - Stocks, crypto, bonds

**Level 3 - Sub-Category Agents** (12 agents, 3 per category):
- Each gathers domain-specific data from APIs (Finnhub, Alpha Vantage)
- Deploys 3 perspective agents and synthesizes their viewpoints into a conclusion

**Level 4 - Perspective Agents** (36 agents, 3 per sub-category):
- **Optimistic** - Analyzes bullish signals, upside potential
- **Neutral** - Balanced assessment of data
- **Negative** - Analyzes risks, downside scenarios
- Each reports an intensity score (0-10) for their conviction

Data flows bottom-up: Perspectives → Sub-Category conclusion → Category conclusion → Boss recommendation.
All streamed in real-time via SSE with animated tree visualization.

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
- 2025-02-07: Restructured to 4-level agent hierarchy (53 agents): Boss → 4 Category Bosses → 12 Sub-Categories → 36 Perspective Agents
- 2025-02-07: Tree visualization with expandable nodes, intensity bars, and real-time status indicators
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
