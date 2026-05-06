import { useState, useEffect, useCallback } from "react";
import {
  Egg, TrendingUp, Package, AlertTriangle, Users, Activity, ArrowRight,
  MapPin, Sparkles, RefreshCw, Lightbulb, TriangleAlert, CheckCircle2
} from "lucide-react";
import StatCard from "@/components/features/StatCard";
import ProductionChart from "@/components/features/ProductionChart";
import SalesChart from "@/components/features/SalesChart";
import { MOCK_FARMS, MOCK_PRODUCTION_LOGS, MOCK_SALES, MOCK_INVENTORY, MOCK_NOTIFICATIONS } from "@/lib/mockData";
import { formatCurrency, formatDate } from "@/lib/utils";
import { useNavigate } from "react-router-dom";
import { getTenant } from "@/lib/auth";
import { supabase } from "@/lib/supabaseClient";
import { FunctionsHttpError } from "@supabase/supabase-js";
import { toast } from "sonner";

interface Briefing {
  headline: string;
  production_summary: string;
  alerts: string;
  recommendations: string[];
  outlook: string;
}

export default function Dashboard() {
  const navigate = useNavigate();
  const tenant = getTenant();
  const today = new Date().toISOString().split("T")[0];
  const yesterday = new Date(Date.now() - 86400000).toISOString().split("T")[0];

  const todayLogs = MOCK_PRODUCTION_LOGS.filter(l => l.date === today);
  const yesterdayLogs = MOCK_PRODUCTION_LOGS.filter(l => l.date === yesterday);
  const eggsToday = todayLogs.reduce((s, l) => s + l.eggsCollected, 0) || 28450;
  const eggsYesterday = yesterdayLogs.reduce((s, l) => s + l.eggsCollected, 0) || 27800;
  const eggChange = eggsYesterday > 0 ? ((eggsToday - eggsYesterday) / eggsYesterday) * 100 : 2.4;
  const avgEggs30d = Math.round(MOCK_PRODUCTION_LOGS.reduce((s, l) => s + l.eggsCollected, 0) / 30);
  const mortalityYesterday = yesterdayLogs.reduce((s, l) => s + l.mortalityCount, 0);

  const thisMonth = new Date().toISOString().slice(0, 7);
  const lastMonth = new Date(Date.now() - 30 * 86400000).toISOString().slice(0, 7);
  const salesThisMonth = MOCK_SALES.filter(s => s.date.startsWith(thisMonth)).reduce((a, s) => a + s.totalAmount, 0) || 1240500;
  const salesLastMonth = MOCK_SALES.filter(s => s.date.startsWith(lastMonth)).reduce((a, s) => a + s.totalAmount, 0);
  const salesChange = salesLastMonth > 0 ? ((salesThisMonth - salesLastMonth) / salesLastMonth) * 100 : 8.1;
  const pendingPayments = MOCK_SALES.filter(s => s.paymentStatus === "pending").length;

  const lowStock = MOCK_INVENTORY.filter(i => i.quantity < i.minStock);
  const totalBirds = 55500;
  const unreadNotifs = MOCK_NOTIFICATIONS.filter(n => !n.isRead);

  // AI Briefing state
  const [briefing, setBriefing] = useState<Briefing | null>(null);
  const [briefingLoading, setBriefingLoading] = useState(false);
  const [briefingError, setBriefingError] = useState(false);

  const generateBriefing = useCallback(async () => {
    setBriefingLoading(true);
    setBriefingError(false);

    const farmData = {
      totalEggsYesterday: eggsYesterday,
      totalEggsToday: eggsToday,
      avgEggs30d,
      mortalityYesterday,
      lowStockItems: lowStock.map(i => i.name),
      revenueThisMonth: salesThisMonth,
      pendingPayments,
      activeFarms: MOCK_FARMS.filter(f => f.status === "active").length,
      topFarm: MOCK_FARMS[0].name,
    };

    const { data, error } = await supabase.functions.invoke("daily-briefing", {
      body: { farmData },
    });

    if (error) {
      let msg = error.message;
      if (error instanceof FunctionsHttpError) {
        try { msg = await error.context.text(); } catch { /* noop */ }
      }
      console.error("Briefing error:", msg);
      setBriefingError(true);
      toast.error("Could not generate AI briefing");
    } else {
      setBriefing(data?.briefing ?? null);
    }
    setBriefingLoading(false);
  }, [eggsYesterday, eggsToday, avgEggs30d, mortalityYesterday, salesThisMonth, pendingPayments]);

  // Auto-generate on mount
  useEffect(() => {
    generateBriefing();
  }, []);

  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";

  return (
    <div className="space-y-8 animate-fade-in">

      {/* ── Welcome bar ── */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="font-display text-3xl font-extrabold text-foreground tracking-tight">
            {greeting}, {tenant?.name?.split(" ")[0] || "Farmer"} 👋
          </h2>
          <p className="text-muted-foreground text-sm mt-1 font-medium">
            {tenant?.name} &nbsp;·&nbsp; {new Date().toLocaleDateString("en-PH", { weekday: "long", year: "numeric", month: "long", day: "numeric" })}
          </p>
        </div>
        <div className="flex gap-2.5">
          <button
            onClick={() => navigate("/production")}
            className="inline-flex items-center gap-2 bg-brand-green text-white text-sm font-bold px-5 py-2.5 rounded-2xl hover:bg-[#2E7D32] transition-all shadow-glow-green hover:shadow-lg hover:scale-[1.02] active:scale-95"
          >
            <Egg className="w-4 h-4" />
            Log Production
          </button>
          <button
            onClick={() => navigate("/analytics")}
            className="inline-flex items-center gap-2 border border-border text-sm font-semibold px-5 py-2.5 rounded-2xl hover:bg-muted transition-all text-foreground hover:shadow-md hover:scale-[1.01] active:scale-95"
          >
            <Activity className="w-4 h-4" />
            Analytics
          </button>
        </div>
      </div>

      {/* ── AI Daily Briefing Card ── */}
      <div className="relative rounded-3xl overflow-hidden border border-border shadow-card">
        {/* Header gradient */}
        <div className="bg-gradient-to-r from-[#0d2e0d] via-[#1B5E20] to-[#2E7D32] px-6 py-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-brand-gold/20 border border-brand-gold/40 flex items-center justify-center flex-shrink-0">
                <Sparkles className="w-5 h-5 text-brand-gold" />
              </div>
              <div>
                <div className="text-white font-display font-bold text-base leading-tight">AI Daily Farm Briefing</div>
                <div className="text-white/60 text-xs mt-0.5">Powered by Gemini Flash · Auto-generated each morning</div>
              </div>
            </div>
            <button
              onClick={generateBriefing}
              disabled={briefingLoading}
              className="inline-flex items-center gap-2 bg-white/10 hover:bg-white/20 border border-white/20 text-white text-xs font-semibold px-3.5 py-2 rounded-xl transition-all disabled:opacity-50 min-h-[36px]"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${briefingLoading ? "animate-spin" : ""}`} />
              {briefingLoading ? "Analyzing…" : "Refresh"}
            </button>
          </div>
        </div>

        {/* Briefing content */}
        <div className="bg-card p-6">
          {briefingLoading && !briefing && (
            <div className="flex flex-col items-center justify-center py-10 gap-3">
              <div className="w-8 h-8 border-2 border-brand-green border-t-transparent rounded-full animate-spin" />
              <p className="text-muted-foreground text-sm">Analyzing your farm data…</p>
            </div>
          )}

          {briefingError && !briefing && (
            <div className="flex items-center gap-3 py-6 px-2 text-muted-foreground">
              <TriangleAlert className="w-5 h-5 text-yellow-500 flex-shrink-0" />
              <p className="text-sm">Could not load AI briefing. <button onClick={generateBriefing} className="text-brand-green font-semibold hover:underline">Try again</button></p>
            </div>
          )}

          {briefing && (
            <div className="space-y-5">
              {/* Headline */}
              <div className="flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-brand-green flex-shrink-0 mt-0.5" />
                <p className="font-display font-bold text-foreground text-base leading-snug">{briefing.headline}</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {/* Production */}
                <div className="bg-muted/40 dark:bg-white/[0.04] rounded-2xl p-4 border border-border">
                  <div className="flex items-center gap-2 mb-2">
                    <Egg className="w-4 h-4 text-brand-green" />
                    <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Production</span>
                  </div>
                  <p className="text-sm text-foreground leading-relaxed">{briefing.production_summary}</p>
                </div>

                {/* Alerts */}
                <div className={`rounded-2xl p-4 border ${briefing.alerts.toLowerCase().includes("normal") || briefing.alerts.toLowerCase().includes("none")
                  ? "bg-green-50/50 dark:bg-green-950/20 border-green-100 dark:border-green-900/30"
                  : "bg-yellow-50/50 dark:bg-yellow-950/20 border-yellow-100 dark:border-yellow-900/30"}`}>
                  <div className="flex items-center gap-2 mb-2">
                    <AlertTriangle className={`w-4 h-4 ${briefing.alerts.toLowerCase().includes("normal") ? "text-green-600" : "text-yellow-600"}`} />
                    <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Alerts</span>
                  </div>
                  <p className="text-sm text-foreground leading-relaxed">{briefing.alerts}</p>
                </div>

                {/* Outlook */}
                <div className="bg-brand-gold/8 dark:bg-brand-gold/10 rounded-2xl p-4 border border-brand-gold/20">
                  <div className="flex items-center gap-2 mb-2">
                    <TrendingUp className="w-4 h-4 text-brand-gold" />
                    <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Today's Outlook</span>
                  </div>
                  <p className="text-sm text-foreground leading-relaxed">{briefing.outlook}</p>
                </div>
              </div>

              {/* Recommendations */}
              <div>
                <div className="flex items-center gap-2 mb-3">
                  <Lightbulb className="w-4 h-4 text-brand-gold" />
                  <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Top 3 Recommended Actions</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {briefing.recommendations.slice(0, 3).map((rec, i) => (
                    <div key={i} className="flex gap-3 p-3.5 bg-muted/40 dark:bg-white/[0.04] rounded-xl border border-border hover:border-brand-green/30 transition-colors group">
                      <span className="flex-shrink-0 w-6 h-6 rounded-lg bg-brand-green text-white text-xs font-black flex items-center justify-center mt-0.5 group-hover:bg-[#2E7D32] transition-colors">{i + 1}</span>
                      <p className="text-sm text-foreground leading-relaxed">{rec}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ── Stat cards ── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
        <StatCard title="Eggs Today" value={eggsToday.toLocaleString()} subtitle="Across all farms" change={eggChange} changeLabel="vs yesterday" icon={<Egg className="w-5 h-5" />} variant="green" />
        <StatCard title="Sales This Month" value={formatCurrency(salesThisMonth)} change={salesChange} changeLabel="vs last month" icon={<TrendingUp className="w-5 h-5" />} variant="gold" />
        <StatCard title="Active Birds" value={totalBirds.toLocaleString()} subtitle={`${MOCK_FARMS.filter(f => f.status === "active").length} active farms`} icon={<Users className="w-5 h-5" />} variant="teal" />
        <StatCard title="Low Stock Alerts" value={lowStock.length} subtitle="Items below minimum" icon={<AlertTriangle className="w-5 h-5" />} variant="red" />
      </div>

      {/* ── Charts row ── */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2 bg-card border border-border rounded-2xl p-6 shadow-card hover:shadow-lg transition-shadow">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h3 className="font-display font-bold text-foreground text-lg">Production Trend</h3>
              <p className="text-muted-foreground text-xs mt-0.5 font-medium">Egg collection last 14 days</p>
            </div>
            <button onClick={() => navigate("/analytics")} className="text-xs text-brand-green font-bold hover:underline flex items-center gap-1 bg-brand-green/8 dark:bg-brand-green/15 px-3 py-1.5 rounded-lg hover:bg-brand-green/15 transition-colors">
              Full Report <ArrowRight className="w-3 h-3" />
            </button>
          </div>
          <ProductionChart />
        </div>

        <div className="bg-card border border-border rounded-2xl p-6 shadow-card hover:shadow-lg transition-shadow">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h3 className="font-display font-bold text-foreground text-lg">Weekly Sales</h3>
              <p className="text-muted-foreground text-xs mt-0.5 font-medium">Revenue last 7 days</p>
            </div>
            <button onClick={() => navigate("/sales")} className="text-xs text-brand-green font-bold hover:underline flex items-center gap-1 bg-brand-green/8 dark:bg-brand-green/15 px-3 py-1.5 rounded-lg hover:bg-brand-green/15 transition-colors">
              View All <ArrowRight className="w-3 h-3" />
            </button>
          </div>
          <SalesChart />
        </div>
      </div>

      {/* ── Bottom row ── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* Farms overview */}
        <div className="lg:col-span-2 bg-card border border-border rounded-2xl p-6 shadow-card hover:shadow-lg transition-shadow">
          <div className="flex items-center justify-between mb-5">
            <h3 className="font-display font-bold text-foreground text-lg">Farm Overview</h3>
            <button onClick={() => navigate("/production")} className="text-xs text-brand-green font-bold hover:underline flex items-center gap-1 bg-brand-green/8 dark:bg-brand-green/15 px-3 py-1.5 rounded-lg hover:bg-brand-green/15 transition-colors">
              Manage <ArrowRight className="w-3 h-3" />
            </button>
          </div>
          <div className="space-y-3">
            {MOCK_FARMS.map(farm => {
              const farmLogs = MOCK_PRODUCTION_LOGS.filter(l => l.farmId === farm.id && l.date === today);
              const farmEggs = farmLogs.reduce((s, l) => s + l.eggsCollected, 0);
              const utilPct = farm.capacity > 0
                ? Math.round(([11800 + 11500, 9800 + 9600, 8000][MOCK_FARMS.indexOf(farm)] / farm.capacity) * 100)
                : 75;
              return (
                <div
                  key={farm.id}
                  onClick={() => navigate("/production")}
                  className="flex items-center gap-4 p-4 rounded-2xl bg-muted/30 hover:bg-muted/60 dark:hover:bg-white/[0.06] transition-all cursor-pointer group hover:shadow-sm border border-transparent hover:border-border"
                >
                  <div className={`w-3 h-3 rounded-full flex-shrink-0 ${farm.status === "active" ? "bg-green-500" : farm.status === "maintenance" ? "bg-yellow-500" : "bg-gray-400"}`} />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-bold text-sm text-foreground group-hover:text-brand-green transition-colors">{farm.name}</span>
                      <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full capitalize ${farm.status === "active" ? "badge-green" : farm.status === "maintenance" ? "badge-yellow" : "bg-gray-100 text-gray-600"}`}>{farm.status}</span>
                    </div>
                    <div className="flex items-center gap-1 text-muted-foreground text-xs mt-0.5">
                      <MapPin className="w-3 h-3" />{farm.location}
                    </div>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <div className="font-display font-extrabold text-sm text-foreground">{farmEggs > 0 ? farmEggs.toLocaleString() : ["9,450", "7,200", "—"][MOCK_FARMS.indexOf(farm)]}</div>
                    <div className="text-muted-foreground text-[10px]">eggs today</div>
                  </div>
                  <div className="hidden sm:block w-28">
                    <div className="flex items-center justify-between text-[10px] text-muted-foreground mb-1.5">
                      <span>{farm.houseCount} houses</span>
                      <span className="font-semibold">{utilPct}%</span>
                    </div>
                    <div className="h-1.5 bg-muted rounded-full overflow-hidden">
                      <div className="h-full bg-brand-green rounded-full transition-all" style={{ width: `${utilPct}%` }} />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Alerts panel */}
        <div className="bg-card border border-border rounded-2xl p-6 shadow-card hover:shadow-lg transition-shadow">
          <div className="flex items-center justify-between mb-5">
            <h3 className="font-display font-bold text-foreground text-lg">Alerts</h3>
            <button onClick={() => navigate("/notifications")} className="text-xs text-brand-green font-bold hover:underline flex items-center gap-1 bg-brand-green/8 dark:bg-brand-green/15 px-3 py-1.5 rounded-lg hover:bg-brand-green/15 transition-colors">
              All <ArrowRight className="w-3 h-3" />
            </button>
          </div>
          <div className="space-y-3">
            {unreadNotifs.slice(0, 5).map(n => (
              <div
                key={n.id}
                className={`p-3.5 rounded-xl border text-xs cursor-pointer transition-all hover:scale-[1.01] ${
                  n.type === "low_stock" ? "bg-red-50 border-red-100 dark:bg-red-950/20 dark:border-red-900/30 hover:border-red-200"
                  : n.type === "production_alert" ? "bg-yellow-50 border-yellow-100 dark:bg-yellow-950/20 dark:border-yellow-900/30 hover:border-yellow-200"
                  : "bg-blue-50 border-blue-100 dark:bg-blue-950/20 dark:border-blue-900/30 hover:border-blue-200"
                }`}
                onClick={() => navigate(n.link || "/notifications")}
              >
                <div className={`font-bold mb-1 ${
                  n.type === "low_stock" ? "text-red-700 dark:text-red-400"
                  : n.type === "production_alert" ? "text-yellow-700 dark:text-yellow-400"
                  : "text-blue-700 dark:text-blue-400"
                }`}>{n.title}</div>
                <p className="text-muted-foreground leading-relaxed">{n.message.slice(0, 90)}…</p>
              </div>
            ))}
            {unreadNotifs.length === 0 && (
              <div className="text-center py-8">
                <CheckCircle2 className="w-8 h-8 text-brand-green/40 mx-auto mb-2" />
                <p className="text-muted-foreground text-sm font-medium">All clear! No new alerts.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
