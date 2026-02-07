import { useState, useRef, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { X, Brain, Loader2 } from "lucide-react";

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
  const parentColor = SUB_CATEGORY_COLORS[parentId];
  return parentColor || "#94a3b8";
}

interface Props {
  amount: number;
  riskLevel: number;
  onClose: () => void;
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
  expanded: boolean;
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

export function AnalysisPanel({ amount, riskLevel, onClose }: Props) {
  const [events, setEvents] = useState<AgentEvent[]>([]);
  const [isRunning, setIsRunning] = useState(true);
  const [nodes, setNodes] = useState<Map<string, TreeNode>>(new Map());
  const [connections, setConnections] = useState<Connection[]>([]);
  const [connCoords, setConnCoords] = useState<Map<string, { x1: number; y1: number; x2: number; y2: number }>>(new Map());
  const logRef = useRef<HTMLDivElement>(null);
  const treeRef = useRef<HTMLDivElement>(null);
  const nodeRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const rafRef = useRef<number>(0);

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
              expanded: event.level === "boss" || event.level === "category",
            });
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

  useEffect(() => {
    if (logRef.current) {
      logRef.current.scrollTop = logRef.current.scrollHeight;
    }
  }, [events]);

  const setNodeRef = useCallback((id: string, el: HTMLDivElement | null) => {
    if (el) nodeRefs.current.set(id, el);
    else nodeRefs.current.delete(id);
  }, []);

  const toggleExpand = useCallback((id: string) => {
    setNodes((prev) => {
      const next = new Map(prev);
      const node = next.get(id);
      if (node) node.expanded = !node.expanded;
      return next;
    });
  }, []);

  const bossNode = nodes.get("boss");
  const categoryNodes = Array.from(nodes.values()).filter((n) => n.level === "category");
  const conclusionEvent = events.find((e) => e.agentId === "boss" && e.type === "complete");

  const getChildNodes = (parentId: string) =>
    Array.from(nodes.values()).filter((n) => n.parentId === parentId);

  return (
    <div className="fixed inset-0 z-50 bg-black/95 backdrop-blur-md flex flex-col">
      <style>{`
        @keyframes flowPulse {
          0%, 100% { stroke-opacity: 0.25; }
          50% { stroke-opacity: 0.8; }
        }
        @keyframes flowDash {
          to { stroke-dashoffset: -20; }
        }
        @keyframes glowPulse {
          0%, 100% { opacity: 0.15; }
          50% { opacity: 0.5; }
        }
        .conn-active { animation: flowPulse 1.5s ease-in-out infinite; }
        .conn-dash { animation: flowDash 0.8s linear infinite; }
        .node-glow { animation: glowPulse 2s ease-in-out infinite; }
      `}</style>

      <div className="flex items-center justify-between gap-2 px-5 py-3 border-b border-white/10 shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-md flex items-center justify-center" style={{ background: "linear-gradient(135deg, hsl(258 70% 60%), hsl(280 70% 50%))" }}>
            <Brain className="w-4 h-4 text-white" />
          </div>
          <div>
            <h2 className="font-semibold text-sm text-white" data-testid="text-analysis-title">100-Agent Financial Swarm</h2>
            <p className="text-xs text-white/50">
              {isRunning ? "100 specialist agents analyzing..." : "Swarm analysis complete"}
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

      <div className="flex flex-1 overflow-hidden min-h-0">
        <div ref={treeRef} className="flex-1 overflow-auto relative" data-testid="analysis-tree">
          <svg
            className="absolute inset-0 w-full h-full pointer-events-none"
            style={{ minWidth: "100%", minHeight: "100%", zIndex: 0 }}
          >
            <defs>
              {connections.map((conn) => (
                <linearGradient key={`grad-${conn.id}`} id={`grad-${conn.id.replace(/[^a-zA-Z0-9]/g, "_")}`} x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor={conn.color1} stopOpacity={conn.concluded ? 0.7 : 0.5} />
                  <stop offset="100%" stopColor={conn.color2} stopOpacity={conn.concluded ? 0.7 : 0.5} />
                </linearGradient>
              ))}
              {connections.filter(c => c.active).map((conn) => (
                <linearGradient key={`glow-${conn.id}`} id={`glow-${conn.id.replace(/[^a-zA-Z0-9]/g, "_")}`} x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor={conn.color1} stopOpacity={0.9} />
                  <stop offset="50%" stopColor="#ffffff" stopOpacity={0.6} />
                  <stop offset="100%" stopColor={conn.color2} stopOpacity={0.9} />
                </linearGradient>
              ))}
            </defs>
            {connections.map((conn) => {
              const coords = connCoords.get(conn.id);
              if (!coords) return null;
              const { x1, y1, x2, y2 } = coords;
              const midY = (y1 + y2) / 2;
              const path = `M ${x1} ${y1} C ${x1} ${midY}, ${x2} ${midY}, ${x2} ${y2}`;
              const gradId = conn.id.replace(/[^a-zA-Z0-9]/g, "_");
              const glowId = `glow-${gradId}`;

              return (
                <g key={conn.id}>
                  {conn.active && (
                    <path
                      d={path}
                      fill="none"
                      stroke={`url(#${glowId})`}
                      strokeWidth="5"
                      className="conn-active"
                      style={{ filter: `drop-shadow(0 0 4px ${conn.color2})` }}
                    />
                  )}
                  <path
                    d={path}
                    fill="none"
                    stroke={`url(#${gradId})`}
                    strokeWidth={conn.concluded ? 1.5 : conn.active ? 1.5 : 1}
                    strokeOpacity={conn.concluded ? 0.5 : conn.active ? 0.7 : 0.15}
                  />
                  {conn.active && (
                    <path
                      d={path}
                      fill="none"
                      stroke="#ffffff"
                      strokeWidth="1"
                      strokeDasharray="3 12"
                      className="conn-dash"
                      strokeOpacity="0.5"
                    />
                  )}
                  {conn.concluded && (
                    <circle r="2" fill={conn.color2} opacity="0.7">
                      <animateMotion dur="2.5s" repeatCount="indefinite" path={path} />
                    </circle>
                  )}
                </g>
              );
            })}
          </svg>

          <div className="relative p-4 lg:p-6" style={{ zIndex: 1 }}>
            {bossNode && (
              <div className="flex flex-col items-center">
                <div ref={(el) => setNodeRef("boss", el)}>
                  <BossNodeCard node={bossNode} isRunning={isRunning} />
                </div>

                <div className="h-6" />

                <div className="flex justify-center gap-3 lg:gap-4 flex-wrap">
                  {categoryNodes.map((catNode) => {
                    const subDomains = getChildNodes(catNode.id).filter((s) => s.level === "subcategory");
                    return (
                      <div key={catNode.id} className="flex flex-col items-center" style={{ minWidth: 160, maxWidth: 220 }}>
                        <div ref={(el) => setNodeRef(catNode.id, el)}>
                          <CategoryNodeCard node={catNode} onToggle={() => toggleExpand(catNode.id)} />
                        </div>

                        {catNode.expanded && subDomains.length > 0 && (
                          <>
                            <div className="h-4" />
                            <div className="flex flex-col items-center gap-2 w-full">
                              {subDomains.map((subNode) => {
                                const specialists = getChildNodes(subNode.id).filter((s) => s.level === "specialist");
                                return (
                                  <div key={subNode.id} className="flex flex-col items-center w-full">
                                    <div ref={(el) => setNodeRef(subNode.id, el)} className="w-full">
                                      <SubDomainNodeCard node={subNode} onToggle={() => toggleExpand(subNode.id)} specialistCount={specialists.length} />
                                    </div>

                                    {subNode.expanded && specialists.length > 0 && (
                                      <>
                                        <div className="h-3" />
                                        <div className="flex flex-wrap justify-center gap-1.5 w-full">
                                          {specialists.map((specNode) => (
                                            <div key={specNode.id} ref={(el) => setNodeRef(specNode.id, el)}>
                                              <SpecialistNodeCard node={specNode} />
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

                {!isRunning && conclusionEvent && (
                  <div className="mt-8 max-w-3xl w-full rounded-md border border-purple-500/30 bg-purple-950/30 p-5" data-testid="analysis-conclusion">
                    <p className="text-xs font-bold text-purple-400 uppercase tracking-wider mb-2">Final Swarm Recommendation</p>
                    <p className="text-sm text-white/80 whitespace-pre-line leading-relaxed">{conclusionEvent.message}</p>
                  </div>
                )}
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

        <div className="w-64 lg:w-72 border-l border-white/10 flex flex-col shrink-0 bg-black/40">
          <div className="px-3 py-2 border-b border-white/10">
            <p className="text-xs font-semibold text-white/40 uppercase tracking-wider">Live Feed</p>
          </div>
          <div ref={logRef} className="flex-1 overflow-y-auto p-2 flex flex-col gap-0.5" data-testid="analysis-log">
            {events.map((event, i) => {
              let color = "#888";
              if (event.level === "boss") color = "#c084fc";
              else if (event.level === "category") color = CATEGORY_COLORS[event.agentId] || "#888";
              else if (event.level === "subcategory") color = SUB_CATEGORY_COLORS[event.agentId] || "#888";
              else if (event.level === "specialist") color = getSpecialistColor(event.parentId || "");

              const indent = event.level === "boss" ? "" : event.level === "category" ? "pl-1" : event.level === "subcategory" ? "pl-2" : "pl-3";

              return (
                <div key={i} className={`flex gap-1.5 items-start py-0.5 ${indent}`} data-testid={`event-${i}`}>
                  <div className="w-1 h-1 rounded-full mt-1.5 shrink-0" style={{ backgroundColor: color }} />
                  <div className="min-w-0 flex-1">
                    <span className="text-[9px] font-bold uppercase tracking-wide" style={{ color }}>
                      {event.agentName}
                      {event.intensity !== undefined && <span className="ml-1 opacity-60">[{event.intensity}/10]</span>}
                    </span>
                    <p className={`text-[10px] leading-snug ${
                      event.agentId === "boss" && event.type === "complete"
                        ? "text-white/90 whitespace-pre-line mt-0.5"
                        : event.type === "conclusion"
                          ? "text-white/60"
                          : "text-white/30"
                    }`}>
                      {event.message}
                    </p>
                  </div>
                </div>
              );
            })}
            {isRunning && (
              <div className="flex items-center gap-2 py-1">
                <Loader2 className="w-3 h-3 animate-spin text-purple-400" />
                <span className="text-[10px] text-white/40">Processing...</span>
              </div>
            )}
          </div>
          {!isRunning && conclusionEvent && (
            <div className="border-t border-white/10 p-2">
              <p className="text-[10px] text-white/30 text-center">
                <a href="https://github.com/agent-field/agentfield" target="_blank" rel="noopener noreferrer" className="text-purple-400/60 hover:text-purple-300">
                  AgentField Swarm
                </a>
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function StatusDot({ status, color }: { status: string; color: string }) {
  if (status === "active") {
    return (
      <div className="relative w-2 h-2 shrink-0">
        <div className="absolute inset-0 rounded-full animate-ping opacity-40" style={{ backgroundColor: color }} />
        <div className="absolute inset-0 rounded-full" style={{ backgroundColor: color }} />
      </div>
    );
  }
  if (status === "complete" || status === "concluded") {
    return <div className="w-2 h-2 rounded-full shrink-0 bg-green-500" />;
  }
  return <div className="w-2 h-2 rounded-full shrink-0 bg-white/10" />;
}

function BossNodeCard({ node, isRunning }: { node: TreeNode; isRunning: boolean }) {
  return (
    <div
      className="relative rounded-md border p-3 transition-all duration-300"
      style={{
        borderColor: node.status === "complete" ? "#4ade80" : node.status === "active" ? node.color + "80" : "rgba(255,255,255,0.1)",
        background: node.status === "active"
          ? "linear-gradient(135deg, rgba(192,132,252,0.15), rgba(139,92,246,0.08))"
          : "rgba(20,15,35,0.8)",
        boxShadow: node.status === "active" ? `0 0 30px ${node.color}30` : "none",
        minWidth: 240,
      }}
      data-testid="node-boss"
    >
      {node.status === "active" && (
        <div className="absolute -inset-px rounded-md node-glow" style={{ boxShadow: `0 0 24px ${node.color}` }} />
      )}
      <div className="relative flex items-center gap-3">
        <div className="w-9 h-9 rounded-md flex items-center justify-center shrink-0"
          style={{ background: `linear-gradient(135deg, ${node.color}, ${node.color}80)` }}>
          <Brain className="w-4 h-4 text-white" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <StatusDot status={node.status} color={node.color} />
            <span className="text-xs font-bold text-white">{node.name}</span>
            {isRunning && node.status === "active" && (
              <Loader2 className="w-3 h-3 animate-spin text-purple-400" />
            )}
          </div>
          <p className="text-[10px] text-white/40 mt-0.5 truncate max-w-[180px]">{node.lastMessage}</p>
        </div>
      </div>
    </div>
  );
}

function CategoryNodeCard({ node, onToggle }: { node: TreeNode; onToggle: () => void }) {
  const info = CATEGORY_INFO[node.id];
  return (
    <button
      onClick={onToggle}
      className="rounded-md border p-2.5 transition-all duration-300 cursor-pointer w-full text-left"
      style={{
        borderColor: node.status === "concluded" || node.status === "complete" ? "#4ade80" + "60" : node.status === "active" ? node.color + "40" : "rgba(255,255,255,0.06)",
        background: node.status === "active"
          ? `linear-gradient(135deg, ${node.color}18, ${node.color}08)`
          : "rgba(20,15,35,0.7)",
        boxShadow: node.status === "active" ? `0 0 16px ${node.color}20` : "none",
      }}
      data-testid={`node-${node.id}`}
    >
      <div className="flex items-center gap-2">
        <div className="w-7 h-7 rounded-md flex items-center justify-center shrink-0 text-[10px] font-bold"
          style={{ backgroundColor: node.color + "30", color: node.color }}>
          {info?.icon || "??"}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5">
            <StatusDot status={node.status} color={node.color} />
            <span className="text-[11px] font-semibold text-white/90">{node.name}</span>
            {node.status === "active" && <Loader2 className="w-2 h-2 animate-spin" style={{ color: node.color }} />}
          </div>
          <p className="text-[9px] text-white/30 mt-0.5 truncate">{node.lastMessage}</p>
        </div>
      </div>
    </button>
  );
}

function SubDomainNodeCard({ node, onToggle, specialistCount }: { node: TreeNode; onToggle: () => void; specialistCount: number }) {
  return (
    <button
      onClick={onToggle}
      className="w-full text-left rounded-md border p-2 transition-all duration-300 cursor-pointer"
      style={{
        borderColor: node.status === "concluded" || node.status === "complete" ? "#4ade80" + "40" : node.status === "active" ? node.color + "30" : "rgba(255,255,255,0.04)",
        background: node.status === "active" ? `${node.color}0d` : "rgba(15,10,30,0.6)",
      }}
      data-testid={`node-${node.id}`}
    >
      <div className="flex items-center gap-1.5">
        <div className="w-4 h-4 rounded flex items-center justify-center shrink-0"
          style={{ backgroundColor: node.color + "20" }}>
          <div className="w-1.5 h-1.5 rounded-sm" style={{ backgroundColor: node.color }} />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1">
            <StatusDot status={node.status} color={node.color} />
            <span className="text-[10px] font-semibold text-white/80">{node.name}</span>
            {specialistCount > 0 && (
              <span className="text-[8px] text-white/30 ml-auto">{specialistCount}</span>
            )}
            {node.status === "active" && <Loader2 className="w-2 h-2 animate-spin" style={{ color: node.color }} />}
          </div>
        </div>
      </div>
    </button>
  );
}

function SpecialistNodeCard({ node }: { node: TreeNode }) {
  return (
    <div
      className="rounded border px-1.5 py-1 transition-all duration-300"
      style={{
        borderColor: node.status === "complete" ? node.color + "40" : node.status === "active" ? node.color + "20" : "rgba(255,255,255,0.03)",
        background: node.status === "active" ? `${node.color}0a` : "rgba(10,8,25,0.5)",
      }}
      data-testid={`node-${node.id}`}
    >
      <div className="flex items-center gap-1">
        <StatusDot status={node.status} color={node.color} />
        <span className="text-[8px] font-medium text-white/60 truncate max-w-[70px]" title={node.name}>
          {node.name.split(" ").slice(-1)[0]}
        </span>
        {node.intensity !== undefined && (
          <span className="text-[7px] font-bold" style={{ color: node.color }}>{node.intensity}</span>
        )}
      </div>
    </div>
  );
}
