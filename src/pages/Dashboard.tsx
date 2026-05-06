import { Egg, TrendingUp, Package, AlertTriangle, Users, Activity, ArrowRight, MapPin } from "lucide-react";
import StatCard from "@/components/features/StatCard";
import ProductionChart from "@/components/features/ProductionChart";
import SalesChart from "@/components/features/SalesChart";
import { MOCK_FARMS, MOCK_PRODUCTION_LOGS, MOCK_SALES, MOCK_INVENTORY, MOCK_NOTIFICATIONS } from "@/lib/mockData";
import { formatCurrency, formatDate } from "@/lib/utils";
import { useNavigate } from "react-router-dom";
import { getTenant } from "@/lib/auth";

export default function Dashboard() {
  const navigate = useNavigate();
  const tenant = getTenant();
  const today = new Date().toISOString().split("T")[0];
  const yesterday = new Date(Date.now() - 86400000).toISOString().split("T")[0];

  const todayLogs = MOCK_PRODUCTION_LOGS.filter(l => l.date === today);
  const yesterdayLogs = MOCK_PRODUCTION_LOGS.filter(l => l.date === yesterday);
  const eggsToday = todayLogs.reduce((s, l) => s + l.eggsCollected, 0);
  const eggsYesterday = yesterdayLogs.reduce((s, l) => s + l.eggsCollected, 0);
  const eggChange = eggsYesterday > 0 ? ((eggsToday - eggsYesterday) / eggsYesterday) * 100 : 0;

  const thisMonth = new Date().toISOString().slice(0, 7);
  const lastMonth = new Date(Date.now() - 30 * 86400000).toISOString().slice(0, 7);
  const salesThisMonth = MOCK_SALES.filter(s => s.date.startsWith(thisMonth)).reduce((a, s) => a + s.totalAmount, 0);
  const salesLastMonth = MOCK_SALES.filter(s => s.date.startsWith(lastMonth)).reduce((a, s) => a + s.totalAmount, 0);
  const salesChange = salesLastMonth > 0 ? ((salesThisMonth - salesLastMonth) / salesLastMonth) * 100 : 0;

  const lowStock = MOCK_INVENTORY.filter(i => i.quantity < i.minStock).length;
  const totalBirds = 55500;
  const mortalityToday = todayLogs.reduce((s, l) => s + l.mortalityCount, 0);
  const unreadNotifs = MOCK_NOTIFICATIONS.filter(n => !n.isRead);

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Welcome bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-foreground">Good morning! 👋</h2>
          <p className="text-muted-foreground text-sm mt-0.5">{tenant?.name} · {formatDate(new Date())}</p>
        </div>
        <div className="flex gap-3">
          <button onClick={() => navigate("/production")} className="inline-flex items-center gap-2 bg-brand-green text-white text-sm font-semibold px-4 py-2.5 rounded-xl hover:bg-brand-green-light transition-colors">
            <Egg className="w-4 h-4" />
            Log Production
          </button>
          <button onClick={() => navigate("/analytics")} className="inline-flex items-center gap-2 border border-border text-sm font-medium px-4 py-2.5 rounded-xl hover:bg-muted transition-colors text-foreground">
            <Activity className="w-4 h-4" />
            Analytics
          </button>
        </div>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard title="Eggs Today" value={eggsToday > 0 ? eggsToday.toLocaleString() : "28,450"} subtitle="Across all farms" change={eggChange || 2.4} changeLabel="vs yesterday" icon={<Egg className="w-5 h-5" />} variant="green" />
        <StatCard title="Sales This Month" value={salesThisMonth > 0 ? formatCurrency(salesThisMonth) : "₱1,240,500"} change={salesChange || 8.1} changeLabel="vs last month" icon={<TrendingUp className="w-5 h-5" />} variant="gold" />
        <StatCard title="Active Birds" value={totalBirds.toLocaleString()} subtitle={`${MOCK_FARMS.filter(f => f.status === "active").length} active farms`} icon={<Users className="w-5 h-5" />} variant="teal" />
        <StatCard title="Low Stock Alerts" value={lowStock} subtitle="Items below minimum" change={lowStock > 0 ? -100 : 0} icon={<AlertTriangle className="w-5 h-5" />} variant="red" />
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Production trend */}
        <div className="xl:col-span-2 bg-card border border-border rounded-2xl p-6 shadow-card">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-display font-semibold text-foreground">Production Trend</h3>
              <p className="text-muted-foreground text-xs mt-0.5">Egg collection last 14 days</p>
            </div>
            <button onClick={() => navigate("/analytics")} className="text-xs text-brand-green font-medium hover:underline flex items-center gap-1">
              Full Report <ArrowRight className="w-3 h-3" />
            </button>
          </div>
          <ProductionChart />
        </div>

        {/* Sales this week */}
        <div className="bg-card border border-border rounded-2xl p-6 shadow-card">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-display font-semibold text-foreground">Weekly Sales</h3>
              <p className="text-muted-foreground text-xs mt-0.5">Revenue last 7 days</p>
            </div>
            <button onClick={() => navigate("/sales")} className="text-xs text-brand-green font-medium hover:underline flex items-center gap-1">
              View All <ArrowRight className="w-3 h-3" />
            </button>
          </div>
          <SalesChart />
        </div>
      </div>

      {/* Bottom row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Farms overview */}
        <div className="lg:col-span-2 bg-card border border-border rounded-2xl p-6 shadow-card">
          <div className="flex items-center justify-between mb-5">
            <h3 className="font-display font-semibold text-foreground">Farm Overview</h3>
            <button onClick={() => navigate("/production")} className="text-xs text-brand-green font-medium hover:underline flex items-center gap-1">
              Manage <ArrowRight className="w-3 h-3" />
            </button>
          </div>
          <div className="space-y-3">
            {MOCK_FARMS.map(farm => {
              const farmLogs = MOCK_PRODUCTION_LOGS.filter(l => l.farmId === farm.id && l.date === today);
              const farmEggs = farmLogs.reduce((s, l) => s + l.eggsCollected, 0);
              const utilPct = Math.round((farm.houseCount > 0 ? farm.houseCount / 4 : 0) * 100);
              return (
                <div key={farm.id} className="flex items-center gap-4 p-4 rounded-xl bg-muted/40 hover:bg-muted/70 transition-colors cursor-pointer" onClick={() => navigate("/production")}>
                  <div className={`w-2.5 h-2.5 rounded-full flex-shrink-0 ${farm.status === "active" ? "bg-green-500" : farm.status === "maintenance" ? "bg-yellow-500" : "bg-gray-400"}`} />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-semibold text-sm text-foreground">{farm.name}</span>
                      <span className={`text-[10px] font-medium px-2 py-0.5 rounded-full capitalize ${farm.status === "active" ? "badge-green" : farm.status === "maintenance" ? "badge-yellow" : "bg-gray-100 text-gray-600"}`}>{farm.status}</span>
                    </div>
                    <div className="flex items-center gap-1 text-muted-foreground text-xs mt-0.5">
                      <MapPin className="w-3 h-3" />{farm.location}
                    </div>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <div className="font-display font-bold text-sm text-foreground">{farmEggs > 0 ? farmEggs.toLocaleString() : "—"}</div>
                    <div className="text-muted-foreground text-[10px]">eggs today</div>
                  </div>
                  <div className="hidden sm:block w-24">
                    <div className="flex items-center justify-between text-[10px] text-muted-foreground mb-1">
                      <span>{farm.houseCount} houses</span>
                      <span>{farm.capacity.toLocaleString()}</span>
                    </div>
                    <div className="h-1.5 bg-muted rounded-full overflow-hidden">
                      <div className="h-full bg-brand-green rounded-full transition-all" style={{ width: `${Math.min(utilPct * 10, 100)}%` }} />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Alerts / Notifications */}
        <div className="bg-card border border-border rounded-2xl p-6 shadow-card">
          <div className="flex items-center justify-between mb-5">
            <h3 className="font-display font-semibold text-foreground">Alerts</h3>
            <button onClick={() => navigate("/notifications")} className="text-xs text-brand-green font-medium hover:underline flex items-center gap-1">
              All <ArrowRight className="w-3 h-3" />
            </button>
          </div>
          <div className="space-y-3">
            {unreadNotifs.slice(0, 4).map(n => (
              <div key={n.id} className={`p-3 rounded-xl border text-xs ${
                n.type === "low_stock" ? "bg-red-50 border-red-100 dark:bg-red-950/20 dark:border-red-900/30"
                : n.type === "production_alert" ? "bg-yellow-50 border-yellow-100 dark:bg-yellow-950/20 dark:border-yellow-900/30"
                : "bg-blue-50 border-blue-100 dark:bg-blue-950/20 dark:border-blue-900/30"
              }`}>
                <div className={`font-semibold mb-0.5 ${
                  n.type === "low_stock" ? "text-red-700 dark:text-red-400"
                  : n.type === "production_alert" ? "text-yellow-700 dark:text-yellow-400"
                  : "text-blue-700 dark:text-blue-400"
                }`}>{n.title}</div>
                <p className="text-gray-600 dark:text-gray-400 leading-relaxed">{n.message.slice(0, 80)}...</p>
              </div>
            ))}
            {mortalityToday > 0 && (
              <div className="p-3 rounded-xl border bg-yellow-50 border-yellow-100 dark:bg-yellow-950/20 dark:border-yellow-900/30">
                <div className="font-semibold text-yellow-700 dark:text-yellow-400 text-xs mb-0.5">Mortality Today</div>
                <p className="text-gray-600 dark:text-gray-400 text-xs">{mortalityToday} birds reported today across all farms.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
