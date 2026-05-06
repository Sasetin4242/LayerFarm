import { useState } from "react";
import { ShoppingCart, Plus, X, Check, TrendingUp, DollarSign, Download } from "lucide-react";
import ExportModal from "@/components/features/ExportModal";
import { MOCK_SALES, MOCK_CUSTOMERS, MOCK_PRICING, MOCK_FARMS } from "@/lib/mockData";
import { SaleTransaction, EggGrade } from "@/types";
import { formatCurrency, formatDate } from "@/lib/utils";
import { toast } from "sonner";

const EGG_GRADES: EggGrade[] = ["jumbo", "large", "medium", "small", "cracked", "reject"];

export default function Sales() {
  const [sales, setSales] = useState<SaleTransaction[]>(MOCK_SALES);
  const [showAdd, setShowAdd] = useState(false);
  const [showExport, setShowExport] = useState(false);
  const [filter, setFilter] = useState<"all" | "paid" | "pending">("all");
  const [form, setForm] = useState({ customerId: MOCK_CUSTOMERS[0].id, farmId: "farm_001", date: new Date().toISOString().split("T")[0], paymentMethod: "cash" as const, items: [{ grade: "jumbo" as EggGrade, qty: "", price: "" }] });

  const filtered = sales.filter(s => filter === "all" || s.paymentStatus === filter).sort((a, b) => b.date.localeCompare(a.date));

  const totalRevenue = sales.reduce((a, s) => a + s.totalAmount, 0);
  const thisMonth = new Date().toISOString().slice(0, 7);
  const monthRevenue = sales.filter(s => s.date.startsWith(thisMonth)).reduce((a, s) => a + s.totalAmount, 0);
  const pendingCount = sales.filter(s => s.paymentStatus === "pending").length;

  function getPriceForGrade(grade: EggGrade) {
    const p = MOCK_PRICING.find(p => p.grade === grade && p.isActive);
    return p ? p.wholesalePrice * 30 : 0; // per tray
  }

  function addItemRow() {
    setForm(f => ({ ...f, items: [...f.items, { grade: "large" as EggGrade, qty: "", price: "" }] }));
  }

  function removeItemRow(idx: number) {
    setForm(f => ({ ...f, items: f.items.filter((_, i) => i !== idx) }));
  }

  function updateItem(idx: number, key: string, val: string) {
    setForm(f => {
      const items = [...f.items];
      items[idx] = { ...items[idx], [key]: val };
      if (key === "grade") {
        items[idx].price = getPriceForGrade(val as EggGrade).toFixed(2);
      }
      return { ...f, items };
    });
  }

  function getTotal() {
    return form.items.reduce((s, i) => s + (Number(i.qty) || 0) * (Number(i.price) || 0), 0);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const customer = MOCK_CUSTOMERS.find(c => c.id === form.customerId);
    const newSale: SaleTransaction = {
      id: `sale_${Date.now()}`,
      tenantId: "ten_001", farmId: form.farmId,
      customerId: form.customerId,
      customerName: customer?.name || "",
      date: form.date,
      items: form.items.map(i => ({ eggGrade: i.grade, quantity: Number(i.qty), unitPrice: Number(i.price), total: Number(i.qty) * Number(i.price) })),
      totalAmount: getTotal(),
      paymentStatus: "pending",
      paymentMethod: form.paymentMethod,
      createdBy: "usr_003",
      createdAt: new Date().toISOString(),
    };
    setSales(prev => [newSale, ...prev]);
    toast.success("Sale transaction recorded successfully!");
    setShowAdd(false);
  }

  function markPaid(id: string) {
    setSales(prev => prev.map(s => s.id === id ? { ...s, paymentStatus: "paid" } : s));
    toast.success("Payment marked as received");
  }

  const statusColors = { paid: "badge-green", pending: "badge-yellow", partial: "badge-blue" };
  const methodColors = { cash: "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300", transfer: "badge-blue", credit: "badge-red" };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-foreground">Sales</h2>
          <p className="text-muted-foreground text-sm mt-0.5">Egg sales transactions, customer orders, and revenue tracking</p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => setShowExport(true)} className="inline-flex items-center gap-2 border border-border text-sm font-medium px-4 py-2.5 rounded-xl hover:bg-muted transition-colors text-foreground">
            <Download className="w-4 h-4" />Export
          </button>
          <button onClick={() => setShowAdd(true)} className="inline-flex items-center gap-2 bg-brand-green text-white text-sm font-semibold px-4 py-2.5 rounded-xl hover:bg-brand-green-light transition-colors">
            <Plus className="w-4 h-4" />New Sale
          </button>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: "Total Revenue (30d)", value: formatCurrency(totalRevenue), color: "bg-brand-green text-white" },
          { label: "This Month", value: formatCurrency(monthRevenue), color: "bg-brand-gold text-gray-900" },
          { label: "Total Transactions", value: sales.length.toString(), color: "bg-card border border-border text-foreground" },
          { label: "Pending Payments", value: pendingCount.toString(), color: pendingCount > 0 ? "bg-red-600 text-white" : "bg-card border border-border text-foreground" },
        ].map(k => (
          <div key={k.label} className={`${k.color} rounded-2xl p-4 shadow-card`}>
            <div className="text-xl font-display font-extrabold">{k.value}</div>
            <div className="text-xs font-medium opacity-80 mt-0.5">{k.label}</div>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="flex gap-2">
        {(["all", "paid", "pending"] as const).map(f => (
          <button key={f} onClick={() => setFilter(f)}
            className={`px-4 py-1.5 rounded-lg text-sm font-medium capitalize transition-colors ${filter === f ? "bg-brand-green text-white" : "bg-muted text-muted-foreground hover:text-foreground"}`}>
            {f} ({f === "all" ? sales.length : sales.filter(s => s.paymentStatus === f).length})
          </button>
        ))}
      </div>

      {/* Table */}
      <div className="bg-card border border-border rounded-2xl shadow-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-muted/50">
              <tr>{["Date", "Customer", "Items", "Total Amount", "Payment", "Status", "Actions"].map(h => (
                <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide whitespace-nowrap">{h}</th>
              ))}</tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filtered.slice(0, 20).map(sale => (
                <tr key={sale.id} className="hover:bg-muted/30 transition-colors">
                  <td className="px-4 py-3 font-medium text-foreground whitespace-nowrap">{formatDate(sale.date)}</td>
                  <td className="px-4 py-3">
                    <div className="font-semibold text-foreground text-sm max-w-[140px] truncate">{sale.customerName}</div>
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {sale.items.map(i => <div key={i.eggGrade} className="text-xs capitalize">{i.quantity} trays {i.eggGrade}</div>)}
                  </td>
                  <td className="px-4 py-3 font-bold text-brand-green">{formatCurrency(sale.totalAmount)}</td>
                  <td className="px-4 py-3">
                    <span className={`text-xs px-2.5 py-1 rounded-full font-medium capitalize ${methodColors[sale.paymentMethod]}`}>{sale.paymentMethod}</span>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`text-xs px-2.5 py-1 rounded-full font-medium capitalize ${statusColors[sale.paymentStatus]}`}>{sale.paymentStatus}</span>
                  </td>
                  <td className="px-4 py-3">
                    {sale.paymentStatus === "pending" && (
                      <button onClick={() => markPaid(sale.id)} className="text-xs bg-brand-green text-white px-3 py-1 rounded-lg hover:bg-brand-green-light transition-colors font-medium">
                        Mark Paid
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Export Modal */}
      {showExport && (
        <ExportModal
          type="sales"
          onClose={() => setShowExport(false)}
          data={{ sales, period: `30-Day Sales · ${new Date().toLocaleDateString("en-PH")}` }}
        />
      )}

      {/* Add Sale Modal */}
      {showAdd && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="w-full max-w-lg bg-card rounded-2xl shadow-2xl border border-border animate-fade-in-up max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-6 border-b border-border sticky top-0 bg-card">
              <h3 className="font-display font-bold text-lg text-foreground">New Sale Transaction</h3>
              <button onClick={() => setShowAdd(false)} className="p-1.5 rounded-lg hover:bg-muted transition-colors"><X className="w-4 h-4 text-muted-foreground" /></button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="col-span-2">
                  <label className="block text-xs font-semibold text-muted-foreground mb-1.5 uppercase tracking-wide">Customer</label>
                  <select value={form.customerId} onChange={e => setForm(f => ({ ...f, customerId: e.target.value }))} className="w-full px-3 py-2.5 text-sm border border-border rounded-xl bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-brand-green">
                    {MOCK_CUSTOMERS.map(c => <option key={c.id} value={c.id}>{c.name} ({c.type})</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-muted-foreground mb-1.5 uppercase tracking-wide">Farm</label>
                  <select value={form.farmId} onChange={e => setForm(f => ({ ...f, farmId: e.target.value }))} className="w-full px-3 py-2.5 text-sm border border-border rounded-xl bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-brand-green">
                    {MOCK_FARMS.map(f => <option key={f.id} value={f.id}>{f.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-muted-foreground mb-1.5 uppercase tracking-wide">Date</label>
                  <input type="date" value={form.date} onChange={e => setForm(f => ({ ...f, date: e.target.value }))} className="w-full px-3 py-2.5 text-sm border border-border rounded-xl bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-brand-green" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-muted-foreground mb-1.5 uppercase tracking-wide">Payment Method</label>
                  <select value={form.paymentMethod} onChange={e => setForm(f => ({ ...f, paymentMethod: e.target.value as any }))} className="w-full px-3 py-2.5 text-sm border border-border rounded-xl bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-brand-green">
                    <option value="cash">Cash</option>
                    <option value="transfer">Bank Transfer</option>
                    <option value="credit">Credit</option>
                  </select>
                </div>
              </div>

              {/* Egg items */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Egg Items</label>
                  <button type="button" onClick={addItemRow} className="text-xs text-brand-green font-semibold hover:underline flex items-center gap-1"><Plus className="w-3 h-3" />Add Row</button>
                </div>
                <div className="space-y-2">
                  {form.items.map((item, idx) => (
                    <div key={idx} className="flex gap-2 items-end">
                      <div className="flex-1">
                        <select value={item.grade} onChange={e => updateItem(idx, "grade", e.target.value)} className="w-full px-2 py-2 text-sm border border-border rounded-xl bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-brand-green capitalize">
                          {EGG_GRADES.map(g => <option key={g} value={g}>{g}</option>)}
                        </select>
                      </div>
                      <div className="w-20">
                        <input type="number" placeholder="Trays" value={item.qty} onChange={e => updateItem(idx, "qty", e.target.value)} className="w-full px-2 py-2 text-sm border border-border rounded-xl bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-brand-green" />
                      </div>
                      <div className="w-24">
                        <input type="number" placeholder="₱/tray" value={item.price} onChange={e => updateItem(idx, "price", e.target.value)} className="w-full px-2 py-2 text-sm border border-border rounded-xl bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-brand-green" />
                      </div>
                      <div className="w-24 text-right text-sm font-bold text-brand-green pb-2 flex-shrink-0">
                        {formatCurrency((Number(item.qty) || 0) * (Number(item.price) || 0))}
                      </div>
                      {form.items.length > 1 && (
                        <button type="button" onClick={() => removeItemRow(idx)} className="pb-2 text-red-400 hover:text-red-600"><X className="w-4 h-4" /></button>
                      )}
                    </div>
                  ))}
                </div>
                <div className="flex justify-end mt-3 pt-3 border-t border-border">
                  <div className="text-right">
                    <div className="text-xs text-muted-foreground">Total Amount</div>
                    <div className="text-xl font-display font-extrabold text-brand-green">{formatCurrency(getTotal())}</div>
                  </div>
                </div>
              </div>

              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setShowAdd(false)} className="flex-1 border border-border text-muted-foreground font-semibold py-2.5 rounded-xl hover:bg-muted text-sm">Cancel</button>
                <button type="submit" className="flex-1 bg-brand-green text-white font-bold py-2.5 rounded-xl hover:bg-brand-green-light text-sm flex items-center justify-center gap-2"><Check className="w-4 h-4" />Record Sale</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
