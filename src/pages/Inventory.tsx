import { useState } from "react";
import { Package, AlertTriangle, Plus, X, Check, ArrowLeftRight, Download } from "lucide-react";
import ExportModal from "@/components/features/ExportModal";
import { MOCK_INVENTORY, MOCK_FARMS } from "@/lib/mockData";
import { InventoryItem } from "@/types";
import { formatCurrency, formatDate } from "@/lib/utils";
import { toast } from "sonner";

const CATEGORIES = ["all", "feeds", "medicine", "supplies", "eggs"] as const;

export default function Inventory() {
  const [category, setCategory] = useState<typeof CATEGORIES[number]>("all");
  const [showAdd, setShowAdd] = useState(false);
  const [showTransfer, setShowTransfer] = useState(false);
  const [items, setItems] = useState<InventoryItem[]>(MOCK_INVENTORY);
  const [showExport, setShowExport] = useState(false);
  const [form, setForm] = useState({ name: "", category: "feeds", unit: "", quantity: "", minStock: "", unitCost: "", farmId: "farm_001", location: "" });
  const [transferForm, setTransferForm] = useState({ itemId: "", fromFarmId: "farm_001", toFarmId: "farm_002", quantity: "" });

  const filtered = items.filter(i => category === "all" || i.category === category);
  const lowStockItems = items.filter(i => i.quantity < i.minStock);
  const totalValue = items.reduce((s, i) => s + i.quantity * i.unitCost, 0);

  function handleAddItem(e: React.FormEvent) {
    e.preventDefault();
    const newItem: InventoryItem = {
      id: `inv_${Date.now()}`,
      tenantId: "ten_001",
      farmId: form.farmId,
      name: form.name,
      category: form.category as InventoryItem["category"],
      unit: form.unit,
      quantity: Number(form.quantity),
      minStock: Number(form.minStock),
      unitCost: Number(form.unitCost),
      location: form.location,
      lastUpdated: new Date().toISOString().split("T")[0],
    };
    setItems(prev => [...prev, newItem]);
    toast.success(`${form.name} added to inventory`);
    setShowAdd(false);
    setForm({ name: "", category: "feeds", unit: "", quantity: "", minStock: "", unitCost: "", farmId: "farm_001", location: "" });
  }

  function handleTransfer(e: React.FormEvent) {
    e.preventDefault();
    const item = items.find(i => i.id === transferForm.itemId);
    if (!item) return;
    if (Number(transferForm.quantity) > item.quantity) {
      toast.error("Transfer quantity exceeds available stock");
      return;
    }
    setItems(prev => prev.map(i => i.id === transferForm.itemId ? { ...i, quantity: i.quantity - Number(transferForm.quantity) } : i));
    toast.success(`Transfer of ${transferForm.quantity} ${item.unit} submitted for approval`);
    setShowTransfer(false);
  }

  const catColors: Record<string, string> = {
    feeds: "badge-green", medicine: "badge-yellow", supplies: "badge-blue", eggs: "bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-400",
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-foreground">Inventory</h2>
          <p className="text-muted-foreground text-sm mt-0.5">Track feeds, medicine, supplies, and egg stock across all farms</p>
        </div>
        <div className="flex items-center gap-3">
          <button onClick={() => setShowExport(true)} className="inline-flex items-center gap-2 border border-border text-sm font-medium px-4 py-2.5 rounded-xl hover:bg-muted transition-colors text-foreground">
            <Download className="w-4 h-4" /> Export Audit
          </button>
          <button onClick={() => setShowTransfer(true)} className="inline-flex items-center gap-2 border border-border text-sm font-medium px-4 py-2.5 rounded-xl hover:bg-muted transition-colors text-foreground">
            <ArrowLeftRight className="w-4 h-4" /> Transfer
          </button>
          <button onClick={() => setShowAdd(true)} className="inline-flex items-center gap-2 bg-brand-green text-white text-sm font-semibold px-4 py-2.5 rounded-xl hover:bg-brand-green-light transition-colors">
            <Plus className="w-4 h-4" /> Add Item
          </button>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: "Total Items", value: items.length, color: "bg-brand-green text-white" },
          { label: "Low Stock Alerts", value: lowStockItems.length, color: lowStockItems.length > 0 ? "bg-red-600 text-white" : "bg-card border border-border text-foreground" },
          { label: "Total Stock Value", value: formatCurrency(totalValue), color: "bg-brand-gold text-gray-900" },
          { label: "Farms Covered", value: MOCK_FARMS.filter(f => f.status === "active").length, color: "bg-teal-700 text-white" },
        ].map(k => (
          <div key={k.label} className={`${k.color} rounded-2xl p-4 shadow-card`}>
            <div className="text-2xl font-display font-extrabold">{k.value}</div>
            <div className="text-xs font-medium opacity-80 mt-0.5">{k.label}</div>
          </div>
        ))}
      </div>

      {/* Low stock banner */}
      {lowStockItems.length > 0 && (
        <div className="bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-900/30 rounded-2xl p-4">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-red-700 dark:text-red-400 text-sm">Low Stock Alert — {lowStockItems.length} items below minimum</p>
              <div className="flex flex-wrap gap-2 mt-2">
                {lowStockItems.map(i => (
                  <span key={i.id} className="text-xs bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300 px-2.5 py-1 rounded-full font-medium">
                    {i.name} ({i.quantity}/{i.minStock} {i.unit})
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Category tabs */}
      <div className="flex gap-2 flex-wrap">
        {CATEGORIES.map(c => (
          <button key={c} onClick={() => setCategory(c)}
            className={`px-4 py-1.5 rounded-lg text-sm font-medium capitalize transition-colors ${category === c ? "bg-brand-green text-white" : "bg-muted text-muted-foreground hover:text-foreground"}`}>
            {c} {c === "all" ? `(${items.length})` : `(${items.filter(i => i.category === c).length})`}
          </button>
        ))}
      </div>

      {/* Table */}
      <div className="bg-card border border-border rounded-2xl shadow-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-muted/50">
              <tr>{["Item Name", "Category", "Farm", "Qty / Unit", "Min Stock", "Unit Cost", "Total Value", "Status", "Last Updated"].map(h => (
                <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide whitespace-nowrap">{h}</th>
              ))}</tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filtered.map(item => {
                const farm = MOCK_FARMS.find(f => f.id === item.farmId);
                const isLow = item.quantity < item.minStock;
                const pct = Math.min((item.quantity / item.minStock) * 100, 100);
                return (
                  <tr key={item.id} className={`hover:bg-muted/30 transition-colors ${isLow ? "bg-red-50/50 dark:bg-red-950/10" : ""}`}>
                    <td className="px-4 py-3 font-semibold text-foreground">{item.name}</td>
                    <td className="px-4 py-3">
                      <span className={`text-xs px-2.5 py-1 rounded-full font-medium capitalize ${catColors[item.category] || "bg-gray-100 text-gray-600"}`}>{item.category}</span>
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">{farm?.name}</td>
                    <td className="px-4 py-3">
                      <span className="font-bold text-foreground">{item.quantity.toLocaleString()}</span>
                      <span className="text-muted-foreground ml-1">{item.unit}</span>
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">{item.minStock} {item.unit}</td>
                    <td className="px-4 py-3 text-muted-foreground">{formatCurrency(item.unitCost)}</td>
                    <td className="px-4 py-3 font-semibold text-foreground">{formatCurrency(item.quantity * item.unitCost)}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div className="w-16 h-1.5 bg-muted rounded-full overflow-hidden">
                          <div className={`h-full rounded-full ${isLow ? "bg-red-500" : pct > 80 ? "bg-brand-green" : "bg-brand-gold"}`} style={{ width: `${pct}%` }} />
                        </div>
                        <span className={`text-[10px] font-bold ${isLow ? "text-red-600" : "text-brand-green"}`}>{isLow ? "LOW" : "OK"}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-muted-foreground text-xs">{formatDate(item.lastUpdated)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Export Modal */}
      {showExport && (
        <ExportModal
          type="inventory"
          onClose={() => setShowExport(false)}
          data={{ inventoryItems: items }}
        />
      )}

      {/* Add Item Modal */}
      {showAdd && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="w-full max-w-md bg-card rounded-2xl shadow-2xl border border-border animate-fade-in-up">
            <div className="flex items-center justify-between p-6 border-b border-border">
              <h3 className="font-display font-bold text-lg text-foreground">Add Inventory Item</h3>
              <button onClick={() => setShowAdd(false)} className="p-1.5 rounded-lg hover:bg-muted transition-colors"><X className="w-4 h-4 text-muted-foreground" /></button>
            </div>
            <form onSubmit={handleAddItem} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="col-span-2">
                  <label className="block text-xs font-semibold text-muted-foreground mb-1.5 uppercase tracking-wide">Item Name *</label>
                  <input required value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="e.g. Layer Mash Feed" className="w-full px-3 py-2.5 text-sm border border-border rounded-xl bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-brand-green" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-muted-foreground mb-1.5 uppercase tracking-wide">Category</label>
                  <select value={form.category} onChange={e => setForm(f => ({ ...f, category: e.target.value }))} className="w-full px-3 py-2.5 text-sm border border-border rounded-xl bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-brand-green">
                    <option value="feeds">Feeds</option>
                    <option value="medicine">Medicine</option>
                    <option value="supplies">Supplies</option>
                    <option value="eggs">Eggs</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-muted-foreground mb-1.5 uppercase tracking-wide">Farm</label>
                  <select value={form.farmId} onChange={e => setForm(f => ({ ...f, farmId: e.target.value }))} className="w-full px-3 py-2.5 text-sm border border-border rounded-xl bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-brand-green">
                    {MOCK_FARMS.map(f => <option key={f.id} value={f.id}>{f.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-muted-foreground mb-1.5 uppercase tracking-wide">Quantity *</label>
                  <input required type="number" value={form.quantity} onChange={e => setForm(f => ({ ...f, quantity: e.target.value }))} className="w-full px-3 py-2.5 text-sm border border-border rounded-xl bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-brand-green" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-muted-foreground mb-1.5 uppercase tracking-wide">Unit</label>
                  <input value={form.unit} onChange={e => setForm(f => ({ ...f, unit: e.target.value }))} placeholder="bags, vials, pcs..." className="w-full px-3 py-2.5 text-sm border border-border rounded-xl bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-brand-green" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-muted-foreground mb-1.5 uppercase tracking-wide">Min Stock</label>
                  <input type="number" value={form.minStock} onChange={e => setForm(f => ({ ...f, minStock: e.target.value }))} className="w-full px-3 py-2.5 text-sm border border-border rounded-xl bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-brand-green" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-muted-foreground mb-1.5 uppercase tracking-wide">Unit Cost (₱)</label>
                  <input type="number" value={form.unitCost} onChange={e => setForm(f => ({ ...f, unitCost: e.target.value }))} className="w-full px-3 py-2.5 text-sm border border-border rounded-xl bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-brand-green" />
                </div>
                <div className="col-span-2">
                  <label className="block text-xs font-semibold text-muted-foreground mb-1.5 uppercase tracking-wide">Storage Location</label>
                  <input value={form.location} onChange={e => setForm(f => ({ ...f, location: e.target.value }))} placeholder="e.g. Warehouse A" className="w-full px-3 py-2.5 text-sm border border-border rounded-xl bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-brand-green" />
                </div>
              </div>
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setShowAdd(false)} className="flex-1 border border-border text-muted-foreground font-semibold py-2.5 rounded-xl hover:bg-muted text-sm">Cancel</button>
                <button type="submit" className="flex-1 bg-brand-green text-white font-bold py-2.5 rounded-xl hover:bg-brand-green-light text-sm flex items-center justify-center gap-2"><Check className="w-4 h-4" />Add Item</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Transfer Modal */}
      {showTransfer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="w-full max-w-md bg-card rounded-2xl shadow-2xl border border-border animate-fade-in-up">
            <div className="flex items-center justify-between p-6 border-b border-border">
              <h3 className="font-display font-bold text-lg text-foreground">Stock Transfer</h3>
              <button onClick={() => setShowTransfer(false)} className="p-1.5 rounded-lg hover:bg-muted transition-colors"><X className="w-4 h-4 text-muted-foreground" /></button>
            </div>
            <form onSubmit={handleTransfer} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-muted-foreground mb-1.5 uppercase tracking-wide">Item to Transfer</label>
                <select required value={transferForm.itemId} onChange={e => setTransferForm(f => ({ ...f, itemId: e.target.value }))} className="w-full px-3 py-2.5 text-sm border border-border rounded-xl bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-brand-green">
                  <option value="">Select item...</option>
                  {items.map(i => <option key={i.id} value={i.id}>{i.name} ({i.quantity} {i.unit})</option>)}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-muted-foreground mb-1.5 uppercase tracking-wide">From Farm</label>
                  <select value={transferForm.fromFarmId} onChange={e => setTransferForm(f => ({ ...f, fromFarmId: e.target.value }))} className="w-full px-3 py-2.5 text-sm border border-border rounded-xl bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-brand-green">
                    {MOCK_FARMS.map(f => <option key={f.id} value={f.id}>{f.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-muted-foreground mb-1.5 uppercase tracking-wide">To Farm</label>
                  <select value={transferForm.toFarmId} onChange={e => setTransferForm(f => ({ ...f, toFarmId: e.target.value }))} className="w-full px-3 py-2.5 text-sm border border-border rounded-xl bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-brand-green">
                    {MOCK_FARMS.map(f => <option key={f.id} value={f.id}>{f.name}</option>)}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-muted-foreground mb-1.5 uppercase tracking-wide">Quantity *</label>
                <input required type="number" value={transferForm.quantity} onChange={e => setTransferForm(f => ({ ...f, quantity: e.target.value }))} className="w-full px-3 py-2.5 text-sm border border-border rounded-xl bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-brand-green" />
              </div>
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setShowTransfer(false)} className="flex-1 border border-border text-muted-foreground font-semibold py-2.5 rounded-xl hover:bg-muted text-sm">Cancel</button>
                <button type="submit" className="flex-1 bg-brand-green text-white font-bold py-2.5 rounded-xl hover:bg-brand-green-light text-sm">Submit Transfer</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
