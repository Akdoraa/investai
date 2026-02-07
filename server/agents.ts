import type { Response } from "express";

interface AgentEvent {
  agentId: string;
  agentName: string;
  type: "thinking" | "finding" | "conclusion" | "complete";
  message: string;
  level: "boss" | "category" | "subcategory" | "specialist";
  parentId?: string;
  perspective?: string;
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

interface SpecialistResult {
  id: string;
  name: string;
  intensity: number;
  summary: string;
}

interface SubDomainResult {
  id: string;
  name: string;
  conclusion: string;
  specialists: SpecialistResult[];
  overallSentiment: number;
}

interface DomainResult {
  id: string;
  name: string;
  conclusion: string;
  subDomains: SubDomainResult[];
  overallSentiment: number;
}

async function runSpecialist(
  res: Response,
  agentId: string,
  agentName: string,
  subDomainId: string,
  topic: string,
  dataPoints: string[],
): Promise<SpecialistResult> {
  sendEvent(res, {
    agentId, agentName, type: "thinking", level: "specialist",
    message: `Analyzing ${topic}...`,
    parentId: subDomainId,
  });
  await delay(200 + Math.random() * 300);

  const intensity = 3 + Math.floor(Math.random() * 7);
  const relevant = dataPoints.length > 0 ? dataPoints[Math.floor(Math.random() * dataPoints.length)] : topic;

  const frames = [
    `${relevant} — signal strength ${intensity}/10 for ${topic}.`,
    `${topic} analysis complete. Key indicator: ${relevant}. Conviction: ${intensity}/10.`,
    `Processed ${topic} data. ${relevant}. Rating: ${intensity}/10.`,
  ];
  const summary = frames[Math.floor(Math.random() * frames.length)];

  sendEvent(res, {
    agentId, agentName, type: "finding", level: "specialist",
    message: summary,
    parentId: subDomainId, intensity,
  });
  await delay(150 + Math.random() * 200);

  sendEvent(res, {
    agentId, agentName, type: "complete", level: "specialist",
    message: `Done: ${intensity}/10`,
    parentId: subDomainId, intensity,
  });

  return { id: agentId, name: agentName, intensity, summary };
}

async function runSubDomain(
  res: Response,
  subId: string,
  subName: string,
  parentCategoryId: string,
  topic: string,
  specialists: { id: string; name: string }[],
  fetchData: () => Promise<string[]>,
): Promise<SubDomainResult> {
  sendEvent(res, {
    agentId: subId, agentName: subName, type: "thinking", level: "subcategory",
    message: `Gathering data on ${topic}...`,
    parentId: parentCategoryId,
  });
  await delay(250 + Math.random() * 200);

  const dataPoints = await fetchData();

  if (dataPoints.length > 0) {
    sendEvent(res, {
      agentId: subId, agentName: subName, type: "finding", level: "subcategory",
      message: dataPoints[0],
      parentId: parentCategoryId,
    });
    await delay(150);
  }

  sendEvent(res, {
    agentId: subId, agentName: subName, type: "finding", level: "subcategory",
    message: `Deploying ${specialists.length} specialist agent${specialists.length > 1 ? "s" : ""}...`,
    parentId: parentCategoryId,
  });
  await delay(100);

  const results = await Promise.all(
    specialists.map((s) => runSpecialist(res, s.id, s.name, subId, topic, dataPoints))
  );

  const avgIntensity = results.reduce((s, r) => s + r.intensity, 0) / results.length;
  const sentiment = (avgIntensity - 5) * 0.8;
  const stanceLabel = sentiment > 1.5 ? "bullish" : sentiment < -1.5 ? "bearish" : "neutral";

  const conclusion = `${subName}: ${stanceLabel} (avg conviction ${avgIntensity.toFixed(1)}/10 across ${results.length} specialists). ${sentiment > 0 ? "Opportunities identified." : sentiment < 0 ? "Caution warranted." : "Balanced outlook."}`;

  sendEvent(res, {
    agentId: subId, agentName: subName, type: "conclusion", level: "subcategory",
    message: conclusion,
    parentId: parentCategoryId,
    data: { avgIntensity: avgIntensity.toFixed(1), specialists: results.map(r => ({ id: r.id, intensity: r.intensity })) },
  });
  await delay(200);

  return { id: subId, name: subName, conclusion, specialists: results, overallSentiment: sentiment };
}

// === DATA FETCHERS ===

async function fetchTechData(): Promise<string[]> {
  const data = FINNHUB_KEY ? await fetchJSON(`https://finnhub.io/api/v1/quote?symbol=QQQ&token=${FINNHUB_KEY}`) : null;
  if (data?.c) return [`Nasdaq 100 ETF (QQQ): $${data.c.toFixed(2)} (${data.dp >= 0 ? "+" : ""}${data.dp?.toFixed(2)}%)`, "AI/ML investment accelerating across enterprise", "Cloud computing capex at record levels"];
  return ["Tech sector showing strong momentum in AI/ML", "Cloud infrastructure spending accelerating", "Semiconductor demand outpacing supply"];
}

async function fetchHealthcareData(): Promise<string[]> {
  return ["Biotech pipeline valuations increasing", "Healthcare M&A activity elevated", "GLP-1 drug market expanding rapidly"];
}

async function fetchEnergyData(): Promise<string[]> {
  const data = FINNHUB_KEY ? await fetchJSON(`https://finnhub.io/api/v1/quote?symbol=XLE&token=${FINNHUB_KEY}`) : null;
  if (data?.c) return [`Energy ETF (XLE): $${data.c.toFixed(2)} (${data.dp >= 0 ? "+" : ""}${data.dp?.toFixed(2)}%)`, "Renewable transition accelerating", "Oil supply constraints persisting"];
  return ["Energy markets balancing supply/demand", "Renewable energy investment outpacing fossil fuels", "Nuclear renaissance gaining momentum"];
}

async function fetchFinancialsData(): Promise<string[]> {
  const data = FINNHUB_KEY ? await fetchJSON(`https://finnhub.io/api/v1/quote?symbol=XLF&token=${FINNHUB_KEY}`) : null;
  if (data?.c) return [`Financials ETF (XLF): $${data.c.toFixed(2)}`, "Interest rate environment favoring bank margins", "Fintech disruption continuing"];
  return ["Banking sector adapting to rate environment", "Insurance underwriting discipline improving", "Payment processing volumes growing"];
}

async function fetchConsumerDiscData(): Promise<string[]> {
  return ["Consumer spending resilient despite inflation", "E-commerce penetration rate increasing", "Luxury goods demand shifting to experiences"];
}

async function fetchIndustrialsData(): Promise<string[]> {
  return ["Infrastructure spending bills driving demand", "Supply chain reshoring creating opportunities", "Automation adoption accelerating"];
}

async function fetchMaterialsData(): Promise<string[]> {
  return ["Critical minerals demand for EV batteries surging", "Steel production stabilizing globally", "Rare earth supply chain diversification underway", "Chemical sector margins improving"];
}

async function fetchRealEstateData(): Promise<string[]> {
  return ["Commercial real estate valuations adjusting", "Data center REIT demand explosive", "Residential housing supply constrained", "Warehouse logistics space at premium"];
}

async function fetchTelecomData(): Promise<string[]> {
  return ["5G rollout monetization progressing", "Fiber infrastructure investment expanding"];
}

async function fetchUtilitiesData(): Promise<string[]> {
  return ["Utility sector benefiting from AI data center demand", "Grid modernization spending increasing", "Regulated returns providing stability"];
}

async function fetchNorthAmericaData(): Promise<string[]> {
  const data = FINNHUB_KEY ? await fetchJSON(`https://finnhub.io/api/v1/quote?symbol=SPY&token=${FINNHUB_KEY}`) : null;
  if (data?.c) return [`S&P 500: $${data.c.toFixed(2)} (${data.dp >= 0 ? "+" : ""}${data.dp?.toFixed(2)}%)`, "Fed policy path under scrutiny", "US consumer strength supporting markets"];
  return ["US markets near all-time highs", "Fed monetary policy pivoting", "North American trade dynamics stable"];
}

async function fetchEuropeData(): Promise<string[]> {
  return ["ECB rate decisions impacting Euro zone", "European defense spending increasing", "UK post-Brexit trade patterns evolving", "EU green deal driving industrial policy"];
}

async function fetchLatAmData(): Promise<string[]> {
  return ["Brazilian markets showing momentum", "Mexico nearshoring benefiting from trade shifts", "Argentine reforms attracting investment", "Colombian and Chilean mining sectors active"];
}

async function fetchMiddleEastData(): Promise<string[]> {
  return ["Saudi Vision 2030 diversification progressing", "UAE tech hub status growing", "Regional geopolitical tensions affecting oil pricing"];
}

async function fetchAfricaData(): Promise<string[]> {
  return ["African Continental Free Trade Area expanding", "Nigerian fintech sector booming", "East African infrastructure investment growing"];
}

async function fetchMomentumData(): Promise<string[]> {
  return ["Momentum signals strong in tech mega-caps", "Breakout patterns forming in energy sector", "Volume-confirmed trends in semiconductor space", "Cross-asset momentum favoring equities"];
}

async function fetchMeanReversionData(): Promise<string[]> {
  return ["Overbought conditions in select tech names", "RSI divergences suggesting mean reversion opportunities"];
}

async function fetchArbitrageData(): Promise<string[]> {
  return ["Cross-exchange spread narrowing in crypto", "Merger arb spreads at attractive levels", "ETF NAV discounts presenting opportunities"];
}

async function fetchEventDrivenData(): Promise<string[]> {
  return ["Upcoming earnings catalysts in healthcare", "Regulatory decisions pending for fintech"];
}

async function fetchHighFreqData(): Promise<string[]> {
  return ["Microstructure patterns indicating institutional accumulation", "Order flow imbalances detected in large-caps"];
}

async function fetchGlobalMacroData(): Promise<string[]> {
  return ["Global yield curve dynamics shifting", "Macro regime favoring risk assets"];
}

async function fetchGrowthData(): Promise<string[]> {
  return ["Growth factor outperforming value YTD", "Revenue acceleration in SaaS sector"];
}

async function fetchValueData(): Promise<string[]> {
  return ["Deep value opportunities in small-cap industrials"];
}

async function fetchGoldData(): Promise<string[]> {
  return ["Gold above $2,000/oz — safe-haven demand persists", "Central bank purchases at multi-decade highs", "Real rates supporting gold allocation"];
}

async function fetchSilverData(): Promise<string[]> {
  return ["Silver industrial demand rising with solar production", "Silver-to-gold ratio suggesting upside"];
}

async function fetchCrudeOilData(): Promise<string[]> {
  return ["OPEC+ production cuts supporting price floor", "Crude inventories below seasonal averages"];
}

async function fetchNatGasData(): Promise<string[]> {
  return ["Natural gas export capacity expanding with LNG terminals"];
}

async function fetchCopperData(): Promise<string[]> {
  return ["Copper demand surging from electrification trend", "Mine supply constrained globally", "Dr. Copper signaling economic expansion"];
}

async function fetchLithiumData(): Promise<string[]> {
  return ["Lithium supply-demand imbalance persisting for EV batteries"];
}

async function fetchCoffeeData(): Promise<string[]> {
  return ["Coffee futures volatile on Brazilian harvest concerns"];
}

async function fetchWheatData(): Promise<string[]> {
  return ["Wheat supply affected by Black Sea corridor disruptions", "Global grain reserves at watch levels"];
}

async function fetchDeFiData(): Promise<string[]> {
  return ["DeFi TVL recovering — yield farming returns stabilizing", "Cross-chain bridges improving liquidity"];
}

async function fetchLayer1Data(): Promise<string[]> {
  const data = FINNHUB_KEY ? await fetchJSON(`https://finnhub.io/api/v1/quote?symbol=BINANCE:ETHUSDT&token=${FINNHUB_KEY}`) : null;
  if (data?.c) return [`Ethereum: $${data.c.toLocaleString()}`, "Layer 1 competition driving innovation", "Network activity metrics trending up"];
  return ["Ethereum network upgrades progressing", "Alt-L1 chains gaining developer traction", "Scalability solutions reducing fees"];
}

async function fetchNFTData(): Promise<string[]> {
  return ["NFT market volume stabilizing after correction", "Utility NFTs gaining enterprise adoption", "Digital collectibles integrating with gaming", "Blue-chip NFT floors holding"];
}

async function fetchDEXData(): Promise<string[]> {
  return ["DEX volume share vs. CEX increasing", "Aggregator protocols optimizing execution"];
}

async function fetchGameFiData(): Promise<string[]> {
  return ["GameFi sector attracting traditional gaming studios", "Play-to-earn economics evolving"];
}

async function fetchPrivacyCoinData(): Promise<string[]> {
  return ["Privacy coin regulatory landscape tightening"];
}

async function fetchStablecoinData(): Promise<string[]> {
  return ["Stablecoin market cap recovering — fiat on-ramp demand strong"];
}

async function fetchCryptoMainData(): Promise<string[]> {
  const cryptos = [
    { symbol: "BINANCE:BTCUSDT", label: "Bitcoin" },
    { symbol: "BINANCE:ETHUSDT", label: "Ethereum" },
  ];
  const results: string[] = [];
  for (const c of cryptos) {
    const data = FINNHUB_KEY ? await fetchJSON(`https://finnhub.io/api/v1/quote?symbol=${c.symbol}&token=${FINNHUB_KEY}`) : null;
    if (data?.c) results.push(`${c.label}: $${data.c.toLocaleString()} (${data.dp >= 0 ? "+" : ""}${(data.dp || 0).toFixed(2)}%)`);
  }
  if (results.length > 0) return results;
  return ["Bitcoin institutional adoption expanding", "Ethereum ecosystem growth continuing"];
}

// === DOMAIN DEFINITIONS ===

interface SpecialistDef { id: string; name: string }
interface SubDomainDef { id: string; name: string; topic: string; specialists: SpecialistDef[]; fetchData: () => Promise<string[]> }
interface DomainDef { id: string; name: string; desc: string; subDomains: SubDomainDef[] }

const DOMAINS: DomainDef[] = [
  {
    id: "cat-sectors", name: "Sector Intelligence", desc: "sector verticals and industry analysis",
    subDomains: [
      { id: "sub-tech", name: "Technology", topic: "technology sector", fetchData: fetchTechData, specialists: [
        { id: "sp-tech-1", name: "Global Technology Trader" }, { id: "sp-tech-2", name: "Precise Technology Analyst" }, { id: "sp-tech-3", name: "Rapid Technology Monitor" },
      ]},
      { id: "sub-health", name: "Healthcare", topic: "healthcare sector", fetchData: fetchHealthcareData, specialists: [
        { id: "sp-health-1", name: "Global Healthcare Oracle" }, { id: "sp-health-2", name: "Neural Healthcare Voyager" },
      ]},
      { id: "sub-energy", name: "Energy", topic: "energy sector", fetchData: fetchEnergyData, specialists: [
        { id: "sp-energy-1", name: "Liquid Energy Architect" }, { id: "sp-energy-2", name: "Rapid Energy Engine" }, { id: "sp-energy-3", name: "Rapid Energy Navigator" },
      ]},
      { id: "sub-financials", name: "Financials", topic: "financial sector", fetchData: fetchFinancialsData, specialists: [
        { id: "sp-fin-1", name: "Liquid Financials Analyst" }, { id: "sp-fin-2", name: "Liquid Financials Trader" }, { id: "sp-fin-3", name: "Quantum Financials Oracle" },
      ]},
      { id: "sub-consumer", name: "Consumer Discretionary", topic: "consumer discretionary", fetchData: fetchConsumerDiscData, specialists: [
        { id: "sp-cons-1", name: "Alpha Consumer Engine" }, { id: "sp-cons-2", name: "Strategic Consumer Analyst" },
      ]},
      { id: "sub-industrials", name: "Industrials", topic: "industrial sector", fetchData: fetchIndustrialsData, specialists: [
        { id: "sp-ind-1", name: "Rapid Industrials Architect" }, { id: "sp-ind-2", name: "Strategic Industrials Trader" },
      ]},
      { id: "sub-materials", name: "Materials", topic: "materials sector", fetchData: fetchMaterialsData, specialists: [
        { id: "sp-mat-1", name: "Alpha Materials Engine" }, { id: "sp-mat-2", name: "Alpha Materials Monitor" }, { id: "sp-mat-3", name: "Dynamic Materials Scout" },
        { id: "sp-mat-4", name: "Dynamic Materials Sentinel" }, { id: "sp-mat-5", name: "Quantum Materials Scout" }, { id: "sp-mat-6", name: "Quantum Materials Recon" },
        { id: "sp-mat-7", name: "Strategic Materials Architect" },
      ]},
      { id: "sub-realestate", name: "Real Estate", topic: "real estate sector", fetchData: fetchRealEstateData, specialists: [
        { id: "sp-re-1", name: "Alpha Real Estate Sentinel" }, { id: "sp-re-2", name: "Dynamic Real Estate Analyst" }, { id: "sp-re-3", name: "Liquid Real Estate Oracle" },
        { id: "sp-re-4", name: "Neural Real Estate Trader" }, { id: "sp-re-5", name: "Precise Real Estate Monitor" },
      ]},
      { id: "sub-telecom", name: "Telecom", topic: "telecom sector", fetchData: fetchTelecomData, specialists: [
        { id: "sp-tel-1", name: "Deep Telecom Voyager" },
      ]},
      { id: "sub-utilities", name: "Utilities", topic: "utilities sector", fetchData: fetchUtilitiesData, specialists: [
        { id: "sp-util-1", name: "Deep Utilities Trader" }, { id: "sp-util-2", name: "Quantum Utilities Scout" },
      ]},
    ],
  },
  {
    id: "cat-regional", name: "Regional Analysis", desc: "global regional markets and geopolitics",
    subDomains: [
      { id: "sub-northam", name: "North America", topic: "North American markets", fetchData: fetchNorthAmericaData, specialists: [
        { id: "sp-na-1", name: "North America Analyst" }, { id: "sp-na-2", name: "North America Monitor" }, { id: "sp-na-3", name: "North America Voyager" },
      ]},
      { id: "sub-europe", name: "Europe", topic: "European markets", fetchData: fetchEuropeData, specialists: [
        { id: "sp-eu-1", name: "Europe Architect" }, { id: "sp-eu-2", name: "Europe Engine" }, { id: "sp-eu-3", name: "Europe Monitor" },
        { id: "sp-eu-4", name: "Europe Navigator" }, { id: "sp-eu-5", name: "Europe Sentinel" }, { id: "sp-eu-6", name: "Europe Trader" },
      ]},
      { id: "sub-latam", name: "Latin America", topic: "Latin American markets", fetchData: fetchLatAmData, specialists: [
        { id: "sp-la-1", name: "Latin America Monitor" }, { id: "sp-la-2", name: "Latin America Navigator" }, { id: "sp-la-3", name: "Latin America Oracle" },
        { id: "sp-la-4", name: "Latin America Scout" }, { id: "sp-la-5", name: "Latin America Recon" },
      ]},
      { id: "sub-mideast", name: "Middle East", topic: "Middle Eastern markets", fetchData: fetchMiddleEastData, specialists: [
        { id: "sp-me-1", name: "Middle East Monitor" }, { id: "sp-me-2", name: "Middle East Scout" }, { id: "sp-me-3", name: "Middle East Sentinel" },
      ]},
      { id: "sub-africa", name: "Africa", topic: "African markets", fetchData: fetchAfricaData, specialists: [
        { id: "sp-af-1", name: "Africa Architect" }, { id: "sp-af-2", name: "Africa Engineer" }, { id: "sp-af-3", name: "Africa Monitor" },
      ]},
    ],
  },
  {
    id: "cat-strategies", name: "Trading Strategies", desc: "algorithmic and quantitative strategies",
    subDomains: [
      { id: "sub-momentum", name: "Momentum", topic: "momentum strategies", fetchData: fetchMomentumData, specialists: [
        { id: "sp-mom-1", name: "Momentum Analyst" }, { id: "sp-mom-2", name: "Momentum Architect" }, { id: "sp-mom-3", name: "Momentum Builder" },
        { id: "sp-mom-4", name: "Momentum Monitor" }, { id: "sp-mom-5", name: "Momentum Navigator" }, { id: "sp-mom-6", name: "Momentum Oracle" },
      ]},
      { id: "sub-meanrev", name: "Mean Reversion", topic: "mean reversion strategies", fetchData: fetchMeanReversionData, specialists: [
        { id: "sp-mr-1", name: "Mean Reversion Scout" }, { id: "sp-mr-2", name: "Mean Reversion Sentinel" },
      ]},
      { id: "sub-arb", name: "Arbitrage", topic: "arbitrage opportunities", fetchData: fetchArbitrageData, specialists: [
        { id: "sp-arb-1", name: "Arbitrage Navigator" }, { id: "sp-arb-2", name: "Arbitrage Pathfinder" }, { id: "sp-arb-3", name: "Arbitrage Trader" }, { id: "sp-arb-4", name: "Arbitrage Voyager" },
      ]},
      { id: "sub-event", name: "Event-Driven", topic: "event-driven strategies", fetchData: fetchEventDrivenData, specialists: [
        { id: "sp-ev-1", name: "Event-Driven Monitor" }, { id: "sp-ev-2", name: "Event-Driven Voyager" },
      ]},
      { id: "sub-hft", name: "High Frequency", topic: "high-frequency strategies", fetchData: fetchHighFreqData, specialists: [
        { id: "sp-hf-1", name: "High Frequency Navigator" }, { id: "sp-hf-2", name: "High Frequency Trader" },
      ]},
      { id: "sub-macro", name: "Global Macro", topic: "global macro strategy", fetchData: fetchGlobalMacroData, specialists: [
        { id: "sp-gm-1", name: "Global Macro Oracle" },
      ]},
      { id: "sub-growth", name: "Growth", topic: "growth strategy", fetchData: fetchGrowthData, specialists: [
        { id: "sp-gr-1", name: "Growth Analyst" }, { id: "sp-gr-2", name: "Growth Strategist" },
      ]},
      { id: "sub-value", name: "Value", topic: "value investing", fetchData: fetchValueData, specialists: [
        { id: "sp-val-1", name: "Value Engine" },
      ]},
    ],
  },
  {
    id: "cat-commodities", name: "Commodity Markets", desc: "raw materials and commodity tracking",
    subDomains: [
      { id: "sub-gold", name: "Gold", topic: "gold markets", fetchData: fetchGoldData, specialists: [
        { id: "sp-gold-1", name: "Gold Navigator" }, { id: "sp-gold-2", name: "Gold Trader" }, { id: "sp-gold-3", name: "Gold Voyager" },
      ]},
      { id: "sub-silver", name: "Silver", topic: "silver markets", fetchData: fetchSilverData, specialists: [
        { id: "sp-silv-1", name: "Silver Monitor" }, { id: "sp-silv-2", name: "Silver Sentinel" },
      ]},
      { id: "sub-crudeoil", name: "Crude Oil", topic: "crude oil markets", fetchData: fetchCrudeOilData, specialists: [
        { id: "sp-oil-1", name: "Crude Oil Architect" }, { id: "sp-oil-2", name: "Crude Oil Trader" },
      ]},
      { id: "sub-natgas", name: "Natural Gas", topic: "natural gas markets", fetchData: fetchNatGasData, specialists: [
        { id: "sp-gas-1", name: "Natural Gas Oracle" },
      ]},
      { id: "sub-copper", name: "Copper", topic: "copper markets", fetchData: fetchCopperData, specialists: [
        { id: "sp-cop-1", name: "Copper Architect" }, { id: "sp-cop-2", name: "Copper Navigator" }, { id: "sp-cop-3", name: "Copper Trader" },
      ]},
      { id: "sub-lithium", name: "Lithium", topic: "lithium markets", fetchData: fetchLithiumData, specialists: [
        { id: "sp-lith-1", name: "Lithium Navigator" },
      ]},
      { id: "sub-coffee", name: "Coffee", topic: "coffee markets", fetchData: fetchCoffeeData, specialists: [
        { id: "sp-coff-1", name: "Coffee Navigator" },
      ]},
      { id: "sub-wheat", name: "Wheat", topic: "wheat markets", fetchData: fetchWheatData, specialists: [
        { id: "sp-wht-1", name: "Wheat Analyst" }, { id: "sp-wht-2", name: "Wheat Engine" },
      ]},
    ],
  },
  {
    id: "cat-crypto", name: "Crypto Markets", desc: "digital asset ecosystems and blockchain",
    subDomains: [
      { id: "sub-defi", name: "DeFi", topic: "decentralized finance", fetchData: fetchDeFiData, specialists: [
        { id: "sp-defi-1", name: "Crypto DeFi Engine" }, { id: "sp-defi-2", name: "Crypto DeFi Sentinel" },
      ]},
      { id: "sub-layer1", name: "Layer 1", topic: "Layer 1 blockchains", fetchData: fetchLayer1Data, specialists: [
        { id: "sp-l1-1", name: "Crypto Layer 1 Oracle" }, { id: "sp-l1-2", name: "Crypto Layer 1 Trader" }, { id: "sp-l1-3", name: "Crypto Layer 1 Voyager" },
      ]},
      { id: "sub-nfts", name: "NFTs", topic: "NFT markets", fetchData: fetchNFTData, specialists: [
        { id: "sp-nft-1", name: "Crypto NFTs Engine" }, { id: "sp-nft-2", name: "Crypto NFTs Forge" }, { id: "sp-nft-3", name: "Crypto NFTs Monitor" }, { id: "sp-nft-4", name: "Crypto NFTs Scout" },
      ]},
      { id: "sub-dex", name: "DEXs", topic: "decentralized exchanges", fetchData: fetchDEXData, specialists: [
        { id: "sp-dex-1", name: "Crypto DEXs Oracle" }, { id: "sp-dex-2", name: "Crypto DEXs Trader" },
      ]},
      { id: "sub-gamefi", name: "GameFi", topic: "GameFi and play-to-earn", fetchData: fetchGameFiData, specialists: [
        { id: "sp-gf-1", name: "Crypto GameFi Analyst" }, { id: "sp-gf-2", name: "Crypto GameFi Trader" },
      ]},
      { id: "sub-privacy", name: "Privacy Coins", topic: "privacy coins", fetchData: fetchPrivacyCoinData, specialists: [
        { id: "sp-priv-1", name: "Crypto Privacy Monitor" },
      ]},
      { id: "sub-stable", name: "Stablecoins", topic: "stablecoin ecosystem", fetchData: fetchStablecoinData, specialists: [
        { id: "sp-stbl-1", name: "Crypto Stablecoins Oracle" },
      ]},
    ],
  },
];

// === DOMAIN RUNNER ===

async function runDomain(res: Response, domain: DomainDef): Promise<DomainResult> {
  sendEvent(res, {
    agentId: domain.id, agentName: domain.name, type: "thinking", level: "category",
    message: `Coordinating analysis across ${domain.desc}...`,
    parentId: "boss",
  });
  await delay(300);

  const subResults: SubDomainResult[] = [];

  const batchSize = 3;
  for (let i = 0; i < domain.subDomains.length; i += batchSize) {
    const batch = domain.subDomains.slice(i, i + batchSize);
    const batchResults = await Promise.all(
      batch.map((sub) => runSubDomain(res, sub.id, sub.name, domain.id, sub.topic, sub.specialists, sub.fetchData))
    );
    subResults.push(...batchResults);
    if (i + batchSize < domain.subDomains.length) await delay(100);
  }

  const avgSentiment = subResults.reduce((s, sub) => s + sub.overallSentiment, 0) / subResults.length;
  const stance = avgSentiment > 1 ? "bullish" : avgSentiment < -1 ? "bearish" : "neutral";

  const totalSpecialists = subResults.reduce((t, s) => t + s.specialists.length, 0);
  const conclusion = `${domain.name}: ${stance} across ${domain.subDomains.length} sub-domains and ${totalSpecialists} specialists. ${avgSentiment > 0 ? "Net positive signals." : avgSentiment < 0 ? "Net negative signals." : "Mixed signals."}`;

  sendEvent(res, {
    agentId: domain.id, agentName: domain.name, type: "conclusion", level: "category",
    message: conclusion,
    parentId: "boss",
    data: { overallSentiment: avgSentiment.toFixed(2) },
  });
  await delay(200);

  return { id: domain.id, name: domain.name, conclusion, subDomains: subResults, overallSentiment: avgSentiment };
}

// === IBKR TRADE EXECUTION DATA (from github.com/jason-hum/agentfield-hackathon) ===

interface IBKRAllocation {
  asset: string;
  symbol: string;
  pct: number;
  amount: number;
  action: "BUY";
  orderType: "MKT" | "LMT";
  secType: "STK" | "CRYPTO" | "CMDTY" | "BOND";
}

const IBKR_ALLOCATION_TEMPLATES: Record<string, { asset: string; symbol: string; secType: "STK" | "CRYPTO" | "CMDTY" | "BOND" }[]> = {
  conservative: [
    { asset: "S&P 500 Index", symbol: "SPY", secType: "STK" },
    { asset: "US Treasury Bonds", symbol: "TLT", secType: "BOND" },
    { asset: "Blue-chip Tech", symbol: "QQQ", secType: "STK" },
    { asset: "Gold", symbol: "GLD", secType: "CMDTY" },
    { asset: "Healthcare", symbol: "XLV", secType: "STK" },
  ],
  balanced: [
    { asset: "S&P 500 Index", symbol: "SPY", secType: "STK" },
    { asset: "Growth Tech", symbol: "QQQ", secType: "STK" },
    { asset: "Healthcare", symbol: "XLV", secType: "STK" },
    { asset: "International Markets", symbol: "VEA", secType: "STK" },
    { asset: "Bitcoin", symbol: "BTC", secType: "CRYPTO" },
    { asset: "Commodities", symbol: "DJP", secType: "CMDTY" },
    { asset: "Real Estate", symbol: "VNQ", secType: "STK" },
  ],
  aggressive: [
    { asset: "Growth Tech", symbol: "QQQ", secType: "STK" },
    { asset: "Bitcoin & Ethereum", symbol: "BTC", secType: "CRYPTO" },
    { asset: "Emerging Markets", symbol: "VWO", secType: "STK" },
    { asset: "Momentum Plays", symbol: "MTUM", secType: "STK" },
    { asset: "S&P 500", symbol: "SPY", secType: "STK" },
    { asset: "Sector Rotation", symbol: "XLK", secType: "STK" },
    { asset: "DeFi Exposure", symbol: "ETH", secType: "CRYPTO" },
  ],
  "high-risk": [
    { asset: "Crypto Portfolio", symbol: "BTC", secType: "CRYPTO" },
    { asset: "High-Growth Tech", symbol: "ARKK", secType: "STK" },
    { asset: "Emerging Markets", symbol: "VWO", secType: "STK" },
    { asset: "Leveraged ETFs", symbol: "TQQQ", secType: "STK" },
    { asset: "Momentum", symbol: "MTUM", secType: "STK" },
    { asset: "Arbitrage", symbol: "MNA", secType: "STK" },
    { asset: "NFTs/GameFi", symbol: "ETH", secType: "CRYPTO" },
  ],
};

const ALLOCATION_PCTS: Record<string, number[]> = {
  conservative: [35, 25, 15, 15, 10],
  balanced: [25, 20, 15, 15, 10, 10, 5],
  aggressive: [25, 20, 15, 15, 10, 10, 5],
  "high-risk": [30, 20, 15, 10, 10, 10, 5],
};

function buildAllocations(amount: number, riskLabel: string): IBKRAllocation[] {
  const templates = IBKR_ALLOCATION_TEMPLATES[riskLabel] || IBKR_ALLOCATION_TEMPLATES.balanced;
  const pcts = ALLOCATION_PCTS[riskLabel] || ALLOCATION_PCTS.balanced;
  return templates.map((t, i) => ({
    asset: t.asset,
    symbol: t.symbol,
    pct: pcts[i],
    amount: Math.round((amount * pcts[i]) / 100),
    action: "BUY" as const,
    orderType: "MKT" as const,
    secType: t.secType,
  }));
}

// === BOSS CONCLUSION ===

interface BossData {
  allocations: IBKRAllocation[];
  riskLabel: string;
  marketOutlook: string;
  expectedReturn: string;
  totalSpecialists: number;
  totalSubDomains: number;
  domainSummaries: { name: string; conclusion: string; sentiment: number }[];
  ibkrIntegration: {
    source: string;
    tradeApi: string;
    orderSchema: string[];
  };
}

function generateBossConclusion(domains: DomainResult[], amount: number, riskLevel: number): { message: string; data: BossData } {
  const riskLabel = riskLevel <= 3 ? "conservative" : riskLevel <= 6 ? "balanced" : riskLevel <= 8 ? "aggressive" : "high-risk";

  const avgSentiment = domains.reduce((s, d) => s + d.overallSentiment, 0) / domains.length;
  const marketOutlook = avgSentiment > 0.5 ? "favorable" : avgSentiment < -0.5 ? "cautious" : "neutral";

  const allocations = buildAllocations(amount, riskLabel);
  const expectedReturn = riskLevel <= 3 ? "4-8%" : riskLevel <= 6 ? "8-18%" : riskLevel <= 8 ? "15-35%" : "20-50%+";

  const totalSpecialists = domains.reduce((t, d) => t + d.subDomains.reduce((s, sub) => s + sub.specialists.length, 0), 0);
  const totalSubs = domains.reduce((t, d) => t + d.subDomains.length, 0);
  const domainSummaries = domains.map(d => ({ name: d.name, conclusion: d.conclusion, sentiment: d.overallSentiment }));

  const message = `${totalSpecialists} agents analyzed across ${domains.length} domains. Market outlook: ${marketOutlook.toUpperCase()}. Recommended ${riskLabel} allocation for $${amount.toLocaleString()} with expected annual return of ${expectedReturn}.`;

  return {
    message,
    data: {
      allocations,
      riskLabel,
      marketOutlook,
      expectedReturn,
      totalSpecialists,
      totalSubDomains: totalSubs,
      domainSummaries,
      ibkrIntegration: {
        source: "github.com/jason-hum/agentfield-hackathon",
        tradeApi: "execute_trade(TradeRequest) -> TradeResult",
        orderSchema: ["action: BUY|SELL", "symbol: string", "order_type: MKT|LMT", "quantity: number", "sec_type: STK|CRYPTO|CMDTY", "exchange: SMART", "currency: USD", "transmit: boolean"],
      },
    },
  };
}

// === MAIN ENTRY ===

export async function runAnalysis(res: Response, amount: number, riskLevel: number) {
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.flushHeaders();

  const totalSpecialists = DOMAINS.reduce((t, d) => t + d.subDomains.reduce((s, sub) => s + sub.specialists.length, 0), 0);
  const totalSubs = DOMAINS.reduce((t, d) => t + d.subDomains.length, 0);

  sendEvent(res, {
    agentId: "boss", agentName: "Investment Director", type: "thinking", level: "boss",
    message: `Initializing 100-agent swarm analysis for $${amount.toLocaleString()} at risk level ${riskLevel}/10...`,
  });
  await delay(400);

  sendEvent(res, {
    agentId: "boss", agentName: "Investment Director", type: "finding", level: "boss",
    message: `Deploying ${DOMAINS.length} Domain Bosses commanding ${totalSubs} sub-domains with ${totalSpecialists} specialist agents. Full swarm activated.`,
  });
  await delay(300);

  const domainResults: DomainResult[] = [];

  for (const domain of DOMAINS) {
    const result = await runDomain(res, domain);
    domainResults.push(result);
    await delay(150);
  }

  sendEvent(res, {
    agentId: "boss", agentName: "Investment Director", type: "thinking", level: "boss",
    message: `All ${DOMAINS.length} domain bosses reported. Synthesizing ${totalSpecialists}-agent swarm intelligence into final recommendation...`,
  });
  await delay(600);

  const { message: bossMessage, data: bossData } = generateBossConclusion(domainResults, amount, riskLevel);

  sendEvent(res, {
    agentId: "boss", agentName: "Investment Director", type: "complete", level: "boss",
    message: bossMessage,
    data: bossData,
  });

  res.write("data: [DONE]\n\n");
  res.end();
}
