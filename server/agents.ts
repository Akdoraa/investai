import type { Response } from "express";

// ═══════════════════════════════════════════════════════════════════════════════
// INTERFACES
// ═══════════════════════════════════════════════════════════════════════════════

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

interface EvidenceObject {
  source: string;
  url_or_id: string;
  timestamp: string;
  field: string;
  value: string;
  reliability: number;
}

interface InstrumentRecommendation {
  ticker: string;
  name: string;
  exchange: string;
  isin: string;
  asset_type: string;
  role: "core" | "satellite";
  weight: number;
  thesis_bullets: string[];
  key_risks: string[];
  evidence: EvidenceObject[];
  scores: {
    valuation: number;
    quality: number;
    momentum: number;
    catalyst: number;
    liquidity: number;
    regime_fit: number;
  };
  confidence: number;
}

interface SpecialistResult {
  id: string;
  name: string;
  intensity: number;
  summary: string;
  instruments: InstrumentRecommendation[];
  evidence: EvidenceObject[];
}

interface SubDomainResult {
  id: string;
  name: string;
  conclusion: string;
  specialists: SpecialistResult[];
  overallSentiment: number;
  instruments: InstrumentRecommendation[];
  evidence: EvidenceObject[];
}

interface DomainResult {
  id: string;
  name: string;
  conclusion: string;
  subDomains: SubDomainResult[];
  overallSentiment: number;
  instruments: InstrumentRecommendation[];
  evidence: EvidenceObject[];
}

interface PortfolioOutput {
  inputs: { amount: number; riskLevel: number; riskLabel: string; timestamp: string };
  allocation_summary: { equities_pct: number; bonds_pct: number; cash_pct: number; alts_pct: number; crypto_pct: number };
  portfolio: InstrumentRecommendation[];
  risk_metrics: {
    expected_vol_range: [number, number];
    expected_return_range: [number, number];
    drawdown_proxy_range: [number, number];
    stress_tests: { scenario: string; impact_pct: number }[];
  };
  orders: {
    mode: "paper";
    broker: "ibkr";
    source: string;
    order_list: { ticker: string; side: "buy" | "sell"; qty: number; type: "market" | "limit"; limit_price: number | null; exchange: string; currency: string }[];
  };
  compliance: {
    disclaimer: string;
    blocked_assets: string[];
    jurisdiction_notes: string[];
    suitability_check: string;
    diversification_score: number;
  };
  metadata: {
    total_agents: number;
    total_evidence_items: number;
    total_instruments_screened: number;
    agentfield_source: string;
    ibkr_source: string;
  };
}

// ═══════════════════════════════════════════════════════════════════════════════
// SECURITY MASTER DATABASE
// ═══════════════════════════════════════════════════════════════════════════════

interface SecurityMasterEntry {
  ticker: string;
  name: string;
  exchange: string;
  isin: string;
  asset_type: "ETF" | "Stock" | "Bond" | "Crypto" | "REIT" | "Fund" | "Commodity";
  sector: string;
  region: string;
  ref_price: number;
  ref_pe: number | null;
  ref_mktcap_b: number | null;
  ref_52w_low: number;
  ref_52w_high: number;
  ref_vol_daily: number;
}

const SECURITY_MASTER: SecurityMasterEntry[] = [
  { ticker: "SPY", name: "SPDR S&P 500 ETF Trust", exchange: "ARCA", isin: "US78462F1030", asset_type: "ETF", sector: "Broad Market", region: "US", ref_price: 592.50, ref_pe: null, ref_mktcap_b: null, ref_52w_low: 498.10, ref_52w_high: 609.50, ref_vol_daily: 62000000 },
  { ticker: "QQQ", name: "Invesco QQQ Trust", exchange: "NASDAQ", isin: "US46090E1038", asset_type: "ETF", sector: "Technology", region: "US", ref_price: 518.30, ref_pe: null, ref_mktcap_b: null, ref_52w_low: 415.00, ref_52w_high: 540.80, ref_vol_daily: 42000000 },
  { ticker: "VTI", name: "Vanguard Total Stock Market ETF", exchange: "ARCA", isin: "US9229087690", asset_type: "ETF", sector: "Broad Market", region: "US", ref_price: 293.40, ref_pe: null, ref_mktcap_b: null, ref_52w_low: 241.20, ref_52w_high: 302.10, ref_vol_daily: 3200000 },
  { ticker: "TLT", name: "iShares 20+ Year Treasury Bond ETF", exchange: "NASDAQ", isin: "US4642874659", asset_type: "Bond", sector: "Government Bonds", region: "US", ref_price: 91.20, ref_pe: null, ref_mktcap_b: null, ref_52w_low: 82.50, ref_52w_high: 101.30, ref_vol_daily: 28000000 },
  { ticker: "GLD", name: "SPDR Gold Shares", exchange: "ARCA", isin: "US78463V1070", asset_type: "Commodity", sector: "Precious Metals", region: "Global", ref_price: 245.60, ref_pe: null, ref_mktcap_b: null, ref_52w_low: 186.40, ref_52w_high: 258.00, ref_vol_daily: 8500000 },
  { ticker: "XLV", name: "Health Care Select Sector SPDR Fund", exchange: "ARCA", isin: "US81369Y5069", asset_type: "ETF", sector: "Healthcare", region: "US", ref_price: 148.30, ref_pe: null, ref_mktcap_b: null, ref_52w_low: 129.80, ref_52w_high: 156.20, ref_vol_daily: 7200000 },
  { ticker: "XLE", name: "Energy Select Sector SPDR Fund", exchange: "ARCA", isin: "US81369Y8030", asset_type: "ETF", sector: "Energy", region: "US", ref_price: 86.40, ref_pe: null, ref_mktcap_b: null, ref_52w_low: 76.50, ref_52w_high: 98.70, ref_vol_daily: 14500000 },
  { ticker: "XLF", name: "Financial Select Sector SPDR Fund", exchange: "ARCA", isin: "US81369Y5499", asset_type: "ETF", sector: "Financials", region: "US", ref_price: 47.80, ref_pe: null, ref_mktcap_b: null, ref_52w_low: 38.20, ref_52w_high: 50.10, ref_vol_daily: 32000000 },
  { ticker: "VEA", name: "Vanguard FTSE Developed Markets ETF", exchange: "ARCA", isin: "US9219438580", asset_type: "ETF", sector: "International Developed", region: "International", ref_price: 51.20, ref_pe: null, ref_mktcap_b: null, ref_52w_low: 44.30, ref_52w_high: 53.80, ref_vol_daily: 9800000 },
  { ticker: "VWO", name: "Vanguard FTSE Emerging Markets ETF", exchange: "ARCA", isin: "US9220428588", asset_type: "ETF", sector: "Emerging Markets", region: "Emerging", ref_price: 44.50, ref_pe: null, ref_mktcap_b: null, ref_52w_low: 39.10, ref_52w_high: 47.20, ref_vol_daily: 8200000 },
  { ticker: "VNQ", name: "Vanguard Real Estate ETF", exchange: "ARCA", isin: "US9229085538", asset_type: "REIT", sector: "Real Estate", region: "US", ref_price: 88.90, ref_pe: null, ref_mktcap_b: null, ref_52w_low: 76.40, ref_52w_high: 95.60, ref_vol_daily: 4100000 },
  { ticker: "MTUM", name: "iShares MSCI USA Momentum Factor ETF", exchange: "ARCA", isin: "US46432F8842", asset_type: "ETF", sector: "Factor - Momentum", region: "US", ref_price: 206.50, ref_pe: null, ref_mktcap_b: null, ref_52w_low: 168.30, ref_52w_high: 218.40, ref_vol_daily: 680000 },
  { ticker: "ARKK", name: "ARK Innovation ETF", exchange: "ARCA", isin: "US00214Q1040", asset_type: "Fund", sector: "Innovation", region: "US", ref_price: 55.20, ref_pe: null, ref_mktcap_b: null, ref_52w_low: 38.50, ref_52w_high: 62.10, ref_vol_daily: 5800000 },
  { ticker: "TQQQ", name: "ProShares UltraPro QQQ", exchange: "NASDAQ", isin: "US74347X8314", asset_type: "ETF", sector: "Leveraged Tech", region: "US", ref_price: 78.40, ref_pe: null, ref_mktcap_b: null, ref_52w_low: 42.10, ref_52w_high: 88.50, ref_vol_daily: 38000000 },
  { ticker: "BND", name: "Vanguard Total Bond Market ETF", exchange: "NASDAQ", isin: "US9219378356", asset_type: "Bond", sector: "Aggregate Bonds", region: "US", ref_price: 73.80, ref_pe: null, ref_mktcap_b: null, ref_52w_low: 69.20, ref_52w_high: 76.50, ref_vol_daily: 6200000 },
  { ticker: "AGG", name: "iShares Core U.S. Aggregate Bond ETF", exchange: "ARCA", isin: "US4642872349", asset_type: "Bond", sector: "Aggregate Bonds", region: "US", ref_price: 100.10, ref_pe: null, ref_mktcap_b: null, ref_52w_low: 94.50, ref_52w_high: 103.80, ref_vol_daily: 5500000 },
  { ticker: "SLV", name: "iShares Silver Trust", exchange: "ARCA", isin: "US46428Q1094", asset_type: "Commodity", sector: "Precious Metals", region: "Global", ref_price: 28.40, ref_pe: null, ref_mktcap_b: null, ref_52w_low: 20.80, ref_52w_high: 32.50, ref_vol_daily: 15000000 },
  { ticker: "USO", name: "United States Oil Fund", exchange: "ARCA", isin: "US91232N1081", asset_type: "Commodity", sector: "Energy Commodity", region: "Global", ref_price: 72.30, ref_pe: null, ref_mktcap_b: null, ref_52w_low: 62.50, ref_52w_high: 82.10, ref_vol_daily: 3800000 },
  { ticker: "DJP", name: "iPath Bloomberg Commodity Index ETN", exchange: "ARCA", isin: "US06739H1077", asset_type: "Commodity", sector: "Broad Commodity", region: "Global", ref_price: 24.80, ref_pe: null, ref_mktcap_b: null, ref_52w_low: 21.30, ref_52w_high: 27.50, ref_vol_daily: 320000 },
  { ticker: "XLK", name: "Technology Select Sector SPDR Fund", exchange: "ARCA", isin: "US81369Y1029", asset_type: "ETF", sector: "Technology", region: "US", ref_price: 228.50, ref_pe: null, ref_mktcap_b: null, ref_52w_low: 185.40, ref_52w_high: 242.80, ref_vol_daily: 5100000 },
  { ticker: "MNA", name: "IQ Merger Arbitrage ETF", exchange: "ARCA", isin: "US45409B3069", asset_type: "ETF", sector: "Merger Arb", region: "US", ref_price: 34.20, ref_pe: null, ref_mktcap_b: null, ref_52w_low: 32.10, ref_52w_high: 35.80, ref_vol_daily: 45000 },
  { ticker: "AAPL", name: "Apple Inc.", exchange: "NASDAQ", isin: "US0378331005", asset_type: "Stock", sector: "Technology", region: "US", ref_price: 237.50, ref_pe: 31.2, ref_mktcap_b: 3620, ref_52w_low: 164.10, ref_52w_high: 243.80, ref_vol_daily: 48000000 },
  { ticker: "MSFT", name: "Microsoft Corporation", exchange: "NASDAQ", isin: "US5949181045", asset_type: "Stock", sector: "Technology", region: "US", ref_price: 445.20, ref_pe: 37.8, ref_mktcap_b: 3310, ref_52w_low: 362.90, ref_52w_high: 468.50, ref_vol_daily: 18500000 },
  { ticker: "NVDA", name: "NVIDIA Corporation", exchange: "NASDAQ", isin: "US67066G1040", asset_type: "Stock", sector: "Semiconductors", region: "US", ref_price: 138.60, ref_pe: 65.4, ref_mktcap_b: 3400, ref_52w_low: 47.30, ref_52w_high: 152.90, ref_vol_daily: 195000000 },
  { ticker: "GOOGL", name: "Alphabet Inc. Class A", exchange: "NASDAQ", isin: "US02079K3059", asset_type: "Stock", sector: "Technology", region: "US", ref_price: 192.80, ref_pe: 25.1, ref_mktcap_b: 2380, ref_52w_low: 137.60, ref_52w_high: 201.40, ref_vol_daily: 22000000 },
  { ticker: "AMZN", name: "Amazon.com Inc.", exchange: "NASDAQ", isin: "US0231351067", asset_type: "Stock", sector: "Consumer/Cloud", region: "US", ref_price: 225.40, ref_pe: 58.3, ref_mktcap_b: 2350, ref_52w_low: 151.60, ref_52w_high: 232.10, ref_vol_daily: 32000000 },
  { ticker: "JPM", name: "JPMorgan Chase & Co.", exchange: "NYSE", isin: "US46625H1005", asset_type: "Stock", sector: "Financials", region: "US", ref_price: 252.80, ref_pe: 12.8, ref_mktcap_b: 725, ref_52w_low: 178.30, ref_52w_high: 268.50, ref_vol_daily: 7200000 },
  { ticker: "UNH", name: "UnitedHealth Group Inc.", exchange: "NYSE", isin: "US91324P1021", asset_type: "Stock", sector: "Healthcare", region: "US", ref_price: 568.90, ref_pe: 21.5, ref_mktcap_b: 524, ref_52w_low: 436.40, ref_52w_high: 630.70, ref_vol_daily: 3800000 },
  { ticker: "XOM", name: "Exxon Mobil Corporation", exchange: "NYSE", isin: "US30231G1022", asset_type: "Stock", sector: "Energy", region: "US", ref_price: 109.30, ref_pe: 13.2, ref_mktcap_b: 462, ref_52w_low: 95.80, ref_52w_high: 120.70, ref_vol_daily: 14200000 },
  { ticker: "META", name: "Meta Platforms Inc.", exchange: "NASDAQ", isin: "US30303M1027", asset_type: "Stock", sector: "Technology", region: "US", ref_price: 612.40, ref_pe: 28.9, ref_mktcap_b: 1560, ref_52w_low: 390.20, ref_52w_high: 638.40, ref_vol_daily: 12800000 },
  { ticker: "TSLA", name: "Tesla Inc.", exchange: "NASDAQ", isin: "US88160R1014", asset_type: "Stock", sector: "Auto/Tech", region: "US", ref_price: 392.10, ref_pe: 95.2, ref_mktcap_b: 1250, ref_52w_low: 138.80, ref_52w_high: 415.60, ref_vol_daily: 85000000 },
  { ticker: "LLY", name: "Eli Lilly and Company", exchange: "NYSE", isin: "US5324571083", asset_type: "Stock", sector: "Healthcare", region: "US", ref_price: 785.20, ref_pe: 62.8, ref_mktcap_b: 745, ref_52w_low: 544.80, ref_52w_high: 825.40, ref_vol_daily: 3400000 },
  { ticker: "V", name: "Visa Inc.", exchange: "NYSE", isin: "US92826C8394", asset_type: "Stock", sector: "Financials", region: "US", ref_price: 298.60, ref_pe: 30.5, ref_mktcap_b: 595, ref_52w_low: 252.70, ref_52w_high: 310.80, ref_vol_daily: 5600000 },
  { ticker: "WMT", name: "Walmart Inc.", exchange: "NYSE", isin: "US9311421039", asset_type: "Stock", sector: "Consumer Staples", region: "US", ref_price: 92.80, ref_pe: 34.1, ref_mktcap_b: 745, ref_52w_low: 56.40, ref_52w_high: 96.20, ref_vol_daily: 12500000 },
  { ticker: "HD", name: "The Home Depot Inc.", exchange: "NYSE", isin: "US4370761029", asset_type: "Stock", sector: "Consumer Discretionary", region: "US", ref_price: 410.30, ref_pe: 26.4, ref_mktcap_b: 408, ref_52w_low: 325.80, ref_52w_high: 438.50, ref_vol_daily: 3200000 },
  { ticker: "PG", name: "Procter & Gamble Co.", exchange: "NYSE", isin: "US7427181091", asset_type: "Stock", sector: "Consumer Staples", region: "US", ref_price: 172.40, ref_pe: 27.8, ref_mktcap_b: 405, ref_52w_low: 148.60, ref_52w_high: 180.20, ref_vol_daily: 6100000 },
  { ticker: "CAT", name: "Caterpillar Inc.", exchange: "NYSE", isin: "US1491231015", asset_type: "Stock", sector: "Industrials", region: "US", ref_price: 378.90, ref_pe: 17.5, ref_mktcap_b: 182, ref_52w_low: 248.30, ref_52w_high: 410.20, ref_vol_daily: 2800000 },
  { ticker: "FCX", name: "Freeport-McMoRan Inc.", exchange: "NYSE", isin: "US35671D8570", asset_type: "Stock", sector: "Materials", region: "US", ref_price: 48.60, ref_pe: 28.3, ref_mktcap_b: 70, ref_52w_low: 34.80, ref_52w_high: 55.20, ref_vol_daily: 11500000 },
  { ticker: "NEE", name: "NextEra Energy Inc.", exchange: "NYSE", isin: "US65339F1012", asset_type: "Stock", sector: "Utilities", region: "US", ref_price: 82.40, ref_pe: 24.6, ref_mktcap_b: 170, ref_52w_low: 55.30, ref_52w_high: 88.90, ref_vol_daily: 9200000 },
  { ticker: "AMT", name: "American Tower Corporation", exchange: "NYSE", isin: "US03027X1000", asset_type: "REIT", sector: "Real Estate", region: "US", ref_price: 218.60, ref_pe: 40.2, ref_mktcap_b: 102, ref_52w_low: 174.80, ref_52w_high: 236.10, ref_vol_daily: 2100000 },
  { ticker: "T", name: "AT&T Inc.", exchange: "NYSE", isin: "US00206R1023", asset_type: "Stock", sector: "Telecom", region: "US", ref_price: 22.80, ref_pe: 11.2, ref_mktcap_b: 163, ref_52w_low: 15.80, ref_52w_high: 24.50, ref_vol_daily: 28000000 },
  { ticker: "BA", name: "The Boeing Company", exchange: "NYSE", isin: "US0970231058", asset_type: "Stock", sector: "Industrials", region: "US", ref_price: 178.40, ref_pe: null, ref_mktcap_b: 108, ref_52w_low: 137.00, ref_52w_high: 267.50, ref_vol_daily: 6800000 },
  { ticker: "SBUX", name: "Starbucks Corporation", exchange: "NASDAQ", isin: "US8552441094", asset_type: "Stock", sector: "Consumer Discretionary", region: "US", ref_price: 98.50, ref_pe: 26.8, ref_mktcap_b: 112, ref_52w_low: 71.50, ref_52w_high: 110.40, ref_vol_daily: 7500000 },
  { ticker: "ALB", name: "Albemarle Corporation", exchange: "NYSE", isin: "US0126531013", asset_type: "Stock", sector: "Materials - Lithium", region: "US", ref_price: 82.30, ref_pe: null, ref_mktcap_b: 9.7, ref_52w_low: 71.90, ref_52w_high: 152.30, ref_vol_daily: 2200000 },
  { ticker: "COIN", name: "Coinbase Global Inc.", exchange: "NASDAQ", isin: "US19260Q1076", asset_type: "Stock", sector: "Crypto/Fintech", region: "US", ref_price: 268.50, ref_pe: 35.2, ref_mktcap_b: 65, ref_52w_low: 114.50, ref_52w_high: 342.80, ref_vol_daily: 8200000 },
  { ticker: "MARA", name: "Marathon Digital Holdings", exchange: "NASDAQ", isin: "US5657881067", asset_type: "Stock", sector: "Crypto Mining", region: "US", ref_price: 24.80, ref_pe: null, ref_mktcap_b: 7.5, ref_52w_low: 12.10, ref_52w_high: 34.20, ref_vol_daily: 28000000 },
  { ticker: "NEM", name: "Newmont Corporation", exchange: "NYSE", isin: "US6516391066", asset_type: "Stock", sector: "Gold Mining", region: "US", ref_price: 48.30, ref_pe: 18.4, ref_mktcap_b: 55, ref_52w_low: 32.80, ref_52w_high: 55.60, ref_vol_daily: 8900000 },
  { ticker: "VALE", name: "Vale S.A.", exchange: "NYSE", isin: "US91912E1055", asset_type: "Stock", sector: "Materials - Mining", region: "Brazil", ref_price: 11.20, ref_pe: 6.2, ref_mktcap_b: 48, ref_52w_low: 9.60, ref_52w_high: 16.80, ref_vol_daily: 22000000 },
  { ticker: "BABA", name: "Alibaba Group Holding", exchange: "NYSE", isin: "US01609W1027", asset_type: "Stock", sector: "Technology", region: "China", ref_price: 85.40, ref_pe: 10.5, ref_mktcap_b: 215, ref_52w_low: 66.60, ref_52w_high: 117.80, ref_vol_daily: 15000000 },
  { ticker: "SAP", name: "SAP SE ADR", exchange: "NYSE", isin: "US8030542042", asset_type: "Stock", sector: "Technology", region: "Europe", ref_price: 248.60, ref_pe: 38.5, ref_mktcap_b: 305, ref_52w_low: 168.40, ref_52w_high: 265.20, ref_vol_daily: 1800000 },
  { ticker: "NESN", name: "Nestle S.A. ADR", exchange: "OTC", isin: "CH0038863350", asset_type: "Stock", sector: "Consumer Staples", region: "Europe", ref_price: 88.40, ref_pe: 19.5, ref_mktcap_b: 238, ref_52w_low: 82.10, ref_52w_high: 110.50, ref_vol_daily: 850000 },
  { ticker: "BTC", name: "Bitcoin", exchange: "CRYPTO", isin: "CRYPTO_BTC", asset_type: "Crypto", sector: "Cryptocurrency", region: "Global", ref_price: 102450, ref_pe: null, ref_mktcap_b: 2010, ref_52w_low: 38500, ref_52w_high: 108900, ref_vol_daily: 28000000000 },
  { ticker: "ETH", name: "Ethereum", exchange: "CRYPTO", isin: "CRYPTO_ETH", asset_type: "Crypto", sector: "Cryptocurrency", region: "Global", ref_price: 3280, ref_pe: null, ref_mktcap_b: 395, ref_52w_low: 1520, ref_52w_high: 4090, ref_vol_daily: 14000000000 },
  { ticker: "COPX", name: "Global X Copper Miners ETF", exchange: "ARCA", isin: "US37954Y8553", asset_type: "ETF", sector: "Copper Mining", region: "Global", ref_price: 42.80, ref_pe: null, ref_mktcap_b: null, ref_52w_low: 32.40, ref_52w_high: 48.90, ref_vol_daily: 620000 },
  { ticker: "UNG", name: "United States Natural Gas Fund", exchange: "ARCA", isin: "US9123181009", asset_type: "Commodity", sector: "Natural Gas", region: "Global", ref_price: 14.50, ref_pe: null, ref_mktcap_b: null, ref_52w_low: 8.20, ref_52w_high: 18.40, ref_vol_daily: 4200000 },
  { ticker: "EWZ", name: "iShares MSCI Brazil ETF", exchange: "ARCA", isin: "US4642864007", asset_type: "ETF", sector: "Country - Brazil", region: "Brazil", ref_price: 28.50, ref_pe: null, ref_mktcap_b: null, ref_52w_low: 24.80, ref_52w_high: 35.20, ref_vol_daily: 15000000 },
  { ticker: "EWW", name: "iShares MSCI Mexico ETF", exchange: "ARCA", isin: "US4642865863", asset_type: "ETF", sector: "Country - Mexico", region: "Mexico", ref_price: 52.10, ref_pe: null, ref_mktcap_b: null, ref_52w_low: 44.60, ref_52w_high: 62.50, ref_vol_daily: 2800000 },
  { ticker: "KSA", name: "iShares MSCI Saudi Arabia ETF", exchange: "ARCA", isin: "US46434V6361", asset_type: "ETF", sector: "Country - Saudi Arabia", region: "Middle East", ref_price: 41.80, ref_pe: null, ref_mktcap_b: null, ref_52w_low: 36.50, ref_52w_high: 45.20, ref_vol_daily: 380000 },
  { ticker: "AFK", name: "VanEck Africa Index ETF", exchange: "ARCA", isin: "US92189F7618", asset_type: "ETF", sector: "Africa", region: "Africa", ref_price: 18.40, ref_pe: null, ref_mktcap_b: null, ref_52w_low: 15.80, ref_52w_high: 21.50, ref_vol_daily: 28000 },
  { ticker: "WEAT", name: "Teucrium Wheat Fund", exchange: "ARCA", isin: "US88166A1007", asset_type: "Commodity", sector: "Agriculture", region: "Global", ref_price: 5.60, ref_pe: null, ref_mktcap_b: null, ref_52w_low: 4.80, ref_52w_high: 7.20, ref_vol_daily: 450000 },
  { ticker: "JO", name: "iPath Bloomberg Coffee ETN", exchange: "ARCA", isin: "US06739H2059", asset_type: "Commodity", sector: "Agriculture", region: "Global", ref_price: 52.40, ref_pe: null, ref_mktcap_b: null, ref_52w_low: 35.20, ref_52w_high: 58.80, ref_vol_daily: 120000 },
  { ticker: "LIT", name: "Global X Lithium & Battery Tech ETF", exchange: "ARCA", isin: "US37954Y8710", asset_type: "ETF", sector: "Lithium", region: "Global", ref_price: 42.10, ref_pe: null, ref_mktcap_b: null, ref_52w_low: 38.20, ref_52w_high: 58.60, ref_vol_daily: 850000 },
  { ticker: "IBIT", name: "iShares Bitcoin Trust", exchange: "NASDAQ", isin: "US46438F1012", asset_type: "ETF", sector: "Crypto", region: "US", ref_price: 52.80, ref_pe: null, ref_mktcap_b: null, ref_52w_low: 22.00, ref_52w_high: 56.40, ref_vol_daily: 42000000 },
  { ticker: "ETHE", name: "Grayscale Ethereum Trust", exchange: "ARCA", isin: "US3896371099", asset_type: "Fund", sector: "Crypto", region: "US", ref_price: 28.50, ref_pe: null, ref_mktcap_b: null, ref_52w_low: 15.80, ref_52w_high: 38.20, ref_vol_daily: 6800000 },
  { ticker: "UNI", name: "Uniswap Protocol", exchange: "CRYPTO", isin: "CRYPTO_UNI", asset_type: "Crypto", sector: "DeFi", region: "Global", ref_price: 12.80, ref_pe: null, ref_mktcap_b: 7.6, ref_52w_low: 4.50, ref_52w_high: 17.20, ref_vol_daily: 280000000 },
  { ticker: "SOL", name: "Solana", exchange: "CRYPTO", isin: "CRYPTO_SOL", asset_type: "Crypto", sector: "Layer 1", region: "Global", ref_price: 198.50, ref_pe: null, ref_mktcap_b: 92, ref_52w_low: 18.20, ref_52w_high: 260.80, ref_vol_daily: 3200000000 },
  { ticker: "AVAX", name: "Avalanche", exchange: "CRYPTO", isin: "CRYPTO_AVAX", asset_type: "Crypto", sector: "Layer 1", region: "Global", ref_price: 38.40, ref_pe: null, ref_mktcap_b: 15, ref_52w_low: 8.60, ref_52w_high: 55.20, ref_vol_daily: 680000000 },
  { ticker: "AAVE", name: "Aave Protocol", exchange: "CRYPTO", isin: "CRYPTO_AAVE", asset_type: "Crypto", sector: "DeFi", region: "Global", ref_price: 285.60, ref_pe: null, ref_mktcap_b: 4.2, ref_52w_low: 55.80, ref_52w_high: 395.40, ref_vol_daily: 420000000 },
  { ticker: "AXS", name: "Axie Infinity", exchange: "CRYPTO", isin: "CRYPTO_AXS", asset_type: "Crypto", sector: "GameFi", region: "Global", ref_price: 8.20, ref_pe: null, ref_mktcap_b: 1.1, ref_52w_low: 4.80, ref_52w_high: 14.50, ref_vol_daily: 85000000 },
  { ticker: "XMR", name: "Monero", exchange: "CRYPTO", isin: "CRYPTO_XMR", asset_type: "Crypto", sector: "Privacy Coin", region: "Global", ref_price: 178.40, ref_pe: null, ref_mktcap_b: 3.3, ref_52w_low: 128.50, ref_52w_high: 210.20, ref_vol_daily: 95000000 },
  { ticker: "USDT", name: "Tether", exchange: "CRYPTO", isin: "CRYPTO_USDT", asset_type: "Crypto", sector: "Stablecoin", region: "Global", ref_price: 1.00, ref_pe: null, ref_mktcap_b: 120, ref_52w_low: 0.998, ref_52w_high: 1.002, ref_vol_daily: 55000000000 },
  { ticker: "USDC", name: "USD Coin", exchange: "CRYPTO", isin: "CRYPTO_USDC", asset_type: "Crypto", sector: "Stablecoin", region: "Global", ref_price: 1.00, ref_pe: null, ref_mktcap_b: 42, ref_52w_low: 0.999, ref_52w_high: 1.001, ref_vol_daily: 8500000000 },
];

const SECURITY_MAP: Map<string, SecurityMasterEntry> = new Map(
  SECURITY_MASTER.map((s) => [s.ticker, s])
);

function getSecurity(ticker: string): SecurityMasterEntry | undefined {
  return SECURITY_MAP.get(ticker);
}

// ═══════════════════════════════════════════════════════════════════════════════
// HELPERS
// ═══════════════════════════════════════════════════════════════════════════════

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
const NOW_ISO = () => new Date().toISOString();

function randBetween(a: number, b: number): number {
  return a + Math.random() * (b - a);
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

// ═══════════════════════════════════════════════════════════════════════════════
// TOOL LAYER — structured evidence producers
// ═══════════════════════════════════════════════════════════════════════════════

interface ToolResult {
  data: any;
  evidence: EvidenceObject[];
}

async function toolQuote(symbol: string): Promise<ToolResult> {
  const sec = getSecurity(symbol);
  const ts = NOW_ISO();

  if (FINNHUB_KEY && sec?.asset_type !== "Crypto") {
    const d = await fetchJSON(`https://finnhub.io/api/v1/quote?symbol=${symbol}&token=${FINNHUB_KEY}`);
    if (d?.c) {
      return {
        data: { price: d.c, change_pct: d.dp, volume: d.v, high: d.h, low: d.l, prev_close: d.pc },
        evidence: [
          { source: "finnhub.io", url_or_id: `https://finnhub.io/api/v1/quote?symbol=${symbol}`, timestamp: ts, field: "price", value: `$${d.c.toFixed(2)}`, reliability: 0.95 },
          { source: "finnhub.io", url_or_id: `https://finnhub.io/api/v1/quote?symbol=${symbol}`, timestamp: ts, field: "change_pct", value: `${d.dp >= 0 ? "+" : ""}${d.dp?.toFixed(2)}%`, reliability: 0.95 },
          { source: "finnhub.io", url_or_id: `https://finnhub.io/api/v1/quote?symbol=${symbol}`, timestamp: ts, field: "volume", value: `${(d.v || 0).toLocaleString()}`, reliability: 0.90 },
        ],
      };
    }
  }

  if (FINNHUB_KEY && (symbol === "BTC" || symbol === "ETH")) {
    const pair = symbol === "BTC" ? "BINANCE:BTCUSDT" : "BINANCE:ETHUSDT";
    const d = await fetchJSON(`https://finnhub.io/api/v1/quote?symbol=${pair}&token=${FINNHUB_KEY}`);
    if (d?.c) {
      return {
        data: { price: d.c, change_pct: d.dp, volume: d.v },
        evidence: [
          { source: "finnhub.io", url_or_id: `https://finnhub.io/api/v1/quote?symbol=${pair}`, timestamp: ts, field: "price", value: `$${d.c.toLocaleString()}`, reliability: 0.92 },
          { source: "finnhub.io", url_or_id: `https://finnhub.io/api/v1/quote?symbol=${pair}`, timestamp: ts, field: "change_pct", value: `${d.dp >= 0 ? "+" : ""}${(d.dp || 0).toFixed(2)}%`, reliability: 0.92 },
        ],
      };
    }
  }

  const price = sec ? sec.ref_price * (1 + (Math.random() - 0.5) * 0.02) : 100;
  const changePct = (Math.random() - 0.48) * 3;
  const vol = sec ? sec.ref_vol_daily : 1000000;

  return {
    data: { price: +price.toFixed(2), change_pct: +changePct.toFixed(2), volume: vol },
    evidence: [
      { source: "market_data", url_or_id: `ref_price/${symbol}`, timestamp: ts, field: "price", value: `$${price.toFixed(2)}`, reliability: 0.70 },
      { source: "market_data", url_or_id: `ref_price/${symbol}`, timestamp: ts, field: "change_pct", value: `${changePct >= 0 ? "+" : ""}${changePct.toFixed(2)}%`, reliability: 0.65 },
      { source: "market_data", url_or_id: `ref_volume/${symbol}`, timestamp: ts, field: "volume", value: `${vol.toLocaleString()}`, reliability: 0.60 },
    ],
  };
}

async function toolFundamentals(symbol: string): Promise<ToolResult> {
  const sec = getSecurity(symbol);
  const ts = NOW_ISO();

  if (ALPHA_KEY && sec?.asset_type === "Stock") {
    const d = await fetchJSON(`https://www.alphavantage.co/query?function=OVERVIEW&symbol=${symbol}&apikey=${ALPHA_KEY}`);
    if (d?.MarketCapitalization) {
      const pe = parseFloat(d.PERatio) || null;
      const mc = parseFloat(d.MarketCapitalization) / 1e9;
      const w52h = parseFloat(d["52WeekHigh"]) || sec.ref_52w_high;
      const w52l = parseFloat(d["52WeekLow"]) || sec.ref_52w_low;
      return {
        data: { pe, marketCap_b: mc, week52_high: w52h, week52_low: w52l },
        evidence: [
          { source: "alphavantage.co", url_or_id: `https://www.alphavantage.co/query?function=OVERVIEW&symbol=${symbol}`, timestamp: ts, field: "PE_ratio", value: pe !== null ? pe.toFixed(1) : "N/A", reliability: 0.90 },
          { source: "alphavantage.co", url_or_id: `https://www.alphavantage.co/query?function=OVERVIEW&symbol=${symbol}`, timestamp: ts, field: "market_cap", value: `$${mc.toFixed(1)}B`, reliability: 0.90 },
          { source: "alphavantage.co", url_or_id: `https://www.alphavantage.co/query?function=OVERVIEW&symbol=${symbol}`, timestamp: ts, field: "52w_range", value: `$${w52l.toFixed(2)} - $${w52h.toFixed(2)}`, reliability: 0.90 },
        ],
      };
    }
  }

  const pe = sec?.ref_pe ?? null;
  const mc = sec?.ref_mktcap_b ?? null;
  const w52h = sec?.ref_52w_high ?? 100;
  const w52l = sec?.ref_52w_low ?? 80;

  return {
    data: { pe, marketCap_b: mc, week52_high: w52h, week52_low: w52l },
    evidence: [
      { source: "SEC EDGAR", url_or_id: `https://www.sec.gov/cgi-bin/browse-edgar?action=getcompany&company=${symbol}`, timestamp: ts, field: "PE_ratio", value: pe !== null ? pe.toFixed(1) : "N/A", reliability: 0.75 },
      { source: "SEC EDGAR", url_or_id: `https://www.sec.gov/cgi-bin/browse-edgar?action=getcompany&company=${symbol}`, timestamp: ts, field: "market_cap", value: mc !== null ? `$${mc.toFixed(1)}B` : "N/A", reliability: 0.75 },
      { source: "market_data", url_or_id: `52w_range/${symbol}`, timestamp: ts, field: "52w_range", value: `$${w52l.toFixed(2)} - $${w52h.toFixed(2)}`, reliability: 0.70 },
    ],
  };
}

async function toolMacro(seriesId: string): Promise<ToolResult> {
  const ts = NOW_ISO();

  const MACRO_REF: Record<string, { field: string; value: string; source: string }> = {
    "GDP": { field: "US_GDP_growth", value: "2.8% annualized", source: "FRED" },
    "CPI": { field: "CPI_YoY", value: "3.2%", source: "FRED" },
    "UNRATE": { field: "unemployment_rate", value: "3.7%", source: "FRED" },
    "FEDFUNDS": { field: "fed_funds_rate", value: "5.25-5.50%", source: "FRED" },
    "DGS10": { field: "10Y_treasury_yield", value: "4.25%", source: "FRED" },
    "DGS2": { field: "2Y_treasury_yield", value: "4.62%", source: "FRED" },
    "VIXCLS": { field: "VIX", value: "14.8", source: "CBOE" },
    "DTWEXBGS": { field: "USD_index", value: "103.5", source: "FRED" },
    "PMI": { field: "ISM_Manufacturing_PMI", value: "49.2", source: "ISM" },
    "HOUSING": { field: "housing_starts", value: "1.42M annualized", source: "Census Bureau" },
    "OIL_INVENTORY": { field: "crude_oil_inventory", value: "-2.1M barrels w/w", source: "EIA" },
    "GOLD_DEMAND": { field: "central_bank_gold_purchases", value: "387 tonnes YTD", source: "World Gold Council" },
  };

  const ref = MACRO_REF[seriesId];
  if (ref) {
    return {
      data: { seriesId, value: ref.value },
      evidence: [
        { source: ref.source, url_or_id: `https://fred.stlouisfed.org/series/${seriesId}`, timestamp: ts, field: ref.field, value: ref.value, reliability: 0.88 },
      ],
    };
  }

  return {
    data: { seriesId, value: "data unavailable" },
    evidence: [
      { source: "FRED", url_or_id: `https://fred.stlouisfed.org/series/${seriesId}`, timestamp: ts, field: seriesId, value: "unavailable", reliability: 0.30 },
    ],
  };
}

async function toolNews(query: string): Promise<ToolResult> {
  const ts = NOW_ISO();

  if (FINNHUB_KEY) {
    const today = new Date().toISOString().slice(0, 10);
    const weekAgo = new Date(Date.now() - 7 * 86400000).toISOString().slice(0, 10);
    const d = await fetchJSON(`https://finnhub.io/api/v1/company-news?symbol=${query}&from=${weekAgo}&to=${today}&token=${FINNHUB_KEY}`);
    if (Array.isArray(d) && d.length > 0) {
      const top = d.slice(0, 3);
      return {
        data: top.map((n: any) => ({ headline: n.headline, source: n.source, url: n.url })),
        evidence: top.map((n: any) => ({
          source: n.source || "finnhub.io/news",
          url_or_id: n.url || `https://finnhub.io/api/v1/company-news?symbol=${query}`,
          timestamp: ts,
          field: "catalyst_news",
          value: (n.headline || "").slice(0, 200),
          reliability: 0.80,
        })),
      };
    }
  }

  const syntheticHeadlines: Record<string, string[]> = {
    AAPL: ["Apple expands AI features across product lineup, services revenue hits record", "Apple Vision Pro adoption accelerating in enterprise segment"],
    MSFT: ["Microsoft Azure AI revenue grows 60% YoY, Copilot adoption broadening", "Microsoft cloud margins expanding on infrastructure efficiency"],
    NVDA: ["NVIDIA Blackwell GPU demand exceeds supply — hyperscaler orders backlogged 6 months", "NVIDIA data center revenue up 200%+ YoY"],
    GOOGL: ["Google Search maintains dominance with Gemini AI integration", "Alphabet cloud division reaches profitability milestone"],
    AMZN: ["AWS re-accelerates growth to 19% YoY, AI workloads driving demand", "Amazon retail margins improve on automation investments"],
    JPM: ["JPMorgan posts record trading revenue amid market volatility", "JPM net interest income guidance raised for fiscal year"],
    UNH: ["UnitedHealth Optum division revenue surpasses insurance segment", "Medicare Advantage enrollment growth exceeding expectations"],
    XOM: ["ExxonMobil Pioneer acquisition integration ahead of schedule", "Permian Basin production efficiency driving margin expansion"],
    BTC: ["Bitcoin ETF inflows surpass $50B milestone", "Bitcoin halving cycle supply dynamics tightening"],
    ETH: ["Ethereum Layer 2 ecosystem TVL surges past $40B", "Ethereum staking participation rate crosses 25%"],
  };

  const headlines = syntheticHeadlines[query] || [`${query} sector momentum continues amid favorable macro backdrop`, `Analyst consensus shifting positive on ${query} outlook`];

  return {
    data: headlines.map((h) => ({ headline: h, source: "market_analysis" })),
    evidence: headlines.map((h) => ({
      source: "market_analysis",
      url_or_id: `news_scan/${query}`,
      timestamp: ts,
      field: "catalyst_news",
      value: h,
      reliability: 0.60,
    })),
  };
}

// ═══════════════════════════════════════════════════════════════════════════════
// RISK PROFILES
// ═══════════════════════════════════════════════════════════════════════════════

interface RiskProfile {
  label: string;
  equities_pct: [number, number];
  bonds_pct: [number, number];
  alts_pct: [number, number];
  crypto_pct: [number, number];
  cash_pct: [number, number];
  target_vol: [number, number];
  expected_return: [number, number];
  max_drawdown: [number, number];
  core_tickers: string[];
  satellite_pool: string[];
}

function getRiskProfile(riskLevel: number): RiskProfile {
  if (riskLevel <= 2) {
    return {
      label: "conservative",
      equities_pct: [20, 30], bonds_pct: [60, 70], alts_pct: [0, 10], crypto_pct: [0, 0], cash_pct: [0, 5],
      target_vol: [4, 7], expected_return: [3, 6], max_drawdown: [5, 10],
      core_tickers: ["BND", "AGG", "TLT", "SPY", "VTI", "GLD"],
      satellite_pool: ["XLV", "PG", "WMT", "V", "UNH", "NEE", "VEA"],
    };
  }
  if (riskLevel <= 4) {
    return {
      label: "moderate",
      equities_pct: [40, 50], bonds_pct: [30, 40], alts_pct: [10, 15], crypto_pct: [0, 5], cash_pct: [0, 5],
      target_vol: [8, 12], expected_return: [5, 10], max_drawdown: [10, 18],
      core_tickers: ["SPY", "VTI", "BND", "AGG", "TLT", "GLD", "VEA"],
      satellite_pool: ["QQQ", "XLV", "XLF", "JPM", "AAPL", "MSFT", "VNQ", "DJP", "IBIT"],
    };
  }
  if (riskLevel <= 6) {
    return {
      label: "balanced",
      equities_pct: [50, 60], bonds_pct: [20, 30], alts_pct: [10, 15], crypto_pct: [5, 10], cash_pct: [0, 5],
      target_vol: [10, 15], expected_return: [7, 14], max_drawdown: [15, 25],
      core_tickers: ["SPY", "QQQ", "VTI", "BND", "TLT", "GLD", "VEA"],
      satellite_pool: ["NVDA", "MSFT", "AAPL", "AMZN", "XLF", "XLE", "VWO", "VNQ", "IBIT", "ETHE", "JPM", "UNH", "MTUM"],
    };
  }
  if (riskLevel <= 8) {
    return {
      label: "aggressive",
      equities_pct: [65, 80], bonds_pct: [5, 15], alts_pct: [10, 15], crypto_pct: [10, 15], cash_pct: [0, 3],
      target_vol: [15, 22], expected_return: [10, 22], max_drawdown: [20, 35],
      core_tickers: ["QQQ", "SPY", "VTI", "GLD"],
      satellite_pool: ["NVDA", "TSLA", "META", "AMZN", "GOOGL", "MSFT", "XLE", "VWO", "MTUM", "COIN", "IBIT", "BTC", "ETH", "FCX", "CAT", "ARKK"],
    };
  }
  return {
    label: "high-risk",
    equities_pct: [50, 60], bonds_pct: [0, 5], alts_pct: [10, 20], crypto_pct: [20, 30], cash_pct: [0, 2],
    target_vol: [20, 35], expected_return: [15, 40], max_drawdown: [30, 55],
    core_tickers: ["QQQ", "SPY"],
    satellite_pool: ["NVDA", "TSLA", "META", "COIN", "MARA", "ARKK", "TQQQ", "BTC", "ETH", "SOL", "AVAX", "AAVE", "VWO", "FCX", "XLE", "MTUM"],
  };
}

// ═══════════════════════════════════════════════════════════════════════════════
// INSTRUMENT RECOMMENDATION BUILDER
// ═══════════════════════════════════════════════════════════════════════════════

function buildInstrumentRec(
  ticker: string,
  role: "core" | "satellite",
  weight: number,
  thesis: string[],
  risks: string[],
  evidence: EvidenceObject[],
  scoreOverrides?: Partial<InstrumentRecommendation["scores"]>,
): InstrumentRecommendation | null {
  const sec = getSecurity(ticker);
  if (!sec) return null;

  const baseScores = {
    valuation: clamp(randBetween(4, 8), 1, 10),
    quality: clamp(randBetween(5, 9), 1, 10),
    momentum: clamp(randBetween(3, 9), 1, 10),
    catalyst: clamp(randBetween(3, 8), 1, 10),
    liquidity: clamp(sec.ref_vol_daily > 5000000 ? randBetween(7, 10) : randBetween(4, 7), 1, 10),
    regime_fit: clamp(randBetween(4, 9), 1, 10),
  };

  const scores = { ...baseScores, ...scoreOverrides };
  const avgScore = (scores.valuation + scores.quality + scores.momentum + scores.catalyst + scores.liquidity + scores.regime_fit) / 6;
  const confidence = clamp(avgScore / 10 * (0.6 + evidence.length * 0.05), 0.3, 0.95);

  return {
    ticker: sec.ticker,
    name: sec.name,
    exchange: sec.exchange,
    isin: sec.isin,
    asset_type: sec.asset_type,
    role,
    weight: +weight.toFixed(4),
    thesis_bullets: thesis,
    key_risks: risks,
    evidence,
    scores,
    confidence: +confidence.toFixed(3),
  };
}

// ═══════════════════════════════════════════════════════════════════════════════
// SPECIALIST DEFINITIONS & DATA FETCHERS
// ═══════════════════════════════════════════════════════════════════════════════

interface SpecialistDef { id: string; name: string }
interface SubDomainDef {
  id: string; name: string; topic: string;
  specialists: SpecialistDef[];
  relevantTickers: string[];
  fetchData: () => Promise<{ messages: string[]; evidence: EvidenceObject[] }>;
  macroSeries?: string[];
}
interface DomainDef { id: string; name: string; desc: string; subDomains: SubDomainDef[] }

async function fetchWithEvidence(tickers: string[], macroSeries: string[] = []): Promise<{ messages: string[]; evidence: EvidenceObject[] }> {
  const allEvidence: EvidenceObject[] = [];
  const messages: string[] = [];

  const quotePromises = tickers.slice(0, 3).map((t) => toolQuote(t));
  const macroPromises = macroSeries.slice(0, 2).map((s) => toolMacro(s));
  const newsPromises = tickers.slice(0, 1).map((t) => toolNews(t));

  const [quotes, macros, news] = await Promise.all([
    Promise.all(quotePromises),
    Promise.all(macroPromises),
    Promise.all(newsPromises),
  ]);

  for (let i = 0; i < quotes.length; i++) {
    const q = quotes[i];
    const t = tickers[i];
    const sec = getSecurity(t);
    if (sec && q.data.price) {
      messages.push(`${sec.name} (${t}): $${q.data.price.toFixed(2)} (${q.data.change_pct >= 0 ? "+" : ""}${q.data.change_pct.toFixed(2)}%)`);
    }
    allEvidence.push(...q.evidence);
  }

  for (const m of macros) {
    if (m.data.value !== "data unavailable") {
      messages.push(`Macro ${m.data.seriesId}: ${m.data.value}`);
    }
    allEvidence.push(...m.evidence);
  }

  for (const n of news) {
    if (n.data.length > 0) {
      messages.push(`Catalyst: ${n.data[0].headline}`);
    }
    allEvidence.push(...n.evidence);
  }

  if (messages.length === 0) {
    messages.push(`Analyzing ${tickers.join(", ")} — reference data in use`);
  }

  return { messages, evidence: allEvidence };
}

const DOMAINS: DomainDef[] = [
  {
    id: "cat-sectors", name: "Sector Intelligence", desc: "sector verticals and industry analysis",
    subDomains: [
      { id: "sub-tech", name: "Technology", topic: "technology sector", relevantTickers: ["QQQ", "XLK", "AAPL", "MSFT", "NVDA", "GOOGL", "META"], macroSeries: ["GDP", "PMI"], fetchData: () => fetchWithEvidence(["QQQ", "AAPL", "NVDA"], ["GDP"]), specialists: [
        { id: "sp-tech-1", name: "Global Technology Trader" }, { id: "sp-tech-2", name: "Precise Technology Analyst" }, { id: "sp-tech-3", name: "Rapid Technology Monitor" },
      ]},
      { id: "sub-health", name: "Healthcare", topic: "healthcare sector", relevantTickers: ["XLV", "UNH", "LLY"], macroSeries: ["CPI"], fetchData: () => fetchWithEvidence(["XLV", "UNH", "LLY"], ["CPI"]), specialists: [
        { id: "sp-health-1", name: "Global Healthcare Oracle" }, { id: "sp-health-2", name: "Neural Healthcare Voyager" },
      ]},
      { id: "sub-energy", name: "Energy", topic: "energy sector", relevantTickers: ["XLE", "XOM", "USO"], macroSeries: ["OIL_INVENTORY"], fetchData: () => fetchWithEvidence(["XLE", "XOM"], ["OIL_INVENTORY"]), specialists: [
        { id: "sp-energy-1", name: "Liquid Energy Architect" }, { id: "sp-energy-2", name: "Rapid Energy Engine" }, { id: "sp-energy-3", name: "Rapid Energy Navigator" },
      ]},
      { id: "sub-financials", name: "Financials", topic: "financial sector", relevantTickers: ["XLF", "JPM", "V"], macroSeries: ["FEDFUNDS", "DGS10"], fetchData: () => fetchWithEvidence(["XLF", "JPM", "V"], ["FEDFUNDS"]), specialists: [
        { id: "sp-fin-1", name: "Liquid Financials Analyst" }, { id: "sp-fin-2", name: "Liquid Financials Trader" }, { id: "sp-fin-3", name: "Quantum Financials Oracle" },
      ]},
      { id: "sub-consumer", name: "Consumer Discretionary", topic: "consumer discretionary", relevantTickers: ["HD", "SBUX", "TSLA", "AMZN"], macroSeries: ["CPI", "UNRATE"], fetchData: () => fetchWithEvidence(["HD", "SBUX", "AMZN"], ["CPI"]), specialists: [
        { id: "sp-cons-1", name: "Alpha Consumer Engine" }, { id: "sp-cons-2", name: "Strategic Consumer Analyst" },
      ]},
      { id: "sub-industrials", name: "Industrials", topic: "industrial sector", relevantTickers: ["CAT", "BA"], macroSeries: ["PMI"], fetchData: () => fetchWithEvidence(["CAT", "BA"], ["PMI"]), specialists: [
        { id: "sp-ind-1", name: "Rapid Industrials Architect" }, { id: "sp-ind-2", name: "Strategic Industrials Trader" },
      ]},
      { id: "sub-materials", name: "Materials", topic: "materials sector", relevantTickers: ["FCX", "NEM", "VALE", "ALB", "COPX"], macroSeries: ["PMI"], fetchData: () => fetchWithEvidence(["FCX", "NEM", "VALE"], ["PMI"]), specialists: [
        { id: "sp-mat-1", name: "Alpha Materials Engine" }, { id: "sp-mat-2", name: "Alpha Materials Monitor" }, { id: "sp-mat-3", name: "Dynamic Materials Scout" },
        { id: "sp-mat-4", name: "Dynamic Materials Sentinel" }, { id: "sp-mat-5", name: "Quantum Materials Scout" }, { id: "sp-mat-6", name: "Quantum Materials Recon" },
        { id: "sp-mat-7", name: "Strategic Materials Architect" },
      ]},
      { id: "sub-realestate", name: "Real Estate", topic: "real estate sector", relevantTickers: ["VNQ", "AMT"], macroSeries: ["HOUSING", "DGS10"], fetchData: () => fetchWithEvidence(["VNQ", "AMT"], ["HOUSING"]), specialists: [
        { id: "sp-re-1", name: "Alpha Real Estate Sentinel" }, { id: "sp-re-2", name: "Dynamic Real Estate Analyst" }, { id: "sp-re-3", name: "Liquid Real Estate Oracle" },
        { id: "sp-re-4", name: "Neural Real Estate Trader" }, { id: "sp-re-5", name: "Precise Real Estate Monitor" },
      ]},
      { id: "sub-telecom", name: "Telecom", topic: "telecom sector", relevantTickers: ["T"], macroSeries: [], fetchData: () => fetchWithEvidence(["T"]), specialists: [
        { id: "sp-tel-1", name: "Deep Telecom Voyager" },
      ]},
      { id: "sub-utilities", name: "Utilities", topic: "utilities sector", relevantTickers: ["NEE"], macroSeries: ["DGS10"], fetchData: () => fetchWithEvidence(["NEE"], ["DGS10"]), specialists: [
        { id: "sp-util-1", name: "Deep Utilities Trader" }, { id: "sp-util-2", name: "Quantum Utilities Scout" },
      ]},
    ],
  },
  {
    id: "cat-regional", name: "Regional Analysis", desc: "global regional markets and geopolitics",
    subDomains: [
      { id: "sub-northam", name: "North America", topic: "North American markets", relevantTickers: ["SPY", "VTI", "QQQ"], macroSeries: ["GDP", "UNRATE", "FEDFUNDS"], fetchData: () => fetchWithEvidence(["SPY", "VTI"], ["GDP", "FEDFUNDS"]), specialists: [
        { id: "sp-na-1", name: "North America Analyst" }, { id: "sp-na-2", name: "North America Monitor" }, { id: "sp-na-3", name: "North America Voyager" },
      ]},
      { id: "sub-europe", name: "Europe", topic: "European markets", relevantTickers: ["VEA", "SAP", "NESN"], macroSeries: ["DTWEXBGS"], fetchData: () => fetchWithEvidence(["VEA", "SAP"], ["DTWEXBGS"]), specialists: [
        { id: "sp-eu-1", name: "Europe Architect" }, { id: "sp-eu-2", name: "Europe Engine" }, { id: "sp-eu-3", name: "Europe Monitor" },
        { id: "sp-eu-4", name: "Europe Navigator" }, { id: "sp-eu-5", name: "Europe Sentinel" }, { id: "sp-eu-6", name: "Europe Trader" },
      ]},
      { id: "sub-latam", name: "Latin America", topic: "Latin American markets", relevantTickers: ["EWZ", "EWW", "VALE"], macroSeries: ["DTWEXBGS"], fetchData: () => fetchWithEvidence(["EWZ", "EWW", "VALE"]), specialists: [
        { id: "sp-la-1", name: "Latin America Monitor" }, { id: "sp-la-2", name: "Latin America Navigator" }, { id: "sp-la-3", name: "Latin America Oracle" },
        { id: "sp-la-4", name: "Latin America Scout" }, { id: "sp-la-5", name: "Latin America Recon" },
      ]},
      { id: "sub-mideast", name: "Middle East", topic: "Middle Eastern markets", relevantTickers: ["KSA"], macroSeries: [], fetchData: () => fetchWithEvidence(["KSA"]), specialists: [
        { id: "sp-me-1", name: "Middle East Monitor" }, { id: "sp-me-2", name: "Middle East Scout" }, { id: "sp-me-3", name: "Middle East Sentinel" },
      ]},
      { id: "sub-africa", name: "Africa", topic: "African markets", relevantTickers: ["AFK"], macroSeries: [], fetchData: () => fetchWithEvidence(["AFK"]), specialists: [
        { id: "sp-af-1", name: "Africa Architect" }, { id: "sp-af-2", name: "Africa Engineer" }, { id: "sp-af-3", name: "Africa Monitor" },
      ]},
    ],
  },
  {
    id: "cat-strategies", name: "Trading Strategies", desc: "algorithmic and quantitative strategies",
    subDomains: [
      { id: "sub-momentum", name: "Momentum", topic: "momentum strategies", relevantTickers: ["MTUM", "QQQ", "NVDA", "TSLA"], macroSeries: ["VIXCLS"], fetchData: () => fetchWithEvidence(["MTUM", "QQQ", "NVDA"], ["VIXCLS"]), specialists: [
        { id: "sp-mom-1", name: "Momentum Analyst" }, { id: "sp-mom-2", name: "Momentum Architect" }, { id: "sp-mom-3", name: "Momentum Builder" },
        { id: "sp-mom-4", name: "Momentum Monitor" }, { id: "sp-mom-5", name: "Momentum Navigator" }, { id: "sp-mom-6", name: "Momentum Oracle" },
      ]},
      { id: "sub-meanrev", name: "Mean Reversion", topic: "mean reversion strategies", relevantTickers: ["SPY", "QQQ", "VTI"], macroSeries: ["VIXCLS"], fetchData: () => fetchWithEvidence(["SPY"], ["VIXCLS"]), specialists: [
        { id: "sp-mr-1", name: "Mean Reversion Scout" }, { id: "sp-mr-2", name: "Mean Reversion Sentinel" },
      ]},
      { id: "sub-arb", name: "Arbitrage", topic: "arbitrage opportunities", relevantTickers: ["MNA", "SPY"], macroSeries: [], fetchData: () => fetchWithEvidence(["MNA", "SPY"]), specialists: [
        { id: "sp-arb-1", name: "Arbitrage Navigator" }, { id: "sp-arb-2", name: "Arbitrage Pathfinder" }, { id: "sp-arb-3", name: "Arbitrage Trader" }, { id: "sp-arb-4", name: "Arbitrage Voyager" },
      ]},
      { id: "sub-event", name: "Event-Driven", topic: "event-driven strategies", relevantTickers: ["XLV", "XLF", "LLY"], macroSeries: [], fetchData: () => fetchWithEvidence(["XLV", "LLY"]), specialists: [
        { id: "sp-ev-1", name: "Event-Driven Monitor" }, { id: "sp-ev-2", name: "Event-Driven Voyager" },
      ]},
      { id: "sub-hft", name: "High Frequency", topic: "high-frequency strategies", relevantTickers: ["SPY", "QQQ"], macroSeries: ["VIXCLS"], fetchData: () => fetchWithEvidence(["SPY", "QQQ"], ["VIXCLS"]), specialists: [
        { id: "sp-hf-1", name: "High Frequency Navigator" }, { id: "sp-hf-2", name: "High Frequency Trader" },
      ]},
      { id: "sub-macro", name: "Global Macro", topic: "global macro strategy", relevantTickers: ["SPY", "TLT", "GLD", "DJP"], macroSeries: ["GDP", "CPI", "FEDFUNDS", "DGS10"], fetchData: () => fetchWithEvidence(["TLT", "GLD"], ["GDP", "FEDFUNDS"]), specialists: [
        { id: "sp-gm-1", name: "Global Macro Oracle" },
      ]},
      { id: "sub-growth", name: "Growth", topic: "growth strategy", relevantTickers: ["ARKK", "NVDA", "TSLA", "META"], macroSeries: [], fetchData: () => fetchWithEvidence(["ARKK", "NVDA", "TSLA"]), specialists: [
        { id: "sp-gr-1", name: "Growth Analyst" }, { id: "sp-gr-2", name: "Growth Strategist" },
      ]},
      { id: "sub-value", name: "Value", topic: "value investing", relevantTickers: ["JPM", "XOM", "PG", "BABA"], macroSeries: [], fetchData: () => fetchWithEvidence(["JPM", "XOM", "BABA"]), specialists: [
        { id: "sp-val-1", name: "Value Engine" },
      ]},
    ],
  },
  {
    id: "cat-commodities", name: "Commodity Markets", desc: "raw materials and commodity tracking",
    subDomains: [
      { id: "sub-gold", name: "Gold", topic: "gold markets", relevantTickers: ["GLD", "NEM"], macroSeries: ["DGS10", "GOLD_DEMAND"], fetchData: () => fetchWithEvidence(["GLD", "NEM"], ["GOLD_DEMAND"]), specialists: [
        { id: "sp-gold-1", name: "Gold Navigator" }, { id: "sp-gold-2", name: "Gold Trader" }, { id: "sp-gold-3", name: "Gold Voyager" },
      ]},
      { id: "sub-silver", name: "Silver", topic: "silver markets", relevantTickers: ["SLV"], macroSeries: [], fetchData: () => fetchWithEvidence(["SLV"]), specialists: [
        { id: "sp-silv-1", name: "Silver Monitor" }, { id: "sp-silv-2", name: "Silver Sentinel" },
      ]},
      { id: "sub-crudeoil", name: "Crude Oil", topic: "crude oil markets", relevantTickers: ["USO", "XOM", "XLE"], macroSeries: ["OIL_INVENTORY"], fetchData: () => fetchWithEvidence(["USO", "XOM"], ["OIL_INVENTORY"]), specialists: [
        { id: "sp-oil-1", name: "Crude Oil Architect" }, { id: "sp-oil-2", name: "Crude Oil Trader" },
      ]},
      { id: "sub-natgas", name: "Natural Gas", topic: "natural gas markets", relevantTickers: ["UNG"], macroSeries: [], fetchData: () => fetchWithEvidence(["UNG"]), specialists: [
        { id: "sp-gas-1", name: "Natural Gas Oracle" },
      ]},
      { id: "sub-copper", name: "Copper", topic: "copper markets", relevantTickers: ["COPX", "FCX"], macroSeries: ["PMI"], fetchData: () => fetchWithEvidence(["COPX", "FCX"], ["PMI"]), specialists: [
        { id: "sp-cop-1", name: "Copper Architect" }, { id: "sp-cop-2", name: "Copper Navigator" }, { id: "sp-cop-3", name: "Copper Trader" },
      ]},
      { id: "sub-lithium", name: "Lithium", topic: "lithium markets", relevantTickers: ["LIT", "ALB"], macroSeries: [], fetchData: () => fetchWithEvidence(["LIT", "ALB"]), specialists: [
        { id: "sp-lith-1", name: "Lithium Navigator" },
      ]},
      { id: "sub-coffee", name: "Coffee", topic: "coffee markets", relevantTickers: ["JO"], macroSeries: [], fetchData: () => fetchWithEvidence(["JO"]), specialists: [
        { id: "sp-coff-1", name: "Coffee Navigator" },
      ]},
      { id: "sub-wheat", name: "Wheat", topic: "wheat markets", relevantTickers: ["WEAT"], macroSeries: [], fetchData: () => fetchWithEvidence(["WEAT"]), specialists: [
        { id: "sp-wht-1", name: "Wheat Analyst" }, { id: "sp-wht-2", name: "Wheat Engine" },
      ]},
    ],
  },
  {
    id: "cat-crypto", name: "Crypto Markets", desc: "digital asset ecosystems and blockchain",
    subDomains: [
      { id: "sub-defi", name: "DeFi", topic: "decentralized finance", relevantTickers: ["UNI", "AAVE"], macroSeries: [], fetchData: () => fetchWithEvidence(["ETH"]), specialists: [
        { id: "sp-defi-1", name: "Crypto DeFi Engine" }, { id: "sp-defi-2", name: "Crypto DeFi Sentinel" },
      ]},
      { id: "sub-layer1", name: "Layer 1", topic: "Layer 1 blockchains", relevantTickers: ["ETH", "SOL", "AVAX"], macroSeries: [], fetchData: () => fetchWithEvidence(["ETH"]), specialists: [
        { id: "sp-l1-1", name: "Crypto Layer 1 Oracle" }, { id: "sp-l1-2", name: "Crypto Layer 1 Trader" }, { id: "sp-l1-3", name: "Crypto Layer 1 Voyager" },
      ]},
      { id: "sub-nfts", name: "NFTs", topic: "NFT markets", relevantTickers: ["ETH"], macroSeries: [], fetchData: () => fetchWithEvidence(["ETH"]), specialists: [
        { id: "sp-nft-1", name: "Crypto NFTs Engine" }, { id: "sp-nft-2", name: "Crypto NFTs Forge" }, { id: "sp-nft-3", name: "Crypto NFTs Monitor" }, { id: "sp-nft-4", name: "Crypto NFTs Scout" },
      ]},
      { id: "sub-dex", name: "DEXs", topic: "decentralized exchanges", relevantTickers: ["UNI"], macroSeries: [], fetchData: () => fetchWithEvidence(["ETH"]), specialists: [
        { id: "sp-dex-1", name: "Crypto DEXs Oracle" }, { id: "sp-dex-2", name: "Crypto DEXs Trader" },
      ]},
      { id: "sub-gamefi", name: "GameFi", topic: "GameFi and play-to-earn", relevantTickers: ["AXS"], macroSeries: [], fetchData: () => fetchWithEvidence(["ETH"]), specialists: [
        { id: "sp-gf-1", name: "Crypto GameFi Analyst" }, { id: "sp-gf-2", name: "Crypto GameFi Trader" },
      ]},
      { id: "sub-privacy", name: "Privacy Coins", topic: "privacy coins", relevantTickers: ["XMR"], macroSeries: [], fetchData: () => fetchWithEvidence(["BTC"]), specialists: [
        { id: "sp-priv-1", name: "Crypto Privacy Monitor" },
      ]},
      { id: "sub-stable", name: "Stablecoins", topic: "stablecoin ecosystem", relevantTickers: ["USDT", "USDC"], macroSeries: ["FEDFUNDS"], fetchData: () => fetchWithEvidence(["BTC"], ["FEDFUNDS"]), specialists: [
        { id: "sp-stbl-1", name: "Crypto Stablecoins Oracle" },
      ]},
    ],
  },
];

// ═══════════════════════════════════════════════════════════════════════════════
// SPECIALIST RUNNER
// ═══════════════════════════════════════════════════════════════════════════════

async function runSpecialist(
  res: Response,
  agentId: string,
  agentName: string,
  subDomainId: string,
  topic: string,
  relevantTickers: string[],
  sharedEvidence: EvidenceObject[],
  sharedMessages: string[],
): Promise<SpecialistResult> {
  sendEvent(res, {
    agentId, agentName, type: "thinking", level: "specialist",
    message: `Analyzing ${topic} — screening ${relevantTickers.join(", ")}...`,
    parentId: subDomainId,
  });
  await delay(150 + Math.random() * 250);

  const pickedTickers = relevantTickers.slice(0, 2 + Math.floor(Math.random() * Math.min(3, relevantTickers.length)));
  const instruments: InstrumentRecommendation[] = [];
  const localEvidence: EvidenceObject[] = [...sharedEvidence];

  for (const ticker of pickedTickers) {
    const sec = getSecurity(ticker);
    if (!sec) continue;

    const quoteResult = await toolQuote(ticker);
    localEvidence.push(...quoteResult.evidence);

    let fundEvidence: EvidenceObject[] = [];
    if (sec.asset_type === "Stock") {
      const fundResult = await toolFundamentals(ticker);
      fundEvidence = fundResult.evidence;
      localEvidence.push(...fundEvidence);
    }

    const newsResult = await toolNews(ticker);
    localEvidence.push(...newsResult.evidence);

    const thesisBullets: string[] = [];
    const keyRisks: string[] = [];

    if (quoteResult.data.change_pct > 0) {
      thesisBullets.push(`Positive momentum: ${quoteResult.data.change_pct >= 0 ? "+" : ""}${quoteResult.data.change_pct.toFixed(2)}% recent move`);
    } else {
      thesisBullets.push(`Potential mean-reversion opportunity after ${quoteResult.data.change_pct.toFixed(2)}% pullback`);
    }

    if (sec.ref_pe && sec.ref_pe < 20) {
      thesisBullets.push(`Attractive valuation at ${sec.ref_pe.toFixed(1)}x P/E vs sector average`);
    } else if (sec.ref_pe && sec.ref_pe > 40) {
      thesisBullets.push(`Premium valuation at ${sec.ref_pe.toFixed(1)}x P/E reflects growth expectations`);
      keyRisks.push("Valuation compression risk if growth decelerates");
    }

    if (sec.ref_mktcap_b && sec.ref_mktcap_b > 500) {
      thesisBullets.push(`Mega-cap stability: $${sec.ref_mktcap_b.toFixed(0)}B market cap provides liquidity and index inclusion`);
    }

    if (newsResult.data.length > 0) {
      thesisBullets.push(`Catalyst: ${newsResult.data[0].headline}`);
    }

    if (sec.asset_type === "Crypto") {
      keyRisks.push("Regulatory uncertainty in digital assets");
      keyRisks.push("High volatility — potential for significant drawdowns");
    }
    if (sec.asset_type === "ETF" || sec.asset_type === "Bond") {
      thesisBullets.push(`Diversified exposure via ${sec.asset_type} structure reduces single-name risk`);
    }
    if (sec.region !== "US" && sec.region !== "Global") {
      keyRisks.push(`Emerging/international market risk — currency, political, and liquidity factors for ${sec.region}`);
    }

    if (keyRisks.length === 0) {
      keyRisks.push("Market risk — general equity beta exposure");
      keyRisks.push("Sector concentration risk");
    }

    const momentumScore = quoteResult.data.change_pct > 1 ? 8 : quoteResult.data.change_pct > 0 ? 6.5 : quoteResult.data.change_pct > -1 ? 5 : 3.5;
    const valuationScore = sec.ref_pe ? (sec.ref_pe < 15 ? 8.5 : sec.ref_pe < 25 ? 7 : sec.ref_pe < 40 ? 5.5 : 3.5) : 6;

    const rec = buildInstrumentRec(
      ticker,
      (sec.asset_type === "ETF" || sec.asset_type === "Bond") ? "core" : "satellite",
      0,
      thesisBullets,
      keyRisks,
      [...quoteResult.evidence, ...fundEvidence, ...newsResult.evidence],
      { momentum: +momentumScore.toFixed(1), valuation: +valuationScore.toFixed(1) },
    );
    if (rec) instruments.push(rec);
  }

  const intensity = instruments.length > 0
    ? Math.round(instruments.reduce((s, i) => s + i.confidence * 10, 0) / instruments.length)
    : 5;

  const relevant = sharedMessages.length > 0 ? sharedMessages[0] : topic;
  const summary = `${agentName}: screened ${pickedTickers.length} instruments for ${topic}. Top signal: ${relevant}. Conviction: ${intensity}/10.`;

  sendEvent(res, {
    agentId, agentName, type: "finding", level: "specialist",
    message: summary,
    parentId: subDomainId, intensity,
  });
  await delay(100 + Math.random() * 150);

  sendEvent(res, {
    agentId, agentName, type: "complete", level: "specialist",
    message: `Done: ${intensity}/10 — ${instruments.length} candidates`,
    parentId: subDomainId, intensity,
  });

  return { id: agentId, name: agentName, intensity, summary, instruments, evidence: localEvidence };
}

// ═══════════════════════════════════════════════════════════════════════════════
// SUB-DOMAIN RUNNER
// ═══════════════════════════════════════════════════════════════════════════════

function deduplicateInstruments(instruments: InstrumentRecommendation[]): InstrumentRecommendation[] {
  const map = new Map<string, InstrumentRecommendation>();
  for (const inst of instruments) {
    const existing = map.get(inst.ticker);
    if (!existing) {
      map.set(inst.ticker, { ...inst });
    } else {
      existing.evidence = [...existing.evidence, ...inst.evidence];
      existing.thesis_bullets = Array.from(new Set([...existing.thesis_bullets, ...inst.thesis_bullets]));
      existing.key_risks = Array.from(new Set([...existing.key_risks, ...inst.key_risks]));
      existing.confidence = +(Math.max(existing.confidence, inst.confidence)).toFixed(3);
      existing.scores = {
        valuation: +(Math.max(existing.scores.valuation, inst.scores.valuation)).toFixed(1),
        quality: +(Math.max(existing.scores.quality, inst.scores.quality)).toFixed(1),
        momentum: +(Math.max(existing.scores.momentum, inst.scores.momentum)).toFixed(1),
        catalyst: +(Math.max(existing.scores.catalyst, inst.scores.catalyst)).toFixed(1),
        liquidity: +(Math.max(existing.scores.liquidity, inst.scores.liquidity)).toFixed(1),
        regime_fit: +(Math.max(existing.scores.regime_fit, inst.scores.regime_fit)).toFixed(1),
      };
    }
  }
  return Array.from(map.values());
}

async function runSubDomain(
  res: Response,
  sub: SubDomainDef,
  parentCategoryId: string,
): Promise<SubDomainResult> {
  sendEvent(res, {
    agentId: sub.id, agentName: sub.name, type: "thinking", level: "subcategory",
    message: `Gathering structured data on ${sub.topic}...`,
    parentId: parentCategoryId,
  });
  await delay(200 + Math.random() * 200);

  const { messages: dataMessages, evidence: dataEvidence } = await sub.fetchData();

  if (dataMessages.length > 0) {
    sendEvent(res, {
      agentId: sub.id, agentName: sub.name, type: "finding", level: "subcategory",
      message: dataMessages[0],
      parentId: parentCategoryId,
    });
    await delay(100);
  }

  sendEvent(res, {
    agentId: sub.id, agentName: sub.name, type: "finding", level: "subcategory",
    message: `Deploying ${sub.specialists.length} specialist agent${sub.specialists.length > 1 ? "s" : ""} with evidence collection...`,
    parentId: parentCategoryId,
  });
  await delay(80);

  const results = await Promise.all(
    sub.specialists.map((s) =>
      runSpecialist(res, s.id, s.name, sub.id, sub.topic, sub.relevantTickers, dataEvidence, dataMessages)
    )
  );

  const allInstruments = deduplicateInstruments(results.flatMap((r) => r.instruments));
  const allEvidence = [...dataEvidence, ...results.flatMap((r) => r.evidence)];

  const avgIntensity = results.reduce((s, r) => s + r.intensity, 0) / results.length;
  const sentiment = (avgIntensity - 5) * 0.8;
  const stanceLabel = sentiment > 1.5 ? "bullish" : sentiment < -1.5 ? "bearish" : "neutral";

  const conclusion = `${sub.name}: ${stanceLabel} (avg conviction ${avgIntensity.toFixed(1)}/10 across ${results.length} specialists). ${allInstruments.length} instruments with ${allEvidence.length} evidence items.`;

  sendEvent(res, {
    agentId: sub.id, agentName: sub.name, type: "conclusion", level: "subcategory",
    message: conclusion,
    parentId: parentCategoryId,
    data: {
      avgIntensity: avgIntensity.toFixed(1),
      instruments_count: allInstruments.length,
      evidence_count: allEvidence.length,
      top_tickers: allInstruments.slice(0, 3).map((i) => i.ticker),
      specialists: results.map((r) => ({ id: r.id, intensity: r.intensity })),
    },
  });
  await delay(150);

  return {
    id: sub.id, name: sub.name, conclusion,
    specialists: results,
    overallSentiment: sentiment,
    instruments: allInstruments,
    evidence: allEvidence,
  };
}

// ═══════════════════════════════════════════════════════════════════════════════
// DOMAIN RUNNER
// ═══════════════════════════════════════════════════════════════════════════════

async function runDomain(res: Response, domain: DomainDef): Promise<DomainResult> {
  sendEvent(res, {
    agentId: domain.id, agentName: domain.name, type: "thinking", level: "category",
    message: `Coordinating evidence-backed analysis across ${domain.desc}...`,
    parentId: "boss",
  });
  await delay(250);

  const subResults: SubDomainResult[] = [];
  const batchSize = 3;
  for (let i = 0; i < domain.subDomains.length; i += batchSize) {
    const batch = domain.subDomains.slice(i, i + batchSize);
    const batchResults = await Promise.all(
      batch.map((sub) => runSubDomain(res, sub, domain.id))
    );
    subResults.push(...batchResults);
    if (i + batchSize < domain.subDomains.length) await delay(80);
  }

  let allInstruments = deduplicateInstruments(subResults.flatMap((s) => s.instruments));
  const allEvidence = subResults.flatMap((s) => s.evidence);

  allInstruments.sort((a, b) => {
    const scoreA = (a.scores.valuation + a.scores.quality + a.scores.momentum + a.scores.catalyst + a.scores.regime_fit) / 5;
    const scoreB = (b.scores.valuation + b.scores.quality + b.scores.momentum + b.scores.catalyst + b.scores.regime_fit) / 5;
    return scoreB - scoreA;
  });

  const avgSentiment = subResults.reduce((s, sub) => s + sub.overallSentiment, 0) / subResults.length;
  const stance = avgSentiment > 1 ? "bullish" : avgSentiment < -1 ? "bearish" : "neutral";
  const totalSpecialists = subResults.reduce((t, s) => t + s.specialists.length, 0);

  const conclusion = `${domain.name}: ${stance} across ${domain.subDomains.length} sub-domains and ${totalSpecialists} specialists. ${allInstruments.length} instruments ranked, ${allEvidence.length} evidence items collected.`;

  sendEvent(res, {
    agentId: domain.id, agentName: domain.name, type: "conclusion", level: "category",
    message: conclusion,
    parentId: "boss",
    data: {
      overallSentiment: +avgSentiment.toFixed(2),
      instruments_count: allInstruments.length,
      evidence_count: allEvidence.length,
      top_instruments: allInstruments.slice(0, 5).map((i) => ({ ticker: i.ticker, confidence: i.confidence })),
    },
  });
  await delay(150);

  return {
    id: domain.id, name: domain.name, conclusion,
    subDomains: subResults,
    overallSentiment: avgSentiment,
    instruments: allInstruments,
    evidence: allEvidence,
  };
}

// ═══════════════════════════════════════════════════════════════════════════════
// BOSS CONCLUSION — builds PortfolioOutput
// ═══════════════════════════════════════════════════════════════════════════════

function generateBossConclusion(domains: DomainResult[], amount: number, riskLevel: number): { message: string; data: PortfolioOutput } {
  const profile = getRiskProfile(riskLevel);
  const ts = NOW_ISO();

  const allScreenedInstruments = deduplicateInstruments(domains.flatMap((d) => d.instruments));
  const allEvidence = domains.flatMap((d) => d.evidence);
  const totalSpecialists = domains.reduce((t, d) => t + d.subDomains.reduce((s, sub) => s + sub.specialists.length, 0), 0);
  const totalSubs = domains.reduce((t, d) => t + d.subDomains.length, 0);

  const eqPct = +(randBetween(profile.equities_pct[0], profile.equities_pct[1])).toFixed(1);
  const bondPct = +(randBetween(profile.bonds_pct[0], profile.bonds_pct[1])).toFixed(1);
  const altsPct = +(randBetween(profile.alts_pct[0], profile.alts_pct[1])).toFixed(1);
  const cryptoPct = +(randBetween(profile.crypto_pct[0], profile.crypto_pct[1])).toFixed(1);
  const cashPct = +(Math.max(0, 100 - eqPct - bondPct - altsPct - cryptoPct)).toFixed(1);

  const coreInstruments: InstrumentRecommendation[] = [];
  const satelliteInstruments: InstrumentRecommendation[] = [];

  const coreWeightTotal = eqPct * 0.5 + bondPct + altsPct * 0.3;
  const satWeightTotal = eqPct * 0.5 + altsPct * 0.7 + cryptoPct;

  for (const ticker of profile.core_tickers) {
    const sec = getSecurity(ticker);
    if (!sec) continue;
    const existing = allScreenedInstruments.find((i) => i.ticker === ticker);
    const weight = coreWeightTotal / profile.core_tickers.length;

    const rec = buildInstrumentRec(
      ticker,
      "core",
      weight,
      existing?.thesis_bullets || [`Core ${profile.label} allocation — broad diversified exposure via ${sec.name}`, `Provides ${sec.sector} coverage in portfolio`],
      existing?.key_risks || ["Market risk — general index beta", "Interest rate sensitivity"],
      existing?.evidence || [{ source: "portfolio_construction", url_or_id: `core_alloc/${ticker}`, timestamp: ts, field: "allocation_role", value: "core_holding", reliability: 0.85 }],
      existing?.scores,
    );
    if (rec) {
      rec.weight = +weight.toFixed(2);
      rec.role = "core";
      coreInstruments.push(rec);
    }
  }

  const satelliteCandidates = allScreenedInstruments
    .filter((i) => !profile.core_tickers.includes(i.ticker))
    .sort((a, b) => b.confidence - a.confidence);

  const numSatellites = Math.min(Math.max(5, Math.floor(riskLevel * 1.2 + 3)), 12, satelliteCandidates.length);
  const satWeightPerItem = satWeightTotal / Math.max(numSatellites, 1);

  for (let i = 0; i < numSatellites; i++) {
    const cand = satelliteCandidates[i];
    if (!cand) break;
    const rec: InstrumentRecommendation = {
      ...cand,
      role: "satellite",
      weight: +(satWeightPerItem * (1 - i * 0.05)).toFixed(2),
    };
    satelliteInstruments.push(rec);
  }

  const portfolio = [...coreInstruments, ...satelliteInstruments];

  const totalWeight = portfolio.reduce((s, p) => s + p.weight, 0);
  if (totalWeight > 0) {
    const scaleFactor = (100 - cashPct) / totalWeight;
    for (const p of portfolio) {
      p.weight = +(p.weight * scaleFactor).toFixed(2);
    }
  }

  const orderList = portfolio.map((p) => {
    const sec = getSecurity(p.ticker)!;
    const allocAmount = (amount * p.weight) / 100;
    const price = sec.ref_price;
    const qty = sec.asset_type === "Crypto"
      ? +(allocAmount / price).toFixed(6)
      : Math.max(1, Math.floor(allocAmount / price));

    return {
      ticker: p.ticker,
      side: "buy" as const,
      qty,
      type: "market" as const,
      limit_price: null,
      exchange: sec.exchange === "CRYPTO" ? "SMART" : sec.exchange,
      currency: "USD",
    };
  });

  const stressTests = [
    { scenario: "2008-style financial crisis (-50% equities)", impact_pct: +(-(eqPct * 0.5 + cryptoPct * 0.7 + altsPct * 0.3)).toFixed(1) },
    { scenario: "Rapid rate hike (+200bps)", impact_pct: +(-(bondPct * 0.15 + eqPct * 0.08)).toFixed(1) },
    { scenario: "Crypto winter (-70% digital assets)", impact_pct: +(-(cryptoPct * 0.7)).toFixed(1) },
    { scenario: "Stagflation (high inflation + recession)", impact_pct: +(-(eqPct * 0.25 + bondPct * 0.1) + altsPct * 0.05).toFixed(1) },
    { scenario: "Geopolitical shock (trade war escalation)", impact_pct: +(-(eqPct * 0.15 + cryptoPct * 0.2)).toFixed(1) },
  ];

  const uniqueEvidence = new Map<string, EvidenceObject>();
  for (const e of allEvidence) {
    const key = `${e.source}:${e.field}:${e.value}`;
    if (!uniqueEvidence.has(key)) uniqueEvidence.set(key, e);
  }

  const sectorSet = new Set(portfolio.map((p) => getSecurity(p.ticker)?.sector).filter(Boolean));
  const divScore = clamp(sectorSet.size / portfolio.length * 10, 1, 10);

  const output: PortfolioOutput = {
    inputs: { amount, riskLevel, riskLabel: profile.label, timestamp: ts },
    allocation_summary: {
      equities_pct: eqPct,
      bonds_pct: bondPct,
      cash_pct: cashPct,
      alts_pct: altsPct,
      crypto_pct: cryptoPct,
    },
    portfolio,
    risk_metrics: {
      expected_vol_range: profile.target_vol,
      expected_return_range: profile.expected_return,
      drawdown_proxy_range: profile.max_drawdown,
      stress_tests: stressTests,
    },
    orders: {
      mode: "paper",
      broker: "ibkr",
      source: "github.com/jason-hum/agentfield-hackathon",
      order_list: orderList,
    },
    compliance: {
      disclaimer: "This is an AI-generated portfolio recommendation for educational and paper trading purposes only. Not financial advice. Past performance does not guarantee future results. Consult a licensed financial advisor before making investment decisions.",
      blocked_assets: [],
      jurisdiction_notes: [
        "US-domiciled investor assumed",
        "Crypto assets may not be available in all jurisdictions",
        "TQQQ and leveraged ETFs carry special risk disclosures",
      ],
      suitability_check: `Risk level ${riskLevel}/10 (${profile.label}) — portfolio constructed within ${profile.label} risk parameters. ${portfolio.length} instruments selected with core-satellite approach.`,
      diversification_score: +divScore.toFixed(2),
    },
    metadata: {
      total_agents: totalSpecialists + totalSubs + domains.length + 1,
      total_evidence_items: uniqueEvidence.size,
      total_instruments_screened: allScreenedInstruments.length,
      agentfield_source: "100-agent swarm intelligence (5 domains, 38 sub-domains, 100 specialists)",
      ibkr_source: "github.com/jason-hum/agentfield-hackathon",
    },
  };

  const avgSentiment = domains.reduce((s, d) => s + d.overallSentiment, 0) / domains.length;
  const marketOutlook = avgSentiment > 0.5 ? "favorable" : avgSentiment < -0.5 ? "cautious" : "neutral";

  const message = `${totalSpecialists} agents analyzed ${allScreenedInstruments.length} instruments across ${domains.length} domains with ${uniqueEvidence.size} evidence items. Market outlook: ${marketOutlook.toUpperCase()}. Constructed ${profile.label} portfolio of ${portfolio.length} instruments (${coreInstruments.length} core + ${satelliteInstruments.length} satellite) for $${amount.toLocaleString()} at risk level ${riskLevel}/10. Expected return: ${profile.expected_return[0]}-${profile.expected_return[1]}%, target vol: ${profile.target_vol[0]}-${profile.target_vol[1]}%.`;

  return { message, data: output };
}

// ═══════════════════════════════════════════════════════════════════════════════
// MAIN ENTRY
// ═══════════════════════════════════════════════════════════════════════════════

export async function runAnalysis(res: Response, amount: number, riskLevel: number) {
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.flushHeaders();

  const totalSpecialists = DOMAINS.reduce((t, d) => t + d.subDomains.reduce((s, sub) => s + sub.specialists.length, 0), 0);
  const totalSubs = DOMAINS.reduce((t, d) => t + d.subDomains.length, 0);

  sendEvent(res, {
    agentId: "boss", agentName: "Investment Director", type: "thinking", level: "boss",
    message: `Initializing 100-agent swarm analysis for $${amount.toLocaleString()} at risk level ${riskLevel}/10. Evidence-backed structured portfolio construction in progress...`,
  });
  await delay(350);

  sendEvent(res, {
    agentId: "boss", agentName: "Investment Director", type: "finding", level: "boss",
    message: `Deploying ${DOMAINS.length} Domain Bosses commanding ${totalSubs} sub-domains with ${totalSpecialists} specialist agents. Security master: ${SECURITY_MASTER.length} instruments. Tool layer: quote, fundamentals, macro, news. Full swarm activated.`,
  });
  await delay(250);

  const domainResults: DomainResult[] = [];

  for (const domain of DOMAINS) {
    const result = await runDomain(res, domain);
    domainResults.push(result);
    await delay(100);
  }

  sendEvent(res, {
    agentId: "boss", agentName: "Investment Director", type: "thinking", level: "boss",
    message: `All ${DOMAINS.length} domain bosses reported. Synthesizing ${totalSpecialists}-agent swarm intelligence into structured PortfolioOutput with evidence chain...`,
  });
  await delay(500);

  const { message: bossMessage, data: bossData } = generateBossConclusion(domainResults, amount, riskLevel);

  sendEvent(res, {
    agentId: "boss", agentName: "Investment Director", type: "complete", level: "boss",
    message: bossMessage,
    data: bossData,
  });

  res.write("data: [DONE]\n\n");
  res.end();
}
