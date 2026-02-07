import { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { X, Brain, Loader2, ChevronDown, ChevronRight } from "lucide-react";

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

const CATEGORY_COLORS: Record<string, string> = {
  "cat-human": "#f472b6",
  "cat-resources": "#fbbf24",
  "cat-conflicts": "#fb7185",
  "cat-financial": "#60a5fa",
};

const CATEGORY_INFO: Record<string, { name: string; icon: string }> = {
  "cat-human": { name: "Human Affairs", icon: "HA" },
  "cat-resources": { name: "Natural Resources", icon: "NR" },
  "cat-conflicts": { name: "Conflicts & Security", icon: "CS" },
  "cat-financial": { name: "Financial Markets", icon: "FM" },
};

const SUB_CATEGORY_COLORS: Record<string, string> = {
  "sub-politics": "#e879f9",
  "sub-demographics": "#c084fc",
  "sub-social": "#f0abfc",
  "sub-metals": "#facc15",
  "sub-energy": "#fb923c",
  "sub-agriculture": "#a3e635",
  "sub-armed": "#f87171",
  "sub-unrest": "#fb7185",
  "sub-cyber": "#38bdf8",
  "sub-stocks": "#60a5fa",
  "sub-crypto": "#818cf8",
  "sub-bonds": "#22d3ee",
};

const PERSPECTIVE_COLORS: Record<string, string> = {
  optimistic: "#4ade80",
  neutral: "#94a3b8",
  negative: "#f87171",
};

interface Props {
  amount: number;
  riskLevel: number;
  onClose: () => void;
}

interface TreeNode {
  id: string;
  name: string;
  level: "boss" | "category" | "subcategory" | "perspective";
  parentId?: string;
  perspective?: "optimistic" | "neutral" | "negative";
  color: string;
  status: "idle" | "active" | "concluded" | "complete";
  lastMessage: string;
  intensity?: number;
  expanded: boolean;
}

export function AnalysisPanel({ amount, riskLevel, onClose }: Props) {
  const [events, setEvents] = useState<AgentEvent[]>([]);
  const [isRunning, setIsRunning] = useState(true);
  const [nodes, setNodes] = useState<Map<string, TreeNode>>(new Map());
  const logRef = useRef<HTMLDivElement>(null);
  const timersRef = useRef<number[]>([]);
  const treeRef = useRef<HTMLDivElement>(null);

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
            else if (event.level === "perspective") color = PERSPECTIVE_COLORS[event.perspective || "neutral"];

            next.set(event.agentId, {
              id: event.agentId,
              name: event.agentName,
              level: event.level,
              parentId: event.parentId,
              perspective: event.perspective,
              color,
              status: event.type === "thinking" ? "active" : event.type === "complete" ? "complete" : "active",
              lastMessage: event.message,
              intensity: event.intensity,
              expanded: event.level === "boss" || event.level === "category",
            });
          }

          if (event.parentId && !next.get(event.parentId)?.expanded) {
            const parent = next.get(event.parentId);
            if (parent) parent.expanded = true;
          }

          return next;
        });
      } catch {}
    };

    es.onerror = () => {
      setIsRunning(false);
      es.close();
    };

    return () => {
      es.close();
      timersRef.current.forEach((t) => clearTimeout(t));
      timersRef.current = [];
    };
  }, [amount, riskLevel]);

  useEffect(() => {
    if (logRef.current) {
      logRef.current.scrollTop = logRef.current.scrollHeight;
    }
  }, [events]);

  const toggleExpand = (id: string) => {
    setNodes((prev) => {
      const next = new Map(prev);
      const node = next.get(id);
      if (node) node.expanded = !node.expanded;
      return next;
    });
  };

  const bossNode = nodes.get("boss");
  const categoryNodes = Array.from(nodes.values()).filter((n) => n.level === "category");
  const conclusionEvent = events.find((e) => e.agentId === "boss" && e.type === "complete");

  const getChildNodes = (parentId: string) =>
    Array.from(nodes.values()).filter((n) => n.parentId === parentId);

  return (
    <div className="fixed inset-0 z-50 bg-black/95 backdrop-blur-md flex flex-col">
      <div className="flex items-center justify-between gap-2 px-5 py-3 border-b border-white/10 shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-md flex items-center justify-center" style={{ background: "linear-gradient(135deg, hsl(258 70% 60%), hsl(280 70% 50%))" }}>
            <Brain className="w-4 h-4 text-white" />
          </div>
          <div>
            <h2 className="font-semibold text-sm text-white" data-testid="text-analysis-title">AI Agent Hierarchy</h2>
            <p className="text-xs text-white/50">
              {isRunning ? "53 agents analyzing..." : "Analysis complete"}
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
        <div ref={treeRef} className="flex-1 overflow-y-auto p-4 lg:p-6" data-testid="analysis-tree">
          {bossNode && (
            <div className="max-w-4xl mx-auto">
              <BossNodeCard node={bossNode} isRunning={isRunning} />

              <div className="flex justify-center my-2">
                <div className="w-px h-6 bg-gradient-to-b from-purple-500/60 to-purple-500/20" />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {categoryNodes.map((catNode) => {
                  const subCats = getChildNodes(catNode.id);
                  return (
                    <div key={catNode.id}>
                      <CategoryNodeCard
                        node={catNode}
                        onToggle={() => toggleExpand(catNode.id)}
                      />

                      {catNode.expanded && subCats.length > 0 && (
                        <div className="ml-4 mt-2 space-y-2 border-l border-white/5 pl-4">
                          {subCats.filter(s => s.level === "subcategory").map((subNode) => {
                            const perspectives = getChildNodes(subNode.id);
                            return (
                              <div key={subNode.id}>
                                <SubCategoryNodeCard
                                  node={subNode}
                                  onToggle={() => toggleExpand(subNode.id)}
                                />

                                {subNode.expanded && perspectives.length > 0 && (
                                  <div className="ml-4 mt-1.5 space-y-1 border-l border-white/5 pl-3">
                                    {perspectives.filter(p => p.level === "perspective").map((perspNode) => (
                                      <PerspectiveNodeCard key={perspNode.id} node={perspNode} />
                                    ))}
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {!isRunning && conclusionEvent && (
                <div className="mt-6 rounded-md border border-purple-500/30 bg-purple-950/30 p-4" data-testid="analysis-conclusion">
                  <p className="text-xs font-bold text-purple-400 uppercase tracking-wider mb-2">Final Recommendation</p>
                  <p className="text-sm text-white/80 whitespace-pre-line leading-relaxed">{conclusionEvent.message}</p>
                </div>
              )}
            </div>
          )}

          {!bossNode && isRunning && (
            <div className="flex flex-col items-center justify-center h-64 gap-3">
              <Loader2 className="w-6 h-6 animate-spin text-purple-400" />
              <p className="text-sm text-white/40">Initializing agent hierarchy...</p>
            </div>
          )}
        </div>

        <div className="w-72 lg:w-80 border-l border-white/10 flex flex-col shrink-0 bg-black/40">
          <div className="px-3 py-2 border-b border-white/10">
            <p className="text-xs font-semibold text-white/40 uppercase tracking-wider">Live Feed</p>
          </div>
          <div ref={logRef} className="flex-1 overflow-y-auto p-3 flex flex-col gap-0.5" data-testid="analysis-log">
            {events.map((event, i) => {
              let color = "#888";
              if (event.level === "boss") color = "#c084fc";
              else if (event.level === "category") color = CATEGORY_COLORS[event.agentId] || "#888";
              else if (event.level === "subcategory") color = SUB_CATEGORY_COLORS[event.agentId] || "#888";
              else if (event.level === "perspective") color = PERSPECTIVE_COLORS[event.perspective || "neutral"];

              const indent = event.level === "boss" ? "" : event.level === "category" ? "pl-2" : event.level === "subcategory" ? "pl-4" : "pl-6";

              return (
                <div key={i} className={`flex gap-2 items-start py-0.5 ${indent}`} data-testid={`event-${i}`}>
                  <div className="w-1.5 h-1.5 rounded-full mt-1.5 shrink-0" style={{ backgroundColor: color }} />
                  <div className="min-w-0 flex-1">
                    <span className="text-[10px] font-bold uppercase tracking-wide" style={{ color }}>
                      {event.agentName}
                      {event.perspective && <span className="ml-1 opacity-60">({event.perspective})</span>}
                      {event.intensity !== undefined && <span className="ml-1 opacity-60">[{event.intensity}/10]</span>}
                    </span>
                    <p className={`text-[11px] leading-snug ${
                      event.agentId === "boss" && event.type === "complete"
                        ? "text-white/90 whitespace-pre-line mt-0.5"
                        : event.type === "conclusion"
                          ? "text-white/70"
                          : "text-white/40"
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
                <span className="text-[11px] text-white/40">Processing...</span>
              </div>
            )}
          </div>
          {!isRunning && conclusionEvent && (
            <div className="border-t border-white/10 p-3">
              <p className="text-[10px] text-white/30 text-center">
                <a href="https://github.com/agent-field/agentfield" target="_blank" rel="noopener noreferrer" className="text-purple-400/60 hover:text-purple-300">
                  AgentField Architecture
                </a>
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function StatusIndicator({ status, color }: { status: string; color: string }) {
  if (status === "active") {
    return (
      <div className="relative w-2.5 h-2.5 shrink-0">
        <div className="absolute inset-0 rounded-full animate-ping opacity-40" style={{ backgroundColor: color }} />
        <div className="absolute inset-0 rounded-full" style={{ backgroundColor: color }} />
      </div>
    );
  }
  if (status === "complete" || status === "concluded") {
    return <div className="w-2.5 h-2.5 rounded-full shrink-0 bg-green-500" />;
  }
  return <div className="w-2.5 h-2.5 rounded-full shrink-0 bg-white/10" />;
}

function IntensityBar({ intensity, color }: { intensity: number; color: string }) {
  return (
    <div className="flex items-center gap-1">
      <div className="w-16 h-1.5 rounded-full bg-white/10 overflow-hidden">
        <div
          className="h-full rounded-full transition-all duration-500"
          style={{ width: `${(intensity / 10) * 100}%`, backgroundColor: color }}
        />
      </div>
      <span className="text-[9px] text-white/40">{intensity}/10</span>
    </div>
  );
}

function BossNodeCard({ node, isRunning }: { node: TreeNode; isRunning: boolean }) {
  return (
    <div
      className="relative rounded-md border p-4 transition-all duration-300"
      style={{
        borderColor: node.status === "complete" ? "#4ade80" : node.status === "active" ? node.color + "80" : "rgba(255,255,255,0.1)",
        background: node.status === "active" ? "rgba(192,132,252,0.08)" : "rgba(20,15,35,0.6)",
      }}
      data-testid="node-boss"
    >
      {node.status === "active" && (
        <div className="absolute -inset-px rounded-md opacity-30 animate-pulse" style={{ boxShadow: `0 0 20px ${node.color}` }} />
      )}
      <div className="relative flex items-center gap-3">
        <div className="w-10 h-10 rounded-md flex items-center justify-center shrink-0"
          style={{ background: `linear-gradient(135deg, ${node.color}, ${node.color}80)` }}>
          <Brain className="w-5 h-5 text-white" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <StatusIndicator status={node.status} color={node.color} />
            <span className="text-sm font-bold text-white">{node.name}</span>
            {isRunning && node.status === "active" && (
              <Loader2 className="w-3 h-3 animate-spin text-purple-400" />
            )}
          </div>
          <p className="text-xs text-white/40 mt-0.5 truncate">{node.lastMessage}</p>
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
      className="w-full text-left rounded-md border p-3 transition-all duration-300 cursor-pointer"
      style={{
        borderColor: node.status === "concluded" || node.status === "complete" ? "#4ade80" + "60" : node.status === "active" ? node.color + "40" : "rgba(255,255,255,0.06)",
        background: node.status === "active" ? `${node.color}10` : "rgba(20,15,35,0.5)",
      }}
      data-testid={`node-${node.id}`}
    >
      <div className="flex items-center gap-2.5">
        <div className="w-8 h-8 rounded-md flex items-center justify-center shrink-0 text-xs font-bold text-white"
          style={{ backgroundColor: node.color + "30", color: node.color }}>
          {info?.icon || "??"}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <StatusIndicator status={node.status} color={node.color} />
            <span className="text-xs font-semibold text-white/90">{node.name}</span>
            {node.status === "active" && <Loader2 className="w-2.5 h-2.5 animate-spin" style={{ color: node.color }} />}
          </div>
          <p className="text-[10px] text-white/30 mt-0.5 truncate">{node.lastMessage}</p>
        </div>
        {node.expanded ? (
          <ChevronDown className="w-3.5 h-3.5 text-white/20 shrink-0" />
        ) : (
          <ChevronRight className="w-3.5 h-3.5 text-white/20 shrink-0" />
        )}
      </div>
    </button>
  );
}

function SubCategoryNodeCard({ node, onToggle }: { node: TreeNode; onToggle: () => void }) {
  return (
    <button
      onClick={onToggle}
      className="w-full text-left rounded-md border p-2.5 transition-all duration-300 cursor-pointer"
      style={{
        borderColor: node.status === "concluded" || node.status === "complete" ? "#4ade80" + "40" : node.status === "active" ? node.color + "30" : "rgba(255,255,255,0.04)",
        background: node.status === "active" ? `${node.color}08` : "rgba(15,10,30,0.4)",
      }}
      data-testid={`node-${node.id}`}
    >
      <div className="flex items-center gap-2">
        <div className="w-5 h-5 rounded flex items-center justify-center shrink-0"
          style={{ backgroundColor: node.color + "20" }}>
          <div className="w-2 h-2 rounded-sm" style={{ backgroundColor: node.color }} />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5">
            <StatusIndicator status={node.status} color={node.color} />
            <span className="text-[11px] font-semibold text-white/80">{node.name}</span>
            {node.status === "active" && <Loader2 className="w-2 h-2 animate-spin" style={{ color: node.color }} />}
          </div>
          {node.status === "concluded" && (
            <p className="text-[9px] text-white/40 mt-0.5 line-clamp-2">{node.lastMessage}</p>
          )}
        </div>
        {node.expanded ? (
          <ChevronDown className="w-3 h-3 text-white/15 shrink-0" />
        ) : (
          <ChevronRight className="w-3 h-3 text-white/15 shrink-0" />
        )}
      </div>
    </button>
  );
}

function PerspectiveNodeCard({ node }: { node: TreeNode }) {
  const perspLabel = node.perspective === "optimistic" ? "Bull" : node.perspective === "negative" ? "Bear" : "Neutral";
  const perspIcon = node.perspective === "optimistic" ? "\u25B2" : node.perspective === "negative" ? "\u25BC" : "\u25C6";

  return (
    <div
      className="rounded border p-2 transition-all duration-300"
      style={{
        borderColor: node.status === "complete" ? node.color + "40" : node.status === "active" ? node.color + "20" : "rgba(255,255,255,0.03)",
        background: node.status === "active" ? `${node.color}06` : "rgba(10,8,25,0.3)",
      }}
      data-testid={`node-${node.id}`}
    >
      <div className="flex items-center gap-2">
        <span className="text-[10px] shrink-0" style={{ color: node.color }}>{perspIcon}</span>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5 flex-wrap">
            <StatusIndicator status={node.status} color={node.color} />
            <span className="text-[10px] font-semibold" style={{ color: node.color }}>{perspLabel}</span>
            {node.intensity !== undefined && (
              <IntensityBar intensity={node.intensity} color={node.color} />
            )}
            {node.status === "active" && <Loader2 className="w-2 h-2 animate-spin" style={{ color: node.color }} />}
          </div>
          {node.lastMessage && (node.status === "active" || node.status === "complete") && (
            <p className="text-[9px] text-white/30 mt-0.5 line-clamp-1">{node.lastMessage}</p>
          )}
        </div>
      </div>
    </div>
  );
}
