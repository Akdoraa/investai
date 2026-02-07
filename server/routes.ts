import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertInvestmentSchema } from "@shared/schema";
import { z } from "zod";
import { runAnalysis } from "./agents";

export async function registerRoutes(app: Express): Promise<Server> {
  // Seed AI agents if none exist
  const agents = await storage.getAgents();
  if (agents.length === 0) {
    await seedAgents();
  }

  // Portfolio
  app.get("/api/portfolio/:userId", async (req, res) => {
    try {
      let portfolio = await storage.getPortfolio(req.params.userId);
      if (!portfolio) {
        portfolio = await storage.createPortfolio({
          userId: req.params.userId,
          totalInvested: "0",
          currentValue: "0",
          riskLevel: 5,
          monthlyReturn: "0",
          yearlyReturn: "0",
        });
      }
      res.json(portfolio);
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  const updatePortfolioSchema = z.object({
    riskLevel: z.number().min(1).max(10).optional(),
    totalInvested: z.string().optional(),
    currentValue: z.string().optional(),
    monthlyReturn: z.string().optional(),
    yearlyReturn: z.string().optional(),
  });

  app.patch("/api/portfolio/:id", async (req, res) => {
    try {
      const parsed = updatePortfolioSchema.parse(req.body);
      const portfolio = await storage.updatePortfolio(req.params.id, parsed);
      if (!portfolio) return res.status(404).json({ message: "Portfolio not found" });
      res.json(portfolio);
    } catch (e: any) {
      res.status(400).json({ message: e.message });
    }
  });

  // Investments
  app.get("/api/investments/:userId", async (req, res) => {
    try {
      const investments = await storage.getInvestments(req.params.userId);
      res.json(investments);
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.post("/api/investments", async (req, res) => {
    try {
      const parsed = insertInvestmentSchema.parse(req.body);
      const investment = await storage.createInvestment(parsed);

      // Update portfolio totals
      let portfolio = await storage.getPortfolio(parsed.userId);
      if (!portfolio) {
        portfolio = await storage.createPortfolio({
          userId: parsed.userId,
          totalInvested: parsed.amount,
          currentValue: parsed.amount,
          riskLevel: parsed.riskLevel,
          monthlyReturn: "0",
          yearlyReturn: "0",
        });
      } else {
        const newTotal = (parseFloat(portfolio.totalInvested) + parseFloat(parsed.amount)).toFixed(2);
        const newValue = (parseFloat(portfolio.currentValue) + parseFloat(parsed.amount)).toFixed(2);
        await storage.updatePortfolio(portfolio.id, {
          totalInvested: newTotal,
          currentValue: newValue,
          riskLevel: parsed.riskLevel,
        });
      }

      // Record transaction
      await storage.createTransaction({
        userId: parsed.userId,
        type: "deposit",
        amount: parsed.amount,
        description: `Investment deposit - Risk Level ${parsed.riskLevel}/10`,
      });

      res.json(investment);
    } catch (e: any) {
      res.status(400).json({ message: e.message });
    }
  });

  // AI Agents
  app.get("/api/agents", async (_req, res) => {
    try {
      const agents = await storage.getAgents();
      res.json(agents);
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.get("/api/agents/:id", async (req, res) => {
    try {
      const agent = await storage.getAgent(req.params.id);
      if (!agent) return res.status(404).json({ message: "Agent not found" });
      res.json(agent);
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  // Agent Activities
  app.get("/api/agent-activities", async (req, res) => {
    try {
      const agentId = req.query.agentId as string | undefined;
      const activities = await storage.getAgentActivities(agentId);
      res.json(activities);
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  // Transactions
  app.get("/api/transactions/:userId", async (req, res) => {
    try {
      const txns = await storage.getTransactions(req.params.userId);
      res.json(txns);
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  // Live AI Analysis (SSE)
  app.get("/api/analyze", async (req, res) => {
    const amount = parseFloat(req.query.amount as string) || 1000;
    const riskLevel = parseInt(req.query.riskLevel as string) || 5;
    await runAnalysis(res, amount, riskLevel);
  });

  // Simulate agent activity (for demo/hackathon)
  app.post("/api/simulate", async (_req, res) => {
    try {
      const agents = await storage.getAgents();
      const signals = [
        { action: "BUY", descriptions: ["Strong earnings report detected", "Positive market sentiment", "Undervalued stock identified", "Bullish technical pattern"] },
        { action: "SELL", descriptions: ["Overvalued position detected", "Bearish reversal signal", "Sector rotation expected", "Risk threshold exceeded"] },
        { action: "HOLD", descriptions: ["Market consolidation phase", "Awaiting earnings data", "Stable fundamentals", "Monitoring volatility"] },
        { action: "ANALYZE", descriptions: ["Scanning new opportunities", "Deep analysis in progress", "Cross-referencing data sources", "Evaluating geopolitical impact"] },
      ];
      const impacts = ["positive", "negative", "neutral"];

      for (const agent of agents) {
        const signal = signals[Math.floor(Math.random() * signals.length)];
        const desc = signal.descriptions[Math.floor(Math.random() * signal.descriptions.length)];
        const confidence = Math.floor(Math.random() * 40) + 60;
        const impact = impacts[Math.floor(Math.random() * impacts.length)];

        await storage.createAgentActivity({
          agentId: agent.id,
          action: signal.action,
          description: desc,
          confidence,
          impact,
        });

        const statuses = ["analyzing", "active", "executing"];
        await storage.updateAgent(agent.id, {
          status: statuses[Math.floor(Math.random() * statuses.length)],
          lastSignal: `${signal.action}: ${desc}`,
          confidence,
          lastUpdate: new Date(),
        });
      }

      res.json({ message: "Simulation complete" });
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}

async function seedAgents() {
  const agentData = [
    {
      name: "Market Sentinel",
      field: "Stock Markets",
      description: "Monitors global stock market indices, tracks momentum shifts, and identifies entry/exit points across major exchanges.",
      status: "active",
      lastSignal: "S&P 500 showing bullish divergence",
      confidence: 78,
    },
    {
      name: "Corporate Oracle",
      field: "Companies",
      description: "Analyzes company fundamentals, earnings reports, insider trading patterns, and competitive positioning.",
      status: "analyzing",
      lastSignal: "NVDA earnings beat expectations by 12%",
      confidence: 85,
    },
    {
      name: "Macro Strategist",
      field: "Economics",
      description: "Tracks macroeconomic indicators including GDP, inflation, interest rates, and employment data globally.",
      status: "active",
      lastSignal: "Fed likely to hold rates steady",
      confidence: 72,
    },
    {
      name: "Geopolitical Radar",
      field: "Politics",
      description: "Monitors geopolitical events, policy changes, trade agreements, and regulatory shifts that impact markets.",
      status: "analyzing",
      lastSignal: "New trade agreement boosts EU markets",
      confidence: 65,
    },
    {
      name: "Crypto Navigator",
      field: "Cryptocurrency",
      description: "Tracks crypto market movements, on-chain analytics, whale activity, and DeFi protocol changes.",
      status: "active",
      lastSignal: "BTC institutional inflows increasing",
      confidence: 70,
    },
    {
      name: "Sector Rotator",
      field: "Sector Analysis",
      description: "Identifies sector rotation patterns, emerging industry trends, and allocation opportunities across sectors.",
      status: "idle",
      lastSignal: "Rotating from tech to healthcare",
      confidence: 68,
    },
  ];

  for (const agent of agentData) {
    await storage.createAgent(agent);
  }
}
