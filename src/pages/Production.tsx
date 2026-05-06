import { useState } from "react";
import { Egg, Plus, ChevronDown, Calendar, TrendingUp, AlertTriangle, X, Check, Download, Sparkles } from "lucide-react";
import ExportModal from "@/components/features/ExportModal";
import FarmWizard from "@/components/features/FarmWizard";
import { Farm, House, Flock } from "@/types";
import { MOCK_FARMS, MOCK_HOUSES, MOCK_FLOCKS, MOCK_PRODUCTION_LOGS } from "@/lib/mockData";
import { formatDate } from "@/lib/utils";
import { toast } from "sonner";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";

export default function Production() {
  const [selectedFarm, setSelectedFarm] = useState("all");
  const [showLogModal, setShowLogModal] = useState(false);
  const [showExport, setShowExport] = useState(false);
  const [showFarmWizard, setShowFarmWizard] = useState(false);
  const [activeTab, setActiveTab] = useState<"logs" | "flocks" | "houses">("logs");
  const [logForm, setLogForm] = useState({
    farmId: "farm_001", houseId: "house_001", date: new Date().toISOString().split("T")[0],
    eggsCollected: "", mortalityCount: "0", feedConsumedKg: "", waterConsumedL: "", notes: "",
  });

  const filteredLogs = MOCK_PRODUCTION_LOGS
    .filter(l => selectedFarm === "all" || l.farmId === selectedFarm)
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 20);

  const recentLogs = MOCK_PRODUCTION_LOGS
    .filter(l => selectedFarm === "all" || l.farmId === selectedFarm)
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 7);

  const chartData = recentLogs.reverse().map(l => ({
    date: new Date(l.date).toLocaleDateString("en", { month: "short", day: "numeric" }),
    eggs: l.eggsCollected,
    mortality: l.mortalityCount,
  }));

  const totalEggsToday = MOCK_PRODUCTION_LOGS
    .filter(l => l.date === new Date().toISOString().split("T")[0])
    .reduce((s, l) => s + l.eggsCollected, 0);

  const totalMortality30d = MOCK_PRODUCTION_LOGS
    .filter(l => selectedFarm === "all" || l.farmId === selectedFarm)
    .reduce((s, l) => s + l.mortalityCount, 0);

  const avgEggs = Math.round(MOCK_PRODUCTION_LOGS
    .filter(l => selectedFarm === "all" || l.farmId === selectedFarm)
    .reduce((s, l) => s + l.eggsCollected, 0) / 30);

  function handleLogSubmit(e: React.FormEvent) {
    e.preventDefault();
    toast.success("Production log saved successfully!");
    setShowLogModal(false);
    setLogForm(f => ({ ...f, eggsCollected: "", mortalityCount: "0", feedConsumedKg: "", waterConsumedL: "", notes: "" }));
  }

  const houses = MOCK_HOUSES.filter(h => selectedFarm === "all" || h.farmId === selectedFarm);
  const flocks = MOCK_FLOCKS.filter(f => selectedFarm === "all" || f.farmId === selectedFarm);

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-foreground">Production</h2>
          <p className="text-muted-foreground text-sm mt-0.5">Daily egg collection logs, flock management, and house monitoring</p>
        </div>
        <div className="flex items-center gap-3">
          {/* Farm filter */}
          <div className="relative">
            <select
              value={selectedFarm}
              onChange={e => setSelectedFarm(e.target.value)}
              className="appearance-none pl-3 pr-8 py-2.5 text-sm border border-border rounded-xl bg-card text-foreground focus:outline-none focus:ring-2 focus:ring-brand-green cursor-pointer"
            >
              <option value="all">All Farms</option>
              {MOCK_FARMS.map(f => <option key={f.id} value={f.id}>{f.name}</option>)}
            </select>
            <ChevronDown className="w-4 h-4 absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
          </div>
          <button onClick={() => setShowExport(true)} className="inline-flex items-center gap-2 border border-border text-sm font-medium px-4 py-2.5 rounded-xl hover:bg-muted transition-colors text-foreground">
            <Download className="w-4 h-4" />Export
          </button>
          <button onClick={() => setShowFarmWizard(true)} className="inline-flex items-center gap-2 border border-brand-green text-brand-green text-sm font-semibold px-4 py-2.5 rounded-xl hover:bg-brand-green hover:text-white transition-all">
            <Sparkles className="w-4 h-4" />New Farm
          </button>
          <button onClick={() => setShowLogModal(true)} className="inline-flex items-center gap-2 bg-brand-green text-white text-sm font-semibold px-4 py-2.5 rounded-xl hover:bg-brand-green-light transition-colors">
            <Plus className="w-4 h-4" />
            Log Production
          </button>
        </div>
      </div>

      {/* KPI row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: "Eggs Today", value: totalEggsToday > 0 ? totalEggsToday.toLocaleString() : "28,450", sub: "across selected farms", color: "bg-brand-green text-white" },
          { label: "30-Day Avg/Day", value: avgEggs > 0 ? avgEggs.toLocaleString() : "27,800", sub: "eggs per day", color: "bg-brand-gold text-gray-900" },
          { label: "Total Mortality (30d)", value: totalMortality30d.toString(), sub: "birds lost", color: "bg-red-600 text-white" },
          { label: "Active Flocks", value: flocks.filter(f => f.status === "laying").length.toString(), sub: "currently laying", color: "bg-teal-700 text-white" },
        ].map(k => (
          <div key={k.label} className={`${k.color} rounded-2xl p-4`}>
            <div className="text-2xl font-display font-extrabold leading-none mb-1">{k.value}</div>
            <div className="text-xs font-semibold opacity-90">{k.label}</div>
            <div className="text-xs opacity-70 mt-0.5">{k.sub}</div>
          </div>
        ))}
      </div>

      {/* Chart */}
      <div className="bg-card border border-border rounded-2xl p-6 shadow-card">
        <h3 className="font-display font-semibold text-foreground mb-4">Recent Production Trend</h3>
        <ResponsiveContainer width="100%" height={200}>
          <BarChart data={chartData} margin={{ top: 5, right: 10, left: -15, bottom: 5 }} barCategoryGap="30%">
            <CartesianGrid strokeDasharray="3 3" vertical={false} strokeOpacity={0.5} />
            <XAxis dataKey="date" tick={{ fontSize: 10 }} tickLine={false} axisLine={false} />
            <YAxis tick={{ fontSize: 10 }} tickLine={false} axisLine={false} tickFormatter={v => `${(v / 1000).toFixed(0)}k`} />
            <Tooltip formatter={(v: number) => v.toLocaleString()} />
            <Bar dataKey="eggs" name="Eggs Collected" fill="#1B5E20" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Tabs */}
      <div className="bg-card border border-border rounded-2xl shadow-card overflow-hidden">
        <div className="flex border-b border-border">
          {(["logs", "flocks", "houses"] as const).map(tab => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`flex-1 py-3.5 text-sm font-medium capitalize transition-colors ${activeTab === tab ? "text-brand-green border-b-2 border-brand-green bg-brand-green/5" : "text-muted-foreground hover:text-foreground"}`}
            >
              {tab} {tab === "logs" ? `(${filteredLogs.length})` : tab === "flocks" ? `(${flocks.length})` : `(${houses.length})`}
            </button>
          ))}
        </div>

        {activeTab === "logs" && (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-muted/50">
                <tr>{["Date", "Farm", "Eggs Collected", "Mortality", "Feed (kg)", "Water (L)", "Logged"].map(h => (
                  <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide">{h}</th>
                ))}</tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredLogs.slice(0, 15).map(log => {
                  const farm = MOCK_FARMS.find(f => f.id === log.farmId);
                  return (
                    <tr key={log.id} className="hover:bg-muted/30 transition-colors">
                      <td className="px-4 py-3 font-medium text-foreground">
                        <div className="flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5 text-muted-foreground" />
                          {formatDate(log.date)}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">{farm?.name}</td>
                      <td className="px-4 py-3">
                        <span className="font-bold text-brand-green">{log.eggsCollected.toLocaleString()}</span>
                      </td>
                      <td className="px-4 py-3">
                        <span className={`font-semibold ${log.mortalityCount > 5 ? "text-red-600" : log.mortalityCount > 2 ? "text-yellow-600" : "text-muted-foreground"}`}>
                          {log.mortalityCount}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">{log.feedConsumedKg}</td>
                      <td className="px-4 py-3 text-muted-foreground">{log.waterConsumedL}</td>
                      <td className="px-4 py-3 text-muted-foreground text-xs">{formatDate(log.createdAt)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {activeTab === "flocks" && (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-muted/50">
                <tr>{["Breed", "Farm", "Age (wks)", "Initial", "Current", "Mortality", "Status"].map(h => (
                  <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide">{h}</th>
                ))}</tr>
              </thead>
              <tbody className="divide-y divide-border">
                {flocks.map(f => {
                  const farm = MOCK_FARMS.find(fm => fm.id === f.farmId);
                  return (
                    <tr key={f.id} className="hover:bg-muted/30 transition-colors">
                      <td className="px-4 py-3 font-semibold text-foreground">{f.breed}</td>
                      <td className="px-4 py-3 text-muted-foreground">{farm?.name}</td>
                      <td className="px-4 py-3 text-foreground">{f.ageWeeks} wks</td>
                      <td className="px-4 py-3 text-muted-foreground">{f.initialCount.toLocaleString()}</td>
                      <td className="px-4 py-3 font-semibold text-foreground">{f.currentCount.toLocaleString()}</td>
                      <td className="px-4 py-3 text-red-600 font-semibold">{f.mortality}</td>
                      <td className="px-4 py-3">
                        <span className={`text-xs px-2.5 py-1 rounded-full font-medium capitalize ${f.status === "laying" ? "badge-green" : f.status === "growing" ? "badge-yellow" : "badge-red"}`}>{f.status}</span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {activeTab === "houses" && (
          <div className="p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {houses.map(h => {
              const farm = MOCK_FARMS.find(f => f.id === h.farmId);
              const utilPct = h.capacity > 0 ? Math.round((h.currentBirds / h.capacity) * 100) : 0;
              return (
                <div key={h.id} className="border border-border rounded-xl p-4">
                  <div className="flex items-center justify-between mb-3">
                    <div>
                      <div className="font-semibold text-foreground">{h.name}</div>
                      <div className="text-muted-foreground text-xs">{farm?.name}</div>
                    </div>
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium capitalize ${h.status === "active" ? "badge-green" : h.status === "empty" ? "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400" : "badge-yellow"}`}>{h.status}</span>
                  </div>
                  <div className="space-y-2">
                    <div className="flex justify-between text-xs text-muted-foreground">
                      <span>{h.currentBirds.toLocaleString()} birds</span>
                      <span>{utilPct}% full</span>
                    </div>
                    <div className="h-2 bg-muted rounded-full overflow-hidden">
                      <div className={`h-full rounded-full transition-all ${utilPct > 90 ? "bg-red-500" : utilPct > 70 ? "bg-brand-green" : "bg-brand-gold"}`} style={{ width: `${utilPct}%` }} />
                    </div>
                    <div className="text-xs text-muted-foreground">Capacity: {h.capacity.toLocaleString()}</div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Export Modal */}
      {showExport && (
        <ExportModal
          type="production"
          onClose={() => setShowExport(false)}
          data={{
            productionLogs: MOCK_PRODUCTION_LOGS.filter(l => selectedFarm === "all" || l.farmId === selectedFarm),
            farmName: selectedFarm === "all" ? "All Farms" : MOCK_FARMS.find(f => f.id === selectedFarm)?.name || "Farm",
            period: "30-Day Report · " + new Date().toLocaleDateString("en-PH"),
          }}
        />
      )}

      {/* Farm Wizard */}
      {showFarmWizard && (
        <FarmWizard
          onClose={() => setShowFarmWizard(false)}
          onComplete={(farm: Farm, _houses: Omit<House, "id" | "farmId" | "tenantId">[], _flocks: Omit<Flock, "id" | "houseId" | "farmId" | "tenantId">[]) => {
            setShowFarmWizard(false);
            // In production, this would persist to the database
            console.log("New farm created:", farm);
          }}
        />
      )}

      {/* Log Modal */}
      {showLogModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="w-full max-w-md bg-card rounded-2xl shadow-2xl border border-border animate-fade-in-up">
            <div className="flex items-center justify-between p-6 border-b border-border">
              <h3 className="font-display font-bold text-lg text-foreground">Log Production</h3>
              <button onClick={() => setShowLogModal(false)} className="p-1.5 rounded-lg hover:bg-muted transition-colors">
                <X className="w-4 h-4 text-muted-foreground" />
              </button>
            </div>
            <form onSubmit={handleLogSubmit} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-muted-foreground mb-1.5 uppercase tracking-wide">Farm</label>
                  <select value={logForm.farmId} onChange={e => setLogForm(f => ({ ...f, farmId: e.target.value }))} className="w-full px-3 py-2.5 text-sm border border-border rounded-xl bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-brand-green">
                    {MOCK_FARMS.filter(f => f.status === "active").map(f => <option key={f.id} value={f.id}>{f.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-muted-foreground mb-1.5 uppercase tracking-wide">Date</label>
                  <input type="date" value={logForm.date} onChange={e => setLogForm(f => ({ ...f, date: e.target.value }))} className="w-full px-3 py-2.5 text-sm border border-border rounded-xl bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-brand-green" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-muted-foreground mb-1.5 uppercase tracking-wide">Eggs Collected *</label>
                  <input type="number" required value={logForm.eggsCollected} onChange={e => setLogForm(f => ({ ...f, eggsCollected: e.target.value }))} placeholder="e.g. 9,500" className="w-full px-3 py-2.5 text-sm border border-border rounded-xl bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-brand-green" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-muted-foreground mb-1.5 uppercase tracking-wide">Mortality</label>
                  <input type="number" value={logForm.mortalityCount} onChange={e => setLogForm(f => ({ ...f, mortalityCount: e.target.value }))} className="w-full px-3 py-2.5 text-sm border border-border rounded-xl bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-brand-green" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-muted-foreground mb-1.5 uppercase tracking-wide">Feed (kg) *</label>
                  <input type="number" required value={logForm.feedConsumedKg} onChange={e => setLogForm(f => ({ ...f, feedConsumedKg: e.target.value }))} placeholder="e.g. 450" className="w-full px-3 py-2.5 text-sm border border-border rounded-xl bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-brand-green" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-muted-foreground mb-1.5 uppercase tracking-wide">Water (L)</label>
                  <input type="number" value={logForm.waterConsumedL} onChange={e => setLogForm(f => ({ ...f, waterConsumedL: e.target.value }))} placeholder="e.g. 1,500" className="w-full px-3 py-2.5 text-sm border border-border rounded-xl bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-brand-green" />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-muted-foreground mb-1.5 uppercase tracking-wide">Notes</label>
                <textarea rows={2} value={logForm.notes} onChange={e => setLogForm(f => ({ ...f, notes: e.target.value }))} placeholder="Observations, anomalies, etc." className="w-full px-3 py-2.5 text-sm border border-border rounded-xl bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-brand-green resize-none" />
              </div>
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setShowLogModal(false)} className="flex-1 border border-border text-muted-foreground font-semibold py-2.5 rounded-xl hover:bg-muted transition-colors text-sm">Cancel</button>
                <button type="submit" className="flex-1 bg-brand-green text-white font-bold py-2.5 rounded-xl hover:bg-brand-green-light transition-colors text-sm flex items-center justify-center gap-2">
                  <Check className="w-4 h-4" />Save Log
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
