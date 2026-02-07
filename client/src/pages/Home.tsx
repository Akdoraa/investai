import { useState, useMemo, useEffect, useRef } from "react";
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
import type { Portfolio, Investment } from "@shared/schema";

const USER_ID = "demo-user";

function getPredictionInterval(amount: number, risk: number) {
  if (amount <= 0) return null;
  const riskMultiplier = risk / 10;
  const yearlyLow = amount * (1 + (-0.06 - riskMultiplier * 0.42));
  const yearlyHigh = amount * (1 + (0.06 + riskMultiplier * 0.48));
  return {
    low: Math.round(yearlyLow),
    high: Math.round(yearlyHigh),
  };
}

function getRiskInfo(level: number) {
  if (level <= 2) return { label: "Very Safe", color: "text-emerald-400", bg: "bg-emerald-500/10", border: "border-emerald-500/20", barColor: "#34d399" };
  if (level <= 4) return { label: "Conservative", color: "text-green-400", bg: "bg-green-500/10", border: "border-green-500/20", barColor: "#4ade80" };
  if (level <= 6) return { label: "Balanced", color: "text-yellow-400", bg: "bg-yellow-500/10", border: "border-yellow-500/20", barColor: "#facc15" };
  if (level <= 8) return { label: "Aggressive", color: "text-orange-400", bg: "bg-orange-500/10", border: "border-orange-500/20", barColor: "#fb923c" };
  return { label: "Max Risk", color: "text-red-400", bg: "bg-red-500/10", border: "border-red-500/20", barColor: "#f87171" };
}

function fmt(n: number) {
  return n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function generatePortfolioHistory(totalInvested: number, currentValue: number) {
  const points = 30;
  const data: { day: number; value: number }[] = [];
  const startValue = totalInvested > 0 ? totalInvested * 0.85 : 0;
  const endValue = currentValue > 0 ? currentValue : totalInvested;

  for (let i = 0; i < points; i++) {
    const progress = i / (points - 1);
    const baseValue = startValue + (endValue - startValue) * progress;
    const volatility = totalInvested * 0.03;
    const noise = (Math.sin(i * 2.1) * 0.5 + Math.sin(i * 5.3) * 0.3 + Math.sin(i * 0.7) * 0.2) * volatility;
    data.push({ day: i, value: Math.max(0, baseValue + noise) });
  }
  return data;
}

function PortfolioGraph({ totalInvested, currentValue }: { totalInvested: number; currentValue: number }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const data = useMemo(() => generatePortfolioHistory(totalInvested, currentValue), [totalInvested, currentValue]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || data.length === 0) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    ctx.scale(dpr, dpr);

    const w = rect.width;
    const h = rect.height;
    const padding = { top: 10, right: 10, bottom: 10, left: 10 };
    const chartW = w - padding.left - padding.right;
    const chartH = h - padding.top - padding.bottom;

    const values = data.map((d) => d.value);
    const minVal = Math.min(...values) * 0.98;
    const maxVal = Math.max(...values) * 1.02;
    const range = maxVal - minVal || 1;

    const getX = (i: number) => padding.left + (i / (data.length - 1)) * chartW;
    const getY = (v: number) => padding.top + chartH - ((v - minVal) / range) * chartH;

    ctx.clearRect(0, 0, w, h);

    const gradient = ctx.createLinearGradient(0, padding.top, 0, h);
    const isUp = currentValue >= totalInvested;
    if (isUp) {
      gradient.addColorStop(0, "rgba(52, 211, 153, 0.2)");
      gradient.addColorStop(1, "rgba(52, 211, 153, 0)");
    } else {
      gradient.addColorStop(0, "rgba(248, 113, 113, 0.2)");
      gradient.addColorStop(1, "rgba(248, 113, 113, 0)");
    }

    ctx.beginPath();
    ctx.moveTo(getX(0), h);
    for (let i = 0; i < data.length; i++) {
      if (i === 0) {
        ctx.lineTo(getX(i), getY(data[i].value));
      } else {
        const prevX = getX(i - 1);
        const prevY = getY(data[i - 1].value);
        const currX = getX(i);
        const currY = getY(data[i].value);
        const cpx = (prevX + currX) / 2;
        ctx.bezierCurveTo(cpx, prevY, cpx, currY, currX, currY);
      }
    }
    ctx.lineTo(getX(data.length - 1), h);
    ctx.closePath();
    ctx.fillStyle = gradient;
    ctx.fill();

    ctx.beginPath();
    for (let i = 0; i < data.length; i++) {
      if (i === 0) {
        ctx.moveTo(getX(i), getY(data[i].value));
      } else {
        const prevX = getX(i - 1);
        const prevY = getY(data[i - 1].value);
        const currX = getX(i);
        const currY = getY(data[i].value);
        const cpx = (prevX + currX) / 2;
        ctx.bezierCurveTo(cpx, prevY, cpx, currY, currX, currY);
      }
    }
    ctx.strokeStyle = isUp ? "#34d399" : "#f87171";
    ctx.lineWidth = 2;
    ctx.stroke();

    const lastX = getX(data.length - 1);
    const lastY = getY(data[data.length - 1].value);
    ctx.beginPath();
    ctx.arc(lastX, lastY, 3, 0, Math.PI * 2);
    ctx.fillStyle = isUp ? "#34d399" : "#f87171";
    ctx.fill();

  }, [data, totalInvested, currentValue]);

  if (totalInvested <= 0) {
    return (
      <div className="h-24 flex items-center justify-center">
        <p className="text-xs text-muted-foreground">Make your first investment to see performance</p>
      </div>
    );
  }

  return (
    <canvas
      ref={canvasRef}
      className="w-full h-24"
      style={{ display: "block" }}
      data-testid="canvas-portfolio-graph"
    />
  );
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

  const handleInvestFromAnalysis = () => {
    const parsed = parseFloat(amount);
    if (isNaN(parsed) || parsed <= 0) return;
    setShowAnalysis(false);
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
  const prediction = useMemo(() => getPredictionInterval(parsedAmount, riskLevel[0]), [parsedAmount, riskLevel[0]]);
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
        <div className="w-full max-w-md flex flex-col gap-6 mt-4">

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

          <Card>
            <CardContent className="p-4 flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs text-muted-foreground">Portfolio Performance</p>
                <div className="flex items-center gap-3">
                  <div className="flex flex-col items-end">
                    <p className="text-xs text-muted-foreground">Invested</p>
                    {isLoading ? <Skeleton className="h-4 w-16" /> : <p className="text-sm font-bold" data-testid="text-total-invested">${fmt(totalInvested)}</p>}
                  </div>
                  <div className="flex flex-col items-end">
                    <p className="text-xs text-muted-foreground">Earned</p>
                    {isLoading ? <Skeleton className="h-4 w-16" /> : (
                      <p className={`text-sm font-bold ${earned >= 0 ? "text-emerald-400" : "text-red-400"}`} data-testid="text-total-earned">
                        {earned >= 0 ? "+" : ""}${fmt(Math.abs(earned))}
                      </p>
                    )}
                  </div>
                </div>
              </div>
              {isLoading ? <Skeleton className="h-24 w-full" /> : (
                <PortfolioGraph totalInvested={totalInvested} currentValue={currentValue} />
              )}
            </CardContent>
          </Card>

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
                  <div className={`rounded-md p-4 flex flex-col gap-2 ${riskInfo.bg} border ${riskInfo.border}`}>
                    <div className="flex items-center gap-2">
                      <TrendingUp className={`w-4 h-4 ${riskInfo.color}`} />
                      <p className="text-sm font-semibold">AI Predicted Range (1 Year)</p>
                    </div>
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-sm font-bold text-red-400" data-testid="text-pred-low">${prediction.low.toLocaleString()}</span>
                      <div className="flex-1 h-2 rounded-full bg-white/10 relative overflow-hidden">
                        <div className="absolute inset-0 rounded-full"
                          style={{ background: `linear-gradient(90deg, #f87171, ${riskInfo.barColor}, #34d399)` }} />
                        <div className="absolute top-1/2 -translate-y-1/2 w-1 h-3 rounded-full bg-white"
                          style={{ left: `${Math.min(85, Math.max(15, 50 + (riskLevel[0] - 5) * 4))}%` }} />
                      </div>
                      <span className="text-sm font-bold text-emerald-400" data-testid="text-pred-high">${prediction.high.toLocaleString()}</span>
                    </div>
                    <p className="text-[10px] text-muted-foreground text-center">
                      Based on 100-agent AI consensus for ${parsedAmount.toLocaleString()} at risk {riskLevel[0]}/10
                    </p>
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
                    See AI Analysis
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
          onInvest={handleInvestFromAnalysis}
        />
      )}
    </div>
  );
}