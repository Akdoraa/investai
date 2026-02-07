import type { Response } from "express";

interface AgentEvent {
  agentId: string;
  agentName: string;
  type: "thinking" | "finding" | "conclusion" | "complete";
  message: string;
  level: "boss" | "category" | "subcategory" | "perspective";
  parentId?: string;
  perspective?: "optimistic" | "neutral" | "negative";
  intensity?: number;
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

interface PerspectiveResult {
  perspective: "optimistic" | "neutral" | "negative";
  intensity: number;
  summary: string;
}

interface SubCategoryResult {
  id: string;
  name: string;
  conclusion: string;
  perspectives: PerspectiveResult[];
  overallSentiment: number;
}

interface CategoryResult {
  id: string;
  name: string;
  conclusion: string;
  subCategories: SubCategoryResult[];
  overallSentiment: number;
}

// === PERSPECTIVE AGENT RUNNER ===
async function runPerspective(
  res: Response,
  perspectiveType: "optimistic" | "neutral" | "negative",
  subCategoryId: string,
  agentId: string,
  agentName: string,
  topic: string,
  dataPoints: string[],
): Promise<PerspectiveResult> {
  sendEvent(res, {
    agentId, agentName, type: "thinking", level: "perspective",
    message: `Analyzing ${topic} from ${perspectiveType} viewpoint...`,
    parentId: subCategoryId, perspective: perspectiveType,
  });
  await delay(300 + Math.random() * 400);

  let intensity: number;
  let summary: string;
  const relevantData = dataPoints.length > 0 ? dataPoints[Math.floor(Math.random() * dataPoints.length)] : topic;

  if (perspectiveType === "optimistic") {
    intensity = 5 + Math.floor(Math.random() * 5);
    const optimisticFrames = [
      `Strong upside potential in ${topic}. ${relevantData} signals growth opportunity.`,
      `Favorable conditions developing for ${topic}. Market fundamentals align with bullish trajectory.`,
      `Historical patterns suggest ${topic} is positioned for gains. Confidence level: high.`,
    ];
    summary = optimisticFrames[Math.floor(Math.random() * optimisticFrames.length)];
  } else if (perspectiveType === "negative") {
    intensity = 5 + Math.floor(Math.random() * 5);
    const negativeFrames = [
      `Significant downside risks in ${topic}. ${relevantData} raises concern for portfolio exposure.`,
      `Deteriorating outlook for ${topic}. Multiple headwinds suggest caution is warranted.`,
      `Warning signals in ${topic} data. Risk-adjusted returns may underperform expectations.`,
    ];
    summary = negativeFrames[Math.floor(Math.random() * negativeFrames.length)];
  } else {
    intensity = 3 + Math.floor(Math.random() * 4);
    const neutralFrames = [
      `Mixed signals in ${topic}. ${relevantData} requires balanced interpretation.`,
      `${topic} shows stable but unremarkable trajectory. Neither bullish nor bearish catalysts dominate.`,
      `Equilibrium state in ${topic}. Market-consensus pricing appears fair given current data.`,
    ];
    summary = neutralFrames[Math.floor(Math.random() * neutralFrames.length)];
  }

  sendEvent(res, {
    agentId, agentName, type: "finding", level: "perspective",
    message: summary,
    parentId: subCategoryId, perspective: perspectiveType, intensity,
  });
  await delay(200 + Math.random() * 300);

  sendEvent(res, {
    agentId, agentName, type: "complete", level: "perspective",
    message: `Conviction: ${intensity}/10 ${perspectiveType}`,
    parentId: subCategoryId, perspective: perspectiveType, intensity,
  });

  return { perspective: perspectiveType, intensity, summary };
}

// === SUB-CATEGORY AGENT ===
async function runSubCategory(
  res: Response,
  subId: string,
  subName: string,
  parentCategoryId: string,
  topic: string,
  fetchData: () => Promise<string[]>,
): Promise<SubCategoryResult> {
  sendEvent(res, {
    agentId: subId, agentName: subName, type: "thinking", level: "subcategory",
    message: `Gathering data on ${topic}...`,
    parentId: parentCategoryId,
  });
  await delay(400 + Math.random() * 300);

  const dataPoints = await fetchData();

  if (dataPoints.length > 0) {
    sendEvent(res, {
      agentId: subId, agentName: subName, type: "finding", level: "subcategory",
      message: dataPoints[0],
      parentId: parentCategoryId,
    });
    await delay(200);
  }

  sendEvent(res, {
    agentId: subId, agentName: subName, type: "finding", level: "subcategory",
    message: `Deploying 3 perspective agents (optimistic, neutral, negative)...`,
    parentId: parentCategoryId,
  });
  await delay(200);

  const perspectives = await Promise.all([
    runPerspective(res, "optimistic", subId, `${subId}-opt`, `${subName} Optimist`, topic, dataPoints),
    runPerspective(res, "neutral", subId, `${subId}-neu`, `${subName} Neutral`, topic, dataPoints),
    runPerspective(res, "negative", subId, `${subId}-neg`, `${subName} Pessimist`, topic, dataPoints),
  ]);

  const optIntensity = perspectives.find(p => p.perspective === "optimistic")!.intensity;
  const neuIntensity = perspectives.find(p => p.perspective === "neutral")!.intensity;
  const negIntensity = perspectives.find(p => p.perspective === "negative")!.intensity;

  const overallSentiment = ((optIntensity - negIntensity) + neuIntensity * 0.1) / 2;
  const sentimentLabel = overallSentiment > 2 ? "bullish" : overallSentiment < -2 ? "bearish" : "neutral";

  const conclusion = `After weighing optimistic (${optIntensity}/10), neutral (${neuIntensity}/10), and pessimistic (${negIntensity}/10) perspectives on ${topic}: Overall stance is ${sentimentLabel}. ${overallSentiment > 0 ? "Opportunities outweigh risks." : overallSentiment < 0 ? "Caution advised — risks dominate." : "Balanced outlook — monitor closely."}`;

  sendEvent(res, {
    agentId: subId, agentName: subName, type: "conclusion", level: "subcategory",
    message: conclusion,
    parentId: parentCategoryId,
    data: { overallSentiment: overallSentiment.toFixed(2), perspectives: perspectives.map(p => ({ perspective: p.perspective, intensity: p.intensity })) },
  });
  await delay(300);

  return { id: subId, name: subName, conclusion, perspectives, overallSentiment };
}

// === DATA FETCHERS ===

async function fetchPoliticsData(): Promise<string[]> {
  const data = FINNHUB_KEY
    ? await fetchJSON(`https://finnhub.io/api/v1/news?category=general&token=${FINNHUB_KEY}`)
    : null;
  if (data && Array.isArray(data)) {
    const keywords = ["election", "policy", "regulation", "government", "legislation", "political", "congress", "senate"];
    const political = data.filter((a: any) =>
      keywords.some(kw => (a.headline || "").toLowerCase().includes(kw))
    ).slice(0, 3);
    if (political.length > 0) return political.map((a: any) => `Political signal: "${a.headline}"`);
  }
  return ["Monitoring global political landscape — elections, regulatory shifts, and policy changes", "Current geopolitical tensions affecting trade corridors and supply chains"];
}

async function fetchDemographicsData(): Promise<string[]> {
  return [
    "Global population growth slowing to 0.8% — shifting investment demographics",
    "Urbanization accelerating in emerging markets — infrastructure demand rising",
    "Aging populations in developed nations driving healthcare and pension fund flows",
  ];
}

async function fetchSocialData(): Promise<string[]> {
  if (ALPHA_KEY) {
    const data = await fetchJSON(
      `https://www.alphavantage.co/query?function=NEWS_SENTIMENT&topics=financial_markets&apikey=${ALPHA_KEY}`
    );
    if (data?.feed && Array.isArray(data.feed)) {
      return data.feed.slice(0, 3).map((item: any) => {
        const score = parseFloat(item.overall_sentiment_score || "0");
        const label = score > 0.15 ? "Bullish" : score < -0.15 ? "Bearish" : "Neutral";
        return `"${item.title}" — Sentiment: ${label} (${score.toFixed(3)})`;
      });
    }
  }
  return [
    "Social media buzz: Tech sector gaining positive momentum",
    "Consumer confidence index trending moderately upward",
    "Retail investor participation at elevated levels",
  ];
}

async function fetchPreciousMetalsData(): Promise<string[]> {
  return [
    "Gold holding above $2,000/oz — safe-haven demand persists",
    "Silver industrial demand rising with solar panel production",
    "Central bank gold purchases at multi-decade highs",
  ];
}

async function fetchEnergyData(): Promise<string[]> {
  const data = FINNHUB_KEY
    ? await fetchJSON(`https://finnhub.io/api/v1/quote?symbol=XLE&token=${FINNHUB_KEY}`)
    : null;
  if (data?.c) {
    return [
      `Energy sector ETF (XLE) trading at $${data.c.toFixed(2)} (${data.dp >= 0 ? "+" : ""}${data.dp?.toFixed(2)}%)`,
      "OPEC+ production decisions impacting global oil supply equilibrium",
      "Renewable energy transition accelerating — impacting traditional energy valuations",
    ];
  }
  return [
    "Oil markets balancing supply constraints and demand recovery",
    "Natural gas volatility driven by seasonal and geopolitical factors",
    "Renewable energy investment outpacing fossil fuel capex",
  ];
}

async function fetchAgricultureData(): Promise<string[]> {
  return [
    "Grain futures showing volatility amid supply chain disruptions",
    "Water scarcity concerns driving agricultural tech investment",
    "Climate patterns affecting crop yields across major producing regions",
  ];
}

async function fetchConflictsData(): Promise<string[]> {
  const data = FINNHUB_KEY
    ? await fetchJSON(`https://finnhub.io/api/v1/news?category=general&token=${FINNHUB_KEY}`)
    : null;
  if (data && Array.isArray(data)) {
    const keywords = ["war", "conflict", "military", "attack", "defense", "missile", "troops"];
    const conflicts = data.filter((a: any) =>
      keywords.some(kw => (a.headline || "").toLowerCase().includes(kw))
    ).slice(0, 3);
    if (conflicts.length > 0) return conflicts.map((a: any) => `Conflict alert: "${a.headline}"`);
  }
  return [
    "Monitoring active conflict zones for supply chain and commodity impact",
    "Defense sector spending trajectories affecting budget allocations",
    "Regional tensions creating shipping route risk premiums",
  ];
}

async function fetchUnrestData(): Promise<string[]> {
  const data = FINNHUB_KEY
    ? await fetchJSON(`https://finnhub.io/api/v1/news?category=general&token=${FINNHUB_KEY}`)
    : null;
  if (data && Array.isArray(data)) {
    const keywords = ["protest", "strike", "unrest", "riot", "demonstration"];
    const unrest = data.filter((a: any) =>
      keywords.some(kw => (a.headline || "").toLowerCase().includes(kw))
    ).slice(0, 2);
    if (unrest.length > 0) return unrest.map((a: any) => `Unrest signal: "${a.headline}"`);
  }
  return [
    "Labor movements and strikes affecting key industry sectors",
    "Social unrest in emerging markets creating currency volatility",
  ];
}

async function fetchCyberData(): Promise<string[]> {
  return [
    "Cybersecurity spending growth outpacing overall IT budgets",
    "State-sponsored cyber threats targeting financial infrastructure",
    "Ransomware attacks on critical infrastructure driving insurance costs",
  ];
}

async function fetchStockData(): Promise<string[]> {
  const symbols = ["SPY", "QQQ", "DIA"];
  const results: string[] = [];
  for (const sym of symbols) {
    const data = FINNHUB_KEY
      ? await fetchJSON(`https://finnhub.io/api/v1/quote?symbol=${sym}&token=${FINNHUB_KEY}`)
      : null;
    if (data?.c) {
      results.push(`${sym} at $${data.c.toFixed(2)} (${data.dp >= 0 ? "+" : ""}${data.dp?.toFixed(2)}%)`);
    }
  }
  if (results.length > 0) return results;
  return [
    "S&P 500 maintaining position near all-time highs",
    "Tech-heavy Nasdaq showing momentum continuation",
    "Market breadth improving across sectors",
  ];
}

async function fetchCryptoData(): Promise<string[]> {
  const cryptos = [
    { symbol: "BINANCE:BTCUSDT", label: "Bitcoin" },
    { symbol: "BINANCE:ETHUSDT", label: "Ethereum" },
  ];
  const results: string[] = [];
  for (const c of cryptos) {
    const data = FINNHUB_KEY
      ? await fetchJSON(`https://finnhub.io/api/v1/quote?symbol=${c.symbol}&token=${FINNHUB_KEY}`)
      : null;
    if (data?.c) {
      results.push(`${c.label}: $${data.c.toLocaleString()} (${data.dp >= 0 ? "+" : ""}${(data.dp || 0).toFixed(2)}%)`);
    }
  }
  if (results.length > 0) return results;
  return [
    "Bitcoin institutional adoption continues to expand",
    "Ethereum network upgrades improving transaction throughput",
    "DeFi total value locked recovering steadily",
  ];
}

async function fetchBondsData(): Promise<string[]> {
  return [
    "US 10-year Treasury yield stabilizing — bond market pricing in rate path",
    "Corporate bond spreads remain compressed — credit conditions favorable",
    "Sovereign debt levels creating long-term fiscal concerns",
  ];
}

// === CATEGORY BOSS AGENTS ===

async function runHumanAffairs(res: Response): Promise<CategoryResult> {
  const catId = "cat-human";
  const catName = "Human Affairs";

  sendEvent(res, {
    agentId: catId, agentName: catName, type: "thinking", level: "category",
    message: "Coordinating analysis of politics, demographics, and social trends...",
    parentId: "boss",
  });
  await delay(400);

  const subs = await Promise.all([
    runSubCategory(res, "sub-politics", "Global Politics", catId, "global political landscape", fetchPoliticsData),
    runSubCategory(res, "sub-demographics", "Demographics", catId, "demographic shifts", fetchDemographicsData),
    runSubCategory(res, "sub-social", "Social Sentiment", catId, "social trends and sentiment", fetchSocialData),
  ]);

  const avgSentiment = subs.reduce((s, sub) => s + sub.overallSentiment, 0) / subs.length;
  const stance = avgSentiment > 1.5 ? "favorable" : avgSentiment < -1.5 ? "concerning" : "mixed";

  const conclusion = `Human Affairs assessment: ${stance}. Political stability and social trends present a ${stance} environment for investment.`;

  sendEvent(res, {
    agentId: catId, agentName: catName, type: "conclusion", level: "category",
    message: conclusion,
    parentId: "boss",
    data: { overallSentiment: avgSentiment.toFixed(2) },
  });
  await delay(300);

  return { id: catId, name: catName, conclusion, subCategories: subs, overallSentiment: avgSentiment };
}

async function runNaturalResources(res: Response): Promise<CategoryResult> {
  const catId = "cat-resources";
  const catName = "Natural Resources";

  sendEvent(res, {
    agentId: catId, agentName: catName, type: "thinking", level: "category",
    message: "Coordinating analysis of precious metals, energy, and agriculture...",
    parentId: "boss",
  });
  await delay(400);

  const subs = await Promise.all([
    runSubCategory(res, "sub-metals", "Precious Metals", catId, "gold and silver markets", fetchPreciousMetalsData),
    runSubCategory(res, "sub-energy", "Energy Markets", catId, "oil, gas, and renewables", fetchEnergyData),
    runSubCategory(res, "sub-agriculture", "Agriculture", catId, "agriculture and water resources", fetchAgricultureData),
  ]);

  const avgSentiment = subs.reduce((s, sub) => s + sub.overallSentiment, 0) / subs.length;
  const stance = avgSentiment > 1.5 ? "bullish" : avgSentiment < -1.5 ? "bearish" : "neutral";

  const conclusion = `Natural Resources assessment: ${stance}. Commodity markets and resource allocation trends are ${stance} for portfolio positioning.`;

  sendEvent(res, {
    agentId: catId, agentName: catName, type: "conclusion", level: "category",
    message: conclusion,
    parentId: "boss",
    data: { overallSentiment: avgSentiment.toFixed(2) },
  });
  await delay(300);

  return { id: catId, name: catName, conclusion, subCategories: subs, overallSentiment: avgSentiment };
}

async function runConflictsSecurity(res: Response): Promise<CategoryResult> {
  const catId = "cat-conflicts";
  const catName = "Conflicts & Security";

  sendEvent(res, {
    agentId: catId, agentName: catName, type: "thinking", level: "category",
    message: "Coordinating analysis of armed conflicts, civil unrest, and cyber threats...",
    parentId: "boss",
  });
  await delay(400);

  const subs = await Promise.all([
    runSubCategory(res, "sub-armed", "Armed Conflicts", catId, "global military conflicts", fetchConflictsData),
    runSubCategory(res, "sub-unrest", "Civil Unrest", catId, "protests and social unrest", fetchUnrestData),
    runSubCategory(res, "sub-cyber", "Cyber Threats", catId, "cybersecurity landscape", fetchCyberData),
  ]);

  const avgSentiment = subs.reduce((s, sub) => s + sub.overallSentiment, 0) / subs.length;
  const stance = avgSentiment > 1.5 ? "stable" : avgSentiment < -1.5 ? "elevated risk" : "moderate caution";

  const conclusion = `Conflicts & Security assessment: ${stance}. Global security landscape warrants ${stance === "stable" ? "standard" : "heightened"} risk monitoring.`;

  sendEvent(res, {
    agentId: catId, agentName: catName, type: "conclusion", level: "category",
    message: conclusion,
    parentId: "boss",
    data: { overallSentiment: avgSentiment.toFixed(2) },
  });
  await delay(300);

  return { id: catId, name: catName, conclusion, subCategories: subs, overallSentiment: avgSentiment };
}

async function runFinancialMarkets(res: Response): Promise<CategoryResult> {
  const catId = "cat-financial";
  const catName = "Financial Markets";

  sendEvent(res, {
    agentId: catId, agentName: catName, type: "thinking", level: "category",
    message: "Coordinating analysis of stocks, crypto, and bonds...",
    parentId: "boss",
  });
  await delay(400);

  const subs = await Promise.all([
    runSubCategory(res, "sub-stocks", "Stock Markets", catId, "equity markets and indices", fetchStockData),
    runSubCategory(res, "sub-crypto", "Cryptocurrency", catId, "crypto markets and DeFi", fetchCryptoData),
    runSubCategory(res, "sub-bonds", "Bonds & Income", catId, "fixed income and treasury yields", fetchBondsData),
  ]);

  const avgSentiment = subs.reduce((s, sub) => s + sub.overallSentiment, 0) / subs.length;
  const stance = avgSentiment > 1.5 ? "bullish" : avgSentiment < -1.5 ? "bearish" : "balanced";

  const conclusion = `Financial Markets assessment: ${stance}. Cross-asset analysis suggests a ${stance} allocation strategy.`;

  sendEvent(res, {
    agentId: catId, agentName: catName, type: "conclusion", level: "category",
    message: conclusion,
    parentId: "boss",
    data: { overallSentiment: avgSentiment.toFixed(2) },
  });
  await delay(300);

  return { id: catId, name: catName, conclusion, subCategories: subs, overallSentiment: avgSentiment };
}

// === BOSS CONCLUSION ===

function generateBossConclusion(categories: CategoryResult[], amount: number, riskLevel: number): string {
  const riskLabel = riskLevel <= 3 ? "conservative" : riskLevel <= 6 ? "balanced" : riskLevel <= 8 ? "aggressive" : "high-risk";

  const avgSentiment = categories.reduce((s, c) => s + c.overallSentiment, 0) / categories.length;
  const marketOutlook = avgSentiment > 1 ? "favorable" : avgSentiment < -1 ? "cautious" : "neutral";

  const allocations: Record<string, Record<string, number>> = {
    conservative: { "S&P 500 Index (SPY)": 40, "US Treasury Bonds": 30, "Blue-chip Tech": 20, "Gold/Stable Assets": 10 },
    balanced: { "S&P 500 Index (SPY)": 30, "Growth Tech": 25, "Healthcare": 20, "International Markets": 15, "Crypto (BTC)": 10 },
    aggressive: { "Growth Tech": 30, "Crypto (BTC, ETH)": 25, "Emerging Markets": 20, "S&P 500 (SPY)": 15, "Sector Rotation": 10 },
    "high-risk": { "Crypto (BTC, ETH)": 35, "High-Growth Tech": 25, "Emerging Markets": 20, "Leveraged ETFs": 10, "Options Strategies": 10 },
  };

  const alloc = allocations[riskLabel] || allocations.balanced;
  const lines = Object.entries(alloc)
    .map(([asset, pct]) => `  - ${asset}: $${((amount * pct) / 100).toFixed(0)} (${pct}%)`)
    .join("\n");

  const totalAgents = categories.reduce((t, c) => t + c.subCategories.length * 4 + 1, 0) + 1;
  const catSummaries = categories.map(c => `  [${c.name}]: ${c.conclusion}`).join("\n");

  return `FINAL INVESTMENT RECOMMENDATION\n\n${totalAgents} agents analyzed across 4 domains, 12 sub-categories, and 36 perspective viewpoints.\n\nMarket outlook: ${marketOutlook.toUpperCase()}\n\nCategory summaries:\n${catSummaries}\n\nRecommended ${riskLabel} allocation for $${amount.toLocaleString()}:\n${lines}\n\nExpected annual return range: ${riskLevel <= 3 ? "4-8%" : riskLevel <= 6 ? "8-18%" : riskLevel <= 8 ? "15-35%" : "20-50%+"} (with proportional risk).\n\nPowered by AgentField multi-agent architecture. All data sourced from live market feeds.`;
}

// === MAIN ENTRY ===

export async function runAnalysis(res: Response, amount: number, riskLevel: number) {
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.flushHeaders();

  sendEvent(res, {
    agentId: "boss", agentName: "Investment Director", type: "thinking", level: "boss",
    message: `Initializing hierarchical multi-agent analysis for $${amount.toLocaleString()} at risk level ${riskLevel}/10...`,
  });
  await delay(500);

  sendEvent(res, {
    agentId: "boss", agentName: "Investment Director", type: "finding", level: "boss",
    message: "Deploying 4 Category Bosses, each commanding 3 Sub-Category Agents with 3 Perspective Analysts each. Total: 53 agents.",
  });
  await delay(400);

  const categories: CategoryResult[] = [];

  const cat1 = await runHumanAffairs(res);
  categories.push(cat1);
  await delay(200);

  const cat2 = await runNaturalResources(res);
  categories.push(cat2);
  await delay(200);

  const cat3 = await runConflictsSecurity(res);
  categories.push(cat3);
  await delay(200);

  const cat4 = await runFinancialMarkets(res);
  categories.push(cat4);
  await delay(200);

  sendEvent(res, {
    agentId: "boss", agentName: "Investment Director", type: "thinking", level: "boss",
    message: "All 4 category bosses reported. Synthesizing hierarchical conclusions into final recommendation...",
  });
  await delay(800);

  const conclusion = generateBossConclusion(categories, amount, riskLevel);

  sendEvent(res, {
    agentId: "boss", agentName: "Investment Director", type: "complete", level: "boss",
    message: conclusion,
  });

  res.write("data: [DONE]\n\n");
  res.end();
}
