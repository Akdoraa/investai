import { useState, useRef, useEffect } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { X, Brain, Loader2, CheckCircle2, CircleDot, GitBranch } from "lucide-react";

interface AgentEvent {
  agentId: string;
  agentName: string;
  type: "thinking" | "finding" | "error" | "complete";
  message: string;
  data?: any;
}

const AGENT_COLORS: Record<string, string> = {
  director: "text-purple-400",
  "market-pulse": "text-blue-400",
  "news-scanner": "text-amber-400",
  "company-analyst": "text-cyan-400",
  "geopolitical-monitor": "text-rose-400",
  "economic-tracker": "text-green-400",
  "sentiment-radar": "text-pink-400",
  "crypto-watch": "text-orange-400",
  "sector-rotator": "text-teal-400",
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
  const scrollRef = useRef<HTMLDivElement>(null);
  const eventSourceRef = useRef<EventSource | null>(null);

  useEffect(() => {
    const es = new EventSource(`/api/analyze?amount=${amount}&riskLevel=${riskLevel}`);
    eventSourceRef.current = es;

    es.onmessage = (e) => {
      if (e.data === "[DONE]") {
        setIsRunning(false);
        es.close();
        return;
      }
      try {
        const event: AgentEvent = JSON.parse(e.data);
        setEvents((prev) => [...prev, event]);

        if (event.type === "thinking" || event.type === "finding") {
          setActiveAgents((prev) => { const s = new Set(Array.from(prev)); s.add(event.agentId); return s; });
        }
        if (event.type === "complete") {
          setCompletedAgents((prev) => { const s = new Set(Array.from(prev)); s.add(event.agentId); return s; });
          setActiveAgents((prev) => { const s = new Set(Array.from(prev)); s.delete(event.agentId); return s; });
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

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [events]);

  const allAgentIds = [
    "market-pulse", "news-scanner", "company-analyst", "geopolitical-monitor",
    "economic-tracker", "sentiment-radar", "crypto-watch", "sector-rotator",
  ];

  const agentNames: Record<string, string> = {
    "market-pulse": "Market Pulse",
    "news-scanner": "News Scanner",
    "company-analyst": "Company Analyst",
    "geopolitical-monitor": "Geopolitical Monitor",
    "economic-tracker": "Economic Tracker",
    "sentiment-radar": "Sentiment Radar",
    "crypto-watch": "Crypto Watch",
    "sector-rotator": "Sector Rotator",
  };

  const directorComplete = completedAgents.has("director");
  const conclusionEvent = events.find((e) => e.agentId === "director" && e.type === "complete");

  return (
    <div className="fixed inset-0 z-50 bg-background/80 backdrop-blur-sm flex items-center justify-center p-4">
      <Card className="w-full max-w-2xl max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between gap-2 p-4 border-b">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-md flex items-center justify-center" style={{ background: "linear-gradient(135deg, hsl(258 70% 60%), hsl(280 70% 50%))" }}>
              <Brain className="w-4 h-4 text-white" />
            </div>
            <div>
              <h2 className="font-semibold text-sm">AI Investment Analysis</h2>
              <p className="text-xs text-muted-foreground">
                {isRunning ? "Agents working..." : "Analysis complete"}
                {" "}&middot;{" "}${amount.toLocaleString()} at risk {riskLevel}/10
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <a
              href="https://github.com/agent-field/agentfield"
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs text-muted-foreground hover:text-foreground transition-colors"
              data-testid="link-agentfield"
            >
              Powered by AgentField
            </a>
            <Button size="icon" variant="ghost" onClick={onClose} data-testid="button-close-analysis">
              <X className="w-4 h-4" />
            </Button>
          </div>
        </div>

        <div className="flex flex-1 overflow-hidden min-h-0">
          <div className="w-48 border-r p-3 flex flex-col gap-1 shrink-0 overflow-y-auto">
            <div className="flex items-center gap-2 mb-2">
              <GitBranch className="w-3.5 h-3.5 text-purple-400" />
              <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Agents</span>
            </div>

            <div className="flex items-center gap-2 p-1.5 rounded-md bg-muted/30 mb-1">
              {directorComplete ? (
                <CheckCircle2 className="w-3.5 h-3.5 text-purple-400 shrink-0" />
              ) : isRunning ? (
                <Loader2 className="w-3.5 h-3.5 text-purple-400 animate-spin shrink-0" />
              ) : (
                <CircleDot className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
              )}
              <span className="text-xs font-medium truncate">Director</span>
            </div>

            <div className="ml-3 border-l border-border/50 pl-2 flex flex-col gap-0.5">
              {allAgentIds.map((id) => {
                const isDone = completedAgents.has(id);
                const isActive = activeAgents.has(id);
                return (
                  <div key={id} className="flex items-center gap-2 p-1 rounded-md">
                    {isDone ? (
                      <CheckCircle2 className={`w-3 h-3 shrink-0 ${AGENT_COLORS[id]}`} />
                    ) : isActive ? (
                      <Loader2 className={`w-3 h-3 shrink-0 animate-spin ${AGENT_COLORS[id]}`} />
                    ) : (
                      <CircleDot className="w-3 h-3 shrink-0 text-muted-foreground/40" />
                    )}
                    <span className={`text-xs truncate ${isDone || isActive ? "text-foreground" : "text-muted-foreground/60"}`}>
                      {agentNames[id]}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          <div ref={scrollRef} className="flex-1 p-3 overflow-y-auto flex flex-col gap-1.5">
            {events.map((event, i) => (
              <div key={i} className="flex gap-2 items-start" data-testid={`event-${i}`}>
                <div className="mt-1 shrink-0">
                  {event.type === "thinking" ? (
                    <Loader2 className={`w-3.5 h-3.5 animate-spin ${AGENT_COLORS[event.agentId] || "text-muted-foreground"}`} />
                  ) : event.type === "complete" ? (
                    <CheckCircle2 className={`w-3.5 h-3.5 ${AGENT_COLORS[event.agentId] || "text-muted-foreground"}`} />
                  ) : (
                    <CircleDot className={`w-3.5 h-3.5 ${AGENT_COLORS[event.agentId] || "text-muted-foreground"}`} />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className={`text-xs font-semibold ${AGENT_COLORS[event.agentId] || "text-muted-foreground"}`}>
                      {event.agentName}
                    </span>
                    {event.type === "complete" && (
                      <Badge variant="outline" className="text-[10px] py-0">done</Badge>
                    )}
                  </div>
                  <p className={`text-xs leading-relaxed ${
                    event.agentId === "director" && event.type === "complete"
                      ? "text-foreground whitespace-pre-line mt-1"
                      : "text-muted-foreground"
                  }`}>
                    {event.message}
                  </p>
                </div>
              </div>
            ))}

            {isRunning && (
              <div className="flex items-center gap-2 py-2">
                <Loader2 className="w-3.5 h-3.5 animate-spin text-purple-400" />
                <span className="text-xs text-muted-foreground">Processing...</span>
              </div>
            )}
          </div>
        </div>

        {!isRunning && conclusionEvent && (
          <div className="border-t p-3">
            <p className="text-xs text-muted-foreground text-center">
              Analysis powered by{" "}
              <a href="https://github.com/agent-field/agentfield" target="_blank" rel="noopener noreferrer" className="text-purple-400 hover:underline">
                AgentField
              </a>
              {" "}&middot; Multi-agent architecture
            </p>
          </div>
        )}
      </Card>
    </div>
  );
}
