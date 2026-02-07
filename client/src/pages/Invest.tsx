import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { DollarSign, Shield, TrendingUp, AlertTriangle, Wallet } from "lucide-react";
import type { Portfolio, Investment } from "@shared/schema";

const USER_ID = "demo-user";

export default function Invest() {
  const [amount, setAmount] = useState("");
  const [riskLevel, setRiskLevel] = useState([5]);
  const { toast } = useToast();

  const { data: portfolio, isLoading: portfolioLoading } = useQuery<Portfolio>({
    queryKey: ["/api/portfolio", USER_ID],
  });

  const { data: investments, isLoading: investmentsLoading } = useQuery<Investment[]>({
    queryKey: ["/api/investments", USER_ID],
  });

  const investMutation = useMutation({
    mutationFn: (data: { userId: string; amount: string; riskLevel: number }) =>
      apiRequest("POST", "/api/investments", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/portfolio", USER_ID] });
      queryClient.invalidateQueries({ queryKey: ["/api/investments", USER_ID] });
      queryClient.invalidateQueries({ queryKey: ["/api/transactions", USER_ID] });
      setAmount("");
      toast({
        title: "Investment submitted",
        description: `$${parseFloat(amount).toLocaleString()} invested at risk level ${riskLevel[0]}/10. AI agents will manage your allocation.`,
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Investment failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleInvest = () => {
    const parsedAmount = parseFloat(amount);
    if (isNaN(parsedAmount) || parsedAmount <= 0) {
      toast({ title: "Invalid amount", description: "Please enter a valid investment amount.", variant: "destructive" });
      return;
    }
    investMutation.mutate({
      userId: USER_ID,
      amount: parsedAmount.toFixed(2),
      riskLevel: riskLevel[0],
    });
  };

  const getRiskLabel = (level: number) => {
    if (level <= 3) return { label: "Conservative", color: "text-green-500", desc: "Lower risk, steady returns. Focus on bonds and blue-chip stocks." };
    if (level <= 6) return { label: "Balanced", color: "text-yellow-500", desc: "Moderate risk with diversified allocation across markets." };
    if (level <= 8) return { label: "Aggressive", color: "text-orange-500", desc: "Higher risk, targeting growth stocks and emerging markets." };
    return { label: "Maximum", color: "text-red-500", desc: "Maximum risk tolerance. Includes crypto and leveraged positions." };
  };

  const risk = getRiskLabel(riskLevel[0]);
  const presets = [100, 500, 1000, 5000, 10000];

  return (
    <div className="flex flex-col gap-6 p-6 max-w-4xl mx-auto">
      <div>
        <h1 className="text-2xl font-bold" data-testid="text-invest-title">Invest</h1>
        <p className="text-muted-foreground text-sm">Set your investment amount and risk preference. Our AI agents handle the rest.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        <div className="lg:col-span-3 flex flex-col gap-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <DollarSign className="w-5 h-5" />
                Investment Amount
              </CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              <div className="flex flex-col gap-2">
                <Label htmlFor="amount">Amount (USD)</Label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">$</span>
                  <Input
                    id="amount"
                    type="number"
                    min="1"
                    step="0.01"
                    placeholder="0.00"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    className="pl-7 text-lg"
                    data-testid="input-amount"
                  />
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                {presets.map((preset) => (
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
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Shield className="w-5 h-5" />
                Risk / Reward Ratio
              </CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-6">
              <div className="flex flex-col gap-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm text-muted-foreground">Conservative</span>
                  <Badge variant={riskLevel[0] <= 3 ? "default" : riskLevel[0] <= 6 ? "secondary" : "destructive"}>
                    {riskLevel[0]}/10
                  </Badge>
                  <span className="text-sm text-muted-foreground">Aggressive</span>
                </div>
                <Slider
                  value={riskLevel}
                  onValueChange={setRiskLevel}
                  min={1}
                  max={10}
                  step={1}
                  data-testid="slider-risk"
                />
              </div>
              <div className="flex items-start gap-3 p-3 rounded-md bg-muted/50">
                {riskLevel[0] <= 6 ? (
                  <TrendingUp className={`w-5 h-5 shrink-0 ${risk.color}`} />
                ) : (
                  <AlertTriangle className={`w-5 h-5 shrink-0 ${risk.color}`} />
                )}
                <div>
                  <p className={`text-sm font-semibold ${risk.color}`}>{risk.label}</p>
                  <p className="text-xs text-muted-foreground">{risk.desc}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Button
            size="lg"
            onClick={handleInvest}
            disabled={!amount || investMutation.isPending}
            data-testid="button-invest-submit"
            className="w-full"
          >
            <Wallet className="w-4 h-4 mr-2" />
            {investMutation.isPending ? "Processing..." : `Invest ${amount ? `$${parseFloat(amount).toLocaleString()}` : ""}`}
          </Button>
        </div>

        <div className="lg:col-span-2 flex flex-col gap-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Current Portfolio</CardTitle>
            </CardHeader>
            <CardContent>
              {portfolioLoading ? (
                <Skeleton className="h-20 w-full" />
              ) : (
                <div className="flex flex-col gap-3">
                  <div className="flex justify-between gap-2">
                    <span className="text-sm text-muted-foreground">Total Invested</span>
                    <span className="text-sm font-semibold" data-testid="text-invest-total">${parseFloat(portfolio?.totalInvested || "0").toLocaleString("en-US", { minimumFractionDigits: 2 })}</span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-sm text-muted-foreground">Current Value</span>
                    <span className="text-sm font-semibold">${parseFloat(portfolio?.currentValue || "0").toLocaleString("en-US", { minimumFractionDigits: 2 })}</span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-sm text-muted-foreground">Risk Level</span>
                    <span className="text-sm font-semibold">{portfolio?.riskLevel || 5}/10</span>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Recent Investments</CardTitle>
            </CardHeader>
            <CardContent>
              {investmentsLoading ? (
                <Skeleton className="h-20 w-full" />
              ) : !investments || investments.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-4">No investments yet</p>
              ) : (
                <div className="flex flex-col gap-2 max-h-60 overflow-y-auto">
                  {investments.slice(0, 5).map((inv) => (
                    <div key={inv.id} className="flex items-center justify-between gap-2 p-2 rounded-md bg-muted/50" data-testid={`investment-${inv.id}`}>
                      <div>
                        <p className="text-sm font-medium">${parseFloat(inv.amount).toLocaleString()}</p>
                        <p className="text-xs text-muted-foreground">Risk {inv.riskLevel}/10</p>
                      </div>
                      <Badge variant="outline" className="text-xs">{inv.status}</Badge>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
