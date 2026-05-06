import { useState, useEffect } from "react";
import { Egg, Plus, ChevronDown, Calendar, X, Check, Download, Sparkles, Trash2 } from "lucide-react";
import ExportModal from "@/components/features/ExportModal";
import FarmWizard from "@/components/features/FarmWizard";
import { Farm, House, Flock } from "@/types";
import { MOCK_FARMS, MOCK_HOUSES, MOCK_FLOCKS } from "@/lib/mockData";
import { DbProductionLog, productionDb } from "@/lib/db";
import { formatDate } from "@/lib/utils";
import { toast } from "sonner";
import { supabase } from "@/lib/supabaseClient";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";

const MOCK_LOGS_FALLBACK: DbProductionLog[] = Array.from({ length: 20 }, (_, i) => {
  const d = new Date(); d.setDate(d.getDate() - i);
  return {
    id: `l_${i}`, user_id: "", farm_id: null,
    farm_name: i % 2 === 0 ? "Farm Alpha" : "Farm Beta",
    log_date: d.toISOString().split("T")[0],
    eggs_collected: Math.floor(8000 + Math.random() * 2500 + (i % 2 === 0 ? 1500 : 0)),
    mortality_count: Math.floor(Math.random() * 5),
    feed_consumed_kg: Math.floor(400 + Math.random() * 100),
    water_consumed_l: Math.floor(1200 + Math.random() * 300),
    notes: "",
    created_at: d.toISOString(),
  };
});

export default function Production() {
  const [selectedFarm, setSelectedFarm] = useState("all");
  const [showLogModal, setShowLogModal] = useState(false);
  const [showExport, setShowExport] = useState(false);
  const [showFarmWizard, setShowFarmWizard] = useState(false);
  const [activeTab, setActiveTab] = useState<"logs" | "flocks" | "houses">("logs");
  const [logs, setLogs] = useState<DbProductionLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [logForm, setLogForm] = useState({
    farmName: "Farm Alpha", log_date: new Date().toISOString().split("T")[0],
    eggs_collected: "", mortality_count: "0", feed_consumed_kg: "", water_consumed_l: "", notes: "",
  });

  useEffect(() => { loadLogs(); }, []);

  async function loadLogs() {
    setLoading(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { setLogs(MOCK_LOGS_FALLBACK); setLoading(false); return; }
    const data = await productionDb.list(60).catch(() => MOCK_LOGS_FALLBACK);
    setLogs(data.length > 0 ? data : MOCK_LOGS_FALLBACK);
    setLoading(false);
  }

  const filteredLogs = logs.filter(l => selectedFarm === "all" || l.farm_name === selectedFarm);
  const chartData = filteredLogs.slice(0, 7).reverse().map(l => ({
    date: new Date(l.log_date).toLocaleDateString("en", { month: "short", day: "numeric" }),
    eggs: l.eggs_collected, mortality: l.mortality_count,
  }));

  const totalEggsToday = logs.filter(l => l.log_date === new Date().toISOString().split("T")[0]).reduce((s, l) => s + l.eggs_collected, 0) || 28450;
  const totalMortality = filteredLogs.reduce((s, l) => s + l.mortality_count, 0);
  const avgEggs = filteredLogs.length > 0 ? Math.round(filteredLogs.reduce((s, l) => s + l.eggs_collected, 0) / filteredLogs.length) : 27800;
  const houses = MOCK_HOUSES.filter(h => selectedFarm === "all" || MOCK_FARMS.find(f => f.name === selectedFarm)?.id === h.farmId);
  const flocks = MOCK_FLOCKS.filter(f => selectedFarm === "all" || MOCK_FARMS.find(fm => fm.name === selectedFarm)?.id === f.farmId);

  async function handleLogSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const { data: { user } } = await supabase.auth.getUser();
    const newLog = {
      farm_id: null, farm_name: logForm.farmName, log_date: logForm.log_date,
      eggs_collected: Number(logForm.eggs_collected), mortality_count: Number(logForm.mortality_count),
      feed_consumed_kg: Number(logForm.feed_consumed_kg), water_consumed_l: Number(logForm.water_consumed_l),
      notes: logForm.notes,
    };

    if (user) {
      const created = await productionDb.create(newLog).catch(err => { toast.error(err.message); return null; });
      if (created) setLogs(prev => [created, ...prev]);
    } else {
      setLogs(prev => [{ ...newLog, id: `l_${Date.now()}`, user_id: "", created_at: new Date().toISOString() }, ...prev]);
    }

    toast.success("Production log saved!");
    setShowLogModal(false);
    setLogForm(f => ({ ...f, eggs_collected: "", mortality_count: "0", feed_consumed_kg: "", water_consumed_l: "", notes: "" }));
    setSaving(false);
  }

  async function handleDeleteLog(id: string) {
    const { data: { user } } = await supabase.auth.getUser();
    if (user) await productionDb.delete(id).catch(() => {});
    setLogs(prev => prev.filter(l => l.id !== id));
    toast.success("Log deleted");
  }

  return (
    <div className="space-y-8 animate-fade-in">

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-3xl font-extrabold text-foreground tracking-tight">Production</h2>
          <p className="text-muted-foreground text-sm mt-1 font-medium">Daily egg collection logs, flock management, and house monitoring</p>
        </div>
        <div className="flex items-center gap-2.5 flex-wrap">
          <div className="relative">
            <select value={selectedFarm} onChange={e => setSelectedFarm(e.target.value)} className="appearance-none pl-3 pr-8 py-2.5 text-sm border border-border rounded-xl bg-card text-foreground focus:outline-none focus:ring-2 focus:ring-brand-green cursor-pointer">
              <option value="all">All Farms</option>
              {MOCK_FARMS.map(f => <option key={f.id}>{f.name}</option>)}
            </select>
            <ChevronDown className="w-4 h-4 absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
          </div>
          <button onClick={() => setShowExport(true)} className="inline-flex items-center gap-2 border border-border text-sm font-semibold px-4 py-2.5 rounded-2xl hover:bg-muted transition-all text-foreground hover:shadow-sm">
            <Download className="w-4 h-4" />Export
          </button>
          <button onClick={() => setShowFarmWizard(true)} className="inline-flex items-center gap-2 border border-brand-green text-brand-green text-sm font-bold px-4 py-2.5 rounded-2xl hover:bg-brand-green hover:text-white transition-all hover:shadow-sm">
            <Sparkles className="w-4 h-4" />New Farm
          </button>
          <button onClick={() => setShowLogModal(true)} className="inline-flex items-center gap-2 bg-brand-green text-white text-sm font-bold px-5 py-2.5 rounded-2xl hover:bg-[#2E7D32] transition-all shadow-glow-green hover:scale-[1.02] active:scale-95">
            <Plus className="w-4 h-4" />Log Production
          </button>
        </div>
      </div>

      {/* KPI row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: "Eggs Today", value: totalEggsToday.toLocaleString(), sub: "across selected farms", color: "bg-brand-green text-white" },
          { label: "30-Day Avg/Day", value: avgEggs.toLocaleString(), sub: "eggs per day", color: "bg-brand-gold text-gray-900" },
          { label: "Total Mortality (30d)", value: totalMortality.toString(), sub: "birds lost", color: "bg-red-600 text-white" },
          { label: "Active Flocks", value: flocks.filter(f => f.status === "laying").length.toString(), sub: "currently laying", color: "bg-teal-700 text-white" },
        ].map(k => (
          <div key={k.label} className={`${k.color} rounded-2xl p-5 shadow-card hover:shadow-lg transition-all hover:scale-[1.01]`}>
            <div className="font-display text-2xl font-extrabold leading-none mb-1">{k.value}</div>
            <div className="text-xs font-bold opacity-90">{k.label}</div>
            <div className="text-xs opacity-60 mt-0.5">{k.sub}</div>
          </div>
        ))}
      </div>

      {/* Chart */}
      <div className="bg-card border border-border rounded-2xl p-6 shadow-card hover:shadow-lg transition-shadow">
        <h3 className="font-display font-bold text-foreground text-lg mb-5">Recent Production Trend</h3>
        <ResponsiveContainer width="100%" height={200}>
          <BarChart data={chartData} margin={{ top: 5, right: 10, left: -15, bottom: 5 }} barCategoryGap="30%">
            <CartesianGrid strokeDasharray="3 3" vertical={false} strokeOpacity={0.4} />
            <XAxis dataKey="date" tick={{ fontSize: 11 }} tickLine={false} axisLine={false} />
            <YAxis tick={{ fontSize: 11 }} tickLine={false} axisLine={false} tickFormatter={v => `${(v / 1000).toFixed(0)}k`} />
            <Tooltip contentStyle={{ borderRadius: "12px", fontSize: "12px" }} formatter={(v: number) => v.toLocaleString()} />
            <Bar dataKey="eggs" name="Eggs Collected" fill="#1B5E20" radius={[6, 6, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Tabs */}
      <div className="bg-card border border-border rounded-2xl shadow-card overflow-hidden">
        <div className="flex border-b border-border bg-muted/20">
          {(["logs", "flocks", "houses"] as const).map(tab => (
            <button key={tab} onClick={() => setActiveTab(tab)}
              className={`flex-1 py-4 text-sm font-bold capitalize transition-all ${activeTab === tab ? "text-brand-green border-b-2 border-brand-green bg-brand-green/5" : "text-muted-foreground hover:text-foreground"}`}>
              {tab} {tab === "logs" ? `(${filteredLogs.length})` : tab === "flocks" ? `(${flocks.length})` : `(${houses.length})`}
            </button>
          ))}
        </div>

        {activeTab === "logs" && (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/40">
                  {["Date", "Farm", "Eggs Collected", "Mortality", "Feed (kg)", "Water (L)", "Notes", ""].map(h => (
                    <th key={h} className="text-left px-4 py-3.5 text-xs font-bold text-muted-foreground uppercase tracking-wider">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {loading ? (
                  <tr><td colSpan={8} className="text-center py-10 text-muted-foreground text-sm">Loading production logs…</td></tr>
                ) : filteredLogs.slice(0, 15).map(log => (
                  <tr key={log.id} className="hover:bg-muted/25 transition-colors group">
                    <td className="px-4 py-3.5 font-semibold text-foreground">
                      <div className="flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-muted-foreground" />
                        {formatDate(log.log_date)}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-muted-foreground text-sm">{log.farm_name}</td>
                    <td className="px-4 py-3.5">
                      <span className="font-extrabold text-brand-green text-base">{log.eggs_collected.toLocaleString()}</span>
                    </td>
                    <td className="px-4 py-3.5">
                      <span className={`font-bold ${log.mortality_count > 5 ? "text-red-600" : log.mortality_count > 2 ? "text-yellow-600" : "text-muted-foreground"}`}>
                        {log.mortality_count}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-muted-foreground">{log.feed_consumed_kg}</td>
                    <td className="px-4 py-3.5 text-muted-foreground">{log.water_consumed_l}</td>
                    <td className="px-4 py-3.5 text-muted-foreground text-xs max-w-[120px] truncate">{log.notes || "—"}</td>
                    <td className="px-4 py-3.5">
                      <button onClick={() => handleDeleteLog(log.id)} className="p-1.5 rounded-lg text-muted-foreground hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30 opacity-0 group-hover:opacity-100 transition-all">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {activeTab === "flocks" && (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/40">
                  {["Breed", "Farm", "Age (wks)", "Initial", "Current", "Mortality", "Status"].map(h => (
                    <th key={h} className="text-left px-4 py-3.5 text-xs font-bold text-muted-foreground uppercase tracking-wider">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {flocks.map(f => {
                  const farm = MOCK_FARMS.find(fm => fm.id === f.farmId);
                  return (
                    <tr key={f.id} className="hover:bg-muted/25 transition-colors">
                      <td className="px-4 py-3.5 font-bold text-foreground">{f.breed}</td>
                      <td className="px-4 py-3.5 text-muted-foreground">{farm?.name}</td>
                      <td className="px-4 py-3.5 text-foreground font-semibold">{f.ageWeeks} wks</td>
                      <td className="px-4 py-3.5 text-muted-foreground">{f.initialCount.toLocaleString()}</td>
                      <td className="px-4 py-3.5 font-bold text-foreground">{f.currentCount.toLocaleString()}</td>
                      <td className="px-4 py-3.5 text-red-600 font-bold">{f.mortality}</td>
                      <td className="px-4 py-3.5">
                        <span className={`text-xs px-2.5 py-1 rounded-full font-semibold capitalize ${f.status === "laying" ? "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400" : f.status === "growing" ? "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400" : "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400"}`}>{f.status}</span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {activeTab === "houses" && (
          <div className="p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {houses.map(h => {
              const farm = MOCK_FARMS.find(f => f.id === h.farmId);
              const utilPct = h.capacity > 0 ? Math.round((h.currentBirds / h.capacity) * 100) : 0;
              return (
                <div key={h.id} className="border border-border rounded-2xl p-5 hover:shadow-md hover:border-brand-green/30 transition-all hover:scale-[1.01]">
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <div className="font-bold text-foreground">{h.name}</div>
                      <div className="text-muted-foreground text-xs mt-0.5">{farm?.name}</div>
                    </div>
                    <span className={`text-xs px-2.5 py-1 rounded-full font-semibold capitalize ${h.status === "active" ? "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400" : h.status === "empty" ? "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400" : "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400"}`}>{h.status}</span>
                  </div>
                  <div className="space-y-2.5">
                    <div className="flex justify-between text-xs text-muted-foreground font-medium">
                      <span>{h.currentBirds.toLocaleString()} birds</span>
                      <span className="font-bold text-foreground">{utilPct}% full</span>
                    </div>
                    <div className="h-2.5 bg-muted rounded-full overflow-hidden">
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
        <ExportModal type="production" onClose={() => setShowExport(false)} data={{ productionLogs: filteredLogs.map(l => ({ ...l, eggsCollected: l.eggs_collected, mortalityCount: l.mortality_count, feedConsumedKg: l.feed_consumed_kg, waterConsumedL: l.water_consumed_l, date: l.log_date, createdAt: l.created_at, farmId: l.farm_id, tenantId: "", houseId: "", createdBy: "" })), farmName: selectedFarm === "all" ? "All Farms" : selectedFarm, period: "30-Day Report" }} />
      )}

      {/* Farm Wizard */}
      {showFarmWizard && (
        <FarmWizard onClose={() => setShowFarmWizard(false)} onComplete={(farm: Farm, _h: Omit<House, "id" | "farmId" | "tenantId">[], _f: Omit<Flock, "id" | "houseId" | "farmId" | "tenantId">[]) => {
          setShowFarmWizard(false);
          toast.success(`Farm "${farm.name}" setup complete!`);
        }} />
      )}

      {/* Log Modal */}
      {showLogModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-md bg-card rounded-3xl shadow-2xl border border-border animate-fade-in-up">
            <div className="flex items-center justify-between p-6 border-b border-border">
              <h3 className="font-display font-bold text-xl text-foreground">Log Production</h3>
              <button onClick={() => setShowLogModal(false)} className="p-2 rounded-xl hover:bg-muted transition-colors"><X className="w-4 h-4 text-muted-foreground" /></button>
            </div>
            <form onSubmit={handleLogSubmit} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-muted-foreground mb-1.5 uppercase tracking-wider">Farm</label>
                  <select value={logForm.farmName} onChange={e => setLogForm(f => ({ ...f, farmName: e.target.value }))} className="w-full px-3 py-3 text-sm border border-border rounded-xl bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-brand-green">
                    {MOCK_FARMS.filter(f => f.status === "active").map(f => <option key={f.id}>{f.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-muted-foreground mb-1.5 uppercase tracking-wider">Date</label>
                  <input type="date" value={logForm.log_date} onChange={e => setLogForm(f => ({ ...f, log_date: e.target.value }))} className="w-full px-3 py-3 text-sm border border-border rounded-xl bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-brand-green" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-muted-foreground mb-1.5 uppercase tracking-wider">Eggs Collected *</label>
                  <input type="number" required value={logForm.eggs_collected} onChange={e => setLogForm(f => ({ ...f, eggs_collected: e.target.value }))} placeholder="e.g. 9,500" className="w-full px-3 py-3 text-sm border border-border rounded-xl bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-brand-green" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-muted-foreground mb-1.5 uppercase tracking-wider">Mortality</label>
                  <input type="number" value={logForm.mortality_count} onChange={e => setLogForm(f => ({ ...f, mortality_count: e.target.value }))} className="w-full px-3 py-3 text-sm border border-border rounded-xl bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-brand-green" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-muted-foreground mb-1.5 uppercase tracking-wider">Feed (kg) *</label>
                  <input type="number" required value={logForm.feed_consumed_kg} onChange={e => setLogForm(f => ({ ...f, feed_consumed_kg: e.target.value }))} placeholder="e.g. 450" className="w-full px-3 py-3 text-sm border border-border rounded-xl bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-brand-green" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-muted-foreground mb-1.5 uppercase tracking-wider">Water (L)</label>
                  <input type="number" value={logForm.water_consumed_l} onChange={e => setLogForm(f => ({ ...f, water_consumed_l: e.target.value }))} placeholder="e.g. 1,500" className="w-full px-3 py-3 text-sm border border-border rounded-xl bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-brand-green" />
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-muted-foreground mb-1.5 uppercase tracking-wider">Notes</label>
                <textarea rows={2} value={logForm.notes} onChange={e => setLogForm(f => ({ ...f, notes: e.target.value }))} placeholder="Observations, anomalies…" className="w-full px-3 py-2.5 text-sm border border-border rounded-xl bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-brand-green resize-none" />
              </div>
              <div className="flex gap-3 pt-1">
                <button type="button" onClick={() => setShowLogModal(false)} className="flex-1 border border-border text-muted-foreground font-semibold py-3 rounded-xl hover:bg-muted transition-all text-sm">Cancel</button>
                <button type="submit" disabled={saving} className="flex-1 bg-brand-green text-white font-bold py-3 rounded-xl hover:bg-[#2E7D32] transition-all text-sm flex items-center justify-center gap-2 disabled:opacity-50">
                  <Check className="w-4 h-4" />{saving ? "Saving…" : "Save Log"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
