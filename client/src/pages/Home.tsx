import { useState, useMemo } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Slider } from "@/components/ui/slider";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { ThemeToggle } from "@/components/ThemeToggle";
import { AnalysisPanel } from "@/components/AnalysisPanel";
import { ArrowUpRight, ArrowDownRight, Wallet, TrendingUp, Zap, ChevronDown, Brain } from "lucide-react";
import type { Portfolio } from "@shared/schema";

const USER_ID = "demo-user";

function getPrediction(amount: number, risk: number) {
  if (amount <= 0) return null;
  const monthlyBase = 0.005;
  const riskMultiplier = risk / 10;
  const bestMonthly = amount * (monthlyBase + riskMultiplier * 0.04);
  const worstMonthly = amount * (-0.005 - riskMultiplier * 0.035);
  const bestYearly = amount * (0.06 + riskMultiplier * 0.48);
  const worstYearly = amount * (-0.06 - riskMultiplier * 0.42);
  return {
    bestMonthly: Math.round(bestMonthly),
    worstMonthly: Math.round(worstMonthly),
    bestYearly: Math.round(bestYearly),
    worstYearly: Math.round(worstYearly),
  };
}

function getRiskInfo(level: number) {
  if (level <= 2) return { label: "Very Safe", color: "text-emerald-400", bg: "bg-emerald-500/10", border: "border-emerald-500/20" };
  if (level <= 4) return { label: "Conservative", color: "text-green-400", bg: "bg-green-500/10", border: "border-green-500/20" };
  if (level <= 6) return { label: "Balanced", color: "text-yellow-400", bg: "bg-yellow-500/10", border: "border-yellow-500/20" };
  if (level <= 8) return { label: "Aggressive", color: "text-orange-400", bg: "bg-orange-500/10", border: "border-orange-500/20" };
  return { label: "Max Risk", color: "text-red-400", bg: "bg-red-500/10", border: "border-red-500/20" };
}

function fmt(n: number) {
  return n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export default function Home() {
  const [amount, setAmount] = useState("");
  const [riskLevel, setRiskLevel] = useState([5]);
  const [showInvest, setShowInvest] = useState(false);
  const [showAnalysis, setShowAnalysis] = useState(false);
  const { toast } = useToast();

  const { data: portfolio, isLoading } = useQuery<Portfolio>({
    queryKey: ["/api/portfolio", USER_ID],
  });

  const investMutation = useMutation({
    mutationFn: (data: { userId: string; amount: string; riskLevel: number }) =>
      apiRequest("POST", "/api/investments", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/portfolio", USER_ID] });
      queryClient.invalidateQueries({ queryKey: ["/api/investments", USER_ID] });
      queryClient.invalidateQueries({ queryKey: ["/api/transactions", USER_ID] });
      setAmount("");
      setShowInvest(false);
      toast({
        title: "Investment submitted",
        description: `Your money is now being managed by AI agents.`,
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Something went wrong",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleInvest = () => {
    const parsed = parseFloat(amount);
    if (isNaN(parsed) || parsed <= 0) {
      toast({ title: "Enter an amount", description: "Please enter a valid amount to invest.", variant: "destructive" });
      return;
    }
    investMutation.mutate({
      userId: USER_ID,
      amount: parsed.toFixed(2),
      riskLevel: riskLevel[0],
    });
  };

  const handleRunAnalysis = () => {
    const parsed = parseFloat(amount);
    if (isNaN(parsed) || parsed <= 0) {
      toast({ title: "Enter an amount", description: "Enter an investment amount first to run analysis.", variant: "destructive" });
      return;
    }
    setShowAnalysis(true);
  };

  const totalInvested = parseFloat(portfolio?.totalInvested || "0");
  const currentValue = parseFloat(portfolio?.currentValue || "0");
  const earned = currentValue - totalInvested;
  const parsedAmount = parseFloat(amount) || 0;
  const prediction = useMemo(() => getPrediction(parsedAmount, riskLevel[0]), [parsedAmount, riskLevel[0]]);
  const riskInfo = getRiskInfo(riskLevel[0]);

  return (
    <div className="min-h-screen flex flex-col">
      <header className="flex items-center justify-between gap-4 px-6 py-4">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-md flex items-center justify-center" style={{ background: "linear-gradient(135deg, hsl(258 70% 60%), hsl(280 70% 50%))" }}>
            <Zap className="w-5 h-5 text-white" />
          </div>
          <span className="font-bold text-lg tracking-tight" data-testid="text-app-name">InvestAI</span>
        </div>
        <div className="flex items-center gap-2">
          <a
            href="https://github.com/agent-field/agentfield"
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs text-muted-foreground hover:text-foreground transition-colors hidden sm:block"
            data-testid="link-agentfield-header"
          >
            Powered by AgentField
          </a>
          <ThemeToggle />
        </div>
      </header>

      <main className="flex-1 flex flex-col items-center px-6 pb-12">
        <div className="w-full max-w-md flex flex-col gap-8 mt-4">

          <div className="flex flex-col items-center gap-2 text-center">
            <p className="text-sm text-muted-foreground">Your balance</p>
            {isLoading ? (
              <Skeleton className="h-12 w-48" />
            ) : (
              <h1 className="text-5xl font-bold tracking-tight" data-testid="text-current-value">
                ${fmt(currentValue)}
              </h1>
            )}
            {!isLoading && (
              <div className={`flex items-center gap-1 text-sm font-medium ${earned >= 0 ? "text-emerald-400" : "text-red-400"}`}>
                {earned >= 0 ? <ArrowUpRight className="w-4 h-4" /> : <ArrowDownRight className="w-4 h-4" />}
                <span data-testid="text-earned">{earned >= 0 ? "+" : ""}${fmt(Math.abs(earned))} earned</span>
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <Card>
              <CardContent className="p-4 flex flex-col gap-1">
                <p className="text-xs text-muted-foreground">Invested</p>
                {isLoading ? (
                  <Skeleton className="h-7 w-24" />
                ) : (
                  <p className="text-xl font-bold" data-testid="text-total-invested">${fmt(totalInvested)}</p>
                )}
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4 flex flex-col gap-1">
                <p className="text-xs text-muted-foreground">Earned</p>
                {isLoading ? (
                  <Skeleton className="h-7 w-24" />
                ) : (
                  <p className={`text-xl font-bold ${earned >= 0 ? "text-emerald-400" : "text-red-400"}`} data-testid="text-total-earned">
                    {earned >= 0 ? "+" : ""}${fmt(Math.abs(earned))}
                  </p>
                )}
              </CardContent>
            </Card>
          </div>

          {!showInvest ? (
            <Button
              size="lg"
              onClick={() => setShowInvest(true)}
              className="w-full text-base"
              style={{ background: "linear-gradient(135deg, hsl(258 70% 60%), hsl(280 70% 50%))" }}
              data-testid="button-open-invest"
            >
              <Wallet className="w-5 h-5 mr-2" />
              Invest Now
            </Button>
          ) : (
            <Card className="border-primary/20">
              <CardContent className="p-5 flex flex-col gap-5">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-semibold text-base">New Investment</h2>
                  <Button size="icon" variant="ghost" onClick={() => setShowInvest(false)} data-testid="button-close-invest">
                    <ChevronDown className="w-4 h-4" />
                  </Button>
                </div>

                <div className="flex flex-col gap-2">
                  <label className="text-sm text-muted-foreground">Amount</label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-lg font-medium">$</span>
                    <Input
                      type="number"
                      min="1"
                      step="0.01"
                      placeholder="0.00"
                      value={amount}
                      onChange={(e) => setAmount(e.target.value)}
                      className="pl-8 text-2xl font-bold h-14 border-none bg-muted/50"
                      data-testid="input-amount"
                    />
                  </div>
                  <div className="flex gap-2 flex-wrap">
                    {[100, 500, 1000, 5000].map((preset) => (
                      <Button
                        key={preset}
                        variant="outline"
                        size="sm"
                        onClick={() => setAmount(String(preset))}
                        data-testid={`button-preset-${preset}`}
                      >
                        ${preset.toLocaleString()}
                      </Button>
                    ))}
                  </div>
                </div>

                <div className="flex flex-col gap-3">
                  <div className="flex items-center justify-between gap-2">
                    <label className="text-sm text-muted-foreground">Risk / Reward</label>
                    <span className={`text-sm font-semibold ${riskInfo.color}`} data-testid="text-risk-label">
                      {riskInfo.label} ({riskLevel[0]}/10)
                    </span>
                  </div>
                  <Slider
                    value={riskLevel}
                    onValueChange={setRiskLevel}
                    min={0}
                    max={10}
                    step={1}
                    data-testid="slider-risk"
                  />
                  <div className="flex justify-between gap-2 text-xs text-muted-foreground">
                    <span>Safe</span>
                    <span>Max Risk</span>
                  </div>
                </div>

                {prediction && (
                  <div className={`rounded-md p-4 flex flex-col gap-3 ${riskInfo.bg} border ${riskInfo.border}`}>
                    <div className="flex items-center gap-2">
                      <TrendingUp className={`w-4 h-4 ${riskInfo.color}`} />
                      <p className="text-sm font-semibold">AI Prediction</p>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div className="flex flex-col gap-0.5">
                        <p className="text-xs text-muted-foreground">Monthly Best</p>
                        <p className="text-sm font-bold text-emerald-400" data-testid="text-pred-best-monthly">+${prediction.bestMonthly.toLocaleString()}</p>
                      </div>
                      <div className="flex flex-col gap-0.5">
                        <p className="text-xs text-muted-foreground">Monthly Worst</p>
                        <p className="text-sm font-bold text-red-400" data-testid="text-pred-worst-monthly">-${Math.abs(prediction.worstMonthly).toLocaleString()}</p>
                      </div>
                      <div className="flex flex-col gap-0.5">
                        <p className="text-xs text-muted-foreground">Yearly Best</p>
                        <p className="text-sm font-bold text-emerald-400" data-testid="text-pred-best-yearly">+${prediction.bestYearly.toLocaleString()}</p>
                      </div>
                      <div className="flex flex-col gap-0.5">
                        <p className="text-xs text-muted-foreground">Yearly Worst</p>
                        <p className="text-sm font-bold text-red-400" data-testid="text-pred-worst-yearly">-${Math.abs(prediction.worstYearly).toLocaleString()}</p>
                      </div>
                    </div>
                  </div>
                )}

                <div className="flex flex-col gap-2">
                  <Button
                    size="lg"
                    variant="outline"
                    onClick={handleRunAnalysis}
                    disabled={!amount}
                    className="w-full text-sm border-purple-500/30"
                    data-testid="button-run-analysis"
                  >
                    <Brain className="w-4 h-4 mr-2 text-purple-400" />
                    Run AI Analysis Before Investing
                  </Button>

                  <Button
                    size="lg"
                    onClick={handleInvest}
                    disabled={!amount || investMutation.isPending}
                    className="w-full text-base"
                    style={{ background: "linear-gradient(135deg, hsl(258 70% 60%), hsl(280 70% 50%))" }}
                    data-testid="button-invest-submit"
                  >
                    {investMutation.isPending ? "Processing..." : `Invest $${parsedAmount > 0 ? parsedAmount.toLocaleString() : "0"}`}
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

        </div>
      </main>

      {showAnalysis && (
        <AnalysisPanel
          amount={parsedAmount}
          riskLevel={riskLevel[0]}
          onClose={() => setShowAnalysis(false)}
        />
      )}
    </div>
  );
}
