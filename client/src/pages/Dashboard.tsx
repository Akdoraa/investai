import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { TrendingUp, TrendingDown, DollarSign, Activity, BarChart3, Zap } from "lucide-react";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { Portfolio, AiAgent, AgentActivity } from "@shared/schema";

const USER_ID = "demo-user";

export default function Dashboard() {
  const { data: portfolio, isLoading: portfolioLoading } = useQuery<Portfolio>({
    queryKey: ["/api/portfolio", USER_ID],
  });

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

  const totalInvested = parseFloat(portfolio?.totalInvested || "0");
  const currentValue = parseFloat(portfolio?.currentValue || "0");
  const monthlyReturn = parseFloat(portfolio?.monthlyReturn || "0");
  const yearlyReturn = parseFloat(portfolio?.yearlyReturn || "0");
  const profit = currentValue - totalInvested;
  const profitPercent = totalInvested > 0 ? ((profit / totalInvested) * 100).toFixed(2) : "0.00";
  const activeAgents = agents?.filter(a => a.status !== "idle").length || 0;

  return (
    <div className="flex flex-col gap-6 p-6 max-w-7xl mx-auto">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold" data-testid="text-dashboard-title">Dashboard</h1>
          <p className="text-muted-foreground text-sm">Your AI-powered investment overview</p>
        </div>
        <Button
          onClick={() => simulateMutation.mutate()}
          disabled={simulateMutation.isPending}
          data-testid="button-simulate"
        >
          <Zap className="w-4 h-4 mr-2" />
          {simulateMutation.isPending ? "Simulating..." : "Run AI Agents"}
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {portfolioLoading ? (
          Array.from({ length: 4 }).map((_, i) => (
            <Card key={i}>
              <CardContent className="p-6">
                <Skeleton className="h-4 w-24 mb-2" />
                <Skeleton className="h-8 w-32" />
              </CardContent>
            </Card>
          ))
        ) : (
          <>
            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between gap-2 mb-2">
                  <p className="text-sm text-muted-foreground">Portfolio Value</p>
                  <DollarSign className="w-4 h-4 text-muted-foreground" />
                </div>
                <p className="text-2xl font-bold" data-testid="text-portfolio-value">
                  ${currentValue.toLocaleString("en-US", { minimumFractionDigits: 2 })}
                </p>
                <p className={`text-xs mt-1 ${profit >= 0 ? "text-green-500" : "text-red-500"}`}>
                  {profit >= 0 ? "+" : ""}{profitPercent}% all time
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between gap-2 mb-2">
                  <p className="text-sm text-muted-foreground">Total Invested</p>
                  <BarChart3 className="w-4 h-4 text-muted-foreground" />
                </div>
                <p className="text-2xl font-bold" data-testid="text-total-invested">
                  ${totalInvested.toLocaleString("en-US", { minimumFractionDigits: 2 })}
                </p>
                <p className="text-xs mt-1 text-muted-foreground">
                  Risk Level: {portfolio?.riskLevel || 5}/10
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between gap-2 mb-2">
                  <p className="text-sm text-muted-foreground">Monthly Return</p>
                  {monthlyReturn >= 0 ? (
                    <TrendingUp className="w-4 h-4 text-green-500" />
                  ) : (
                    <TrendingDown className="w-4 h-4 text-red-500" />
                  )}
                </div>
                <p className="text-2xl font-bold" data-testid="text-monthly-return">
                  {monthlyReturn >= 0 ? "+" : ""}{monthlyReturn}%
                </p>
                <p className="text-xs mt-1 text-muted-foreground">This month</p>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between gap-2 mb-2">
                  <p className="text-sm text-muted-foreground">Yearly Return</p>
                  {yearlyReturn >= 0 ? (
                    <TrendingUp className="w-4 h-4 text-green-500" />
                  ) : (
                    <TrendingDown className="w-4 h-4 text-red-500" />
                  )}
                </div>
                <p className="text-2xl font-bold" data-testid="text-yearly-return">
                  {yearlyReturn >= 0 ? "+" : ""}{yearlyReturn}%
                </p>
                <p className="text-xs mt-1 text-muted-foreground">This year</p>
              </CardContent>
            </Card>
          </>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
            <CardTitle className="text-base font-semibold">AI Agent Status</CardTitle>
          </CardHeader>
          <CardContent>
            {agentsLoading ? (
              <div className="flex flex-col gap-3">
                {Array.from({ length: 3 }).map((_, i) => (
                  <Skeleton key={i} className="h-12 w-full" />
                ))}
              </div>
            ) : (
              <div className="flex flex-col gap-3">
                {agents?.map(agent => (
                  <div key={agent.id} className="flex items-center justify-between gap-2 p-3 rounded-md bg-muted/50" data-testid={`card-agent-${agent.id}`}>
                    <div className="flex flex-col gap-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="font-medium text-sm">{agent.name}</p>
                        <Badge variant={agent.status === "active" ? "default" : agent.status === "analyzing" ? "secondary" : "outline"} className="text-xs">
                          {agent.status}
                        </Badge>
                      </div>
                      <p className="text-xs text-muted-foreground truncate">{agent.lastSignal || "Awaiting signal"}</p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-sm font-semibold">{agent.confidence}%</p>
                      <p className="text-xs text-muted-foreground">confidence</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
            <CardTitle className="text-base font-semibold">Recent Activity</CardTitle>
          </CardHeader>
          <CardContent>
            {!activities || activities.length === 0 ? (
              <p className="text-sm text-muted-foreground py-8 text-center">
                No activity yet. Click "Run AI Agents" to simulate agent activity.
              </p>
            ) : (
              <div className="flex flex-col gap-2 max-h-80 overflow-y-auto">
                {activities.slice(0, 10).map(activity => {
                  const agent = agents?.find(a => a.id === activity.agentId);
                  return (
                    <div key={activity.id} className="flex items-start gap-3 p-2 rounded-md" data-testid={`activity-${activity.id}`}>
                      <div className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${
                        activity.impact === "positive" ? "bg-green-500" :
                        activity.impact === "negative" ? "bg-red-500" : "bg-yellow-500"
                      }`} />
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="text-sm font-medium">{agent?.name || "Agent"}</p>
                          <Badge variant="outline" className="text-xs">{activity.action}</Badge>
                        </div>
                        <p className="text-xs text-muted-foreground">{activity.description}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
