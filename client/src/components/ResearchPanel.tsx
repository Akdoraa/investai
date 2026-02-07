import { Button } from "@/components/ui/button";
import { X, FileText, TrendingUp, Shield, BarChart3, Globe, Cpu, ArrowLeft, AlertTriangle, Scale, ListOrdered } from "lucide-react";

interface EvidenceObject {
  source: string;
  url_or_id: string;
  timestamp: string;
  field: string;
  value: string;
  reliability: number;
}

interface InstrumentScores {
  valuation: number;
  quality: number;
  momentum: number;
  catalyst: number;
  liquidity: number;
  regime_fit: number;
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
  scores: InstrumentScores;
  confidence: number;
}

interface StressTest {
  scenario: string;
  impact_pct: number;
}

interface Order {
  ticker: string;
  side: string;
  qty: number;
  type: string;
  limit_price: number | null;
  exchange: string;
  currency: string;
}

interface PortfolioOutput {
  inputs: { amount: number; riskLevel: number; riskLabel: string; timestamp: string };
  allocation_summary: { equities_pct: number; bonds_pct: number; cash_pct: number; alts_pct: number; crypto_pct: number };
  portfolio: InstrumentRecommendation[];
  risk_metrics: {
    expected_vol_range: [number, number];
    expected_return_range: [number, number];
    drawdown_proxy_range: [number, number];
    stress_tests: StressTest[];
  };
  orders: {
    mode: string;
    broker: string;
    source: string;
    order_list: Order[];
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

interface AgentEvent {
  agentId: string;
  agentName: string;
  type: string;
  message: string;
  level: string;
  parentId?: string;
  intensity?: number;
  data?: any;
}

interface Props {
  data: PortfolioOutput;
  events: AgentEvent[];
  amount: number;
  riskLevel: number;
  onClose: () => void;
}

function SectionHeader({ icon: Icon, title, number }: { icon: any; title: string; number: string }) {
  return (
    <div className="flex items-center gap-3 mb-4 mt-8 first:mt-0">
      <div className="w-8 h-8 rounded-md flex items-center justify-center shrink-0"
        style={{ background: "linear-gradient(135deg, rgba(168,85,247,0.2), rgba(139,92,246,0.1))" }}>
        <Icon className="w-4 h-4 text-purple-400" />
      </div>
      <div>
        <p className="text-[10px] text-purple-400/60 font-mono uppercase tracking-wider">Section {number}</p>
        <h3 className="text-base font-bold text-white">{title}</h3>
      </div>
    </div>
  );
}

function confidenceColor(c: number): string {
  if (c > 0.75) return "#4ade80";
  if (c > 0.6) return "#a3e635";
  if (c > 0.45) return "#facc15";
  return "#fb923c";
}

function scoreBar(value: number, max: number = 10) {
  const pct = Math.min(100, (value / max) * 100);
  return (
    <div className="w-full h-1 rounded-full bg-white/5 overflow-hidden">
      <div className="h-full rounded-full transition-all"
        style={{ width: `${pct}%`, backgroundColor: pct > 70 ? "#4ade80" : pct > 50 ? "#facc15" : "#fb923c" }} />
    </div>
  );
}

export function ResearchPanel({ data, events, amount, riskLevel, onClose }: Props) {
  const today = new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });

  const findingEvents = events.filter(e => e.type === "finding" && e.message.length > 20);
  const sectorFindings = findingEvents.filter(e => e.parentId?.startsWith("sub-") || e.level === "specialist");

  const corePositions = data.portfolio.filter(p => p.role === "core");
  const satellitePositions = data.portfolio.filter(p => p.role === "satellite");

  const allEvidence = data.portfolio.flatMap(p => p.evidence);
  const uniqueSources = Array.from(new Set(allEvidence.map(e => e.source)));

  return (
    <div className="fixed inset-0 z-[70] bg-black/98 flex flex-col">
      <div className="flex items-center justify-between gap-2 px-5 py-3 border-b border-white/10 shrink-0">
        <div className="flex items-center gap-3">
          <Button size="icon" variant="ghost" onClick={onClose} className="text-white/60 hover:text-white" data-testid="button-back-from-research">
            <ArrowLeft className="w-4 h-4" />
          </Button>
          <div className="flex items-center gap-2">
            <FileText className="w-4 h-4 text-purple-400" />
            <h2 className="font-semibold text-sm text-white" data-testid="text-research-title">Investment Research Report</h2>
          </div>
        </div>
        <Button size="icon" variant="ghost" onClick={onClose} className="text-white/60 hover:text-white" data-testid="button-close-research">
          <X className="w-4 h-4" />
        </Button>
      </div>

      <div className="flex-1 overflow-y-auto">
        <div className="max-w-3xl mx-auto px-6 py-8">

          <div className="text-center mb-8 pb-6 border-b border-white/10">
            <p className="text-[10px] text-purple-400/60 font-mono uppercase tracking-widest mb-2">AgentField Multi-Agent Research Division</p>
            <h1 className="text-2xl font-bold text-white mb-2">Autonomous Investment Analysis Report</h1>
            <p className="text-sm text-white/40">
              ${amount.toLocaleString()} Portfolio &middot; Risk Level {riskLevel}/10 ({data.inputs.riskLabel})
            </p>
            <p className="text-xs text-white/25 mt-2">
              {today} &middot; {data.metadata.total_agents} Agents &middot; {data.metadata.total_instruments_screened} Instruments Screened &middot; {data.metadata.total_evidence_items} Evidence Items
            </p>
            <div className="mt-3 flex justify-center gap-1">
              <div className="h-0.5 w-12" style={{ background: "#a78bfa" }} />
              <div className="h-0.5 w-12" style={{ background: "#f472b6" }} />
              <div className="h-0.5 w-12" style={{ background: "#60a5fa" }} />
            </div>
          </div>

          <SectionHeader icon={FileText} title="Executive Summary" number="I" />
          <div className="rounded-md bg-white/5 p-5 mb-3">
            <p className="text-sm text-white/80 leading-relaxed mb-3">
              This report presents the findings of a comprehensive multi-agent financial analysis conducted by {data.metadata.total_agents} autonomous agents using the AgentField hierarchical swarm architecture. The analysis screened {data.metadata.total_instruments_screened} instruments and collected {data.metadata.total_evidence_items} structured evidence items across {uniqueSources.length} data sources.
            </p>
            <p className="text-sm text-white/80 leading-relaxed mb-3">
              The target portfolio of ${amount.toLocaleString()} has been evaluated at a risk tolerance of {riskLevel}/10, classified as <span className="font-semibold text-purple-300">{data.inputs.riskLabel}</span>. The portfolio follows a <span className="font-semibold text-white">core-satellite</span> approach with {corePositions.length} core positions and {satellitePositions.length} satellite positions.
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 mt-4">
              {[
                { label: "Equities", pct: data.allocation_summary.equities_pct, color: "#a78bfa" },
                { label: "Bonds", pct: data.allocation_summary.bonds_pct, color: "#60a5fa" },
                { label: "Alternatives", pct: data.allocation_summary.alts_pct, color: "#fbbf24" },
                { label: "Crypto", pct: data.allocation_summary.crypto_pct, color: "#f472b6" },
                { label: "Cash", pct: data.allocation_summary.cash_pct, color: "#94a3b8" },
              ].filter(a => a.pct > 0).map(a => (
                <div key={a.label} className="rounded bg-white/5 p-2 text-center">
                  <div className="w-3 h-3 rounded-full mx-auto mb-1" style={{ backgroundColor: a.color }} />
                  <p className="text-[10px] text-white/50">{a.label}</p>
                  <p className="text-sm font-bold text-white">{a.pct}%</p>
                </div>
              ))}
            </div>
            <p className="text-xs text-white/40 mt-3 leading-relaxed">
              Expected annual return: <span className="text-emerald-400 font-semibold">{data.risk_metrics.expected_return_range[0]}-{data.risk_metrics.expected_return_range[1]}%</span> &middot;
              Target volatility: {data.risk_metrics.expected_vol_range[0]}-{data.risk_metrics.expected_vol_range[1]}% &middot;
              Max drawdown proxy: {data.risk_metrics.drawdown_proxy_range[0]} to {data.risk_metrics.drawdown_proxy_range[1]}%
            </p>
          </div>

          <SectionHeader icon={BarChart3} title="Portfolio Construction" number="II" />

          {corePositions.length > 0 && (
            <div className="mb-4">
              <p className="text-xs text-purple-300/60 font-mono uppercase tracking-wider mb-2">Core Positions ({corePositions.length})</p>
              <div className="flex flex-col gap-2">
                {corePositions.map((inst) => (
                  <InstrumentCard key={inst.ticker} inst={inst} amount={amount} />
                ))}
              </div>
            </div>
          )}

          {satellitePositions.length > 0 && (
            <div className="mb-4">
              <p className="text-xs text-purple-300/60 font-mono uppercase tracking-wider mb-2">Satellite Positions ({satellitePositions.length})</p>
              <div className="flex flex-col gap-2">
                {satellitePositions.map((inst) => (
                  <InstrumentCard key={inst.ticker} inst={inst} amount={amount} />
                ))}
              </div>
            </div>
          )}

          <SectionHeader icon={Cpu} title="Evidence Ledger" number="III" />
          <div className="rounded-md bg-white/5 p-5 mb-3">
            <p className="text-sm text-white/70 leading-relaxed mb-4">
              {data.metadata.total_evidence_items} structured evidence items were collected from {uniqueSources.length} data sources. Each evidence item includes source attribution, timestamp, and reliability score.
            </p>
            <div className="flex flex-wrap gap-1.5 mb-4">
              {uniqueSources.map(src => (
                <span key={src} className="text-[9px] text-purple-300/70 bg-purple-500/10 rounded px-2 py-0.5 font-mono">{src}</span>
              ))}
            </div>
            <div className="flex flex-col gap-1.5 max-h-64 overflow-y-auto pr-1">
              {allEvidence.slice(0, 30).map((ev, i) => (
                <div key={i} className="flex items-start gap-2 rounded bg-white/3 px-2 py-1.5">
                  <div className="w-1 h-1 rounded-full mt-1.5 shrink-0" style={{ backgroundColor: ev.reliability > 0.7 ? "#4ade80" : ev.reliability > 0.5 ? "#facc15" : "#fb923c" }} />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-[9px] text-purple-400/50 font-mono">{ev.source}</span>
                      <span className="text-[8px] text-white/20">{ev.timestamp.split("T")[0]}</span>
                      <span className="text-[8px] text-white/20">rel:{(ev.reliability * 100).toFixed(0)}%</span>
                    </div>
                    <p className="text-[10px] text-white/50">
                      <span className="text-white/30">{ev.field}:</span> {ev.value}
                    </p>
                    {ev.url_or_id && (
                      <p className="text-[8px] text-purple-400/30 font-mono truncate">{ev.url_or_id}</p>
                    )}
                  </div>
                </div>
              ))}
            </div>
            {allEvidence.length > 30 && (
              <p className="text-[10px] text-white/30 mt-2 text-center">...and {allEvidence.length - 30} additional evidence items</p>
            )}
          </div>

          <SectionHeader icon={Globe} title="Agent Intelligence Findings" number="IV" />
          <div className="rounded-md bg-white/5 p-5 mb-3">
            <p className="text-sm text-white/70 leading-relaxed mb-4">
              Key findings identified by specialist agents during the evidence-first analysis sweep.
            </p>
            <div className="flex flex-col gap-2">
              {sectorFindings.slice(0, 20).map((e, i) => (
                <div key={i} className="flex items-start gap-2">
                  <div className="w-1 h-1 rounded-full bg-purple-400/50 mt-2 shrink-0" />
                  <div>
                    <span className="text-[10px] text-purple-400/50 font-mono">[{e.agentName}]</span>
                    <p className="text-xs text-white/60 leading-relaxed">{e.message}</p>
                  </div>
                </div>
              ))}
            </div>
            {sectorFindings.length > 20 && (
              <p className="text-[10px] text-white/30 mt-3 text-center">...and {sectorFindings.length - 20} additional findings</p>
            )}
          </div>

          <SectionHeader icon={Shield} title="Risk Assessment & Stress Tests" number="V" />
          <div className="rounded-md bg-white/5 p-5 mb-3">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-4">
              <div className="rounded bg-white/5 p-3 text-center">
                <p className="text-xs text-white/40 mb-1">Expected Return</p>
                <p className="text-lg font-bold text-emerald-400">{data.risk_metrics.expected_return_range[0]}-{data.risk_metrics.expected_return_range[1]}%</p>
                <p className="text-[9px] text-white/30">annual range</p>
              </div>
              <div className="rounded bg-white/5 p-3 text-center">
                <p className="text-xs text-white/40 mb-1">Target Volatility</p>
                <p className="text-lg font-bold text-white">{data.risk_metrics.expected_vol_range[0]}-{data.risk_metrics.expected_vol_range[1]}%</p>
                <p className="text-[9px] text-white/30">annualized</p>
              </div>
              <div className="rounded bg-white/5 p-3 text-center">
                <p className="text-xs text-white/40 mb-1">Max Drawdown Proxy</p>
                <p className="text-lg font-bold text-orange-400">{data.risk_metrics.drawdown_proxy_range[0]} to {data.risk_metrics.drawdown_proxy_range[1]}%</p>
                <p className="text-[9px] text-white/30">historical estimate</p>
              </div>
            </div>

            <p className="text-xs text-white/50 font-semibold mb-2">Stress Test Scenarios</p>
            <div className="flex flex-col gap-1.5">
              {data.risk_metrics.stress_tests.map((st, i) => (
                <div key={i} className="flex items-center gap-3 rounded bg-white/3 px-3 py-2">
                  <AlertTriangle className="w-3 h-3 shrink-0" style={{ color: st.impact_pct < -20 ? "#f87171" : st.impact_pct < -10 ? "#fb923c" : "#facc15" }} />
                  <span className="text-xs text-white/60 flex-1">{st.scenario}</span>
                  <span className="text-xs font-bold shrink-0" style={{ color: st.impact_pct < -20 ? "#f87171" : st.impact_pct < -10 ? "#fb923c" : "#facc15" }}>
                    {st.impact_pct > 0 ? "+" : ""}{st.impact_pct}%
                  </span>
                </div>
              ))}
            </div>

            <div className="mt-4 pt-3 border-t border-white/5">
              <p className="text-[10px] text-white/30 leading-relaxed">{data.compliance.suitability_check}</p>
              <div className="flex items-center gap-2 mt-2">
                <span className="text-[10px] text-white/40">Diversification Score:</span>
                <div className="w-20 h-1.5 rounded-full bg-white/5 overflow-hidden">
                  <div className="h-full rounded-full" style={{
                    width: `${data.compliance.diversification_score * 10}%`,
                    backgroundColor: data.compliance.diversification_score > 6 ? "#4ade80" : "#facc15"
                  }} />
                </div>
                <span className="text-[10px] font-bold text-white">{data.compliance.diversification_score}/10</span>
              </div>
            </div>
          </div>

          <SectionHeader icon={ListOrdered} title="Order Book" number="VI" />
          <div className="rounded-md bg-white/5 p-5 mb-3">
            <div className="flex items-center gap-3 mb-4">
              <span className="text-[10px] font-mono text-white/30 bg-white/5 rounded px-2 py-0.5">Mode: {data.orders.mode.toUpperCase()}</span>
              <span className="text-[10px] font-mono text-white/30 bg-white/5 rounded px-2 py-0.5">Broker: {data.orders.broker.toUpperCase()}</span>
              <span className="text-[10px] font-mono text-white/30 bg-white/5 rounded px-2 py-0.5">Source: {data.orders.source}</span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="border-b border-white/10">
                    <th className="text-[10px] text-white/40 font-medium pb-2 pr-3">Ticker</th>
                    <th className="text-[10px] text-white/40 font-medium pb-2 pr-3">Side</th>
                    <th className="text-[10px] text-white/40 font-medium pb-2 pr-3">Qty</th>
                    <th className="text-[10px] text-white/40 font-medium pb-2 pr-3">Type</th>
                    <th className="text-[10px] text-white/40 font-medium pb-2 pr-3">Exchange</th>
                    <th className="text-[10px] text-white/40 font-medium pb-2">Currency</th>
                  </tr>
                </thead>
                <tbody>
                  {data.orders.order_list.map((order, i) => (
                    <tr key={i} className="border-b border-white/5">
                      <td className="text-xs text-purple-300 font-mono py-1.5 pr-3">{order.ticker}</td>
                      <td className="text-xs text-emerald-400 font-mono py-1.5 pr-3 uppercase">{order.side}</td>
                      <td className="text-xs text-white/70 font-mono py-1.5 pr-3">{order.qty}</td>
                      <td className="text-xs text-white/50 font-mono py-1.5 pr-3 uppercase">{order.type}</td>
                      <td className="text-xs text-white/40 font-mono py-1.5 pr-3">{order.exchange}</td>
                      <td className="text-xs text-white/40 font-mono py-1.5">{order.currency}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="mt-4 rounded bg-black/30 p-3 font-mono text-xs text-purple-300/80 overflow-x-auto">
              <p className="text-white/30 mb-1"># Trade Execution API ({data.orders.source})</p>
              <p>from src import execute_trade, TradeRequest</p>
              <p className="mt-1">for order in order_list:</p>
              <p className="pl-4">result = execute_trade({"{"}</p>
              <p className="pl-8">"order": {"{"} "action": order.side, "symbol": order.ticker,</p>
              <p className="pl-12">"order_type": order.type, "quantity": order.qty {"}"},</p>
              <p className="pl-8">"transmit": False</p>
              <p className="pl-4">{"}"})</p>
            </div>
          </div>

          <SectionHeader icon={Scale} title="Compliance & Disclosures" number="VII" />
          <div className="rounded-md bg-white/5 p-5 mb-3">
            <p className="text-xs text-white/60 leading-relaxed mb-3">{data.compliance.disclaimer}</p>

            {data.compliance.jurisdiction_notes.length > 0 && (
              <div className="mb-3">
                <p className="text-[10px] text-white/40 font-semibold mb-1.5">Jurisdiction Notes</p>
                <div className="flex flex-col gap-1">
                  {data.compliance.jurisdiction_notes.map((note, i) => (
                    <div key={i} className="flex items-start gap-2">
                      <div className="w-1 h-1 rounded-full bg-orange-400/50 mt-1.5 shrink-0" />
                      <p className="text-[10px] text-white/40">{note}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {data.compliance.blocked_assets.length > 0 && (
              <div className="mb-3">
                <p className="text-[10px] text-white/40 font-semibold mb-1.5">Blocked Assets</p>
                <div className="flex flex-wrap gap-1">
                  {data.compliance.blocked_assets.map((asset, i) => (
                    <span key={i} className="text-[9px] text-red-400/70 bg-red-500/10 rounded px-2 py-0.5">{asset}</span>
                  ))}
                </div>
              </div>
            )}

            <p className="text-[10px] text-white/30 mt-2">{data.compliance.suitability_check}</p>
          </div>

          <div className="mt-8 pt-6 border-t border-white/10 text-center pb-8">
            <p className="text-[10px] text-white/20 mb-1">Generated by {data.metadata.total_agents} AI agents | {data.metadata.total_evidence_items} evidence items | {data.metadata.total_instruments_screened} instruments screened</p>
            <p className="text-[10px] text-white/20 mb-1">
              <a href="https://github.com/agent-field/agentfield" target="_blank" rel="noopener noreferrer" className="text-purple-400/40 hover:text-purple-300">AgentField</a>
              {" "}&middot;{" "}
              <a href="https://github.com/jason-hum/agentfield-hackathon" target="_blank" rel="noopener noreferrer" className="text-purple-400/40 hover:text-purple-300">IBKR Trade API</a>
            </p>
            <p className="text-[9px] text-white/15 mt-2">Report ID: {data.inputs.timestamp}</p>
          </div>
        </div>
      </div>
    </div>
  );
}

function InstrumentCard({ inst, amount }: { inst: InstrumentRecommendation; amount: number }) {
  const allocAmount = Math.round((amount * inst.weight) / 100);
  const avgScore = (inst.scores.valuation + inst.scores.quality + inst.scores.momentum + inst.scores.catalyst + inst.scores.liquidity + inst.scores.regime_fit) / 6;

  return (
    <div className="rounded-md bg-white/5 p-4" data-testid={`research-instrument-${inst.ticker}`}>
      <div className="flex items-start gap-3 mb-3">
        <div className="w-10 h-10 rounded-md flex items-center justify-center shrink-0"
          style={{ background: inst.role === "core" ? "linear-gradient(135deg, rgba(96,165,250,0.2), rgba(59,130,246,0.08))" : "linear-gradient(135deg, rgba(168,85,247,0.2), rgba(139,92,246,0.08))" }}>
          <span className="text-[10px] font-bold" style={{ color: inst.role === "core" ? "#60a5fa" : "#a78bfa" }}>{inst.ticker}</span>
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <p className="text-sm font-semibold text-white">{inst.name}</p>
            <span className="text-[8px] text-white/25 font-mono bg-white/5 rounded px-1 py-0.5">{inst.asset_type}</span>
          </div>
          <div className="flex items-center gap-2 mt-0.5 flex-wrap">
            <span className="text-[9px] text-white/30 font-mono">{inst.exchange}</span>
            <span className="text-[9px] text-white/25 font-mono">{inst.isin}</span>
          </div>
        </div>
        <div className="flex flex-col items-end gap-1 shrink-0">
          <span className="text-sm font-bold text-emerald-400">{inst.weight}%</span>
          <span className="text-xs text-white/50">${allocAmount.toLocaleString()}</span>
          <div className="flex items-center gap-1">
            <div className="w-10 h-1.5 rounded-full bg-white/5 overflow-hidden">
              <div className="h-full rounded-full" style={{ width: `${inst.confidence * 100}%`, backgroundColor: confidenceColor(inst.confidence) }} />
            </div>
            <span className="text-[8px] text-white/30">{(inst.confidence * 100).toFixed(0)}%</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-6 gap-1.5 mb-3">
        {(["valuation", "quality", "momentum", "catalyst", "liquidity", "regime_fit"] as const).map(key => (
          <div key={key} className="text-center">
            <p className="text-[7px] text-white/25 uppercase">{key.replace("_", " ")}</p>
            <p className="text-[10px] font-bold text-white/70">{inst.scores[key]}</p>
            {scoreBar(inst.scores[key])}
          </div>
        ))}
      </div>

      {inst.thesis_bullets.length > 0 && (
        <div className="mb-2">
          <p className="text-[9px] text-emerald-400/60 font-semibold mb-1">Thesis</p>
          <div className="flex flex-col gap-0.5">
            {inst.thesis_bullets.map((b, i) => (
              <p key={i} className="text-[10px] text-white/50 leading-relaxed pl-2 border-l border-emerald-500/20">{b}</p>
            ))}
          </div>
        </div>
      )}

      {inst.key_risks.length > 0 && (
        <div className="mb-2">
          <p className="text-[9px] text-orange-400/60 font-semibold mb-1">Key Risks</p>
          <div className="flex flex-col gap-0.5">
            {inst.key_risks.map((r, i) => (
              <p key={i} className="text-[10px] text-white/40 leading-relaxed pl-2 border-l border-orange-500/20">{r}</p>
            ))}
          </div>
        </div>
      )}

      {inst.evidence.length > 0 && (
        <div>
          <p className="text-[9px] text-purple-400/60 font-semibold mb-1">Evidence ({inst.evidence.length} items)</p>
          <div className="flex flex-col gap-1">
            {inst.evidence.slice(0, 5).map((ev, i) => (
              <div key={i} className="flex items-start gap-1.5">
                <div className="w-1 h-1 rounded-full mt-1 shrink-0" style={{ backgroundColor: ev.reliability > 0.7 ? "#4ade80" : "#facc15" }} />
                <p className="text-[9px] text-white/35">
                  <span className="text-purple-400/40 font-mono">[{ev.source}]</span>{" "}
                  {ev.field}: {ev.value}
                </p>
              </div>
            ))}
            {inst.evidence.length > 5 && (
              <p className="text-[8px] text-white/20 pl-3">+{inst.evidence.length - 5} more</p>
            )}
          </div>
        </div>
      )}

      <div className="flex items-center gap-2 mt-2 pt-2 border-t border-white/5">
        <span className="text-[8px] text-white/20">Composite: {avgScore.toFixed(1)}/10</span>
        <span className="text-[8px] text-white/20">&middot;</span>
        <span className="text-[8px] text-white/20">Confidence: {(inst.confidence * 100).toFixed(1)}%</span>
        <span className="text-[8px] text-white/20">&middot;</span>
        <span className="text-[8px] text-white/20">{inst.evidence.length} evidence items</span>
      </div>
    </div>
  );
}