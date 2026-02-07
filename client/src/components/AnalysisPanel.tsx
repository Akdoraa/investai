import { useState, useRef, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { X, Brain, Loader2 } from "lucide-react";

interface AgentEvent {
  agentId: string;
  agentName: string;
  type: "thinking" | "finding" | "error" | "complete";
  message: string;
  data?: any;
}

interface AgentNode {
  id: string;
  name: string;
  shortName: string;
  description: string;
  color: string;
  glowColor: string;
}

const AGENTS: AgentNode[] = [
  { id: "market-pulse", name: "Market Pulse", shortName: "MKT", description: "Scans global stock indices & trends in real-time", color: "#60a5fa", glowColor: "rgba(96,165,250,0.5)" },
  { id: "news-scanner", name: "News Scanner", shortName: "NEWS", description: "Analyzes breaking financial news sentiment", color: "#fbbf24", glowColor: "rgba(251,191,36,0.5)" },
  { id: "company-analyst", name: "Company Analyst", shortName: "FUND", description: "Evaluates company fundamentals & earnings data", color: "#22d3ee", glowColor: "rgba(34,211,238,0.5)" },
  { id: "geopolitical-monitor", name: "Geo Monitor", shortName: "GEO", description: "Tracks political events & trade policy shifts", color: "#fb7185", glowColor: "rgba(251,113,133,0.5)" },
  { id: "economic-tracker", name: "Econ Tracker", shortName: "ECON", description: "Monitors GDP, inflation & interest rate signals", color: "#4ade80", glowColor: "rgba(74,222,128,0.5)" },
  { id: "sentiment-radar", name: "Sentiment Radar", shortName: "SENT", description: "Reads market mood from social & news feeds", color: "#f472b6", glowColor: "rgba(244,114,182,0.5)" },
  { id: "crypto-watch", name: "Crypto Watch", shortName: "CRPT", description: "Tracks crypto prices & on-chain whale activity", color: "#fb923c", glowColor: "rgba(251,146,60,0.5)" },
  { id: "sector-rotator", name: "Sector Rotator", shortName: "SECT", description: "Identifies sector rotation patterns & momentum", color: "#2dd4bf", glowColor: "rgba(45,212,191,0.5)" },
  { id: "aladdin", name: "Aladdin (BlackRock)", shortName: "ALAD", description: "Risk analytics via Monte Carlo & stress testing", color: "#a78bfa", glowColor: "rgba(167,139,250,0.5)" },
];

const DIRECTOR: AgentNode = {
  id: "director",
  name: "Investment Director",
  shortName: "BOSS",
  description: "Coordinates all agents & synthesizes recommendations",
  color: "#c084fc",
  glowColor: "rgba(192,132,252,0.6)",
};

interface Props {
  amount: number;
  riskLevel: number;
  onClose: () => void;
}

export function AnalysisPanel({ amount, riskLevel, onClose }: Props) {
  const [events, setEvents] = useState<AgentEvent[]>([]);
  const [isRunning, setIsRunning] = useState(true);
  const [activeAgents, setActiveAgents] = useState<Set<string>>(new Set());
  const [completedAgents, setCompletedAgents] = useState<Set<string>>(new Set());
  const [agentMessages, setAgentMessages] = useState<Record<string, string>>({});
  const [transmittingLinks, setTransmittingLinks] = useState<Set<string>>(new Set());
  const containerRef = useRef<HTMLDivElement>(null);
  const logRef = useRef<HTMLDivElement>(null);
  const timersRef = useRef<number[]>([]);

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

        if (event.agentId !== "director") {
          setAgentMessages((prev) => ({ ...prev, [event.agentId]: event.message }));
        }

        if (event.type === "thinking") {
          setActiveAgents((prev) => new Set([...Array.from(prev), event.agentId]));
          if (event.agentId !== "director") {
            setTransmittingLinks((prev) => new Set([...Array.from(prev), event.agentId]));
          }
        }
        if (event.type === "finding" && event.agentId !== "director") {
          setTransmittingLinks((prev) => new Set([...Array.from(prev), event.agentId]));
        }
        if (event.type === "complete") {
          setCompletedAgents((prev) => new Set([...Array.from(prev), event.agentId]));
          setActiveAgents((prev) => {
            const s = new Set(Array.from(prev));
            s.delete(event.agentId);
            return s;
          });
          const tid = window.setTimeout(() => {
            setTransmittingLinks((prev) => {
              const s = new Set(Array.from(prev));
              s.delete(event.agentId);
              return s;
            });
          }, 800);
          timersRef.current.push(tid);
        }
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

  const conclusionEvent = events.find((e) => e.agentId === "director" && e.type === "complete");

  const getNodePositions = useCallback((width: number, height: number) => {
    const centerX = width / 2;
    const centerY = height * 0.18;
    const directorPos = { x: centerX, y: centerY };

    const agentPositions: Record<string, { x: number; y: number }> = {};

    const rows = [
      { agents: [0, 1, 2, 3, 4], y: height * 0.50 },
      { agents: [5, 6, 7, 8], y: height * 0.80 },
    ];

    rows.forEach((row) => {
      const count = row.agents.length;
      const spacing = Math.min(width / (count + 1), 160);
      const startX = centerX - ((count - 1) * spacing) / 2;
      row.agents.forEach((agentIdx, i) => {
        const agent = AGENTS[agentIdx];
        if (agent) {
          agentPositions[agent.id] = { x: startX + i * spacing, y: row.y };
        }
      });
    });

    return { directorPos, agentPositions };
  }, []);

  const [dimensions, setDimensions] = useState({ width: 900, height: 600 });

  useEffect(() => {
    const updateDimensions = () => {
      if (containerRef.current) {
        const rect = containerRef.current.getBoundingClientRect();
        setDimensions({ width: rect.width, height: Math.max(rect.height, 500) });
      }
    };
    updateDimensions();
    window.addEventListener("resize", updateDimensions);
    return () => window.removeEventListener("resize", updateDimensions);
  }, []);

  const { directorPos, agentPositions } = getNodePositions(dimensions.width, Math.min(dimensions.height, 650));

  return (
    <div className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex flex-col">
      <div className="flex items-center justify-between gap-2 px-5 py-3 border-b border-white/10 shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-md flex items-center justify-center" style={{ background: "linear-gradient(135deg, hsl(258 70% 60%), hsl(280 70% 50%))" }}>
            <Brain className="w-4 h-4 text-white" />
          </div>
          <div>
            <h2 className="font-semibold text-sm text-white">AI Agent Network</h2>
            <p className="text-xs text-white/50">
              {isRunning ? "Agents analyzing..." : "Analysis complete"}
              {" "}&middot; ${amount.toLocaleString()} at risk {riskLevel}/10
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <a
            href="https://github.com/agent-field/agentfield"
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs text-purple-400/70 hover:text-purple-300 transition-colors hidden sm:block"
            data-testid="link-agentfield"
          >
            AgentField
          </a>
          <a
            href="https://github.com/blackrock/aladdinsdk"
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs text-purple-400/70 hover:text-purple-300 transition-colors hidden sm:block"
            data-testid="link-aladdin"
          >
            Aladdin SDK
          </a>
          <Button size="icon" variant="ghost" onClick={onClose} className="text-white/60 hover:text-white" data-testid="button-close-analysis">
            <X className="w-4 h-4" />
          </Button>
        </div>
      </div>

      <div className="flex flex-1 overflow-hidden min-h-0">
        <div ref={containerRef} className="flex-1 relative overflow-hidden">
          <svg
            className="absolute inset-0 w-full h-full"
            viewBox={`0 0 ${dimensions.width} ${Math.min(dimensions.height, 650)}`}
            preserveAspectRatio="xMidYMid meet"
          >
            <defs>
              {AGENTS.map((agent) => {
                const isTransmitting = transmittingLinks.has(agent.id);
                return (
                  <linearGradient key={`grad-${agent.id}`} id={`link-grad-${agent.id}`} gradientUnits="userSpaceOnUse"
                    x1={directorPos.x} y1={directorPos.y}
                    x2={agentPositions[agent.id]?.x || 0} y2={agentPositions[agent.id]?.y || 0}
                  >
                    <stop offset="0%" stopColor={DIRECTOR.color} stopOpacity={isTransmitting ? 0.9 : 0.15} />
                    <stop offset="50%" stopColor={agent.color} stopOpacity={isTransmitting ? 0.8 : 0.1} />
                    <stop offset="100%" stopColor={agent.color} stopOpacity={isTransmitting ? 0.9 : 0.15} />
                  </linearGradient>
                );
              })}

              {AGENTS.map((agent) => {
                const isTransmitting = transmittingLinks.has(agent.id);
                if (!isTransmitting) return null;
                return (
                  <linearGradient key={`pulse-${agent.id}`} id={`pulse-grad-${agent.id}`} gradientUnits="userSpaceOnUse"
                    x1={directorPos.x} y1={directorPos.y}
                    x2={agentPositions[agent.id]?.x || 0} y2={agentPositions[agent.id]?.y || 0}
                  >
                    <stop offset="0%" stopColor={DIRECTOR.color} stopOpacity="0">
                      <animate attributeName="stopOpacity" values="0;1;0" dur="1.5s" repeatCount="indefinite" />
                    </stop>
                    <stop offset="40%" stopColor={agent.color} stopOpacity="0">
                      <animate attributeName="stopOpacity" values="0;0.8;0" dur="1.5s" repeatCount="indefinite" begin="0.3s" />
                    </stop>
                    <stop offset="100%" stopColor={agent.color} stopOpacity="0">
                      <animate attributeName="stopOpacity" values="0;0.6;0" dur="1.5s" repeatCount="indefinite" begin="0.6s" />
                    </stop>
                  </linearGradient>
                );
              })}

              <filter id="glow">
                <feGaussianBlur stdDeviation="3" result="coloredBlur" />
                <feMerge>
                  <feMergeNode in="coloredBlur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>

            {AGENTS.map((agent) => {
              const pos = agentPositions[agent.id];
              if (!pos) return null;
              const isTransmitting = transmittingLinks.has(agent.id);

              return (
                <g key={`link-${agent.id}`}>
                  <line
                    x1={directorPos.x} y1={directorPos.y + 28}
                    x2={pos.x} y2={pos.y - 28}
                    stroke={`url(#link-grad-${agent.id})`}
                    strokeWidth={isTransmitting ? 2.5 : 1}
                    style={{ transition: "stroke-width 0.3s ease" }}
                  />
                  {isTransmitting && (
                    <line
                      x1={directorPos.x} y1={directorPos.y + 28}
                      x2={pos.x} y2={pos.y - 28}
                      stroke={`url(#pulse-grad-${agent.id})`}
                      strokeWidth={4}
                      filter="url(#glow)"
                    />
                  )}
                  {isTransmitting && (
                    <circle r="3" fill={agent.color} filter="url(#glow)">
                      <animateMotion
                        dur="1.2s"
                        repeatCount="indefinite"
                        path={`M${directorPos.x},${directorPos.y + 28} L${pos.x},${pos.y - 28}`}
                      />
                    </circle>
                  )}
                </g>
              );
            })}

            <DirectorNode pos={directorPos} agent={DIRECTOR} isActive={isRunning} isComplete={completedAgents.has("director")} />

            {AGENTS.map((agent) => {
              const pos = agentPositions[agent.id];
              if (!pos) return null;
              const isActive = activeAgents.has(agent.id);
              const isComplete = completedAgents.has(agent.id);
              const message = agentMessages[agent.id] || "";
              return (
                <AgentNodeSVG
                  key={agent.id}
                  pos={pos}
                  agent={agent}
                  isActive={isActive}
                  isComplete={isComplete}
                  message={message}
                />
              );
            })}
          </svg>
        </div>

        <div className="w-72 lg:w-80 border-l border-white/10 flex flex-col shrink-0 bg-black/40">
          <div className="px-3 py-2 border-b border-white/10">
            <p className="text-xs font-semibold text-white/40 uppercase tracking-wider">Live Feed</p>
          </div>
          <div ref={logRef} className="flex-1 overflow-y-auto p-3 flex flex-col gap-1" data-testid="analysis-log">
            {events.map((event, i) => {
              const agent = [...AGENTS, DIRECTOR].find((a) => a.id === event.agentId);
              const color = agent?.color || "#888";
              return (
                <div key={i} className="flex gap-2 items-start py-0.5" data-testid={`event-${i}`}>
                  <div className="w-1.5 h-1.5 rounded-full mt-1.5 shrink-0" style={{ backgroundColor: color }} />
                  <div className="min-w-0 flex-1">
                    <span className="text-[10px] font-bold uppercase tracking-wide" style={{ color }}>
                      {event.agentName}
                    </span>
                    <p className={`text-[11px] leading-snug ${
                      event.agentId === "director" && event.type === "complete"
                        ? "text-white/90 whitespace-pre-line mt-0.5"
                        : "text-white/50"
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
                  AgentField
                </a>
                {" + "}
                <a href="https://github.com/blackrock/aladdinsdk" target="_blank" rel="noopener noreferrer" className="text-purple-400/60 hover:text-purple-300">
                  Aladdin SDK
                </a>
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function DirectorNode({ pos, agent, isActive, isComplete }: { pos: { x: number; y: number }; agent: AgentNode; isActive: boolean; isComplete: boolean }) {
  const w = 160;
  const h = 56;
  return (
    <g>
      {isActive && !isComplete && (
        <rect
          x={pos.x - w / 2 - 4} y={pos.y - h / 2 - 4}
          width={w + 8} height={h + 8}
          rx={12} fill="none"
          stroke={agent.color} strokeWidth={1.5} opacity={0.4}
        >
          <animate attributeName="opacity" values="0.2;0.5;0.2" dur="2s" repeatCount="indefinite" />
        </rect>
      )}
      <rect
        x={pos.x - w / 2} y={pos.y - h / 2}
        width={w} height={h}
        rx={10}
        fill="rgba(30,20,50,0.9)"
        stroke={isComplete ? "#4ade80" : agent.color}
        strokeWidth={isComplete ? 2 : 1.5}
      />
      <text x={pos.x} y={pos.y - 6} textAnchor="middle" fill={isComplete ? "#4ade80" : agent.color} fontSize="13" fontWeight="700" fontFamily="system-ui, sans-serif">
        {agent.shortName}
      </text>
      <text x={pos.x} y={pos.y + 12} textAnchor="middle" fill="rgba(255,255,255,0.6)" fontSize="10" fontFamily="system-ui, sans-serif">
        {agent.name}
      </text>
    </g>
  );
}

function AgentNodeSVG({ pos, agent, isActive, isComplete, message }: { pos: { x: number; y: number }; agent: AgentNode; isActive: boolean; isComplete: boolean; message: string }) {
  const w = 130;
  const h = 56;
  const commentW = 120;
  const commentH = 36;

  const truncated = message.length > 60 ? message.substring(0, 57) + "..." : message;

  return (
    <g>
      {isActive && (
        <rect
          x={pos.x - w / 2 - 3} y={pos.y - h / 2 - 3}
          width={w + 6} height={h + 6}
          rx={10} fill="none"
          stroke={agent.color} strokeWidth={1} opacity={0.3}
        >
          <animate attributeName="opacity" values="0.1;0.4;0.1" dur="1.5s" repeatCount="indefinite" />
        </rect>
      )}
      <rect
        x={pos.x - w / 2} y={pos.y - h / 2}
        width={w} height={h}
        rx={8}
        fill={isActive ? "rgba(30,20,50,0.95)" : "rgba(20,15,35,0.85)"}
        stroke={isComplete ? "#4ade80" : isActive ? agent.color : "rgba(255,255,255,0.1)"}
        strokeWidth={isComplete ? 1.5 : 1}
      />
      <text x={pos.x} y={pos.y - 8} textAnchor="middle" fill={isComplete ? "#4ade80" : isActive ? agent.color : "rgba(255,255,255,0.4)"} fontSize="11" fontWeight="700" fontFamily="system-ui, sans-serif">
        {agent.shortName}
      </text>
      <text x={pos.x} y={pos.y + 6} textAnchor="middle" fill="rgba(255,255,255,0.45)" fontSize="8.5" fontFamily="system-ui, sans-serif">
        {agent.name}
      </text>
      <text x={pos.x} y={pos.y + 18} textAnchor="middle" fill="rgba(255,255,255,0.25)" fontSize="7" fontFamily="system-ui, sans-serif">
        {agent.description.length > 40 ? agent.description.substring(0, 38) + "..." : agent.description}
      </text>

      {(isActive || isComplete) && message && (
        <g>
          <rect
            x={pos.x - commentW / 2}
            y={pos.y + h / 2 + 6}
            width={commentW}
            height={commentH}
            rx={5}
            fill="rgba(0,0,0,0.6)"
            stroke={isActive ? agent.color : "rgba(255,255,255,0.08)"}
            strokeWidth={0.5}
            opacity={isActive ? 1 : 0.7}
          />
          <foreignObject
            x={pos.x - commentW / 2 + 4}
            y={pos.y + h / 2 + 8}
            width={commentW - 8}
            height={commentH - 4}
          >
            <p
              style={{
                fontSize: "7.5px",
                lineHeight: "1.3",
                color: isActive ? agent.color : "rgba(255,255,255,0.35)",
                fontFamily: "system-ui, sans-serif",
                margin: 0,
                overflow: "hidden",
                display: "-webkit-box",
                WebkitLineClamp: 3,
                WebkitBoxOrient: "vertical" as const,
              }}
            >
              {truncated}
            </p>
          </foreignObject>
        </g>
      )}
    </g>
  );
}
