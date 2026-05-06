import { useState } from "react";
import { Users, Plus, X, Check, Phone, Mail, MapPin, TrendingUp } from "lucide-react";
import { MOCK_CUSTOMERS, MOCK_SALES } from "@/lib/mockData";
import { Customer } from "@/types";
import { formatCurrency, formatDate, getInitials } from "@/lib/utils";
import { toast } from "sonner";

const TYPE_COLORS = {
  retail: "badge-blue",
  wholesale: "badge-green",
  distributor: "bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-400",
};

export default function Customers() {
  const [customers, setCustomers] = useState<Customer[]>(MOCK_CUSTOMERS);
  const [search, setSearch] = useState("");
  const [showAdd, setShowAdd] = useState(false);
  const [selected, setSelected] = useState<Customer | null>(null);
  const [form, setForm] = useState({ name: "", type: "retail" as Customer["type"], email: "", phone: "", address: "" });

  const filtered = customers.filter(c =>
    c.name.toLowerCase().includes(search.toLowerCase()) ||
    c.email?.toLowerCase().includes(search.toLowerCase())
  );

  const totalCustomers = customers.length;
  const totalRevenue = customers.reduce((s, c) => s + c.totalPurchases, 0);
  const topCustomer = customers.reduce((a, b) => a.totalPurchases > b.totalPurchases ? a : b);

  function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    const nc: Customer = {
      id: `cus_${Date.now()}`, tenantId: "ten_001",
      name: form.name, type: form.type,
      email: form.email, phone: form.phone, address: form.address,
      totalPurchases: 0, createdAt: new Date().toISOString().split("T")[0],
    };
    setCustomers(prev => [nc, ...prev]);
    toast.success(`Customer "${form.name}" added`);
    setShowAdd(false);
    setForm({ name: "", type: "retail", email: "", phone: "", address: "" });
  }

  function getCustomerSales(customerId: string) {
    return MOCK_SALES.filter(s => s.customerId === customerId).slice(0, 5);
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-foreground">Customers</h2>
          <p className="text-muted-foreground text-sm mt-0.5">Manage buyer relationships, purchase history, and sales data</p>
        </div>
        <button onClick={() => setShowAdd(true)} className="inline-flex items-center gap-2 bg-brand-green text-white text-sm font-semibold px-4 py-2.5 rounded-xl hover:bg-brand-green-light transition-colors">
          <Plus className="w-4 h-4" />Add Customer
        </button>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: "Total Customers", value: totalCustomers, color: "bg-brand-green text-white" },
          { label: "Total Revenue", value: formatCurrency(totalRevenue), color: "bg-brand-gold text-gray-900" },
          { label: "Top Customer", value: topCustomer.name.split(" ").slice(0, 2).join(" "), color: "bg-card border border-border text-foreground" },
          { label: "Distributors", value: customers.filter(c => c.type === "distributor").length, color: "bg-purple-700 text-white" },
        ].map(k => (
          <div key={k.label} className={`${k.color} rounded-2xl p-4 shadow-card`}>
            <div className="text-xl font-display font-extrabold truncate">{k.value}</div>
            <div className="text-xs font-medium opacity-80 mt-0.5">{k.label}</div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Customer list */}
        <div className="lg:col-span-2 bg-card border border-border rounded-2xl shadow-card overflow-hidden">
          <div className="p-4 border-b border-border">
            <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search customers..." className="w-full px-4 py-2.5 text-sm border border-border rounded-xl bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-brand-green" />
          </div>
          <div className="divide-y divide-border">
            {filtered.map(c => (
              <div key={c.id} onClick={() => setSelected(c === selected ? null : c)}
                className={`flex items-center gap-4 p-4 cursor-pointer transition-colors hover:bg-muted/50 ${selected?.id === c.id ? "bg-brand-green/5 border-l-2 border-brand-green" : ""}`}>
                <div className="w-10 h-10 rounded-xl bg-brand-green flex items-center justify-center flex-shrink-0">
                  <span className="text-white text-sm font-bold">{getInitials(c.name)}</span>
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-semibold text-sm text-foreground truncate">{c.name}</span>
                    <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium capitalize ${TYPE_COLORS[c.type]}`}>{c.type}</span>
                  </div>
                  <div className="text-muted-foreground text-xs mt-0.5 truncate">{c.email || c.phone || "No contact info"}</div>
                </div>
                <div className="text-right flex-shrink-0">
                  <div className="font-display font-bold text-sm text-brand-green">{formatCurrency(c.totalPurchases)}</div>
                  <div className="text-muted-foreground text-xs">total</div>
                </div>
              </div>
            ))}
            {filtered.length === 0 && (
              <div className="py-12 text-center text-muted-foreground text-sm">No customers found</div>
            )}
          </div>
        </div>

        {/* Customer detail */}
        <div className="bg-card border border-border rounded-2xl shadow-card p-6">
          {selected ? (
            <div className="space-y-5">
              <div className="flex items-start gap-3">
                <div className="w-12 h-12 rounded-xl bg-brand-green flex items-center justify-center flex-shrink-0">
                  <span className="text-white font-bold">{getInitials(selected.name)}</span>
                </div>
                <div>
                  <h3 className="font-display font-bold text-foreground">{selected.name}</h3>
                  <span className={`text-xs px-2.5 py-0.5 rounded-full font-medium capitalize ${TYPE_COLORS[selected.type]}`}>{selected.type}</span>
                </div>
              </div>
              <div className="space-y-2.5 text-sm">
                {selected.email && <div className="flex items-center gap-2 text-muted-foreground"><Mail className="w-4 h-4" />{selected.email}</div>}
                {selected.phone && <div className="flex items-center gap-2 text-muted-foreground"><Phone className="w-4 h-4" />{selected.phone}</div>}
                {selected.address && <div className="flex items-center gap-2 text-muted-foreground"><MapPin className="w-4 h-4" />{selected.address}</div>}
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-muted/50 rounded-xl p-3 text-center">
                  <div className="font-display font-bold text-brand-green text-lg">{formatCurrency(selected.totalPurchases)}</div>
                  <div className="text-muted-foreground text-xs mt-0.5">Total Purchases</div>
                </div>
                <div className="bg-muted/50 rounded-xl p-3 text-center">
                  <div className="font-display font-bold text-foreground text-lg">{selected.lastPurchase ? formatDate(selected.lastPurchase) : "—"}</div>
                  <div className="text-muted-foreground text-xs mt-0.5">Last Purchase</div>
                </div>
              </div>
              <div>
                <h4 className="font-semibold text-sm text-foreground mb-3 flex items-center gap-2"><TrendingUp className="w-4 h-4 text-brand-green" />Recent Transactions</h4>
                <div className="space-y-2">
                  {getCustomerSales(selected.id).map(s => (
                    <div key={s.id} className="flex items-center justify-between text-xs">
                      <span className="text-muted-foreground">{formatDate(s.date)}</span>
                      <span className={`font-bold ${s.paymentStatus === "paid" ? "text-brand-green" : "text-yellow-600"}`}>{formatCurrency(s.totalAmount)}</span>
                    </div>
                  ))}
                  {getCustomerSales(selected.id).length === 0 && <p className="text-muted-foreground text-xs">No transactions yet</p>}
                </div>
              </div>
              <div className="text-xs text-muted-foreground">Member since {formatDate(selected.createdAt)}</div>
            </div>
          ) : (
            <div className="h-full flex flex-col items-center justify-center text-center py-12">
              <Users className="w-10 h-10 text-muted-foreground/40 mb-3" />
              <p className="text-muted-foreground text-sm">Select a customer to view details</p>
            </div>
          )}
        </div>
      </div>

      {/* Add Customer Modal */}
      {showAdd && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="w-full max-w-md bg-card rounded-2xl shadow-2xl border border-border animate-fade-in-up">
            <div className="flex items-center justify-between p-6 border-b border-border">
              <h3 className="font-display font-bold text-lg text-foreground">Add Customer</h3>
              <button onClick={() => setShowAdd(false)} className="p-1.5 rounded-lg hover:bg-muted transition-colors"><X className="w-4 h-4 text-muted-foreground" /></button>
            </div>
            <form onSubmit={handleAdd} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-muted-foreground mb-1.5 uppercase tracking-wide">Customer Name *</label>
                <input required value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} className="w-full px-3 py-2.5 text-sm border border-border rounded-xl bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-brand-green" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-muted-foreground mb-1.5 uppercase tracking-wide">Type</label>
                <select value={form.type} onChange={e => setForm(f => ({ ...f, type: e.target.value as Customer["type"] }))} className="w-full px-3 py-2.5 text-sm border border-border rounded-xl bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-brand-green">
                  <option value="retail">Retail</option>
                  <option value="wholesale">Wholesale</option>
                  <option value="distributor">Distributor</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-muted-foreground mb-1.5 uppercase tracking-wide">Email</label>
                <input type="email" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} className="w-full px-3 py-2.5 text-sm border border-border rounded-xl bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-brand-green" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-muted-foreground mb-1.5 uppercase tracking-wide">Phone</label>
                <input value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} className="w-full px-3 py-2.5 text-sm border border-border rounded-xl bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-brand-green" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-muted-foreground mb-1.5 uppercase tracking-wide">Address</label>
                <input value={form.address} onChange={e => setForm(f => ({ ...f, address: e.target.value }))} className="w-full px-3 py-2.5 text-sm border border-border rounded-xl bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-brand-green" />
              </div>
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setShowAdd(false)} className="flex-1 border border-border text-muted-foreground font-semibold py-2.5 rounded-xl hover:bg-muted text-sm">Cancel</button>
                <button type="submit" className="flex-1 bg-brand-green text-white font-bold py-2.5 rounded-xl hover:bg-brand-green-light text-sm flex items-center justify-center gap-2"><Check className="w-4 h-4" />Add Customer</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
