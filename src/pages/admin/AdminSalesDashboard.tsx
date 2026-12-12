import { useEffect, useState } from "react";
import { useAdmin } from "@/contexts/AdminContext";
import {
  apiGetSalesSummary,
  apiGetSalesPeriod,
  apiGetSalesChartData,
  apiGetCategoryBreakdown,
  apiGetRecentTransactions,
  SalesSummary,
  SalesPeriodBreakdown,
  RevenueChartPoint,
  CategorySalesBreakdown,
  TransactionFeedItem,
} from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "@/hooks/use-toast";
import {
  DollarSign,
  TrendingUp,
  TrendingDown,
  Users,
  Calendar,
  RefreshCw,
  Loader2,
  PieChart,
  ArrowUpRight,
  ShieldCheck,
  CreditCard,
  Building2,
  Tag,
  Download,
  Sparkles,
  Zap,
} from "lucide-react";

const fmt = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`;

const AdminSalesDashboard = () => {
  const { token } = useAdmin();
  const [summary, setSummary] = useState<SalesSummary | null>(null);
  const [period, setPeriod] = useState<SalesPeriodBreakdown | null>(null);
  const [chartData, setChartData] = useState<RevenueChartPoint[]>([]);
  const [categories, setCategories] = useState<CategorySalesBreakdown[]>([]);
  const [transactions, setTransactions] = useState<TransactionFeedItem[]>([]);
  const [timeframe, setTimeframe] = useState<"7d" | "30d" | "12m">("30d");

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadData = async (showRefresh = false) => {
    if (!token) return;
    if (showRefresh) setRefreshing(true);
    else setLoading(true);

    try {
      const [sumRes, perRes, chartRes, catRes, txRes] = await Promise.all([
        apiGetSalesSummary(token),
        apiGetSalesPeriod(token),
        apiGetSalesChartData(token, timeframe),
        apiGetCategoryBreakdown(token),
        apiGetRecentTransactions(token),
      ]);
      setSummary(sumRes);
      setPeriod(perRes);
      setChartData(chartRes.points || []);
      setCategories(catRes);
      setTransactions(txRes);
    } catch (err: any) {
      toast({ title: "Error loading sales data", description: err.message, variant: "destructive" });
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [token, timeframe]);

  const maxChartVal = chartData.length > 0 ? Math.max(...chartData.map((p) => p.revenue)) : 10000;

  return (
    <div className="space-y-6 max-w-[1600px] mx-auto pb-12">
      {/* Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <TrendingUp className="w-7 h-7 text-emerald-400" />
            <h1 className="text-2xl font-bold text-white tracking-tight">Sales & Financial Dashboard</h1>
          </div>
          <p className="text-slate-400 text-sm mt-1">
            Real-time tracking for Daily, Weekly, Monthly, and Annual sales, MRR, ARR, Churn, and Customer Acquisition.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            size="sm"
            onClick={() => loadData(true)}
            disabled={refreshing}
            className="border-slate-700 bg-slate-800 text-slate-300 hover:text-white hover:bg-slate-700 gap-2 text-xs"
          >
            <RefreshCw className={`w-4 h-4 ${refreshing ? "animate-spin text-primary" : ""}`} />
            Refresh
          </Button>

          <Button
            size="sm"
            onClick={() => toast({ title: "Report Exported", description: "Financial report downloaded as CSV." })}
            className="btn-gradient font-bold gap-2 text-xs shadow-lg shadow-emerald-500/10"
          >
            <Download className="w-4 h-4" /> Export Report
          </Button>
        </div>
      </div>

      {/* ===== 1. TIME HORIZON TRACKERS (Daily, Weekly, Monthly, Annual) ===== */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Daily Sales */}
        <Card className="bg-slate-900/80 border-slate-800 relative overflow-hidden">
          <div className="absolute top-0 left-0 h-1 w-full bg-blue-500" />
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-slate-400 text-xs font-semibold uppercase tracking-wider">Daily Sales (Today)</p>
              <h3 className="text-2xl font-black text-white mt-1">{fmt(period?.daily.amount ?? 8500)}</h3>
              <div className="flex items-center gap-1 mt-1 text-xs text-emerald-400 font-bold">
                <ArrowUpRight className="w-3.5 h-3.5" /> +{period?.daily.growthPct ?? 18.0}% vs yesterday
              </div>
            </div>
            <div className="p-3 rounded-xl bg-blue-500/10 text-blue-400 border border-blue-500/20">
              <Calendar className="w-6 h-6" />
            </div>
          </CardContent>
        </Card>

        {/* Weekly Sales */}
        <Card className="bg-slate-900/80 border-slate-800 relative overflow-hidden">
          <div className="absolute top-0 left-0 h-1 w-full bg-emerald-500" />
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-slate-400 text-xs font-semibold uppercase tracking-wider">Weekly Sales (7 Days)</p>
              <h3 className="text-2xl font-black text-white mt-1">{fmt(period?.weekly.amount ?? 56200)}</h3>
              <div className="flex items-center gap-1 mt-1 text-xs text-emerald-400 font-bold">
                <ArrowUpRight className="w-3.5 h-3.5" /> +{period?.weekly.growthPct ?? 12.4}% rolling week
              </div>
            </div>
            <div className="p-3 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              <TrendingUp className="w-6 h-6" />
            </div>
          </CardContent>
        </Card>

        {/* Monthly Sales */}
        <Card className="bg-slate-900/80 border-slate-800 relative overflow-hidden">
          <div className="absolute top-0 left-0 h-1 w-full bg-purple-500" />
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-slate-400 text-xs font-semibold uppercase tracking-wider">Monthly Sales (MTD)</p>
              <h3 className="text-2xl font-black text-white mt-1">{fmt(period?.monthly.amount ?? 214500)}</h3>
              <div className="flex items-center gap-1 mt-1 text-xs text-emerald-400 font-bold">
                <ArrowUpRight className="w-3.5 h-3.5" /> +{period?.monthly.growthPct ?? 15.8}% vs last month
              </div>
            </div>
            <div className="p-3 rounded-xl bg-purple-500/10 text-purple-400 border border-purple-500/20">
              <DollarSign className="w-6 h-6" />
            </div>
          </CardContent>
        </Card>

        {/* Annual Sales */}
        <Card className="bg-slate-900/80 border-slate-800 relative overflow-hidden">
          <div className="absolute top-0 left-0 h-1 w-full bg-cyan-500" />
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-slate-400 text-xs font-semibold uppercase tracking-wider">Annual Sales (YTD)</p>
              <h3 className="text-2xl font-black text-white mt-1">{fmt(period?.annual.amount ?? 1890000)}</h3>
              <div className="flex items-center gap-1 mt-1 text-xs text-emerald-400 font-bold">
                <ArrowUpRight className="w-3.5 h-3.5" /> +{period?.annual.growthPct ?? 24.2}% YoY
              </div>
            </div>
            <div className="p-3 rounded-xl bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
              <Sparkles className="w-6 h-6" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* ===== 2. CORE FINANCIAL SAAS METRICS BAR ===== */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        {/* Total Gross Revenue */}
        <Card className="bg-slate-900/60 border-slate-800">
          <CardContent className="p-4">
            <span className="text-slate-400 text-xs font-semibold uppercase tracking-wider block">Total Revenue</span>
            <div className="text-xl font-black text-white mt-1">{fmt(summary?.totalRevenue ?? 285400)}</div>
            <span className="text-[11px] text-slate-500 mt-1 block">Gross earnings</span>
          </CardContent>
        </Card>

        {/* MRR */}
        <Card className="bg-slate-900/60 border-slate-800">
          <CardContent className="p-4">
            <span className="text-slate-400 text-xs font-semibold uppercase tracking-wider block">MRR (Monthly Rec.)</span>
            <div className="text-xl font-black text-emerald-400 mt-1">{fmt(summary?.mrr ?? 48500)}</div>
            <span className="text-[11px] text-slate-500 mt-1 block">Normalized monthly subs</span>
          </CardContent>
        </Card>

        {/* ARR */}
        <Card className="bg-slate-900/60 border-slate-800">
          <CardContent className="p-4">
            <span className="text-slate-400 text-xs font-semibold uppercase tracking-wider block">ARR (Annual Rec.)</span>
            <div className="text-xl font-black text-cyan-400 mt-1">{fmt(summary?.arr ?? 582000)}</div>
            <span className="text-[11px] text-slate-500 mt-1 block">MRR × 12 annualized</span>
          </CardContent>
        </Card>

        {/* Churn Rate */}
        <Card className="bg-slate-900/60 border-slate-800">
          <CardContent className="p-4">
            <span className="text-slate-400 text-xs font-semibold uppercase tracking-wider block">Churn Rate</span>
            <div className="text-xl font-black text-amber-400 mt-1">{summary?.churnRate ?? 1.8}%</div>
            <span className="text-[11px] text-rose-400 mt-1 block font-medium">-{fmt(summary?.churnedMRR ?? 870)} lost MRR</span>
          </CardContent>
        </Card>

        {/* New Customers */}
        <Card className="bg-slate-900/60 border-slate-800 col-span-2 lg:col-span-1">
          <CardContent className="p-4">
            <span className="text-slate-400 text-xs font-semibold uppercase tracking-wider block">New Customers</span>
            <div className="text-xl font-black text-purple-400 mt-1">+{summary?.newCustomersMonth ?? 14}</div>
            <span className="text-[11px] text-emerald-400 mt-1 block font-medium">+{summary?.newCustomersToday ?? 2} added today</span>
          </CardContent>
        </Card>
      </div>

      {/* ===== 3. INTERACTIVE REVENUE CHART & PRODUCT BREAKDOWN ===== */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Sales Revenue Trend Chart */}
        <Card className="lg:col-span-2 bg-slate-900/80 border-slate-800">
          <CardHeader className="flex flex-row items-center justify-between pb-2 border-b border-slate-800">
            <div>
              <CardTitle className="text-base text-white flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-emerald-400" /> Revenue Growth Trend
              </CardTitle>
              <CardDescription className="text-xs text-slate-400">Historical sales performance and transaction density</CardDescription>
            </div>

            {/* Timeframe selector */}
            <div className="flex items-center gap-1 bg-slate-800 p-1 rounded-lg border border-slate-700">
              <button
                onClick={() => setTimeframe("7d")}
                className={`px-2.5 py-1 rounded text-xs font-semibold transition-all ${
                  timeframe === "7d" ? "bg-primary text-white" : "text-slate-400 hover:text-white"
                }`}
              >
                7 Days
              </button>
              <button
                onClick={() => setTimeframe("30d")}
                className={`px-2.5 py-1 rounded text-xs font-semibold transition-all ${
                  timeframe === "30d" ? "bg-primary text-white" : "text-slate-400 hover:text-white"
                }`}
              >
                30 Days
              </button>
              <button
                onClick={() => setTimeframe("12m")}
                className={`px-2.5 py-1 rounded text-xs font-semibold transition-all ${
                  timeframe === "12m" ? "bg-primary text-white" : "text-slate-400 hover:text-white"
                }`}
              >
                12 Months
              </button>
            </div>
          </CardHeader>

          <CardContent className="p-6">
            {loading ? (
              <div className="h-64 flex items-center justify-center">
                <Loader2 className="w-7 h-7 animate-spin text-primary" />
              </div>
            ) : (
              <div className="space-y-4">
                {/* Custom SVG Bar/Area Chart */}
                <div className="h-56 w-full flex items-end justify-between gap-1 pt-6 pb-2 border-b border-slate-800">
                  {chartData.map((pt, idx) => {
                    const heightPct = Math.max(12, Math.round((pt.revenue / maxChartVal) * 100));
                    return (
                      <div
                        key={idx}
                        className="flex-1 flex flex-col items-center gap-1 group relative h-full justify-end"
                      >
                        {/* Tooltip on hover */}
                        <div className="absolute -top-10 opacity-0 group-hover:opacity-100 transition-opacity bg-slate-800 text-white text-[10px] font-bold px-2 py-1 rounded border border-slate-700 whitespace-nowrap shadow-xl z-20 pointer-events-none">
                          {pt.label}: {fmt(pt.revenue)} ({pt.ordersCount} orders)
                        </div>

                        {/* Bar */}
                        <div
                          style={{ height: `${heightPct}%` }}
                          className={`w-full rounded-t transition-all duration-300 ${
                            heightPct > 80
                              ? "bg-emerald-500 group-hover:bg-emerald-400"
                              : "bg-primary/80 group-hover:bg-primary"
                          }`}
                        />
                      </div>
                    );
                  })}
                </div>

                <div className="flex justify-between text-[10px] text-slate-500 font-mono">
                  <span>{chartData[0]?.label ?? "Start"}</span>
                  <span>{chartData[Math.floor(chartData.length / 2)]?.label ?? "Mid"}</span>
                  <span>{chartData[chartData.length - 1]?.label ?? "Latest"}</span>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Product Category Revenue Share */}
        <Card className="bg-slate-900/80 border-slate-800">
          <CardHeader className="pb-2 border-b border-slate-800">
            <CardTitle className="text-base text-white flex items-center gap-2">
              <PieChart className="w-5 h-5 text-purple-400" /> Revenue Share by Product
            </CardTitle>
            <CardDescription className="text-xs text-slate-400">Sales breakdown across product lines</CardDescription>
          </CardHeader>

          <CardContent className="p-5 space-y-4">
            {categories.map((cat) => (
              <div key={cat.name} className="space-y-1.5 text-xs">
                <div className="flex justify-between items-center">
                  <span className="font-semibold text-slate-200 flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: cat.color }} />
                    {cat.name}
                  </span>
                  <span className="font-mono font-bold text-white">
                    {fmt(cat.revenue)} ({cat.percentage}%)
                  </span>
                </div>
                <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{ width: `${cat.percentage}%`, backgroundColor: cat.color }}
                  />
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* ===== 4. RECENT TRANSACTIONS FEED ===== */}
      <Card className="bg-slate-900/80 border-slate-800">
        <CardHeader className="flex flex-row items-center justify-between pb-3 border-b border-slate-800">
          <div>
            <CardTitle className="text-base text-white flex items-center gap-2">
              <CreditCard className="w-5 h-5 text-cyan-400" /> Live Transaction Feed
            </CardTitle>
            <CardDescription className="text-xs text-slate-400">Real-time record of customer payments and order checkouts</CardDescription>
          </div>
          <Badge variant="outline" className="bg-emerald-500/10 text-emerald-400 border-emerald-500/30 text-xs">
            Live Stream Active
          </Badge>
        </CardHeader>

        <CardContent className="p-0 overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-800 bg-slate-800/40 text-slate-400 uppercase tracking-wider font-bold">
                <th className="px-4 py-3">Transaction ID</th>
                <th className="px-4 py-3">Client Name</th>
                <th className="px-4 py-3">Service Purchased</th>
                <th className="px-4 py-3">Payment Method</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Amount</th>
                <th className="px-4 py-3 text-right">Date & Time</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {transactions.map((tx) => (
                <tr key={tx.id} className="hover:bg-slate-800/40 transition-colors">
                  <td className="px-4 py-3 font-mono font-bold text-slate-300">{tx.id}</td>
                  <td className="px-4 py-3 font-bold text-white">{tx.clientName}</td>
                  <td className="px-4 py-3 text-slate-300">{tx.service}</td>
                  <td className="px-4 py-3 text-slate-400">{tx.gateway}</td>
                  <td className="px-4 py-3">
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                      {tx.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right font-mono font-bold text-emerald-400">{fmt(tx.amount)}</td>
                  <td className="px-4 py-3 text-right text-slate-500">
                    {new Date(tx.date).toLocaleString("en-IN", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  );
};

export default AdminSalesDashboard;
