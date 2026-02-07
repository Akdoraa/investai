import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Progress } from "@/components/ui/progress";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Bot, Zap, Activity, BarChart3, Globe, Building2, Landmark, Bitcoin, PieChart } from "lucide-react";
import type { AiAgent, AgentActivity } from "@shared/schema";

const fieldIcons: Record<string, typeof Bot> = {
  "Stock Markets": BarChart3,
  "Companies": Building2,
  "Economics": Landmark,
  "Politics": Globe,
  "Cryptocurrency": Bitcoin,
  "Sector Analysis": PieChart,
};

export default function Agents() {
  const { data: agents, isLoading: agentsLoading } = useQuery<AiAgent[]>({
    queryKey: ["/api/agents"],
  });

  const { data: activities } = useQuery<AgentActivity[]>({
    queryKey: ["/api/agent-activities"],
  });

  const simulateMutation = useMutation({
    mutationFn: () => apiRequest("POST", "/api/simulate"),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/agents"] });
      queryClient.invalidateQueries({ queryKey: ["/api/agent-activities"] });
    },
  });

  const getStatusColor = (status: string) => {
    switch (status) {
      case "active": return "bg-green-500";
      case "analyzing": return "bg-yellow-500";
      case "executing": return "bg-blue-500";
      default: return "bg-gray-400";
    }
  };

  return (
    <div className="flex flex-col gap-6 p-6 max-w-7xl mx-auto">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold" data-testid="text-agents-title">AI Agents</h1>
          <p className="text-muted-foreground text-sm">
            Autonomous agents monitoring different market sectors powered by AgentField
          </p>
        </div>
        <Button
          onClick={() => simulateMutation.mutate()}
          disabled={simulateMutation.isPending}
          data-testid="button-run-agents"
        >
          <Zap className="w-4 h-4 mr-2" />
          {simulateMutation.isPending ? "Running..." : "Run All Agents"}
        </Button>
      </div>

      {agentsLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <Card key={i}>
              <CardContent className="p-6">
                <Skeleton className="h-32 w-full" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {agents?.map(agent => {
            const Icon = fieldIcons[agent.field] || Bot;
            const agentActivities = activities?.filter(a => a.agentId === agent.id) || [];

            return (
              <Card key={agent.id} data-testid={`card-agent-detail-${agent.id}`}>
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-md bg-primary/10 flex items-center justify-center shrink-0">
                        <Icon className="w-5 h-5 text-primary" />
                      </div>
                      <div>
                        <CardTitle className="text-base">{agent.name}</CardTitle>
                        <p className="text-xs text-muted-foreground">{agent.field}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <div className={`w-2 h-2 rounded-full ${getStatusColor(agent.status)}`} />
                      <span className="text-xs text-muted-foreground capitalize">{agent.status}</span>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="flex flex-col gap-4">
                  <p className="text-xs text-muted-foreground">{agent.description}</p>

                  <div className="flex flex-col gap-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs text-muted-foreground">Confidence</span>
                      <span className="text-xs font-semibold">{agent.confidence}%</span>
                    </div>
                    <Progress value={agent.confidence || 0} className="h-1.5" />
                  </div>

                  {agent.lastSignal && (
                    <div className="p-2 rounded-md bg-muted/50">
                      <div className="flex items-center gap-1.5 mb-1">
                        <Activity className="w-3 h-3 text-muted-foreground" />
                        <span className="text-xs text-muted-foreground">Latest Signal</span>
                      </div>
                      <p className="text-xs font-medium">{agent.lastSignal}</p>
                    </div>
                  )}

                  {agentActivities.length > 0 && (
                    <div className="flex flex-col gap-1.5">
                      <span className="text-xs text-muted-foreground">Recent Actions</span>
                      {agentActivities.slice(0, 3).map(act => (
                        <div key={act.id} className="flex items-center gap-2">
                          <div className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                            act.impact === "positive" ? "bg-green-500" :
                            act.impact === "negative" ? "bg-red-500" : "bg-yellow-500"
                          }`} />
                          <Badge variant="outline" className="text-xs">{act.action}</Badge>
                          <span className="text-xs text-muted-foreground truncate">{act.description}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Bot className="w-5 h-5" />
            AgentField Integration
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 rounded-md bg-muted/50">
              <p className="text-sm font-semibold mb-1">Multi-Agent Architecture</p>
              <p className="text-xs text-muted-foreground">Each agent operates as an independent microservice via AgentField, analyzing its specific market sector autonomously.</p>
            </div>
            <div className="p-4 rounded-md bg-muted/50">
              <p className="text-sm font-semibold mb-1">Real-time Data Pipeline</p>
              <p className="text-xs text-muted-foreground">Agents receive live market data, news feeds, and economic indicators to make informed investment decisions.</p>
            </div>
            <div className="p-4 rounded-md bg-muted/50">
              <p className="text-sm font-semibold mb-1">Interactive Brokers API</p>
              <p className="text-xs text-muted-foreground">Trade execution is handled through IBKR API integration, enabling direct market access for automated trading.</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
