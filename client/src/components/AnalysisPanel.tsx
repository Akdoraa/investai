import { useState, useRef, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { X, Brain, Loader2, Sparkles, ArrowRight, FileText } from "lucide-react";
import { ResearchPanel } from "./ResearchPanel";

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

const CATEGORY_COLORS: Record<string, string> = {
  "cat-sectors": "#a78bfa",
  "cat-regional": "#f472b6",
  "cat-strategies": "#fb923c",
  "cat-commodities": "#fbbf24",
  "cat-crypto": "#60a5fa",
};

const CATEGORY_INFO: Record<string, { name: string; icon: string }> = {
  "cat-sectors": { name: "Sector Intelligence", icon: "SI" },
  "cat-regional": { name: "Regional Analysis", icon: "RA" },
  "cat-strategies": { name: "Trading Strategies", icon: "TS" },
  "cat-commodities": { name: "Commodity Markets", icon: "CM" },
  "cat-crypto": { name: "Crypto Markets", icon: "CR" },
};

const SUB_CATEGORY_COLORS: Record<string, string> = {
  "sub-tech": "#818cf8", "sub-health": "#34d399", "sub-energy": "#fb923c",
  "sub-financials": "#60a5fa", "sub-consumer": "#f0abfc", "sub-industrials": "#94a3b8",
  "sub-materials": "#a3e635", "sub-realestate": "#fbbf24", "sub-telecom": "#38bdf8",
  "sub-utilities": "#22d3ee",
  "sub-northam": "#f472b6", "sub-europe": "#e879f9", "sub-latam": "#fb7185",
  "sub-mideast": "#facc15", "sub-africa": "#c084fc",
  "sub-momentum": "#fb923c", "sub-meanrev": "#f97316", "sub-arb": "#f59e0b",
  "sub-event": "#d97706", "sub-hft": "#ea580c", "sub-macro": "#b45309",
  "sub-growth": "#65a30d", "sub-value": "#84cc16",
  "sub-gold": "#eab308", "sub-silver": "#94a3b8", "sub-crudeoil": "#78716c",
  "sub-natgas": "#06b6d4", "sub-copper": "#f97316", "sub-lithium": "#10b981",
  "sub-coffee": "#92400e", "sub-wheat": "#d97706",
  "sub-defi": "#818cf8", "sub-layer1": "#60a5fa", "sub-nfts": "#c084fc",
  "sub-dex": "#a78bfa", "sub-gamefi": "#e879f9", "sub-privacy": "#6366f1",
  "sub-stable": "#38bdf8",
};

function getColorForId(id: string): string {
  if (id === "boss") return "#c084fc";
  if (CATEGORY_COLORS[id]) return CATEGORY_COLORS[id];
  if (SUB_CATEGORY_COLORS[id]) return SUB_CATEGORY_COLORS[id];
  return "#94a3b8";
}

function getSpecialistColor(parentId: string): string {
  return SUB_CATEGORY_COLORS[parentId] || "#94a3b8";
}

interface Props {
  amount: number;
  riskLevel: number;
  onClose: () => void;
  onInvest: () => void;
}

interface TreeNode {
  id: string;
  name: string;
  level: "boss" | "category" | "subcategory" | "specialist";
  parentId?: string;
  color: string;
  status: "idle" | "active" | "concluded" | "complete";
  lastMessage: string;
  intensity?: number;
}

interface Connection {
  id: string;
  fromId: string;
  toId: string;
  color1: string;
  color2: string;
  active: boolean;
  concluded: boolean;
}

export function AnalysisPanel({ amount, riskLevel, onClose, onInvest }: Props) {
  const [events, setEvents] = useState<AgentEvent[]>([]);
  const [isRunning, setIsRunning] = useState(true);
  const [nodes, setNodes] = useState<Map<string, TreeNode>>(new Map());
  const [connections, setConnections] = useState<Connection[]>([]);
  const [connCoords, setConnCoords] = useState<Map<string, { x1: number; y1: number; x2: number; y2: number }>>(new Map());
  const [showConclusion, setShowConclusion] = useState(false);
  const [conclusionMessage, setConclusionMessage] = useState("");
  const [conclusionData, setConclusionData] = useState<any>(null);
  const [showResearch, setShowResearch] = useState(false);
  const treeRef = useRef<HTMLDivElement>(null);
  const logRef = useRef<HTMLDivElement>(null);
  const nodeRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const rafRef = useRef<number>(0);
  const [agentCount, setAgentCount] = useState(0);

  useEffect(() => {
    const es = new EventSource(`/api/analyze?amount=${amount}&riskLevel=${riskLevel}`);

    es.onmessage = (e) => {
      if (e.data === "[DONE]") {
        setIsRunning(false);
        es.close();
        return;
      }
      try {
        const event: AgentEvent = JSON.parse(e.data);
        setEvents((prev) => [...prev, event]);

        if (event.agentId === "boss" && event.type === "complete") {
          setConclusionMessage(event.message);
          setConclusionData(event.data);
          setTimeout(() => setShowConclusion(true), 600);
        }

        setNodes((prev) => {
          const next = new Map(prev);
          const existing = next.get(event.agentId);

          if (existing) {
            existing.lastMessage = event.message;
            if (event.type === "thinking") existing.status = "active";
            else if (event.type === "conclusion") existing.status = "concluded";
            else if (event.type === "complete") existing.status = "complete";
            if (event.intensity !== undefined) existing.intensity = event.intensity;
          } else {
            let color = "#c084fc";
            if (event.level === "category") color = CATEGORY_COLORS[event.agentId] || "#c084fc";
            else if (event.level === "subcategory") color = SUB_CATEGORY_COLORS[event.agentId] || "#94a3b8";
            else if (event.level === "specialist") color = getSpecialistColor(event.parentId || "");

            next.set(event.agentId, {
              id: event.agentId,
              name: event.agentName,
              level: event.level,
              parentId: event.parentId,
              color,
              status: event.type === "thinking" ? "active" : event.type === "complete" ? "complete" : "active",
              lastMessage: event.message,
              intensity: event.intensity,
            });
            setAgentCount((c) => c + 1);
          }

          return next;
        });

        if (event.parentId) {
          setConnections((prev) => {
            const connId = `${event.parentId}->${event.agentId}`;
            const isActive = event.type === "thinking" || event.type === "finding";
            const isConcluded = event.type === "conclusion" || event.type === "complete";
            const existing = prev.find((c) => c.id === connId);
            if (existing) {
              return prev.map((c) =>
                c.id === connId ? { ...c, active: isActive, concluded: c.concluded || isConcluded } : c
              );
            }
            const color1 = getColorForId(event.parentId!);
            let color2 = "#94a3b8";
            if (event.level === "category") color2 = CATEGORY_COLORS[event.agentId] || "#c084fc";
            else if (event.level === "subcategory") color2 = SUB_CATEGORY_COLORS[event.agentId] || "#94a3b8";
            else if (event.level === "specialist") color2 = getSpecialistColor(event.parentId!);

            return [
              ...prev,
              {
                id: connId,
                fromId: event.parentId!,
                toId: event.agentId,
                color1,
                color2,
                active: isActive,
                concluded: isConcluded,
              },
            ];
          });
        }
      } catch {}
    };

    es.onerror = () => {
      setIsRunning(false);
      es.close();
    };

    return () => {
      es.close();
    };
  }, [amount, riskLevel]);

  const computeCoords = useCallback(() => {
    if (!treeRef.current) return;
    const treeRect = treeRef.current.getBoundingClientRect();
    const scrollTop = treeRef.current.scrollTop;
    const scrollLeft = treeRef.current.scrollLeft;
    const newCoords = new Map<string, { x1: number; y1: number; x2: number; y2: number }>();

    connections.forEach((conn) => {
      const fromEl = nodeRefs.current.get(conn.fromId);
      const toEl = nodeRefs.current.get(conn.toId);
      if (!fromEl || !toEl) return;

      const fromRect = fromEl.getBoundingClientRect();
      const toRect = toEl.getBoundingClientRect();

      const x1 = fromRect.left + fromRect.width / 2 - treeRect.left + scrollLeft;
      const y1 = fromRect.bottom - treeRect.top + scrollTop;
      const x2 = toRect.left + toRect.width / 2 - treeRect.left + scrollLeft;
      const y2 = toRect.top - treeRect.top + scrollTop;

      newCoords.set(conn.id, { x1, y1, x2, y2 });
    });

    setConnCoords(newCoords);
  }, [connections]);

  useEffect(() => {
    rafRef.current = requestAnimationFrame(computeCoords);
    return () => cancelAnimationFrame(rafRef.current);
  }, [computeCoords, nodes]);

  useEffect(() => {
    const el = treeRef.current;
    if (!el) return;
    const handler = () => { cancelAnimationFrame(rafRef.current); rafRef.current = requestAnimationFrame(computeCoords); };
    el.addEventListener("scroll", handler, { passive: true });
    window.addEventListener("resize", handler);
    return () => { el.removeEventListener("scroll", handler); window.removeEventListener("resize", handler); };
  }, [computeCoords]);

  const setNodeRef = useCallback((id: string, el: HTMLDivElement | null) => {
    if (el) nodeRefs.current.set(id, el);
    else nodeRefs.current.delete(id);
  }, []);

  useEffect(() => {
    if (logRef.current) {
      logRef.current.scrollTop = logRef.current.scrollHeight;
    }
  }, [events.length]);

  const bossNode = nodes.get("boss");
  const categoryNodes = Array.from(nodes.values()).filter((n) => n.level === "category");

  const getChildNodes = (parentId: string) =>
    Array.from(nodes.values()).filter((n) => n.parentId === parentId);

  const portfolio = conclusionData?.portfolio || [];

  return (
    <div className="fixed inset-0 z-50 bg-black/95 backdrop-blur-md flex flex-col">
      <style>{`
        @keyframes branchFlow {
          0% { stroke-dashoffset: 24; stroke-opacity: 0.7; }
          100% { stroke-dashoffset: 0; stroke-opacity: 0.4; }
        }
        @keyframes branchGlow {
          0%, 100% { stroke-opacity: 0.2; }
          50% { stroke-opacity: 0.7; }
        }
        @keyframes fadeInUp {
          from { opacity: 0; transform: translateY(20px) scale(0.95); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }
        @keyframes celebrateGlow {
          0%, 100% { opacity: 0.3; transform: scale(1); }
          50% { opacity: 0.6; transform: scale(1.05); }
        }
        @keyframes particleFloat {
          0% { opacity: 0; transform: translateY(0) scale(0); }
          20% { opacity: 1; transform: translateY(-20px) scale(1); }
          100% { opacity: 0; transform: translateY(-80px) scale(0.5); }
        }
        .branch-active { animation: branchGlow 1.5s ease-in-out infinite; }
        .branch-flow { animation: branchFlow 0.6s linear infinite; }
        .conclusion-enter { animation: fadeInUp 0.5s ease-out forwards; }
        .celebrate-glow { animation: celebrateGlow 2s ease-in-out infinite; }
        .particle { animation: particleFloat 2s ease-out forwards; }
      `}</style>

      <div className="flex items-center justify-between gap-2 px-5 py-3 border-b border-white/10 shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-md flex items-center justify-center" style={{ background: "linear-gradient(135deg, hsl(258 70% 60%), hsl(280 70% 50%))" }}>
            <Brain className="w-4 h-4 text-white" />
          </div>
          <div>
            <h2 className="font-semibold text-sm text-white" data-testid="text-analysis-title">100-Agent Financial Swarm</h2>
            <p className="text-xs text-white/50">
              {isRunning ? `${agentCount} agents deployed...` : `${agentCount} agents completed`}
              {" "}&middot; ${amount.toLocaleString()} at risk {riskLevel}/10
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <a href="https://github.com/agent-field/agentfield" target="_blank" rel="noopener noreferrer"
            className="text-xs text-purple-400/70 hover:text-purple-300 transition-colors hidden sm:block" data-testid="link-agentfield">
            AgentField
          </a>
          <Button size="icon" variant="ghost" onClick={onClose} className="text-white/60 hover:text-white" data-testid="button-close-analysis">
            <X className="w-4 h-4" />
          </Button>
        </div>
      </div>

      <div className="flex-1 flex overflow-hidden">
        <div ref={treeRef} className="flex-1 overflow-auto relative" data-testid="analysis-tree">
          <svg
            className="absolute inset-0 w-full h-full pointer-events-none"
            style={{ minWidth: "100%", minHeight: "100%", zIndex: 0 }}
          >
            <defs>
              {connections.map((conn) => {
                const gradId = conn.id.replace(/[^a-zA-Z0-9]/g, "_");
                return (
                  <linearGradient key={`grad-${conn.id}`} id={`grad-${gradId}`} x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" stopColor={conn.color1} stopOpacity={conn.concluded ? 0.6 : 0.4} />
                    <stop offset="100%" stopColor={conn.color2} stopOpacity={conn.concluded ? 0.6 : 0.4} />
                  </linearGradient>
                );
              })}
            </defs>
            {connections.map((conn) => {
              const coords = connCoords.get(conn.id);
              if (!coords) return null;
              const { x1, y1, x2, y2 } = coords;
              const midY = (y1 + y2) / 2;
              const path = `M ${x1} ${y1} C ${x1} ${midY}, ${x2} ${midY}, ${x2} ${y2}`;
              const gradId = conn.id.replace(/[^a-zA-Z0-9]/g, "_");

              return (
                <g key={conn.id}>
                  {conn.active && (
                    <path
                      d={path}
                      fill="none"
                      stroke={conn.color2}
                      strokeWidth="6"
                      strokeOpacity="0.08"
                      style={{ filter: `blur(4px)` }}
                    />
                  )}
                  <path
                    d={path}
                    fill="none"
                    stroke={`url(#grad-${gradId})`}
                    strokeWidth={conn.active ? 2.5 : conn.concluded ? 1.5 : 1}
                    className={conn.active ? "branch-active" : ""}
                    strokeOpacity={conn.concluded ? 0.5 : conn.active ? 0.7 : 0.12}
                  />
                  {conn.active && (
                    <path
                      d={path}
                      fill="none"
                      stroke={conn.color2}
                      strokeWidth="1.5"
                      strokeDasharray="4 8"
                      className="branch-flow"
                      strokeOpacity="0.6"
                    />
                  )}
                </g>
              );
            })}
          </svg>

          <div className="relative p-6 lg:p-8" style={{ zIndex: 1 }}>
            {bossNode && (
              <div className="flex flex-col items-center">
                <div ref={(el) => setNodeRef("boss", el)}>
                  <PyramidNode
                    node={bossNode}
                    isRunning={isRunning}
                    size="lg"
                  />
                </div>

                <div className="h-8" />

                <div className="flex justify-center gap-4 lg:gap-6 flex-wrap">
                  {categoryNodes.map((catNode) => {
                    const subDomains = getChildNodes(catNode.id).filter((s) => s.level === "subcategory");
                    const info = CATEGORY_INFO[catNode.id];
                    return (
                      <div key={catNode.id} className="flex flex-col items-center" style={{ minWidth: 140, maxWidth: 200 }}>
                        <div ref={(el) => setNodeRef(catNode.id, el)}>
                          <PyramidNode node={catNode} isRunning={isRunning} size="md" label={info?.icon} />
                        </div>

                        {subDomains.length > 0 && (
                          <>
                            <div className="h-5" />
                            <div className="flex flex-col items-center gap-2 w-full">
                              {subDomains.map((subNode) => {
                                const specialists = getChildNodes(subNode.id).filter((s) => s.level === "specialist");
                                return (
                                  <div key={subNode.id} className="flex flex-col items-center w-full">
                                    <div ref={(el) => setNodeRef(subNode.id, el)} className="w-full">
                                      <PyramidNode node={subNode} isRunning={isRunning} size="sm" count={specialists.length} />
                                    </div>

                                    {specialists.length > 0 && (
                                      <>
                                        <div className="h-2" />
                                        <div className="flex flex-wrap justify-center gap-1 w-full">
                                          {specialists.map((specNode) => (
                                            <div key={specNode.id} ref={(el) => setNodeRef(specNode.id, el)}>
                                              <PyramidNode node={specNode} isRunning={isRunning} size="xs" />
                                            </div>
                                          ))}
                                        </div>
                                      </>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          </>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {!bossNode && isRunning && (
              <div className="flex flex-col items-center justify-center h-64 gap-3">
                <Loader2 className="w-6 h-6 animate-spin text-purple-400" />
                <p className="text-sm text-white/40">Initializing 100-agent swarm...</p>
              </div>
            )}
          </div>
        </div>

        <div className="w-80 lg:w-96 border-l border-white/10 flex flex-col shrink-0 hidden md:flex" data-testid="agent-log-panel">
          <div className="px-3 py-2 border-b border-white/10 flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full" style={{ backgroundColor: isRunning ? "#4ade80" : "#94a3b8" }} />
              <span className="text-xs font-semibold text-white/70">Agent Log</span>
            </div>
            <span className="text-[10px] text-white/30 font-mono">{events.length} events</span>
          </div>
          <div ref={logRef} className="flex-1 overflow-y-auto px-1 py-1">
            {events.map((ev, i) => {
              const levelColors: Record<string, string> = {
                boss: "#c084fc",
                category: CATEGORY_COLORS[ev.agentId] || "#a78bfa",
                subcategory: SUB_CATEGORY_COLORS[ev.agentId] || "#94a3b8",
                specialist: getSpecialistColor(ev.parentId || ""),
              };
              const color = levelColors[ev.level] || "#94a3b8";
              const typeIcons: Record<string, string> = {
                thinking: "...",
                finding: ">>",
                conclusion: "<<",
                complete: "OK",
              };
              return (
                <div
                  key={i}
                  className="px-2 py-1 rounded transition-colors"
                  style={{ background: i === events.length - 1 ? `${color}08` : "transparent" }}
                  data-testid={`log-entry-${i}`}
                >
                  <div className="flex items-center gap-1.5">
                    <span className="text-[8px] font-mono shrink-0 w-5 text-center rounded"
                      style={{ color, backgroundColor: `${color}15` }}>
                      {typeIcons[ev.type] || "??"}
                    </span>
                    <span className="text-[9px] font-semibold truncate" style={{ color }}>{ev.agentName}</span>
                    {ev.intensity !== undefined && (
                      <span className="text-[7px] text-white/20 shrink-0">{ev.intensity.toFixed(1)}</span>
                    )}
                  </div>
                  <p className="text-[9px] text-white/40 leading-relaxed pl-6 line-clamp-2">{ev.message}</p>
                </div>
              );
            })}
            {events.length === 0 && (
              <div className="flex flex-col items-center justify-center h-32 gap-2">
                <Loader2 className="w-4 h-4 animate-spin text-purple-400/50" />
                <p className="text-[10px] text-white/25">Waiting for agents...</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {showConclusion && !showResearch && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" />

          <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
            <div className="w-[500px] h-[500px] rounded-full celebrate-glow"
              style={{ background: "radial-gradient(circle, rgba(168,85,247,0.3) 0%, rgba(139,92,246,0.1) 40%, transparent 70%)" }} />
          </div>
          <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
            <div className="w-[300px] h-[300px] rounded-full celebrate-glow" style={{ animationDelay: "0.5s",
              background: "radial-gradient(circle, rgba(96,165,250,0.25) 0%, transparent 60%)" }} />
          </div>

          {[...Array(12)].map((_, i) => (
            <div
              key={i}
              className="absolute pointer-events-none particle"
              style={{
                left: `${20 + Math.random() * 60}%`,
                top: `${40 + Math.random() * 30}%`,
                animationDelay: `${i * 0.15}s`,
                animationDuration: `${1.5 + Math.random()}s`,
              }}
            >
              <Sparkles className="w-3 h-3" style={{ color: ["#a78bfa", "#f472b6", "#60a5fa", "#fbbf24", "#34d399"][i % 5] }} />
            </div>
          ))}

          <div className="relative max-w-2xl w-full conclusion-enter max-h-[90vh] overflow-y-auto" data-testid="analysis-conclusion-popup">
            <div className="rounded-lg border border-purple-500/30 overflow-hidden"
              style={{ background: "linear-gradient(135deg, rgba(30,20,50,0.95), rgba(20,15,40,0.98))" }}>

              <div className="p-1 text-center"
                style={{ background: "linear-gradient(90deg, #a78bfa, #f472b6, #60a5fa, #fbbf24)" }}>
              </div>

              <div className="p-6 flex flex-col gap-4">
                <div className="flex items-center justify-center gap-2">
                  <Sparkles className="w-5 h-5 text-purple-400" />
                  <h3 className="text-lg font-bold text-white">Swarm Analysis Complete</h3>
                  <Sparkles className="w-5 h-5 text-purple-400" />
                </div>

                <p className="text-sm text-white/60 text-center leading-relaxed">{conclusionMessage}</p>

                {conclusionData?.allocation_summary && (
                  <div className="flex flex-wrap gap-2 justify-center">
                    {[
                      { label: "Equities", pct: conclusionData.allocation_summary.equities_pct, color: "#a78bfa" },
                      { label: "Bonds", pct: conclusionData.allocation_summary.bonds_pct, color: "#60a5fa" },
                      { label: "Alternatives", pct: conclusionData.allocation_summary.alts_pct, color: "#fbbf24" },
                      { label: "Crypto", pct: conclusionData.allocation_summary.crypto_pct, color: "#f472b6" },
                      { label: "Cash", pct: conclusionData.allocation_summary.cash_pct, color: "#94a3b8" },
                    ].filter(a => a.pct > 0).map(a => (
                      <div key={a.label} className="flex items-center gap-1.5 rounded px-2 py-1 border border-white/10"
                        style={{ background: "rgba(255,255,255,0.03)" }} data-testid={`alloc-summary-${a.label.toLowerCase()}`}>
                        <div className="w-2 h-2 rounded-full" style={{ backgroundColor: a.color }} />
                        <span className="text-[10px] text-white/60">{a.label}</span>
                        <span className="text-[10px] font-bold text-white">{a.pct}%</span>
                      </div>
                    ))}
                  </div>
                )}

                {portfolio.length > 0 && (
                  <div className="flex flex-col gap-1.5 max-h-64 overflow-y-auto pr-1">
                    {portfolio.map((inst: any) => (
                      <div
                        key={inst.ticker}
                        className="flex items-center gap-2 rounded-md px-3 py-2 border border-purple-500/15 transition-all"
                        style={{ background: inst.role === "core" ? "rgba(96,165,250,0.06)" : "rgba(168,85,247,0.06)" }}
                        data-testid={`portfolio-${inst.ticker}`}
                      >
                        <div className="flex flex-col items-center gap-0.5 shrink-0" style={{ minWidth: 40 }}>
                          <span className="text-[10px] font-bold text-purple-300 bg-purple-500/20 rounded px-1.5 py-0.5">{inst.ticker}</span>
                          <span className="text-[7px] text-white/30 uppercase">{inst.role}</span>
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs text-white/80 truncate">{inst.name}</span>
                            <span className="text-[8px] text-white/25 font-mono shrink-0">{inst.exchange}</span>
                          </div>
                          <div className="flex items-center gap-2 mt-0.5">
                            <span className="text-[8px] text-white/25 font-mono">{inst.isin}</span>
                            <span className="text-[8px] text-white/25">{inst.asset_type}</span>
                            <span className="text-[8px] text-white/25">{inst.evidence?.length || 0} evidence</span>
                          </div>
                        </div>
                        <div className="flex flex-col items-end gap-0.5 shrink-0">
                          <span className="text-xs font-bold text-emerald-400">{inst.weight}%</span>
                          <div className="flex items-center gap-1">
                            <div className="w-8 h-1 rounded-full bg-white/5 overflow-hidden">
                              <div className="h-full rounded-full" style={{
                                width: `${(inst.confidence || 0) * 100}%`,
                                backgroundColor: (inst.confidence || 0) > 0.7 ? "#4ade80" : (inst.confidence || 0) > 0.5 ? "#facc15" : "#fb923c"
                              }} />
                            </div>
                            <span className="text-[8px] text-white/30">{((inst.confidence || 0) * 100).toFixed(0)}%</span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {conclusionData?.risk_metrics && (
                  <div className="flex flex-wrap gap-2 justify-center">
                    <div className="rounded px-2 py-1 bg-white/5">
                      <span className="text-[9px] text-white/40 block">Expected Return</span>
                      <span className="text-[10px] font-bold text-emerald-400">{conclusionData.risk_metrics.expected_return_range[0]}-{conclusionData.risk_metrics.expected_return_range[1]}%</span>
                    </div>
                    <div className="rounded px-2 py-1 bg-white/5">
                      <span className="text-[9px] text-white/40 block">Target Vol</span>
                      <span className="text-[10px] font-bold text-white/80">{conclusionData.risk_metrics.expected_vol_range[0]}-{conclusionData.risk_metrics.expected_vol_range[1]}%</span>
                    </div>
                    <div className="rounded px-2 py-1 bg-white/5">
                      <span className="text-[9px] text-white/40 block">Max Drawdown</span>
                      <span className="text-[10px] font-bold text-orange-400">{conclusionData.risk_metrics.drawdown_proxy_range[0]} to {conclusionData.risk_metrics.drawdown_proxy_range[1]}%</span>
                    </div>
                    <div className="rounded px-2 py-1 bg-white/5">
                      <span className="text-[9px] text-white/40 block">Evidence</span>
                      <span className="text-[10px] font-bold text-purple-300">{conclusionData.metadata?.total_evidence_items || 0} items</span>
                    </div>
                  </div>
                )}

                <div className="flex gap-2">
                  <Button
                    size="lg"
                    onClick={onInvest}
                    className="flex-1 text-base relative overflow-visible"
                    style={{ background: "linear-gradient(135deg, hsl(258 70% 60%), hsl(280 70% 50%))" }}
                    data-testid="button-invest-from-analysis"
                  >
                    <span className="flex items-center gap-2">
                      Invest ${amount.toLocaleString()}
                      <ArrowRight className="w-4 h-4" />
                    </span>
                  </Button>

                  <Button
                    size="lg"
                    variant="outline"
                    onClick={() => setShowResearch(true)}
                    className="border-purple-500/30 text-purple-300"
                    data-testid="button-view-research"
                  >
                    <FileText className="w-4 h-4 mr-1.5" />
                    View Research
                  </Button>
                </div>

                <button
                  onClick={onClose}
                  className="text-xs text-white/30 hover:text-white/60 transition-colors text-center"
                  data-testid="button-dismiss-conclusion"
                >
                  Dismiss
                </button>

                <p className="text-[10px] text-white/20 text-center">
                  Powered by{" "}
                  <a href="https://github.com/agent-field/agentfield" target="_blank" rel="noopener noreferrer" className="text-purple-400/40 hover:text-purple-300">AgentField</a>
                  {" "}&middot;{" "}
                  <a href="https://github.com/jason-hum/agentfield-hackathon" target="_blank" rel="noopener noreferrer" className="text-purple-400/40 hover:text-purple-300">IBKR Trade API</a>
                  {" "}&middot; {conclusionData?.metadata?.total_agents || 0} agents &middot; {conclusionData?.metadata?.total_instruments_screened || 0} instruments screened
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {showResearch && conclusionData && (
        <ResearchPanel
          data={conclusionData}
          events={events}
          amount={amount}
          riskLevel={riskLevel}
          onClose={() => setShowResearch(false)}
        />
      )}
    </div>
  );
}

function PyramidNode({ node, isRunning, size, label, count }: {
  node: TreeNode;
  isRunning: boolean;
  size: "lg" | "md" | "sm" | "xs";
  label?: string;
  count?: number;
}) {
  if (size === "xs") {
    const shortName = node.name.split(" ").slice(-1)[0];
    return (
      <div
        className="rounded px-1.5 py-0.5 transition-all duration-500"
        style={{
          background: node.status === "active" ? `${node.color}15` : "transparent",
          boxShadow: node.status === "active" ? `0 0 8px ${node.color}20` : "none",
        }}
        data-testid={`node-${node.id}`}
      >
        <span className="text-[8px] font-medium transition-colors duration-300"
          style={{ color: node.status === "active" ? node.color : node.status === "complete" || node.status === "concluded" ? `${node.color}90` : "rgba(255,255,255,0.25)" }}>
          {shortName}
        </span>
      </div>
    );
  }

  if (size === "sm") {
    return (
      <div
        className="w-full rounded-md px-2.5 py-1.5 transition-all duration-500"
        style={{
          background: node.status === "active" ? `${node.color}12` : "transparent",
          boxShadow: node.status === "active" ? `0 0 12px ${node.color}15` : "none",
        }}
        data-testid={`node-${node.id}`}
      >
        <div className="flex items-center gap-1.5">
          <div className="w-1.5 h-1.5 rounded-full transition-colors duration-300 shrink-0"
            style={{ backgroundColor: node.status === "active" ? node.color : node.status === "complete" || node.status === "concluded" ? "#4ade80" : "rgba(255,255,255,0.1)" }} />
          <span className="text-[10px] font-medium text-white/70 flex-1 truncate">{node.name}</span>
          {count !== undefined && count > 0 && (
            <span className="text-[8px] text-white/25">{count}</span>
          )}
          {node.status === "active" && <Loader2 className="w-2 h-2 animate-spin shrink-0" style={{ color: node.color }} />}
        </div>
      </div>
    );
  }

  if (size === "md") {
    return (
      <div
        className="rounded-lg px-3 py-2 transition-all duration-500 text-center"
        style={{
          background: node.status === "active"
            ? `linear-gradient(135deg, ${node.color}18, ${node.color}08)`
            : node.status === "complete" || node.status === "concluded"
              ? `${node.color}08`
              : "transparent",
          boxShadow: node.status === "active" ? `0 0 20px ${node.color}20` : "none",
        }}
        data-testid={`node-${node.id}`}
      >
        <div className="flex flex-col items-center gap-1">
          <div className="w-8 h-8 rounded-md flex items-center justify-center text-[10px] font-bold transition-all duration-300"
            style={{
              backgroundColor: node.status === "active" ? `${node.color}30` : `${node.color}15`,
              color: node.color,
              boxShadow: node.status === "active" ? `0 0 12px ${node.color}30` : "none",
            }}>
            {label || "??"}
          </div>
          <span className="text-[11px] font-semibold text-white/80">{node.name}</span>
          {node.status === "active" && <Loader2 className="w-2.5 h-2.5 animate-spin" style={{ color: node.color }} />}
          {(node.status === "complete" || node.status === "concluded") && (
            <div className="w-1.5 h-1.5 rounded-full bg-green-500" />
          )}
        </div>
      </div>
    );
  }

  return (
    <div
      className="rounded-lg px-5 py-3 transition-all duration-500 text-center"
      style={{
        background: node.status === "active"
          ? "linear-gradient(135deg, rgba(192,132,252,0.15), rgba(139,92,246,0.08))"
          : node.status === "complete"
            ? "linear-gradient(135deg, rgba(74,222,128,0.1), rgba(34,197,94,0.05))"
            : "transparent",
        boxShadow: node.status === "active" ? `0 0 40px ${node.color}20` : "none",
      }}
      data-testid="node-boss"
    >
      <div className="flex flex-col items-center gap-2">
        <div className="w-11 h-11 rounded-lg flex items-center justify-center transition-all duration-300"
          style={{
            background: `linear-gradient(135deg, ${node.color}, ${node.color}80)`,
            boxShadow: node.status === "active" ? `0 0 20px ${node.color}40` : "none",
          }}>
          <Brain className="w-5 h-5 text-white" />
        </div>
        <span className="text-sm font-bold text-white">{node.name}</span>
        <p className="text-[10px] text-white/40 max-w-[200px] truncate">{node.lastMessage}</p>
        {isRunning && node.status === "active" && (
          <Loader2 className="w-3 h-3 animate-spin text-purple-400" />
        )}
        {node.status === "complete" && (
          <div className="w-2 h-2 rounded-full bg-green-500" />
        )}
      </div>
    </div>
  );
}