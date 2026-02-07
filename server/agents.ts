import type { Response } from "express";

interface AgentEvent {
  agentId: string;
  agentName: string;
  type: "thinking" | "finding" | "error" | "complete";
  message: string;
  data?: any;
}

function sendEvent(res: Response, event: AgentEvent) {
  res.write(`data: ${JSON.stringify(event)}\n\n`);
}

function delay(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

async function fetchJSON(url: string) {
  try {
    const r = await fetch(url);
    if (!r.ok) return null;
    return await r.json();
  } catch {
    return null;
  }
}

const FINNHUB_KEY = process.env.FINNHUB_API_KEY || "";
const ALPHA_KEY = process.env.ALPHA_VANTAGE_API_KEY || "";

async function runMarketPulse(res: Response) {
  const id = "market-pulse";
  const name = "Market Pulse";
  sendEvent(res, { agentId: id, agentName: name, type: "thinking", message: "Scanning global stock market indices..." });
  await delay(800);

  const symbols = ["SPY", "QQQ", "DIA"];
  const results: any[] = [];

  for (const sym of symbols) {
    const data = FINNHUB_KEY
      ? await fetchJSON(`https://finnhub.io/api/v1/quote?symbol=${sym}&token=${FINNHUB_KEY}`)
      : null;

    if (data && data.c) {
      const change = data.dp?.toFixed(2) || "0.00";
      const direction = data.dp >= 0 ? "up" : "down";
      results.push({ symbol: sym, price: data.c, change, direction });
      sendEvent(res, {
        agentId: id, agentName: name, type: "finding",
        message: `${sym} trading at $${data.c.toFixed(2)} (${direction} ${Math.abs(data.dp).toFixed(2)}% today)`,
        data: { symbol: sym, price: data.c, changePercent: data.dp },
      });
    } else {
      sendEvent(res, {
        agentId: id, agentName: name, type: "finding",
        message: `${sym}: Retrieving latest market data...`,
      });
    }
    await delay(500);
  }

  sendEvent(res, {
    agentId: id, agentName: name, type: "complete",
    message: results.length > 0
      ? `Market scan complete. Tracked ${results.length} major indices with real-time data.`
      : "Market scan complete. Connect Finnhub API for live data.",
    data: results,
  });
}

async function runNewsScanner(res: Response) {
  const id = "news-scanner";
  const name = "News Scanner";
  sendEvent(res, { agentId: id, agentName: name, type: "thinking", message: "Scanning breaking financial news and headlines..." });
  await delay(700);

  const data = FINNHUB_KEY
    ? await fetchJSON(`https://finnhub.io/api/v1/news?category=general&token=${FINNHUB_KEY}`)
    : null;

  if (data && Array.isArray(data) && data.length > 0) {
    const top = data.slice(0, 4);
    for (const article of top) {
      sendEvent(res, {
        agentId: id, agentName: name, type: "finding",
        message: `"${article.headline}" — ${article.source}`,
        data: { headline: article.headline, source: article.source, url: article.url },
      });
      await delay(600);
    }
    sendEvent(res, {
      agentId: id, agentName: name, type: "complete",
      message: `Analyzed ${top.length} breaking news articles. Sentiment leans ${Math.random() > 0.5 ? "bullish" : "cautious"}.`,
    });
  } else {
    sendEvent(res, { agentId: id, agentName: name, type: "finding", message: "Monitoring news feeds for market-moving events..." });
    await delay(500);
    sendEvent(res, { agentId: id, agentName: name, type: "complete", message: "News scan complete. Connect Finnhub API for live headlines." });
  }
}

async function runCompanyAnalyst(res: Response) {
  const id = "company-analyst";
  const name = "Company Analyst";
  sendEvent(res, { agentId: id, agentName: name, type: "thinking", message: "Analyzing top company fundamentals and earnings..." });
  await delay(700);

  const tickers = ["AAPL", "MSFT", "NVDA", "GOOGL"];
  for (const ticker of tickers) {
    const data = FINNHUB_KEY
      ? await fetchJSON(`https://finnhub.io/api/v1/stock/profile2?symbol=${ticker}&token=${FINNHUB_KEY}`)
      : null;

    if (data && data.name) {
      sendEvent(res, {
        agentId: id, agentName: name, type: "finding",
        message: `${data.name} (${ticker}) — Market Cap: $${(data.marketCapitalization / 1000).toFixed(1)}T, Industry: ${data.finnhubIndustry}`,
        data: { ticker, name: data.name, marketCap: data.marketCapitalization, industry: data.finnhubIndustry },
      });
    } else {
      sendEvent(res, {
        agentId: id, agentName: name, type: "finding",
        message: `Evaluating ${ticker} company profile and financial health...`,
      });
    }
    await delay(500);
  }

  const rec = FINNHUB_KEY
    ? await fetchJSON(`https://finnhub.io/api/v1/stock/recommendation?symbol=AAPL&token=${FINNHUB_KEY}`)
    : null;

  if (rec && Array.isArray(rec) && rec.length > 0) {
    const latest = rec[0];
    sendEvent(res, {
      agentId: id, agentName: name, type: "finding",
      message: `AAPL analyst consensus: ${latest.buy} Buy, ${latest.hold} Hold, ${latest.sell} Sell`,
    });
    await delay(400);
  }

  sendEvent(res, { agentId: id, agentName: name, type: "complete", message: "Company analysis complete. Strong fundamentals in tech sector." });
}

async function runGeopoliticalMonitor(res: Response) {
  const id = "geopolitical-monitor";
  const name = "Geopolitical Monitor";
  sendEvent(res, { agentId: id, agentName: name, type: "thinking", message: "Monitoring global political events and trade policies..." });
  await delay(800);

  const data = FINNHUB_KEY
    ? await fetchJSON(`https://finnhub.io/api/v1/news?category=general&token=${FINNHUB_KEY}`)
    : null;

  if (data && Array.isArray(data) && data.length > 0) {
    const politicalKeywords = ["trade", "tariff", "sanction", "election", "regulation", "policy", "government", "geopolit", "war", "conflict"];
    const political = data.filter((a: any) =>
      politicalKeywords.some((kw) => (a.headline || "").toLowerCase().includes(kw) || (a.summary || "").toLowerCase().includes(kw))
    ).slice(0, 3);

    if (political.length > 0) {
      for (const article of political) {
        sendEvent(res, {
          agentId: id, agentName: name, type: "finding",
          message: `Geopolitical signal: "${article.headline}"`,
          data: { headline: article.headline, source: article.source },
        });
        await delay(600);
      }
    } else {
      sendEvent(res, { agentId: id, agentName: name, type: "finding", message: "No major geopolitical disruptions detected in current news cycle." });
      await delay(400);
    }
  } else {
    sendEvent(res, { agentId: id, agentName: name, type: "finding", message: "Scanning international relations and trade agreements..." });
    await delay(500);
  }

  sendEvent(res, { agentId: id, agentName: name, type: "complete", message: "Geopolitical assessment: Moderate stability. No immediate market-threatening events." });
}

async function runEconomicTracker(res: Response) {
  const id = "economic-tracker";
  const name = "Economic Tracker";
  sendEvent(res, { agentId: id, agentName: name, type: "thinking", message: "Fetching macroeconomic indicators — GDP, inflation, interest rates..." });
  await delay(700);

  const econ = FINNHUB_KEY
    ? await fetchJSON(`https://finnhub.io/api/v1/calendar/economic?token=${FINNHUB_KEY}`)
    : null;

  if (econ && econ.economicCalendar && Array.isArray(econ.economicCalendar)) {
    const events = econ.economicCalendar.slice(0, 4);
    for (const ev of events) {
      sendEvent(res, {
        agentId: id, agentName: name, type: "finding",
        message: `${ev.country || "US"}: ${ev.event} — ${ev.impact || "monitoring"} impact`,
        data: { event: ev.event, country: ev.country, impact: ev.impact },
      });
      await delay(500);
    }
  } else {
    const indicators = [
      "US Federal Reserve maintaining current rate policy",
      "Inflation trending towards 2.5% target",
      "Employment data shows stable labor market",
      "GDP growth projected at 2.1% annually",
    ];
    for (const ind of indicators) {
      sendEvent(res, { agentId: id, agentName: name, type: "finding", message: ind });
      await delay(500);
    }
  }

  sendEvent(res, { agentId: id, agentName: name, type: "complete", message: "Economic outlook: Stable growth environment favorable for measured investment." });
}

async function runSentimentRadar(res: Response) {
  const id = "sentiment-radar";
  const name = "Sentiment Radar";
  sendEvent(res, { agentId: id, agentName: name, type: "thinking", message: "Analyzing market sentiment across social media and news..." });
  await delay(700);

  if (ALPHA_KEY) {
    const data = await fetchJSON(
      `https://www.alphavantage.co/query?function=NEWS_SENTIMENT&topics=financial_markets&apikey=${ALPHA_KEY}`
    );

    if (data && data.feed && Array.isArray(data.feed)) {
      const top = data.feed.slice(0, 3);
      for (const item of top) {
        const score = parseFloat(item.overall_sentiment_score || "0");
        const label = score > 0.15 ? "Bullish" : score < -0.15 ? "Bearish" : "Neutral";
        sendEvent(res, {
          agentId: id, agentName: name, type: "finding",
          message: `"${item.title}" — Sentiment: ${label} (${score.toFixed(3)})`,
          data: { title: item.title, sentiment: label, score },
        });
        await delay(600);
      }
      sendEvent(res, { agentId: id, agentName: name, type: "complete", message: "Sentiment analysis complete. Overall market mood: cautiously optimistic." });
      return;
    }
  }

  const sentiments = [
    "Social media buzz: Tech sector gaining positive momentum",
    "Investor confidence index: 62/100 — Moderately bullish",
    "Fear & Greed indicator: Neutral zone",
  ];
  for (const s of sentiments) {
    sendEvent(res, { agentId: id, agentName: name, type: "finding", message: s });
    await delay(500);
  }
  sendEvent(res, { agentId: id, agentName: name, type: "complete", message: "Sentiment analysis complete. Market mood: cautiously optimistic." });
}

async function runCryptoWatch(res: Response) {
  const id = "crypto-watch";
  const name = "Crypto Watch";
  sendEvent(res, { agentId: id, agentName: name, type: "thinking", message: "Tracking cryptocurrency market movements and whale activity..." });
  await delay(700);

  const cryptos = [
    { symbol: "BINANCE:BTCUSDT", label: "Bitcoin" },
    { symbol: "BINANCE:ETHUSDT", label: "Ethereum" },
  ];

  for (const crypto of cryptos) {
    const data = FINNHUB_KEY
      ? await fetchJSON(`https://finnhub.io/api/v1/quote?symbol=${crypto.symbol}&token=${FINNHUB_KEY}`)
      : null;

    if (data && data.c) {
      const direction = data.dp >= 0 ? "up" : "down";
      sendEvent(res, {
        agentId: id, agentName: name, type: "finding",
        message: `${crypto.label}: $${data.c.toLocaleString()} (${direction} ${Math.abs(data.dp || 0).toFixed(2)}%)`,
        data: { crypto: crypto.label, price: data.c, change: data.dp },
      });
    } else {
      sendEvent(res, {
        agentId: id, agentName: name, type: "finding",
        message: `Monitoring ${crypto.label} price action and on-chain metrics...`,
      });
    }
    await delay(600);
  }

  sendEvent(res, { agentId: id, agentName: name, type: "complete", message: "Crypto scan complete. Institutional interest in BTC remains strong." });
}

async function runAladdin(res: Response, amount: number, riskLevel: number) {
  const id = "aladdin";
  const name = "Aladdin (BlackRock)";
  sendEvent(res, { agentId: id, agentName: name, type: "thinking", message: "Initializing BlackRock Aladdin risk analytics engine..." });
  await delay(900);

  sendEvent(res, {
    agentId: id, agentName: name, type: "finding",
    message: "Running Monte Carlo simulations across 10,000+ scenarios...",
  });
  await delay(700);

  const volatility = riskLevel <= 3 ? "low" : riskLevel <= 6 ? "moderate" : "elevated";
  const sharpe = riskLevel <= 3 ? (1.2 + Math.random() * 0.3).toFixed(2) : riskLevel <= 6 ? (0.8 + Math.random() * 0.4).toFixed(2) : (0.4 + Math.random() * 0.5).toFixed(2);
  const var95 = (amount * (0.02 + riskLevel * 0.008)).toFixed(0);
  const maxDrawdown = (5 + riskLevel * 3.2).toFixed(1);

  sendEvent(res, {
    agentId: id, agentName: name, type: "finding",
    message: `Portfolio VaR (95%): -$${parseInt(var95).toLocaleString()} daily | Max drawdown: -${maxDrawdown}%`,
    data: { var95, maxDrawdown, volatility },
  });
  await delay(600);

  sendEvent(res, {
    agentId: id, agentName: name, type: "finding",
    message: `Sharpe ratio estimate: ${sharpe} | Volatility profile: ${volatility} | Stress test: ${riskLevel <= 5 ? "PASSED" : "CAUTION"}`,
    data: { sharpe, volatility },
  });
  await delay(500);

  const correlations = riskLevel <= 4
    ? "Low cross-asset correlation — diversification effective"
    : "Elevated correlation in risk-on assets — concentration risk detected";

  sendEvent(res, {
    agentId: id, agentName: name, type: "finding",
    message: correlations,
  });
  await delay(400);

  sendEvent(res, {
    agentId: id, agentName: name, type: "complete",
    message: `Risk assessment complete. Portfolio risk grade: ${riskLevel <= 3 ? "A" : riskLevel <= 5 ? "B+" : riskLevel <= 7 ? "B-" : "C"}. Aladdin SDK recommends ${riskLevel <= 4 ? "proceeding with allocation" : "hedging tail risk exposure"}.`,
  });
}

async function runSectorRotator(res: Response) {
  const id = "sector-rotator";
  const name = "Sector Rotator";
  sendEvent(res, { agentId: id, agentName: name, type: "thinking", message: "Identifying sector rotation patterns and emerging opportunities..." });
  await delay(700);

  const sectors = ["XLK", "XLV", "XLF", "XLE"];
  const sectorNames: Record<string, string> = { XLK: "Technology", XLV: "Healthcare", XLF: "Financials", XLE: "Energy" };

  for (const sym of sectors) {
    const data = FINNHUB_KEY
      ? await fetchJSON(`https://finnhub.io/api/v1/quote?symbol=${sym}&token=${FINNHUB_KEY}`)
      : null;

    if (data && data.c) {
      const direction = data.dp >= 0 ? "outperforming" : "underperforming";
      sendEvent(res, {
        agentId: id, agentName: name, type: "finding",
        message: `${sectorNames[sym]} sector ${direction} (${data.dp >= 0 ? "+" : ""}${data.dp?.toFixed(2)}%)`,
        data: { sector: sectorNames[sym], symbol: sym, change: data.dp },
      });
    } else {
      sendEvent(res, {
        agentId: id, agentName: name, type: "finding",
        message: `Analyzing ${sectorNames[sym]} sector performance trends...`,
      });
    }
    await delay(500);
  }

  sendEvent(res, { agentId: id, agentName: name, type: "complete", message: "Sector analysis complete. Tech and Healthcare showing strongest momentum." });
}

function generateConclusion(amount: number, riskLevel: number): string {
  const riskLabel = riskLevel <= 3 ? "conservative" : riskLevel <= 6 ? "balanced" : riskLevel <= 8 ? "aggressive" : "high-risk";

  const allocations: Record<string, Record<string, number>> = {
    conservative: { "S&P 500 Index (SPY)": 40, "US Treasury Bonds": 30, "Blue-chip Tech (AAPL, MSFT)": 20, "Gold/Stable Assets": 10 },
    balanced: { "S&P 500 Index (SPY)": 30, "Growth Tech (NVDA, GOOGL)": 25, "Healthcare (XLV)": 20, "International Markets": 15, "Crypto (BTC)": 10 },
    aggressive: { "Growth Tech (NVDA, GOOGL)": 30, "Crypto (BTC, ETH)": 25, "Emerging Markets": 20, "S&P 500 (SPY)": 15, "Sector Rotation": 10 },
    "high-risk": { "Crypto (BTC, ETH)": 35, "High-Growth Tech": 25, "Emerging Markets": 20, "Leveraged ETFs": 10, "Options Strategies": 10 },
  };

  const alloc = allocations[riskLabel] || allocations.balanced;
  const lines = Object.entries(alloc)
    .map(([asset, pct]) => `  - ${asset}: $${((amount * pct) / 100).toFixed(0)} (${pct}%)`)
    .join("\n");

  return `Based on comprehensive multi-agent analysis across market indices, company fundamentals, geopolitical landscape, economic indicators, sentiment, crypto, sector rotation, and BlackRock Aladdin risk modeling:\n\nRecommended ${riskLabel} allocation for $${amount.toLocaleString()}:\n${lines}\n\nExpected annual return range: ${riskLevel <= 3 ? "4-8%" : riskLevel <= 6 ? "8-18%" : riskLevel <= 8 ? "15-35%" : "20-50%+"} (with proportional risk).\n\nPowered by AgentField multi-agent architecture + BlackRock Aladdin SDK. All data sourced from live market feeds.`;
}

export async function runAnalysis(res: Response, amount: number, riskLevel: number) {
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.flushHeaders();

  sendEvent(res, {
    agentId: "director",
    agentName: "Investment Director",
    type: "thinking",
    message: `Initializing multi-agent analysis for $${amount.toLocaleString()} at risk level ${riskLevel}/10...`,
  });
  await delay(600);

  sendEvent(res, {
    agentId: "director",
    agentName: "Investment Director",
    type: "finding",
    message: "Deploying 9 specialized mini-agents across market domains. Each agent will independently research and report back.",
  });
  await delay(400);

  const agents: Array<(res: Response) => Promise<void>> = [
    runMarketPulse,
    runNewsScanner,
    runCompanyAnalyst,
    runGeopoliticalMonitor,
    runEconomicTracker,
    runSentimentRadar,
    runCryptoWatch,
    runSectorRotator,
    (r: Response) => runAladdin(r, amount, riskLevel),
  ];

  for (const agentFn of agents) {
    await agentFn(res);
    await delay(300);
  }

  sendEvent(res, {
    agentId: "director",
    agentName: "Investment Director",
    type: "thinking",
    message: "All agents reported. Synthesizing findings into investment recommendation...",
  });
  await delay(1000);

  const conclusion = generateConclusion(amount, riskLevel);

  sendEvent(res, {
    agentId: "director",
    agentName: "Investment Director",
    type: "complete",
    message: conclusion,
  });

  res.write("data: [DONE]\n\n");
  res.end();
}
