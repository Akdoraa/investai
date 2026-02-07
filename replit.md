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
- 2025-02-07: MAJOR OVERHAUL - Evidence-first precision agent architecture
  - SecurityMaster database: 68 real instruments with ISINs, exchanges, reference prices, PE ratios, market caps
  - Tool layer: toolQuote (Finnhub), toolFundamentals, toolMacro, toolNews - all returning structured EvidenceObjects
  - Scoring pipeline: 6-factor scoring (valuation, quality, momentum, catalyst, liquidity, regime_fit)
  - Core-satellite portfolio construction: risk-mapped allocation bands with Black-Litterman-inspired weighting
  - Boss outputs strict PortfolioOutput JSON: portfolio[], risk_metrics (stress tests), orders (IBKR paper), compliance
  - Anti-broadness guardrails: every recommendation resolves to specific ticker + exchange + ISIN + evidence chain
- 2025-02-07: Conclusion popup: allocation summary (equities/bonds/alts/crypto/cash %), portfolio cards with ticker/exchange/ISIN/weight/confidence/evidence count, risk metrics, core vs satellite labels
- 2025-02-07: ResearchPanel upgraded to 7 sections: Executive Summary, Portfolio Construction (core + satellite with 6-factor score bars), Evidence Ledger (source-attributed evidence table), Agent Intelligence Findings, Risk Assessment & Stress Tests (5 scenarios), Order Book (tabular IBKR orders), Compliance & Disclosures
- 2025-02-07: Scaled to 100-agent swarm with structured evidence contracts
- 2025-02-07: SVG gradient tree visualization with animated bezier curve connections

### Key Components
- `server/agents.ts` (1230 lines) - SecurityMaster, tool layer, 100-agent swarm, scoring pipeline, PortfolioOutput builder
- `client/src/components/AnalysisPanel.tsx` - Live swarm tree + conclusion popup with instrument cards
- `client/src/components/ResearchPanel.tsx` - 7-section research paper with evidence tables, score bars, stress tests, order book

### Evidence-First Architecture
- Every instrument has: ticker, name, exchange, ISIN, asset_type, role (core/satellite), weight, thesis_bullets, key_risks, evidence[], 6-factor scores, confidence
- Tools: toolQuote (Finnhub API), toolFundamentals (PE/MCap/52wk), toolMacro (GDP/CPI/VIX/rates), toolNews (catalysts)
- Risk profiles: conservative (0-2), moderate (3-4), balanced (5-6), aggressive (7-8), high-risk (9-10)
- Output: PortfolioOutput with allocation_summary, portfolio[], risk_metrics, orders, compliance, metadata

### IBKR Integration Data (from github.com/jason-hum/agentfield-hackathon)
- Trade API: `execute_trade(TradeRequest) -> TradeResult`
- Order Schema: action (BUY/SELL), symbol, order_type (MKT/LMT), quantity, sec_type (STK/CRYPTO/CMDTY/BOND), exchange (SMART), currency (USD)
- Orders generated from portfolio weights + latest prices, structured for paper trading

## User Preferences
- Wants PRECISE, evidence-backed recommendations - no broad category-only outputs
- Every recommendation must resolve to specific ticker + exchange + ISIN + evidence
- Core-satellite approach with scoring pipeline
- Live agent analysis showing how agents work together
- Conclusion popup: instrument cards with confidence/evidence, View Research button for full report
- Hackathon project - speed is priority
