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
- `server/agents.ts` - 100-agent swarm with 4-level hierarchy (Boss → 5 Domains → 38 Sub-Domains → 100 Specialists)
- `server/routes.ts` - Express API routes including SSE /api/analyze endpoint
- `server/` - db.ts, storage.ts
- `shared/schema.ts` - Drizzle schema + Zod validation

### Multi-Agent Architecture (100-Agent Swarm)
144 total nodes (100 specialists + 38 sub-domains + 5 domain bosses + 1 boss) in a hierarchical tree:

**Level 1 - Boss** (Investment Director): Synthesizes all domain conclusions into final recommendation

**Level 2 - Domain Bosses** (5 agents):
1. **Sector Intelligence** - Technology, Healthcare, Energy, Financials, Consumer, Industrials, Materials, Real Estate, Telecom, Utilities (10 sub-domains, 30 specialists)
2. **Regional Analysis** - North America, Europe, Latin America, Middle East, Africa (5 sub-domains, 20 specialists)
3. **Trading Strategies** - Momentum, Mean Reversion, Arbitrage, Event-Driven, HFT, Global Macro, Growth, Value (8 sub-domains, 20 specialists)
4. **Commodity Markets** - Gold, Silver, Crude Oil, Natural Gas, Copper, Lithium, Coffee, Wheat (8 sub-domains, 15 specialists)
5. **Crypto Markets** - DeFi, Layer 1, NFTs, DEXs, GameFi, Privacy Coins, Stablecoins (7 sub-domains, 15 specialists)

**Level 3 - Sub-Domain Agents** (38 agents): Each gathers domain-specific data and deploys specialist agents

**Level 4 - Specialist Agents** (100 agents): Named specialists (e.g., "Gold Voyager", "Momentum Oracle", "Crypto DeFi Engine") each with intensity scoring

Data flows bottom-up: Specialists → Sub-Domain conclusion → Domain conclusion → Boss recommendation.
All streamed in real-time via SSE with animated gradient tree visualization.

### Design
- Single-page app - no sidebar, no multi-page navigation
- Purple/blue gradient theme (dark by default)
- "Invest Now" button opens inline card with amount input + risk slider + AI predictions
- "See AI Analysis" button opens full-screen analysis panel showing 100-agent swarm working live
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
- 2025-02-07: Integrated IBKR trade data from github.com/jason-hum/agentfield-hackathon - structured allocations with symbol, secType, orderType, SMART/USD routing
- 2025-02-07: Conclusion popup now shows allocation "buttons" (symbol + asset + percentage) instead of bullet points
- 2025-02-07: Added "View Research" button next to "Invest Now" - opens full structured research paper (Harvard PhD finance style)
- 2025-02-07: ResearchPanel component with 6 sections: Executive Summary, Market Environment, Agent Findings, Risk Assessment, Portfolio Allocation, Trade Execution Infrastructure
- 2025-02-07: Scaled to 100-agent swarm: 5 domains (Sectors, Regional, Strategies, Commodities, Crypto) with 38 sub-domains and 100 named specialist agents
- 2025-02-07: SVG gradient tree visualization with animated bezier curve connections showing real-time data flow between agents
- 2025-02-07: Simplified to single-page app with invest form, risk slider, AI predictions
- 2025-02-07: Purple/blue gradient theme, removed sidebar/multi-page navigation

### Key Components
- `client/src/components/ResearchPanel.tsx` - Full research paper view with IBKR integration details
- `client/src/components/AnalysisPanel.tsx` - Live 100-agent swarm tree with conclusion popup (allocation buttons + View Research)

### IBKR Integration Data (from github.com/jason-hum/agentfield-hackathon)
- Trade API: `execute_trade(TradeRequest) -> TradeResult`
- Order Schema: action (BUY/SELL), symbol, order_type (MKT/LMT), quantity, sec_type (STK/CRYPTO/CMDTY/BOND), exchange (SMART), currency (USD)
- Allocations mapped to IBKR-compatible symbols: SPY, QQQ, TLT, GLD, XLV, VEA, BTC, ETH, VWO, MTUM, etc.

## User Preferences
- Wants SIMPLE app - invest and boom, it invests
- No portfolio breakdown, no company-level details
- Just: amount invested, amount earned, invest button with risk slider
- AI predictions on each risk level
- Live agent analysis showing how agents work together
- Conclusion popup: allocation buttons (not bullet points), View Research button for full report
- Hackathon project - speed is priority
