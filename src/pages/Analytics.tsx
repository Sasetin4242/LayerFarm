import { useState, useCallback } from "react";
import {
  LineChart, Line, AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  ReferenceLine
} from "recharts";
import { MOCK_PRODUCTION_LOGS, MOCK_SALES, MOCK_FARMS } from "@/lib/mockData";
import { formatCurrency } from "@/lib/utils";
import {
  TrendingUp, TrendingDown, Egg, DollarSign, AlertTriangle, Activity,
  Sparkles, Download, RefreshCw, ChevronDown, Info, Lightbulb
} from "lucide-react";
import { supabase } from "@/lib/supabaseClient";
import { FunctionsHttpError } from "@supabase/supabase-js";
import { toast } from "sonner";
import ExportModal from "@/components/features/ExportModal";

const COLORS = ["#1B5E20", "#F9A825", "#00695C", "#B71C1C", "#1565C0", "#6A1B9A"];

interface FarmPrediction {
  farmId: string;
  farmName: string;
  predictions7d: { date: string; predicted: number; lower: number; upper: number }[];
  predictions30d: { date: string; predicted: number; lower: number; upper: number }[];
  trend: "increasing" | "decreasing" | "stable";
  trendPct: number;
  insights: string[];
  avgCurrent: number;
  avgPredicted7d: number;
  avgPredicted30d: number;
}

export default function Analytics() {
  const [aiLoading, setAiLoading] = useState(false);
  const [predictions, setPredictions] = useState<FarmPrediction[]>([]);
  const [selectedFarmPred, setSelectedFarmPred] = useState<string>("all");
  const [forecastRange, setForecastRange] = useState<"7d" | "30d">("7d");
  const [showExport, setShowExport] = useState(false);

  // ─── Production by day (30 days) ─────────────────────────────────────────
  const today = new Date();
  const days30: Record<string, { date: string; label: string; eggs: number; mortality: number; feed: number }> = {};
  for (let i = 29; i >= 0; i--) {
    const d = new Date(today); d.setDate(d.getDate() - i);
    const k = d.toISOString().split("T")[0];
    const label = d.toLocaleDateString("en", { month: "short", day: "numeric" });
    days30[k] = { date: k, label, eggs: 0, mortality: 0, feed: 0 };
  }
  MOCK_PRODUCTION_LOGS.forEach(l => {
    if (days30[l.date]) {
      days30[l.date].eggs += l.eggsCollected;
      days30[l.date].mortality += l.mortalityCount;
      days30[l.date].feed += l.feedConsumedKg;
    }
  });
  const prodData = Object.values(days30).map(d => ({ ...d, date: d.label }));
  const prodDataRaw = Object.values(days30);

  // Sales by day
  const salesDays: Record<string, number> = {};
  Object.keys(days30).forEach(k => { salesDays[k] = 0; });
  MOCK_SALES.forEach(s => { if (salesDays[s.date] !== undefined) salesDays[s.date] += s.totalAmount; });
  const salesData = Object.entries(salesDays).map(([k, v]) => ({
    date: days30[k]?.label || k, revenue: v
  }));
  const salesDataRaw = Object.entries(salesDays).map(([k, v]) => ({ date: k, revenue: v }));

  // Farm comparison
  const farmComp = MOCK_FARMS.map(farm => {
    const logs = MOCK_PRODUCTION_LOGS.filter(l => l.farmId === farm.id);
    return {
      farm: farm.name,
      eggs: Math.round(logs.reduce((s, l) => s + l.eggsCollected, 0) / (logs.length || 1)),
      mortality: logs.reduce((s, l) => s + l.mortalityCount, 0),
    };
  });

  // Pie data
  const byType = [{ name: "Wholesale", value: 45 }, { name: "Distributor", value: 38 }, { name: "Retail", value: 17 }];
  const gradeBreakdown = [{ name: "Jumbo", value: 28 }, { name: "Large", value: 42 }, { name: "Medium", value: 20 }, { name: "Small", value: 7 }, { name: "Cracked", value: 2 }, { name: "Reject", value: 1 }];

  const totalEggs30d = MOCK_PRODUCTION_LOGS.reduce((s, l) => s + l.eggsCollected, 0);
  const totalSales30d = MOCK_SALES.reduce((s, s2) => s + s2.totalAmount, 0);
  const avgDailyEggs = Math.round(totalEggs30d / 30);
  const totalMortality = MOCK_PRODUCTION_LOGS.reduce((s, l) => s + l.mortalityCount, 0);

  const CustomTip = ({ active, payload, label }: any) => {
    if (!active || !payload?.length) return null;
    return (
      <div className="bg-card border border-border rounded-xl p-3 shadow-lg text-xs">
        <p className="font-semibold text-foreground mb-2">{label}</p>
        {payload.map((p: any) => (
          <div key={p.name} className="flex items-center gap-2 mb-1">
            <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: p.color }} />
            <span className="text-muted-foreground">{p.name}:</span>
            <span className="font-bold text-foreground">
              {typeof p.value === "number" && p.name?.includes("Revenue")
                ? formatCurrency(p.value)
                : p.value?.toLocaleString()}
            </span>
          </div>
        ))}
      </div>
    );
  };

  // ─── AI Prediction ────────────────────────────────────────────────────────
  const runAIPrediction = useCallback(async () => {
    setAiLoading(true);
    setPredictions([]);

    try {
      // Prepare farm data for each active farm
      const farms = MOCK_FARMS.filter(f => f.status === "active").map(farm => {
        const logs = MOCK_PRODUCTION_LOGS
          .filter(l => l.farmId === farm.id)
          .sort((a, b) => a.date.localeCompare(b.date))
          .map(l => ({ date: l.date, eggs: l.eggsCollected, mortality: l.mortalityCount, feed: l.feedConsumedKg }));
        return { farmId: farm.id, farmName: farm.name, historicalData: logs };
      });

      const { data, error } = await supabase.functions.invoke("predict-production", {
        body: { farms },
      });

      if (error) {
        let errorMessage = error.message;
        if (error instanceof FunctionsHttpError) {
          try {
            const statusCode = error.context?.status ?? 500;
            const textContent = await error.context?.text();
            errorMessage = `[Code: ${statusCode}] ${textContent || error.message}`;
          } catch {
            errorMessage = error.message || "Failed to read response";
          }
        }
        throw new Error(errorMessage);
      }

      if (data?.predictions) {
        setPredictions(data.predictions);
        toast.success("AI predictions generated successfully!");
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Prediction failed";
      toast.error(`AI prediction error: ${msg}`);
      console.error("AI Prediction error:", err);
    } finally {
      setAiLoading(false);
    }
  }, []);

  // Build combined chart data (historical + predicted)
  const activePred = predictions.length > 0
    ? (selectedFarmPred === "all" ? predictions[0] : predictions.find(p => p.farmId === selectedFarmPred) || predictions[0])
    : null;

  function buildCombinedChart() {
    if (!activePred) return [];

    // Last 7 historical days
    const historical = prodDataRaw.slice(-7).map(d => ({
      label: new Date(d.date).toLocaleDateString("en", { month: "short", day: "numeric" }),
      actual: d.eggs,
      predicted: undefined as number | undefined,
      lower: undefined as number | undefined,
      upper: undefined as number | undefined,
      isPredicted: false,
    }));

    const predSet = forecastRange === "7d" ? activePred.predictions7d : activePred.predictions30d;
    const predicted = predSet.map(p => ({
      label: new Date(p.date).toLocaleDateString("en", { month: "short", day: "numeric" }),
      actual: undefined as number | undefined,
      predicted: p.predicted,
      lower: p.lower,
      upper: p.upper,
      isPredicted: true,
    }));

    return [...historical, ...predicted];
  }

  const combinedData = buildCombinedChart();

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-foreground">Analytics</h2>
          <p className="text-muted-foreground text-sm mt-0.5">30-day performance overview — production, sales, and AI-powered forecasting</p>
        </div>
        <button
          onClick={() => setShowExport(true)}
          className="inline-flex items-center gap-2 border border-border text-sm font-medium px-4 py-2.5 rounded-xl hover:bg-muted transition-colors text-foreground"
        >
          <Download className="w-4 h-4" /> Export Report
        </button>
      </div>

      {/* KPI row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { icon: Egg, label: "Total Eggs (30d)", value: totalEggs30d.toLocaleString(), sub: `Avg ${avgDailyEggs.toLocaleString()}/day`, up: true },
          { icon: DollarSign, label: "Total Revenue (30d)", value: formatCurrency(totalSales30d), sub: "From all customers", up: true },
          { icon: AlertTriangle, label: "Total Mortality (30d)", value: totalMortality.toString(), sub: "Birds lost", up: false },
          { icon: Activity, label: "FCR Estimate", value: "2.14", sub: "Feed conversion ratio", up: true },
        ].map(k => (
          <div key={k.label} className="bg-card border border-border rounded-2xl p-4 shadow-card">
            <div className="flex items-center justify-between mb-3">
              <div className="w-9 h-9 rounded-xl bg-muted flex items-center justify-center">
                <k.icon className="text-muted-foreground" size={18} />
              </div>
              {k.up
                ? <span className="text-xs font-semibold badge-green px-2 py-0.5 rounded-full flex items-center gap-1"><TrendingUp className="w-3 h-3" />+5.2%</span>
                : <span className="text-xs font-semibold badge-red px-2 py-0.5 rounded-full flex items-center gap-1"><TrendingDown className="w-3 h-3" />-2.1%</span>
              }
            </div>
            <div className="font-display font-extrabold text-xl text-foreground">{k.value}</div>
            <div className="text-xs text-muted-foreground mt-0.5">{k.label}</div>
            <div className="text-xs text-muted-foreground mt-0.5 opacity-70">{k.sub}</div>
          </div>
        ))}
      </div>

      {/* ── AI PREDICTION SECTION ─────────────────────────────────────────── */}
      <div className="bg-card border border-border rounded-2xl shadow-card overflow-hidden">
        {/* AI Section Header */}
        <div className="p-5 border-b border-border bg-gradient-to-r from-brand-green/5 to-transparent">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-brand-green flex items-center justify-center">
                <Sparkles className="w-5 h-5 text-white" />
              </div>
              <div>
                <h3 className="font-display font-bold text-foreground flex items-center gap-2">
                  AI Production Forecast
                  <span className="text-[10px] bg-brand-gold text-gray-900 font-bold px-2 py-0.5 rounded-full">POWERED BY ONSPACE AI</span>
                </h3>
                <p className="text-muted-foreground text-xs mt-0.5">Gemini 3 Flash analyzes 30-day history to predict next 7–30 days per farm</p>
              </div>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              {predictions.length > 0 && (
                <>
                  {/* Farm selector */}
                  <div className="relative">
                    <select
                      value={selectedFarmPred}
                      onChange={e => setSelectedFarmPred(e.target.value)}
                      className="appearance-none pl-3 pr-7 py-1.5 text-xs border border-border rounded-lg bg-card text-foreground focus:outline-none focus:ring-1 focus:ring-brand-green"
                    >
                      <option value="all">All Farms</option>
                      {predictions.map(p => <option key={p.farmId} value={p.farmId}>{p.farmName}</option>)}
                    </select>
                    <ChevronDown className="w-3 h-3 absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
                  </div>

                  {/* Range toggle */}
                  <div className="flex gap-1 bg-muted p-0.5 rounded-lg">
                    {(["7d", "30d"] as const).map(r => (
                      <button
                        key={r}
                        onClick={() => setForecastRange(r)}
                        className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-all ${forecastRange === r ? "bg-brand-green text-white" : "text-muted-foreground hover:text-foreground"}`}
                      >
                        {r}
                      </button>
                    ))}
                  </div>
                </>
              )}

              <button
                onClick={runAIPrediction}
                disabled={aiLoading}
                className="inline-flex items-center gap-2 bg-brand-green text-white text-xs font-bold px-4 py-2 rounded-xl hover:bg-brand-green-light transition-all disabled:opacity-70"
              >
                {aiLoading ? (
                  <><RefreshCw className="w-3.5 h-3.5 animate-spin" />Analyzing...</>
                ) : (
                  <><Sparkles className="w-3.5 h-3.5" />{predictions.length > 0 ? "Re-run AI" : "Run AI Forecast"}</>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Prediction content */}
        {aiLoading && (
          <div className="p-12 flex flex-col items-center justify-center gap-4">
            <div className="relative w-16 h-16">
              <div className="absolute inset-0 rounded-full border-4 border-brand-green/20 animate-pulse" />
              <div className="absolute inset-0 rounded-full border-4 border-transparent border-t-brand-green animate-spin" />
              <div className="absolute inset-4 rounded-full bg-brand-green/10 flex items-center justify-center">
                <Sparkles className="w-5 h-5 text-brand-green" />
              </div>
            </div>
            <div className="text-center">
              <p className="font-display font-bold text-foreground">OnSpace AI is analyzing your farm data</p>
              <p className="text-muted-foreground text-sm mt-1">Processing 30 days of production history per farm...</p>
            </div>
          </div>
        )}

        {!aiLoading && predictions.length === 0 && (
          <div className="p-10 flex flex-col items-center justify-center gap-4 text-center">
            <div className="w-16 h-16 rounded-2xl bg-brand-green/10 flex items-center justify-center">
              <Sparkles className="w-8 h-8 text-brand-green/40" />
            </div>
            <div>
              <p className="font-display font-semibold text-foreground">AI Forecasting Ready</p>
              <p className="text-muted-foreground text-sm mt-1 max-w-sm">
                Click <strong>"Run AI Forecast"</strong> to generate egg production predictions for the next 7 and 30 days across all your active farms.
              </p>
            </div>
            <div className="flex items-start gap-2 bg-muted/50 rounded-xl p-3 text-xs text-muted-foreground max-w-sm border border-border">
              <Info className="w-4 h-4 flex-shrink-0 mt-0.5 text-brand-green" />
              AI uses historical trends, flock age, and seasonality patterns from your 30-day production logs.
            </div>
          </div>
        )}

        {!aiLoading && predictions.length > 0 && activePred && (
          <div className="p-5 space-y-5">
            {/* Farm summary cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="bg-muted/40 rounded-xl p-4 border border-border">
                <div className="text-xs text-muted-foreground mb-1">Current Average</div>
                <div className="font-display font-bold text-xl text-foreground">{activePred.avgCurrent.toLocaleString()}</div>
                <div className="text-xs text-muted-foreground">eggs/day</div>
              </div>
              <div className={`rounded-xl p-4 border ${activePred.trend === "increasing" ? "bg-green-50 dark:bg-green-950/20 border-green-200" : activePred.trend === "decreasing" ? "bg-red-50 dark:bg-red-950/20 border-red-200" : "bg-muted/40 border-border"}`}>
                <div className="text-xs text-muted-foreground mb-1">7-Day Forecast Avg</div>
                <div className={`font-display font-bold text-xl ${activePred.trend === "increasing" ? "text-brand-green" : activePred.trend === "decreasing" ? "text-red-600" : "text-foreground"}`}>
                  {activePred.avgPredicted7d.toLocaleString()}
                </div>
                <div className="flex items-center gap-1 mt-0.5">
                  {activePred.trend === "increasing" ? <TrendingUp className="w-3 h-3 text-brand-green" /> : activePred.trend === "decreasing" ? <TrendingDown className="w-3 h-3 text-red-600" /> : null}
                  <span className={`text-xs font-semibold ${activePred.trend === "increasing" ? "text-brand-green" : activePred.trend === "decreasing" ? "text-red-600" : "text-muted-foreground"}`}>
                    {activePred.trend === "stable" ? "Stable" : `${activePred.trend === "increasing" ? "+" : ""}${activePred.trendPct}%`}
                  </span>
                </div>
              </div>
              <div className="bg-brand-green/5 rounded-xl p-4 border border-brand-green/20">
                <div className="text-xs text-muted-foreground mb-1">30-Day Forecast Avg</div>
                <div className="font-display font-bold text-xl text-brand-green">{activePred.avgPredicted30d.toLocaleString()}</div>
                <div className="text-xs text-muted-foreground">eggs/day</div>
              </div>
            </div>

            {/* Prediction chart */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <h4 className="font-semibold text-sm text-foreground">
                  {activePred.farmName} — {forecastRange === "7d" ? "7-Day" : "30-Day"} Forecast
                </h4>
                <div className="flex items-center gap-3 text-xs text-muted-foreground">
                  <span className="flex items-center gap-1"><span className="w-3 h-0.5 bg-brand-green inline-block" />Actual</span>
                  <span className="flex items-center gap-1"><span className="w-3 h-0.5 bg-brand-gold inline-block border-dashed" />Predicted</span>
                </div>
              </div>
              <ResponsiveContainer width="100%" height={220}>
                <AreaChart data={combinedData} margin={{ top: 5, right: 10, left: -10, bottom: 5 }}>
                  <defs>
                    <linearGradient id="gActual" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#1B5E20" stopOpacity={0.3} />
                      <stop offset="100%" stopColor="#1B5E20" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="gPred" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#F9A825" stopOpacity={0.25} />
                      <stop offset="100%" stopColor="#F9A825" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.4} />
                  <XAxis dataKey="label" tick={{ fontSize: 9 }} tickLine={false} axisLine={false} />
                  <YAxis tick={{ fontSize: 9 }} tickLine={false} axisLine={false} tickFormatter={v => `${(v / 1000).toFixed(0)}k`} />
                  <Tooltip content={<CustomTip />} />
                  <ReferenceLine x={combinedData[6]?.label} stroke="#94a3b8" strokeDasharray="4 4" label={{ value: "Today", position: "top", fontSize: 9, fill: "#94a3b8" }} />
                  <Area type="monotone" dataKey="actual" name="Actual Eggs" stroke="#1B5E20" strokeWidth={2} fill="url(#gActual)" dot={false} connectNulls={false} />
                  <Area type="monotone" dataKey="predicted" name="Predicted Eggs" stroke="#F9A825" strokeWidth={2} strokeDasharray="5 3" fill="url(#gPred)" dot={false} connectNulls={false} />
                  <Line type="monotone" dataKey="upper" name="Upper Bound" stroke="#F9A825" strokeWidth={1} strokeDasharray="2 3" dot={false} strokeOpacity={0.5} />
                  <Line type="monotone" dataKey="lower" name="Lower Bound" stroke="#F9A825" strokeWidth={1} strokeDasharray="2 3" dot={false} strokeOpacity={0.5} />
                </AreaChart>
              </ResponsiveContainer>
            </div>

            {/* Per-farm predictions */}
            {predictions.length > 1 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {predictions.map(p => (
                  <div
                    key={p.farmId}
                    onClick={() => { setSelectedFarmPred(p.farmId); }}
                    className={`rounded-xl border p-3 cursor-pointer transition-all ${selectedFarmPred === p.farmId ? "border-brand-green bg-brand-green/5" : "border-border hover:border-muted-foreground"}`}
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="font-semibold text-xs text-foreground">{p.farmName}</span>
                      <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-bold ${
                        p.trend === "increasing" ? "bg-green-100 text-green-700" :
                        p.trend === "decreasing" ? "bg-red-100 text-red-700" :
                        "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400"
                      }`}>
                        {p.trend === "stable" ? "Stable" : `${p.trendPct > 0 ? "+" : ""}${p.trendPct}%`}
                      </span>
                    </div>
                    <div className="text-xs text-muted-foreground">
                      Now: <span className="font-bold text-foreground">{p.avgCurrent.toLocaleString()}</span> →
                      7d avg: <span className="font-bold text-brand-green">{p.avgPredicted7d.toLocaleString()}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* AI Insights */}
            {activePred.insights.length > 0 && (
              <div className="bg-brand-gold/10 border border-brand-gold/30 rounded-xl p-4">
                <div className="flex items-center gap-2 mb-3">
                  <Lightbulb className="w-4 h-4 text-brand-gold" />
                  <span className="font-semibold text-sm text-foreground">AI Insights for {activePred.farmName}</span>
                </div>
                <ul className="space-y-2">
                  {activePred.insights.map((insight, i) => (
                    <li key={i} className="flex items-start gap-2 text-xs text-foreground">
                      <span className="text-brand-gold font-bold flex-shrink-0 mt-0.5">{i + 1}.</span>
                      <span>{insight}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Production trend */}
      <div className="bg-card border border-border rounded-2xl p-6 shadow-card">
        <h3 className="font-display font-semibold text-foreground mb-1">Daily Egg Production — 30 Days</h3>
        <p className="text-muted-foreground text-xs mb-5">Combined collection across all farms</p>
        <ResponsiveContainer width="100%" height={250}>
          <AreaChart data={prodData} margin={{ top: 5, right: 10, left: -10, bottom: 5 }}>
            <defs>
              <linearGradient id="gEggs" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#1B5E20" stopOpacity={0.35} />
                <stop offset="100%" stopColor="#1B5E20" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.4} />
            <XAxis dataKey="date" tick={{ fontSize: 9 }} tickLine={false} axisLine={false} interval={4} />
            <YAxis tick={{ fontSize: 9 }} tickLine={false} axisLine={false} tickFormatter={v => `${(v / 1000).toFixed(0)}k`} />
            <Tooltip content={<CustomTip />} />
            <Area type="monotone" dataKey="eggs" name="Eggs Collected" stroke="#1B5E20" strokeWidth={2} fill="url(#gEggs)" dot={false} />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* Revenue + Farm Comparison */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <div className="bg-card border border-border rounded-2xl p-6 shadow-card">
          <h3 className="font-display font-semibold text-foreground mb-1">Daily Revenue — 30 Days</h3>
          <p className="text-muted-foreground text-xs mb-5">Sales revenue trend</p>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={salesData.filter((_, i) => i % 2 === 0)} margin={{ top: 5, right: 10, left: -15, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} strokeOpacity={0.4} />
              <XAxis dataKey="date" tick={{ fontSize: 9 }} tickLine={false} axisLine={false} />
              <YAxis tick={{ fontSize: 9 }} tickLine={false} axisLine={false} tickFormatter={v => `₱${(v / 1000).toFixed(0)}k`} />
              <Tooltip content={<CustomTip />} />
              <Bar dataKey="revenue" name="Revenue" fill="#F9A825" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="bg-card border border-border rounded-2xl p-6 shadow-card">
          <h3 className="font-display font-semibold text-foreground mb-1">Farm Performance Comparison</h3>
          <p className="text-muted-foreground text-xs mb-5">Avg daily eggs & total mortality</p>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={farmComp} margin={{ top: 5, right: 10, left: -15, bottom: 5 }} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" horizontal={false} strokeOpacity={0.4} />
              <XAxis type="number" tick={{ fontSize: 9 }} tickLine={false} axisLine={false} tickFormatter={v => `${(v / 1000).toFixed(0)}k`} />
              <YAxis type="category" dataKey="farm" tick={{ fontSize: 10 }} tickLine={false} axisLine={false} width={80} />
              <Tooltip content={<CustomTip />} />
              <Bar dataKey="eggs" name="Avg Daily Eggs" fill="#1B5E20" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Pie charts */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <div className="bg-card border border-border rounded-2xl p-6 shadow-card">
          <h3 className="font-display font-semibold text-foreground mb-1">Sales by Customer Type</h3>
          <p className="text-muted-foreground text-xs mb-4">Revenue distribution</p>
          <div className="flex items-center gap-6">
            <ResponsiveContainer width={180} height={180}>
              <PieChart>
                <Pie data={byType} cx="50%" cy="50%" innerRadius={50} outerRadius={80} dataKey="value" paddingAngle={3}>
                  {byType.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                </Pie>
                <Tooltip formatter={(v: number) => `${v}%`} />
              </PieChart>
            </ResponsiveContainer>
            <div className="space-y-2">
              {byType.map((b, i) => (
                <div key={b.name} className="flex items-center gap-2 text-sm">
                  <span className="w-3 h-3 rounded-full flex-shrink-0" style={{ background: COLORS[i] }} />
                  <span className="text-muted-foreground">{b.name}</span>
                  <span className="font-bold text-foreground">{b.value}%</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="bg-card border border-border rounded-2xl p-6 shadow-card">
          <h3 className="font-display font-semibold text-foreground mb-1">Egg Grade Distribution</h3>
          <p className="text-muted-foreground text-xs mb-4">Production quality breakdown</p>
          <div className="flex items-center gap-6">
            <ResponsiveContainer width={180} height={180}>
              <PieChart>
                <Pie data={gradeBreakdown} cx="50%" cy="50%" innerRadius={50} outerRadius={80} dataKey="value" paddingAngle={3}>
                  {gradeBreakdown.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                </Pie>
                <Tooltip formatter={(v: number) => `${v}%`} />
              </PieChart>
            </ResponsiveContainer>
            <div className="space-y-2">
              {gradeBreakdown.map((g, i) => (
                <div key={g.name} className="flex items-center gap-2 text-sm">
                  <span className="w-3 h-3 rounded-full flex-shrink-0" style={{ background: COLORS[i] }} />
                  <span className="text-muted-foreground capitalize">{g.name}</span>
                  <span className="font-bold text-foreground">{g.value}%</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Mortality + Feed trend */}
      <div className="bg-card border border-border rounded-2xl p-6 shadow-card">
        <h3 className="font-display font-semibold text-foreground mb-1">Mortality & Feed Consumption Trend</h3>
        <p className="text-muted-foreground text-xs mb-5">30-day rolling — identify anomalies early</p>
        <ResponsiveContainer width="100%" height={220}>
          <LineChart data={prodData.filter((_, i) => i % 2 === 0)} margin={{ top: 5, right: 10, left: -10, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.4} />
            <XAxis dataKey="date" tick={{ fontSize: 9 }} tickLine={false} axisLine={false} />
            <YAxis yAxisId="left" tick={{ fontSize: 9 }} tickLine={false} axisLine={false} />
            <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 9 }} tickLine={false} axisLine={false} tickFormatter={v => `${v}kg`} />
            <Tooltip content={<CustomTip />} />
            <Legend wrapperStyle={{ fontSize: 11 }} />
            <Line yAxisId="left" type="monotone" dataKey="mortality" name="Mortality (birds)" stroke="#B71C1C" strokeWidth={2} dot={false} />
            <Line yAxisId="right" type="monotone" dataKey="feed" name="Feed (kg)" stroke="#F9A825" strokeWidth={2} dot={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* Export Modal */}
      {showExport && (
        <ExportModal
          type="analytics"
          onClose={() => setShowExport(false)}
          data={{
            analyticsData: {
              prodData: prodDataRaw.map(d => ({ date: d.date, eggs: d.eggs, mortality: d.mortality, feed: d.feed })),
              salesData: salesDataRaw,
              totalEggs: totalEggs30d,
              totalRevenue: totalSales30d,
              totalMortality,
              avgDailyEggs,
            },
            period: `30-Day Report · ${new Date().toLocaleDateString("en-PH")}`,
          }}
        />
      )}
    </div>
  );
}
