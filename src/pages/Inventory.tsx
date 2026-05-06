import { useState, useEffect } from "react";
import { Package, AlertTriangle, Plus, X, Check, ArrowLeftRight, Download, Trash2, Search } from "lucide-react";
import ExportModal from "@/components/features/ExportModal";
import { MOCK_FARMS } from "@/lib/mockData";
import { DbInventoryItem, inventoryDb } from "@/lib/db";
import { formatCurrency, formatDate } from "@/lib/utils";
import { toast } from "sonner";
import { supabase } from "@/lib/supabaseClient";

const CATEGORIES = ["all", "feeds", "medicine", "supplies", "eggs"] as const;

const MOCK_INV_FALLBACK: DbInventoryItem[] = [
  { id: "i1", user_id: "", farm_id: null, farm_name: "Farm Alpha", name: "Layer Mash Feed", category: "feeds", unit: "bags (50kg)", quantity: 120, min_stock: 50, unit_cost: 1200, location: "Warehouse A", updated_at: "2025-04-29" },
  { id: "i2", user_id: "", farm_id: null, farm_name: "Farm Alpha", name: "Pre-Lay Mash", category: "feeds", unit: "bags (50kg)", quantity: 35, min_stock: 40, unit_cost: 1350, location: "Warehouse A", updated_at: "2025-04-28" },
  { id: "i3", user_id: "", farm_id: null, farm_name: "Farm Beta", name: "Layer Crumble", category: "feeds", unit: "bags (50kg)", quantity: 80, min_stock: 30, unit_cost: 1100, location: "Warehouse B", updated_at: "2025-04-29" },
  { id: "i4", user_id: "", farm_id: null, farm_name: "Farm Alpha", name: "Coccidiostat", category: "medicine", unit: "vials", quantity: 24, min_stock: 10, unit_cost: 850, location: "Medicine Cabinet", updated_at: "2025-04-25" },
  { id: "i5", user_id: "", farm_id: null, farm_name: "Farm Alpha", name: "Newcastle Vaccine", category: "medicine", unit: "vials", quantity: 8, min_stock: 15, unit_cost: 320, location: "Cold Storage", updated_at: "2025-04-20" },
  { id: "i6", user_id: "", farm_id: null, farm_name: "Farm Alpha", name: "Egg Trays (30s)", category: "supplies", unit: "pcs", quantity: 2500, min_stock: 1000, unit_cost: 12, location: "Supply Room", updated_at: "2025-04-29" },
  { id: "i7", user_id: "", farm_id: null, farm_name: "Farm Beta", name: "Disinfectant", category: "supplies", unit: "liters", quantity: 45, min_stock: 20, unit_cost: 280, location: "Supply Room B", updated_at: "2025-04-27" },
  { id: "i8", user_id: "", farm_id: null, farm_name: "Farm Alpha", name: "Jumbo Eggs (ready)", category: "eggs", unit: "trays", quantity: 480, min_stock: 100, unit_cost: 210, location: "Egg Storage", updated_at: "2025-04-30" },
];

const catColors: Record<string, string> = {
  feeds: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400",
  medicine: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400",
  supplies: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400",
  eggs: "bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-400",
};

export default function Inventory() {
  const [category, setCategory] = useState<typeof CATEGORIES[number]>("all");
  const [search, setSearch] = useState("");
  const [showAdd, setShowAdd] = useState(false);
  const [showTransfer, setShowTransfer] = useState(false);
  const [showExport, setShowExport] = useState(false);
  const [items, setItems] = useState<DbInventoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ name: "", category: "feeds", unit: "", quantity: "", min_stock: "", unit_cost: "", farm_name: "Farm Alpha", location: "" });
  const [transferForm, setTransferForm] = useState({ itemId: "", fromFarm: "Farm Alpha", toFarm: "Farm Beta", quantity: "" });

  useEffect(() => {
    loadItems();
  }, []);

  async function loadItems() {
    setLoading(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { setItems(MOCK_INV_FALLBACK); setLoading(false); return; }
    const data = await inventoryDb.list().catch(() => MOCK_INV_FALLBACK);
    setItems(data.length > 0 ? data : MOCK_INV_FALLBACK);
    setLoading(false);
  }

  const filtered = items
    .filter(i => category === "all" || i.category === category)
    .filter(i => !search || i.name.toLowerCase().includes(search.toLowerCase()));

  const lowStockItems = items.filter(i => i.quantity < i.min_stock);
  const totalValue = items.reduce((s, i) => s + i.quantity * i.unit_cost, 0);

  async function handleAddItem(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const { data: { user } } = await supabase.auth.getUser();

    const newItem: Omit<DbInventoryItem, "id" | "user_id" | "updated_at"> = {
      farm_id: null, farm_name: form.farm_name,
      name: form.name, category: form.category as DbInventoryItem["category"],
      unit: form.unit, quantity: Number(form.quantity),
      min_stock: Number(form.min_stock), unit_cost: Number(form.unit_cost),
      location: form.location,
    };

    if (user) {
      const created = await inventoryDb.create(newItem).catch(err => { toast.error(err.message); return null; });
      if (created) setItems(prev => [created, ...prev]);
    } else {
      setItems(prev => [{ ...newItem, id: `i_${Date.now()}`, user_id: "", updated_at: new Date().toISOString() }, ...prev]);
    }

    toast.success(`${form.name} added to inventory`);
    setShowAdd(false);
    setForm({ name: "", category: "feeds", unit: "", quantity: "", min_stock: "", unit_cost: "", farm_name: "Farm Alpha", location: "" });
    setSaving(false);
  }

  async function handleDelete(id: string, name: string) {
    const { data: { user } } = await supabase.auth.getUser();
    if (user) await inventoryDb.delete(id).catch(() => {});
    setItems(prev => prev.filter(i => i.id !== id));
    toast.success(`${name} removed`);
  }

  function handleTransfer(e: React.FormEvent) {
    e.preventDefault();
    const item = items.find(i => i.id === transferForm.itemId);
    if (!item) return;
    if (Number(transferForm.quantity) > item.quantity) { toast.error("Transfer quantity exceeds available stock"); return; }
    setItems(prev => prev.map(i => i.id === transferForm.itemId ? { ...i, quantity: i.quantity - Number(transferForm.quantity) } : i));
    toast.success(`Transfer of ${transferForm.quantity} ${item.unit} submitted`);
    setShowTransfer(false);
  }

  return (
    <div className="space-y-8 animate-fade-in">

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-3xl font-extrabold text-foreground tracking-tight">Inventory</h2>
          <p className="text-muted-foreground text-sm mt-1 font-medium">Track feeds, medicine, supplies, and egg stock across all farms</p>
        </div>
        <div className="flex items-center gap-2.5">
          <button onClick={() => setShowExport(true)} className="inline-flex items-center gap-2 border border-border text-sm font-semibold px-4 py-2.5 rounded-2xl hover:bg-muted transition-all text-foreground hover:shadow-sm">
            <Download className="w-4 h-4" /> Export
          </button>
          <button onClick={() => setShowTransfer(true)} className="inline-flex items-center gap-2 border border-border text-sm font-semibold px-4 py-2.5 rounded-2xl hover:bg-muted transition-all text-foreground hover:shadow-sm">
            <ArrowLeftRight className="w-4 h-4" /> Transfer
          </button>
          <button onClick={() => setShowAdd(true)} className="inline-flex items-center gap-2 bg-brand-green text-white text-sm font-bold px-5 py-2.5 rounded-2xl hover:bg-[#2E7D32] transition-all shadow-glow-green hover:scale-[1.02] active:scale-95">
            <Plus className="w-4 h-4" /> Add Item
          </button>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: "Total Items", value: items.length, sub: "tracked items", color: "bg-brand-green text-white" },
          { label: "Low Stock Alerts", value: lowStockItems.length, sub: "below minimum", color: lowStockItems.length > 0 ? "bg-red-600 text-white" : "bg-card border border-border text-foreground" },
          { label: "Total Stock Value", value: formatCurrency(totalValue), sub: "current valuation", color: "bg-brand-gold text-gray-900" },
          { label: "Farms Covered", value: MOCK_FARMS.filter(f => f.status === "active").length, sub: "active locations", color: "bg-teal-700 text-white" },
        ].map(k => (
          <div key={k.label} className={`${k.color} rounded-2xl p-5 shadow-card hover:shadow-lg transition-all hover:scale-[1.01]`}>
            <div className="font-display text-xl font-extrabold">{k.value}</div>
            <div className="text-xs font-bold opacity-90 mt-0.5">{k.label}</div>
            <div className="text-xs opacity-60">{k.sub}</div>
          </div>
        ))}
      </div>

      {/* Low stock banner */}
      {lowStockItems.length > 0 && (
        <div className="bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-900/30 rounded-2xl p-4">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
            <div>
              <p className="font-bold text-red-700 dark:text-red-400 text-sm">{lowStockItems.length} items below minimum stock level</p>
              <div className="flex flex-wrap gap-2 mt-2">
                {lowStockItems.map(i => (
                  <span key={i.id} className="text-xs bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300 px-2.5 py-1 rounded-full font-semibold">
                    {i.name} ({i.quantity}/{i.min_stock} {i.unit})
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="flex gap-2.5 flex-wrap items-center">
        <div className="relative">
          <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search items…"
            className="pl-8 pr-4 py-1.5 text-sm border border-border rounded-xl bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-brand-green w-48"
          />
        </div>
        <div className="flex gap-1.5">
          {CATEGORIES.map(c => (
            <button key={c} onClick={() => setCategory(c)}
              className={`px-4 py-2 rounded-xl text-sm font-semibold capitalize transition-all ${category === c ? "bg-brand-green text-white shadow-sm" : "bg-muted text-muted-foreground hover:text-foreground"}`}>
              {c} ({c === "all" ? items.length : items.filter(i => i.category === c).length})
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="bg-card border border-border rounded-2xl shadow-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/40">
                {["Item Name", "Category", "Farm", "Qty / Unit", "Min Stock", "Unit Cost", "Total Value", "Status", "Updated", ""].map(h => (
                  <th key={h} className="text-left px-4 py-3.5 text-xs font-bold text-muted-foreground uppercase tracking-wider whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {loading ? (
                <tr><td colSpan={10} className="text-center py-10 text-muted-foreground text-sm">Loading inventory…</td></tr>
              ) : filtered.map(item => {
                const isLow = item.quantity < item.min_stock;
                const pct = item.min_stock > 0 ? Math.min((item.quantity / item.min_stock) * 100, 100) : 100;
                return (
                  <tr key={item.id} className={`hover:bg-muted/25 transition-colors group ${isLow ? "bg-red-50/30 dark:bg-red-950/10" : ""}`}>
                    <td className="px-4 py-3.5 font-bold text-foreground">{item.name}</td>
                    <td className="px-4 py-3.5">
                      <span className={`text-xs px-2.5 py-1 rounded-full font-semibold capitalize ${catColors[item.category] || "bg-gray-100 text-gray-600"}`}>{item.category}</span>
                    </td>
                    <td className="px-4 py-3.5 text-muted-foreground text-xs">{item.farm_name}</td>
                    <td className="px-4 py-3.5">
                      <span className="font-extrabold text-foreground">{item.quantity.toLocaleString()}</span>
                      <span className="text-muted-foreground ml-1 text-xs">{item.unit}</span>
                    </td>
                    <td className="px-4 py-3.5 text-muted-foreground text-xs">{item.min_stock} {item.unit}</td>
                    <td className="px-4 py-3.5 text-muted-foreground">{formatCurrency(item.unit_cost)}</td>
                    <td className="px-4 py-3.5 font-bold text-foreground">{formatCurrency(item.quantity * item.unit_cost)}</td>
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-2">
                        <div className="w-14 h-1.5 bg-muted rounded-full overflow-hidden">
                          <div className={`h-full rounded-full transition-all ${isLow ? "bg-red-500" : pct > 80 ? "bg-brand-green" : "bg-brand-gold"}`} style={{ width: `${pct}%` }} />
                        </div>
                        <span className={`text-[10px] font-black ${isLow ? "text-red-600" : "text-brand-green"}`}>{isLow ? "LOW" : "OK"}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-muted-foreground text-xs">{formatDate(item.updated_at)}</td>
                    <td className="px-4 py-3.5">
                      <button
                        onClick={() => handleDelete(item.id, item.name)}
                        className="p-1.5 rounded-lg text-muted-foreground hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30 opacity-0 group-hover:opacity-100 transition-all"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Export Modal */}
      {showExport && (
        <ExportModal type="inventory" onClose={() => setShowExport(false)} data={{ inventoryItems: items.map(i => ({ ...i, lastUpdated: i.updated_at })) }} />
      )}

      {/* Add Item Modal */}
      {showAdd && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-md bg-card rounded-3xl shadow-2xl border border-border animate-fade-in-up">
            <div className="flex items-center justify-between p-6 border-b border-border">
              <h3 className="font-display font-bold text-xl text-foreground">Add Inventory Item</h3>
              <button onClick={() => setShowAdd(false)} className="p-2 rounded-xl hover:bg-muted transition-colors"><X className="w-4 h-4 text-muted-foreground" /></button>
            </div>
            <form onSubmit={handleAddItem} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-bold text-muted-foreground mb-1.5 uppercase tracking-wider">Item Name *</label>
                <input required value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="e.g. Layer Mash Feed" className="w-full px-4 py-3 text-sm border border-border rounded-xl bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-brand-green" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-muted-foreground mb-1.5 uppercase tracking-wider">Category</label>
                  <select value={form.category} onChange={e => setForm(f => ({ ...f, category: e.target.value }))} className="w-full px-3 py-3 text-sm border border-border rounded-xl bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-brand-green">
                    <option value="feeds">Feeds</option><option value="medicine">Medicine</option>
                    <option value="supplies">Supplies</option><option value="eggs">Eggs</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-muted-foreground mb-1.5 uppercase tracking-wider">Farm</label>
                  <select value={form.farm_name} onChange={e => setForm(f => ({ ...f, farm_name: e.target.value }))} className="w-full px-3 py-3 text-sm border border-border rounded-xl bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-brand-green">
                    {MOCK_FARMS.map(f => <option key={f.id}>{f.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-muted-foreground mb-1.5 uppercase tracking-wider">Quantity *</label>
                  <input required type="number" value={form.quantity} onChange={e => setForm(f => ({ ...f, quantity: e.target.value }))} className="w-full px-3 py-3 text-sm border border-border rounded-xl bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-brand-green" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-muted-foreground mb-1.5 uppercase tracking-wider">Unit</label>
                  <input value={form.unit} onChange={e => setForm(f => ({ ...f, unit: e.target.value }))} placeholder="bags, vials, pcs…" className="w-full px-3 py-3 text-sm border border-border rounded-xl bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-brand-green" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-muted-foreground mb-1.5 uppercase tracking-wider">Min Stock</label>
                  <input type="number" value={form.min_stock} onChange={e => setForm(f => ({ ...f, min_stock: e.target.value }))} className="w-full px-3 py-3 text-sm border border-border rounded-xl bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-brand-green" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-muted-foreground mb-1.5 uppercase tracking-wider">Unit Cost (₱)</label>
                  <input type="number" value={form.unit_cost} onChange={e => setForm(f => ({ ...f, unit_cost: e.target.value }))} className="w-full px-3 py-3 text-sm border border-border rounded-xl bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-brand-green" />
                </div>
                <div className="col-span-2">
                  <label className="block text-xs font-bold text-muted-foreground mb-1.5 uppercase tracking-wider">Storage Location</label>
                  <input value={form.location} onChange={e => setForm(f => ({ ...f, location: e.target.value }))} placeholder="e.g. Warehouse A" className="w-full px-3 py-3 text-sm border border-border rounded-xl bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-brand-green" />
                </div>
              </div>
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setShowAdd(false)} className="flex-1 border border-border text-muted-foreground font-semibold py-3 rounded-xl hover:bg-muted text-sm transition-all">Cancel</button>
                <button type="submit" disabled={saving} className="flex-1 bg-brand-green text-white font-bold py-3 rounded-xl hover:bg-[#2E7D32] text-sm flex items-center justify-center gap-2 transition-all disabled:opacity-50">
                  <Check className="w-4 h-4" />{saving ? "Saving…" : "Add Item"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Transfer Modal */}
      {showTransfer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-md bg-card rounded-3xl shadow-2xl border border-border animate-fade-in-up">
            <div className="flex items-center justify-between p-6 border-b border-border">
              <h3 className="font-display font-bold text-xl text-foreground">Stock Transfer</h3>
              <button onClick={() => setShowTransfer(false)} className="p-2 rounded-xl hover:bg-muted transition-colors"><X className="w-4 h-4 text-muted-foreground" /></button>
            </div>
            <form onSubmit={handleTransfer} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-bold text-muted-foreground mb-1.5 uppercase tracking-wider">Item to Transfer</label>
                <select required value={transferForm.itemId} onChange={e => setTransferForm(f => ({ ...f, itemId: e.target.value }))} className="w-full px-3 py-3 text-sm border border-border rounded-xl bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-brand-green">
                  <option value="">Select item…</option>
                  {items.map(i => <option key={i.id} value={i.id}>{i.name} ({i.quantity} {i.unit})</option>)}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-muted-foreground mb-1.5 uppercase tracking-wider">From Farm</label>
                  <select value={transferForm.fromFarm} onChange={e => setTransferForm(f => ({ ...f, fromFarm: e.target.value }))} className="w-full px-3 py-3 text-sm border border-border rounded-xl bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-brand-green">
                    {MOCK_FARMS.map(f => <option key={f.id}>{f.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-muted-foreground mb-1.5 uppercase tracking-wider">To Farm</label>
                  <select value={transferForm.toFarm} onChange={e => setTransferForm(f => ({ ...f, toFarm: e.target.value }))} className="w-full px-3 py-3 text-sm border border-border rounded-xl bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-brand-green">
                    {MOCK_FARMS.map(f => <option key={f.id}>{f.name}</option>)}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-muted-foreground mb-1.5 uppercase tracking-wider">Quantity *</label>
                <input required type="number" value={transferForm.quantity} onChange={e => setTransferForm(f => ({ ...f, quantity: e.target.value }))} className="w-full px-4 py-3 text-sm border border-border rounded-xl bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-brand-green" />
              </div>
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setShowTransfer(false)} className="flex-1 border border-border text-muted-foreground font-semibold py-3 rounded-xl hover:bg-muted text-sm transition-all">Cancel</button>
                <button type="submit" className="flex-1 bg-brand-green text-white font-bold py-3 rounded-xl hover:bg-[#2E7D32] text-sm transition-all">Submit Transfer</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
