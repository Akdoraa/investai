import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { ArrowDownLeft, ArrowUpRight, TrendingUp, Clock } from "lucide-react";
import type { Transaction } from "@shared/schema";

const USER_ID = "demo-user";

export default function History() {
  const { data: transactions, isLoading } = useQuery<Transaction[]>({
    queryKey: ["/api/transactions", USER_ID],
  });

  const getTypeIcon = (type: string) => {
    switch (type) {
      case "deposit": return <ArrowDownLeft className="w-4 h-4 text-green-500" />;
      case "withdrawal": return <ArrowUpRight className="w-4 h-4 text-red-500" />;
      case "profit": return <TrendingUp className="w-4 h-4 text-blue-500" />;
      default: return <Clock className="w-4 h-4 text-muted-foreground" />;
    }
  };

  const getTypeBadge = (type: string) => {
    switch (type) {
      case "deposit": return <Badge variant="default" className="text-xs">Deposit</Badge>;
      case "withdrawal": return <Badge variant="destructive" className="text-xs">Withdrawal</Badge>;
      case "profit": return <Badge variant="secondary" className="text-xs">Profit</Badge>;
      default: return <Badge variant="outline" className="text-xs">{type}</Badge>;
    }
  };

  const totalDeposits = transactions?.filter(t => t.type === "deposit").reduce((sum, t) => sum + parseFloat(t.amount), 0) || 0;
  const totalProfits = transactions?.filter(t => t.type === "profit").reduce((sum, t) => sum + parseFloat(t.amount), 0) || 0;

  return (
    <div className="flex flex-col gap-6 p-6 max-w-4xl mx-auto">
      <div>
        <h1 className="text-2xl font-bold" data-testid="text-history-title">Transaction History</h1>
        <p className="text-muted-foreground text-sm">All your deposits, withdrawals, and returns</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Card>
          <CardContent className="p-6">
            <p className="text-sm text-muted-foreground mb-1">Total Deposits</p>
            <p className="text-2xl font-bold text-green-500" data-testid="text-total-deposits">
              ${totalDeposits.toLocaleString("en-US", { minimumFractionDigits: 2 })}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <p className="text-sm text-muted-foreground mb-1">Total Returns</p>
            <p className="text-2xl font-bold text-blue-500" data-testid="text-total-profits">
              ${totalProfits.toLocaleString("en-US", { minimumFractionDigits: 2 })}
            </p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">All Transactions</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex flex-col gap-3">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-14 w-full" />
              ))}
            </div>
          ) : !transactions || transactions.length === 0 ? (
            <div className="text-center py-12">
              <Clock className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
              <p className="text-sm text-muted-foreground">No transactions yet. Make your first investment to get started.</p>
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              {transactions.map((txn) => (
                <div
                  key={txn.id}
                  className="flex items-center justify-between gap-3 p-3 rounded-md bg-muted/50"
                  data-testid={`transaction-${txn.id}`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-8 h-8 rounded-md bg-background flex items-center justify-center shrink-0">
                      {getTypeIcon(txn.type)}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium truncate">{txn.description}</p>
                      <p className="text-xs text-muted-foreground">
                        {txn.createdAt ? new Date(txn.createdAt).toLocaleString() : ""}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    {getTypeBadge(txn.type)}
                    <p className={`text-sm font-semibold ${txn.type === "withdrawal" ? "text-red-500" : "text-green-500"}`}>
                      {txn.type === "withdrawal" ? "-" : "+"}${parseFloat(txn.amount).toLocaleString("en-US", { minimumFractionDigits: 2 })}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
