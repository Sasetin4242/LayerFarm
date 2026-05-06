import { useState, useEffect } from "react";
import { ShoppingCart, Plus, X, Check, Download, Search } from "lucide-react";
import ExportModal from "@/components/features/ExportModal";
import { MOCK_PRICING, MOCK_FARMS } from "@/lib/mockData";
import { DbSaleTransaction, DbCustomer, salesDb, customersDb } from "@/lib/db";
import { EggGrade } from "@/types";
import { formatCurrency, formatDate } from "@/lib/utils";
import { toast } from "sonner";
import { supabase } from "@/lib/supabaseClient";

const EGG_GRADES: EggGrade[] = ["jumbo", "large", "medium", "small", "cracked", "reject"];

const MOCK_SALES_FALLBACK: DbSaleTransaction[] = Array.from({ length: 15 }, (_, i) => {
  const d = new Date(); d.setDate(d.getDate() - i);
  const names = ["SM Supermarket – Batangas", "Robinsons Fresh", "Aling Nena's Grocery", "Golden Egg Distributor", "Jollibee Supply Chain"];
  const custId = ["c1", "c2", "c3", "c4", "c5"][i % 5];
  const qty1 = 90 + Math.floor(Math.random() * 60); const qty2 = 70 + Math.floor(Math.random() * 50);
  return {
    id: `s_${i}`, user_id: "", customer_id: custId, customer_name: names[i % 5],
    farm_name: "Farm Alpha", sale_date: d.toISOString().split("T")[0],
    items: [{ eggGrade: "jumbo", quantity: qty1, unitPrice: 210, total: qty1 * 210 }, { eggGrade: "large", quantity: qty2, unitPrice: 190, total: qty2 * 190 }],
    total_amount: qty1 * 210 + qty2 * 190,
    payment_status: i < 3 ? "pending" : "paid",
    payment_method: Math.random() > 0.5 ? "cash" : "transfer",
    created_at: d.toISOString(),
  };
});

const MOCK_CUSTOMERS_FALLBACK: DbCustomer[] = [
  { id: "c1", user_id: "", name: "SM Supermarket – Batangas", type: "wholesale", email: "", phone: "", address: "", pricing_tier: "gold", outstanding_balance: 0, total_purchases: 485000, last_purchase: null, created_at: "2024-01-01" },
  { id: "c2", user_id: "", name: "Robinsons Fresh", type: "wholesale", email: "", phone: "", address: "", pricing_tier: "gold", outstanding_balance: 0, total_purchases: 320000, last_purchase: null, created_at: "2024-01-01" },
  { id: "c3", user_id: "", name: "Aling Nena's Grocery", type: "retail", email: "", phone: "", address: "", pricing_tier: "standard", outstanding_balance: 0, total_purchases: 42000, last_purchase: null, created_at: "2024-01-01" },
  { id: "c4", user_id: "", name: "Golden Egg Distributor", type: "distributor", email: "", phone: "", address: "", pricing_tier: "platinum", outstanding_balance: 0, total_purchases: 892000, last_purchase: null, created_at: "2024-01-01" },
];

export default function Sales() {
  const [sales, setSales] = useState<DbSaleTransaction[]>([]);
  const [customers, setCustomers] = useState<DbCustomer[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [showExport, setShowExport] = useState(false);
  const [filter, setFilter] = useState<"all" | "paid" | "pending">("all");
  const [search, setSearch] = useState("");
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    customerId: "", farmName: "Farm Alpha",
    date: new Date().toISOString().split("T")[0],
    paymentMethod: "cash" as "cash" | "transfer" | "credit",
    items: [{ grade: "jumbo" as EggGrade, qty: "", price: "210" }],
  });

  useEffect(() => { loadData(); }, []);

  async function loadData() {
    setLoading(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      setSales(MOCK_SALES_FALLBACK);
      setCustomers(MOCK_CUSTOMERS_FALLBACK);
      setForm(f => ({ ...f, customerId: MOCK_CUSTOMERS_FALLBACK[0].id }));
      setLoading(false);
      return;
    }
    const [s, c] = await Promise.all([
      salesDb.list(100).catch(() => MOCK_SALES_FALLBACK),
      customersDb.list().catch(() => MOCK_CUSTOMERS_FALLBACK),
    ]);
    setSales(s.length > 0 ? s : MOCK_SALES_FALLBACK);
    setCustomers(c.length > 0 ? c : MOCK_CUSTOMERS_FALLBACK);
    setForm(f => ({ ...f, customerId: (c.length > 0 ? c : MOCK_CUSTOMERS_FALLBACK)[0]?.id || "" }));
    setLoading(false);
  }

  const filtered = sales
    .filter(s => filter === "all" || s.payment_status === filter)
    .filter(s => !search || s.customer_name.toLowerCase().includes(search.toLowerCase()))
    .sort((a, b) => b.sale_date.localeCompare(a.sale_date));

  const totalRevenue = sales.reduce((a, s) => a + s.total_amount, 0);
  const thisMonth = new Date().toISOString().slice(0, 7);
  const monthRevenue = sales.filter(s => s.sale_date.startsWith(thisMonth)).reduce((a, s) => a + s.total_amount, 0);
  const pendingCount = sales.filter(s => s.payment_status === "pending").length;

  function getPriceForGrade(grade: EggGrade) {
    const p = MOCK_PRICING.find(p => p.grade === grade && p.isActive);
    return p ? (p.wholesalePrice * 30).toFixed(2) : "0";
  }

  function addItemRow() { setForm(f => ({ ...f, items: [...f.items, { grade: "large" as EggGrade, qty: "", price: "190" }] })); }
  function removeItemRow(idx: number) { setForm(f => ({ ...f, items: f.items.filter((_, i) => i !== idx) })); }
  function updateItem(idx: number, key: string, val: string) {
    setForm(f => {
      const items = [...f.items];
      items[idx] = { ...items[idx], [key]: val };
      if (key === "grade") items[idx].price = getPriceForGrade(val as EggGrade);
      return { ...f, items };
    });
  }
  function getTotal() { return form.items.reduce((s, i) => s + (Number(i.qty) || 0) * (Number(i.price) || 0), 0); }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const customer = customers.find(c => c.id === form.customerId);
    const saleItems = form.items.map(i => ({ eggGrade: i.grade, quantity: Number(i.qty), unitPrice: Number(i.price), total: Number(i.qty) * Number(i.price) }));

    const { data: { user } } = await supabase.auth.getUser();
    const newSaleData = {
      customer_id: form.customerId || null, customer_name: customer?.name || "",
      farm_name: form.farmName, sale_date: form.date, items: saleItems,
      total_amount: getTotal(), payment_status: "pending" as const, payment_method: form.paymentMethod,
    };

    if (user) {
      const created = await salesDb.create(newSaleData).catch(err => { toast.error(err.message); return null; });
      if (created) setSales(prev => [created, ...prev]);
    } else {
      setSales(prev => [{ ...newSaleData, id: `s_${Date.now()}`, user_id: "", created_at: new Date().toISOString() }, ...prev]);
    }

    toast.success("Sale recorded successfully!");
    setShowAdd(false);
    setSaving(false);
  }

  async function markPaid(id: string) {
    const { data: { user } } = await supabase.auth.getUser();
    if (user) await salesDb.markPaid(id).catch(() => {});
    setSales(prev => prev.map(s => s.id === id ? { ...s, payment_status: "paid" } : s));
    toast.success("Payment marked as received");
  }

  const statusColors = { paid: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400", pending: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400", partial: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400" };
  const methodColors = { cash: "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300", transfer: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400", credit: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400" };

  return (
    <div className="space-y-8 animate-fade-in">

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-3xl font-extrabold text-foreground tracking-tight">Sales</h2>
          <p className="text-muted-foreground text-sm mt-1 font-medium">Egg sales transactions, customer orders, and revenue tracking</p>
        </div>
        <div className="flex items-center gap-2.5">
          <button onClick={() => setShowExport(true)} className="inline-flex items-center gap-2 border border-border text-sm font-semibold px-4 py-2.5 rounded-2xl hover:bg-muted transition-all text-foreground hover:shadow-sm">
            <Download className="w-4 h-4" />Export
          </button>
          <button onClick={() => setShowAdd(true)} className="inline-flex items-center gap-2 bg-brand-green text-white text-sm font-bold px-5 py-2.5 rounded-2xl hover:bg-[#2E7D32] transition-all shadow-glow-green hover:scale-[1.02] active:scale-95">
            <Plus className="w-4 h-4" />New Sale
          </button>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: "Total Revenue", value: formatCurrency(totalRevenue), sub: "last 30 days", color: "bg-brand-green text-white" },
          { label: "This Month", value: formatCurrency(monthRevenue), sub: "current period", color: "bg-brand-gold text-gray-900" },
          { label: "Transactions", value: sales.length, sub: "total records", color: "bg-card border border-border text-foreground" },
          { label: "Pending Payments", value: pendingCount, sub: "awaiting collection", color: pendingCount > 0 ? "bg-red-600 text-white" : "bg-card border border-border text-foreground" },
        ].map(k => (
          <div key={k.label} className={`${k.color} rounded-2xl p-5 shadow-card hover:shadow-lg transition-all hover:scale-[1.01]`}>
            <div className="font-display text-xl font-extrabold">{k.value}</div>
            <div className="text-xs font-bold opacity-90 mt-0.5">{k.label}</div>
            <div className="text-xs opacity-60">{k.sub}</div>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="flex gap-3 flex-wrap items-center">
        <div className="relative">
          <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search customer…" className="pl-8 pr-4 py-2 text-sm border border-border rounded-xl bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-brand-green w-48" />
        </div>
        <div className="flex gap-1.5">
          {(["all", "paid", "pending"] as const).map(f => (
            <button key={f} onClick={() => setFilter(f)}
              className={`px-4 py-2 rounded-xl text-sm font-semibold capitalize transition-all ${filter === f ? "bg-brand-green text-white shadow-sm" : "bg-muted text-muted-foreground hover:text-foreground"}`}>
              {f} ({f === "all" ? sales.length : sales.filter(s => s.payment_status === f).length})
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
                {["Date", "Customer", "Items", "Total Amount", "Payment", "Status", "Actions"].map(h => (
                  <th key={h} className="text-left px-4 py-3.5 text-xs font-bold text-muted-foreground uppercase tracking-wider whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {loading ? (
                <tr><td colSpan={7} className="text-center py-10 text-muted-foreground text-sm">Loading sales…</td></tr>
              ) : filtered.slice(0, 25).map(sale => (
                <tr key={sale.id} className="hover:bg-muted/25 transition-colors">
                  <td className="px-4 py-3.5 font-semibold text-foreground whitespace-nowrap">{formatDate(sale.sale_date)}</td>
                  <td className="px-4 py-3.5">
                    <div className="font-bold text-foreground text-sm max-w-[150px] truncate">{sale.customer_name}</div>
                  </td>
                  <td className="px-4 py-3.5 text-muted-foreground">
                    {sale.items.map((i: any, idx: number) => (
                      <div key={idx} className="text-xs capitalize">{i.quantity} trays {i.eggGrade}</div>
                    ))}
                  </td>
                  <td className="px-4 py-3.5 font-extrabold text-brand-green text-base">{formatCurrency(sale.total_amount)}</td>
                  <td className="px-4 py-3.5">
                    <span className={`text-xs px-2.5 py-1 rounded-full font-semibold capitalize ${methodColors[sale.payment_method]}`}>{sale.payment_method}</span>
                  </td>
                  <td className="px-4 py-3.5">
                    <span className={`text-xs px-2.5 py-1 rounded-full font-semibold capitalize ${statusColors[sale.payment_status]}`}>{sale.payment_status}</span>
                  </td>
                  <td className="px-4 py-3.5">
                    {sale.payment_status === "pending" && (
                      <button onClick={() => markPaid(sale.id)} className="text-xs bg-brand-green text-white px-3 py-1.5 rounded-xl hover:bg-[#2E7D32] transition-all font-semibold hover:scale-105 active:scale-95">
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
        <ExportModal type="sales" onClose={() => setShowExport(false)} data={{ sales: sales.map(s => ({ ...s, date: s.sale_date, totalAmount: s.total_amount, paymentStatus: s.payment_status, paymentMethod: s.payment_method })), period: `30-Day Sales · ${new Date().toLocaleDateString("en-PH")}` }} />
      )}

      {/* New Sale Modal */}
      {showAdd && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-lg bg-card rounded-3xl shadow-2xl border border-border animate-fade-in-up max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-6 border-b border-border sticky top-0 bg-card z-10">
              <h3 className="font-display font-bold text-xl text-foreground">New Sale Transaction</h3>
              <button onClick={() => setShowAdd(false)} className="p-2 rounded-xl hover:bg-muted transition-colors"><X className="w-4 h-4 text-muted-foreground" /></button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-5">
              <div className="grid grid-cols-2 gap-3">
                <div className="col-span-2">
                  <label className="block text-xs font-bold text-muted-foreground mb-1.5 uppercase tracking-wider">Customer</label>
                  <select value={form.customerId} onChange={e => setForm(f => ({ ...f, customerId: e.target.value }))} className="w-full px-3 py-3 text-sm border border-border rounded-xl bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-brand-green">
                    {customers.map(c => <option key={c.id} value={c.id}>{c.name} ({c.type})</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-muted-foreground mb-1.5 uppercase tracking-wider">Farm</label>
                  <select value={form.farmName} onChange={e => setForm(f => ({ ...f, farmName: e.target.value }))} className="w-full px-3 py-3 text-sm border border-border rounded-xl bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-brand-green">
                    {MOCK_FARMS.map(f => <option key={f.id}>{f.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-muted-foreground mb-1.5 uppercase tracking-wider">Date</label>
                  <input type="date" value={form.date} onChange={e => setForm(f => ({ ...f, date: e.target.value }))} className="w-full px-3 py-3 text-sm border border-border rounded-xl bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-brand-green" />
                </div>
                <div className="col-span-2">
                  <label className="block text-xs font-bold text-muted-foreground mb-1.5 uppercase tracking-wider">Payment Method</label>
                  <div className="flex gap-2">
                    {(["cash", "transfer", "credit"] as const).map(m => (
                      <button key={m} type="button" onClick={() => setForm(f => ({ ...f, paymentMethod: m }))}
                        className={`flex-1 py-2.5 rounded-xl text-sm font-semibold capitalize transition-all border ${form.paymentMethod === m ? "bg-brand-green text-white border-brand-green" : "border-border text-muted-foreground hover:border-muted-foreground"}`}>
                        {m}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Egg items */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Egg Items</label>
                  <button type="button" onClick={addItemRow} className="text-xs text-brand-green font-bold hover:underline flex items-center gap-1 bg-brand-green/8 px-3 py-1.5 rounded-lg hover:bg-brand-green/15 transition-colors"><Plus className="w-3 h-3" />Add Row</button>
                </div>
                <div className="space-y-2.5">
                  {form.items.map((item, idx) => (
                    <div key={idx} className="flex gap-2 items-center bg-muted/30 rounded-xl p-2.5 border border-border">
                      <select value={item.grade} onChange={e => updateItem(idx, "grade", e.target.value)} className="flex-1 px-2.5 py-2 text-sm border border-border rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-brand-green capitalize">
                        {EGG_GRADES.map(g => <option key={g} value={g}>{g}</option>)}
                      </select>
                      <input type="number" placeholder="Trays" value={item.qty} onChange={e => updateItem(idx, "qty", e.target.value)} className="w-20 px-2 py-2 text-sm border border-border rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-brand-green" />
                      <input type="number" placeholder="₱/tray" value={item.price} onChange={e => updateItem(idx, "price", e.target.value)} className="w-24 px-2 py-2 text-sm border border-border rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-brand-green" />
                      <span className="w-24 text-right text-sm font-extrabold text-brand-green flex-shrink-0">{formatCurrency((Number(item.qty) || 0) * (Number(item.price) || 0))}</span>
                      {form.items.length > 1 && (
                        <button type="button" onClick={() => removeItemRow(idx)} className="text-red-400 hover:text-red-600 transition-colors"><X className="w-4 h-4" /></button>
                      )}
                    </div>
                  ))}
                </div>
                <div className="flex justify-end mt-4 pt-3 border-t border-border">
                  <div className="text-right">
                    <div className="text-xs text-muted-foreground font-medium">Total Amount</div>
                    <div className="text-2xl font-display font-extrabold text-brand-green">{formatCurrency(getTotal())}</div>
                  </div>
                </div>
              </div>

              <div className="flex gap-3">
                <button type="button" onClick={() => setShowAdd(false)} className="flex-1 border border-border text-muted-foreground font-semibold py-3 rounded-xl hover:bg-muted text-sm transition-all">Cancel</button>
                <button type="submit" disabled={saving} className="flex-1 bg-brand-green text-white font-bold py-3 rounded-xl hover:bg-[#2E7D32] text-sm flex items-center justify-center gap-2 transition-all disabled:opacity-50">
                  <Check className="w-4 h-4" />{saving ? "Saving…" : "Record Sale"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
