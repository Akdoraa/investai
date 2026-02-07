import { Button } from "@/components/ui/button";
import { X, FileText, TrendingUp, Shield, BarChart3, Globe, Cpu, ArrowLeft } from "lucide-react";

interface Allocation {
  asset: string;
  symbol: string;
  pct: number;
  amount: number;
  action: string;
  orderType: string;
  secType: string;
}

interface DomainSummary {
  name: string;
  conclusion: string;
  sentiment: number;
}

interface ResearchData {
  allocations: Allocation[];
  riskLabel: string;
  marketOutlook: string;
  expectedReturn: string;
  totalSpecialists: number;
  totalSubDomains: number;
  domainSummaries: DomainSummary[];
  ibkrIntegration: {
    source: string;
    tradeApi: string;
    orderSchema: string[];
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
  data: ResearchData;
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

function sentimentLabel(s: number): string {
  if (s > 1.5) return "Strongly Bullish";
  if (s > 0.5) return "Moderately Bullish";
  if (s > -0.5) return "Neutral";
  if (s > -1.5) return "Moderately Bearish";
  return "Strongly Bearish";
}

function sentimentColor(s: number): string {
  if (s > 1.5) return "#34d399";
  if (s > 0.5) return "#4ade80";
  if (s > -0.5) return "#facc15";
  if (s > -1.5) return "#fb923c";
  return "#f87171";
}

export function ResearchPanel({ data, events, amount, riskLevel, onClose }: Props) {
  const today = new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });

  const findingEvents = events.filter(e => e.type === "finding" && e.message.length > 20);
  const conclusionEvents = events.filter(e => e.type === "conclusion");

  const sectorFindings = findingEvents.filter(e => e.parentId?.startsWith("sub-") || e.level === "specialist");
  const domainConclusions = conclusionEvents.filter(e => e.level === "category");

  const avgSentiment = data.domainSummaries.reduce((s, d) => s + d.sentiment, 0) / data.domainSummaries.length;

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
              ${amount.toLocaleString()} Portfolio Allocation &middot; Risk Level {riskLevel}/10 ({data.riskLabel})
            </p>
            <p className="text-xs text-white/25 mt-2">{today} &middot; {data.totalSpecialists} Specialist Agents &middot; {data.totalSubDomains} Sub-Domains &middot; {data.domainSummaries.length} Domains</p>
            <div className="mt-3 flex justify-center gap-1">
              <div className="h-0.5 w-12" style={{ background: "#a78bfa" }} />
              <div className="h-0.5 w-12" style={{ background: "#f472b6" }} />
              <div className="h-0.5 w-12" style={{ background: "#60a5fa" }} />
            </div>
          </div>

          <SectionHeader icon={FileText} title="Executive Summary" number="I" />
          <div className="rounded-md bg-white/5 p-5 mb-3">
            <p className="text-sm text-white/80 leading-relaxed mb-3">
              This report presents the findings of a comprehensive multi-agent financial analysis conducted by {data.totalSpecialists} autonomous specialist agents operating across {data.domainSummaries.length} primary domains and {data.totalSubDomains} sub-domains. The analysis was performed using the AgentField hierarchical swarm architecture, with trade execution infrastructure provided by Interactive Brokers (IBKR) API integration.
            </p>
            <p className="text-sm text-white/80 leading-relaxed mb-3">
              The target portfolio of ${amount.toLocaleString()} has been evaluated at a risk tolerance of {riskLevel}/10, classified as <span className="font-semibold text-purple-300">{data.riskLabel}</span>. The consensus market outlook across all domains is <span className="font-semibold" style={{ color: sentimentColor(avgSentiment) }}>{data.marketOutlook.toUpperCase()}</span>, with an expected annual return range of <span className="font-semibold text-emerald-400">{data.expectedReturn}</span>.
            </p>
            <p className="text-sm text-white/60 leading-relaxed">
              All recommended trades are structured as IBKR-compatible market orders (MKT) routed through SMART exchange, following the order schema defined in the agentfield-hackathon trading API (<span className="text-purple-400/70">{data.ibkrIntegration.source}</span>).
            </p>
          </div>

          <SectionHeader icon={Globe} title="Market Environment & Domain Analysis" number="II" />
          <div className="flex flex-col gap-3 mb-3">
            {data.domainSummaries.map((domain) => (
              <div key={domain.name} className="rounded-md bg-white/5 p-4">
                <div className="flex items-center justify-between gap-3 mb-2">
                  <h4 className="text-sm font-semibold text-white">{domain.name}</h4>
                  <span className="text-xs font-medium px-2 py-0.5 rounded"
                    style={{ backgroundColor: `${sentimentColor(domain.sentiment)}15`, color: sentimentColor(domain.sentiment) }}>
                    {sentimentLabel(domain.sentiment)}
                  </span>
                </div>
                <p className="text-xs text-white/60 leading-relaxed">{domain.conclusion}</p>
                <div className="mt-2 w-full h-1.5 rounded-full bg-white/5 overflow-hidden">
                  <div className="h-full rounded-full transition-all duration-500"
                    style={{
                      width: `${Math.min(100, Math.max(5, (domain.sentiment + 4) * 12.5))}%`,
                      backgroundColor: sentimentColor(domain.sentiment),
                      opacity: 0.6,
                    }} />
                </div>
              </div>
            ))}
          </div>

          <SectionHeader icon={Cpu} title="Agent Intelligence Findings" number="III" />
          <div className="rounded-md bg-white/5 p-5 mb-3">
            <p className="text-sm text-white/70 leading-relaxed mb-4">
              The following key findings were identified by specialist agents during the analysis sweep. Each finding represents a data point or signal that contributed to the final allocation recommendation.
            </p>
            <div className="flex flex-col gap-2">
              {sectorFindings.slice(0, 15).map((e, i) => (
                <div key={i} className="flex items-start gap-2">
                  <div className="w-1 h-1 rounded-full bg-purple-400/50 mt-2 shrink-0" />
                  <div>
                    <span className="text-[10px] text-purple-400/50 font-mono">[{e.agentName}]</span>
                    <p className="text-xs text-white/60 leading-relaxed">{e.message}</p>
                  </div>
                </div>
              ))}
            </div>
            {sectorFindings.length > 15 && (
              <p className="text-[10px] text-white/30 mt-3 text-center">...and {sectorFindings.length - 15} additional findings across all domains</p>
            )}
          </div>

          <SectionHeader icon={Shield} title="Risk Assessment" number="IV" />
          <div className="rounded-md bg-white/5 p-5 mb-3">
            <p className="text-sm text-white/70 leading-relaxed mb-3">
              The risk profile of this portfolio has been calibrated to a {riskLevel}/10 tolerance level, categorized as <span className="font-semibold text-white">{data.riskLabel}</span>. This assessment considers the following factors:
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="rounded bg-white/5 p-3">
                <p className="text-xs text-white/40 mb-1">Volatility Exposure</p>
                <p className="text-sm font-semibold text-white">{riskLevel <= 3 ? "Low" : riskLevel <= 6 ? "Moderate" : "High"}</p>
                <p className="text-[10px] text-white/40 mt-1">{riskLevel <= 3 ? "Portfolio weighted toward stable, income-generating assets with minimal drawdown risk." : riskLevel <= 6 ? "Balanced allocation between growth and defensive positions with moderate drawdown tolerance." : "Concentrated growth exposure with significant drawdown potential offset by higher return expectations."}</p>
              </div>
              <div className="rounded bg-white/5 p-3">
                <p className="text-xs text-white/40 mb-1">Diversification Score</p>
                <p className="text-sm font-semibold text-white">{data.allocations.length} asset classes</p>
                <p className="text-[10px] text-white/40 mt-1">Portfolio spans {data.allocations.filter(a => a.secType === "STK").length} equity positions, {data.allocations.filter(a => a.secType === "CRYPTO").length} crypto allocations, and {data.allocations.filter(a => a.secType === "CMDTY" || a.secType === "BOND").length} alternative assets.</p>
              </div>
              <div className="rounded bg-white/5 p-3">
                <p className="text-xs text-white/40 mb-1">Crypto Weight</p>
                <p className="text-sm font-semibold text-white">{data.allocations.filter(a => a.secType === "CRYPTO").reduce((s, a) => s + a.pct, 0)}%</p>
                <p className="text-[10px] text-white/40 mt-1">{riskLevel <= 4 ? "Minimal crypto exposure aligned with conservative risk mandate." : "Digital asset exposure calibrated to risk tolerance and market momentum."}</p>
              </div>
              <div className="rounded bg-white/5 p-3">
                <p className="text-xs text-white/40 mb-1">Expected Return</p>
                <p className="text-sm font-semibold text-emerald-400">{data.expectedReturn} annually</p>
                <p className="text-[10px] text-white/40 mt-1">Based on historical performance data and current market conditions analyzed by {data.totalSpecialists} specialist agents.</p>
              </div>
            </div>
          </div>

          <SectionHeader icon={BarChart3} title="Recommended Portfolio Allocation" number="V" />
          <div className="rounded-md bg-white/5 p-5 mb-3">
            <p className="text-sm text-white/70 leading-relaxed mb-4">
              The following allocation represents the consensus recommendation from the {data.totalSpecialists}-agent swarm, optimized for a {data.riskLabel} risk profile. Each position is structured as an IBKR-compatible market order for immediate execution via the agentfield-hackathon trade API.
            </p>
            <div className="flex flex-col gap-2">
              {data.allocations.map((alloc) => (
                <div key={alloc.symbol} className="flex items-center gap-3 rounded bg-white/5 p-3">
                  <div className="w-10 h-10 rounded-md flex items-center justify-center shrink-0"
                    style={{ background: "linear-gradient(135deg, rgba(168,85,247,0.15), rgba(139,92,246,0.08))" }}>
                    <span className="text-[10px] font-bold text-purple-300">{alloc.symbol}</span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-semibold text-white truncate">{alloc.asset}</p>
                      <p className="text-sm font-bold text-white shrink-0">${alloc.amount.toLocaleString()}</p>
                    </div>
                    <div className="flex items-center justify-between gap-2 mt-0.5">
                      <p className="text-[10px] text-white/40 font-mono">{alloc.action} {alloc.symbol} | {alloc.orderType} | {alloc.secType} | SMART/USD</p>
                      <p className="text-xs text-purple-300 font-semibold shrink-0">{alloc.pct}%</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-4 pt-3 border-t border-white/5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs text-white/40">Total Portfolio Value</span>
                <span className="text-sm font-bold text-white">${amount.toLocaleString()}</span>
              </div>
            </div>
          </div>

          <SectionHeader icon={TrendingUp} title="Trade Execution Infrastructure" number="VI" />
          <div className="rounded-md bg-white/5 p-5 mb-3">
            <p className="text-sm text-white/70 leading-relaxed mb-3">
              All recommended trades are designed to be executed through the Interactive Brokers (IBKR) paper trading API, integrated via the <span className="text-purple-400/70">agentfield-hackathon</span> trade execution layer. The system uses a single-entry API pattern:
            </p>
            <div className="rounded bg-black/30 p-4 font-mono text-xs text-purple-300/80 mb-3 overflow-x-auto">
              <p className="text-white/30 mb-1"># Trade Execution API</p>
              <p>from src import execute_trade, TradeRequest, TradeResult</p>
              <p className="mt-2">result = execute_trade({"{"}</p>
              <p className="pl-4">"order": {"{"}</p>
              <p className="pl-8">"action": "BUY",</p>
              <p className="pl-8">"symbol": "{data.allocations[0]?.symbol || "SPY"}",</p>
              <p className="pl-8">"order_type": "MKT",</p>
              <p className="pl-8">"quantity": {data.allocations[0]?.amount || 100},</p>
              <p className="pl-4">{"}"},</p>
              <p className="pl-4">"transmit": False,</p>
              <p>{"}"}</p>
              <p className="mt-1 text-white/30"># Source: {data.ibkrIntegration.source}</p>
            </div>
            <div className="flex flex-col gap-1.5">
              <p className="text-[10px] text-white/40">Order Schema Fields:</p>
              {data.ibkrIntegration.orderSchema.map((field, i) => (
                <p key={i} className="text-[10px] text-white/30 font-mono pl-2">{field}</p>
              ))}
            </div>
          </div>

          <div className="mt-8 pt-6 border-t border-white/10 text-center pb-8">
            <p className="text-[10px] text-white/20 mb-1">This report was generated autonomously by {data.totalSpecialists} AI specialist agents</p>
            <p className="text-[10px] text-white/20 mb-1">using AgentField hierarchical swarm architecture with IBKR trade execution integration.</p>
            <p className="text-[10px] text-white/20">
              <a href="https://github.com/agent-field/agentfield" target="_blank" rel="noopener noreferrer" className="text-purple-400/40 hover:text-purple-300">AgentField</a>
              {" "}&middot;{" "}
              <a href="https://github.com/jason-hum/agentfield-hackathon" target="_blank" rel="noopener noreferrer" className="text-purple-400/40 hover:text-purple-300">IBKR Trade API</a>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}