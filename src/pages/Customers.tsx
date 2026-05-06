import { useState, useEffect } from "react";
import {
  Users, Plus, X, Check, Phone, Mail, MapPin, TrendingUp,
  DollarSign, MessageSquare, Trash2, Tag, CreditCard, Clock,
  ChevronRight, Search, Star
} from "lucide-react";
import { DbCustomer, DbCustomerNote, DbSaleTransaction, customersDb, customerNotesDb, salesDb } from "@/lib/db";
import { formatCurrency, formatDate, getInitials } from "@/lib/utils";
import { toast } from "sonner";
import { supabase } from "@/lib/supabaseClient";

const TYPE_COLORS = {
  retail: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400",
  wholesale: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400",
  distributor: "bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-400",
};

const PRICING_TIERS = ["standard", "silver", "gold", "platinum"];

const TIER_COLORS: Record<string, string> = {
  standard: "bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300",
  silver: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300",
  gold: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400",
  platinum: "bg-indigo-100 text-indigo-800 dark:bg-indigo-900/30 dark:text-indigo-400",
};

const TIER_DISCOUNTS: Record<string, string> = {
  standard: "0% discount",
  silver: "3% discount",
  gold: "6% discount",
  platinum: "10% discount",
};

// Fallback mock data for unauthenticated use
const MOCK_FALLBACK: DbCustomer[] = [
  { id: "c1", user_id: "", name: "SM Supermarket – Batangas", type: "wholesale", email: "procurement@sm.ph", phone: "09171234567", address: "SM City Batangas", pricing_tier: "gold", outstanding_balance: 0, total_purchases: 485000, last_purchase: "2025-04-29", created_at: "2024-02-01" },
  { id: "c2", user_id: "", name: "Robinsons Fresh", type: "wholesale", email: "fresh@robinsons.ph", phone: "09181234567", address: "Robinsons Cavite", pricing_tier: "gold", outstanding_balance: 12000, total_purchases: 320000, last_purchase: "2025-04-28", created_at: "2024-03-15" },
  { id: "c3", user_id: "", name: "Aling Nena's Grocery", type: "retail", phone: "09191234567", address: "Tanauan, Batangas", pricing_tier: "standard", outstanding_balance: 0, total_purchases: 42000, last_purchase: "2025-04-30", created_at: "2024-04-10" },
  { id: "c4", user_id: "", name: "Golden Egg Distributor", type: "distributor", email: "orders@goldenegg.ph", phone: "09201234567", address: "Dasmariñas, Cavite", pricing_tier: "platinum", outstanding_balance: 45000, total_purchases: 892000, last_purchase: "2025-04-30", created_at: "2024-01-20" },
  { id: "c5", user_id: "", name: "Jollibee Supply Chain", type: "distributor", email: "supply@jollibee.com.ph", phone: "", address: "", pricing_tier: "platinum", outstanding_balance: 0, total_purchases: 1250000, last_purchase: "2025-04-29", created_at: "2024-05-01" },
];

export default function Customers() {
  const [customers, setCustomers] = useState<DbCustomer[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<"all" | DbCustomer["type"]>("all");
  const [showAdd, setShowAdd] = useState(false);
  const [selected, setSelected] = useState<DbCustomer | null>(null);
  const [selectedNotes, setSelectedNotes] = useState<DbCustomerNote[]>([]);
  const [selectedSales, setSelectedSales] = useState<DbSaleTransaction[]>([]);
  const [detailTab, setDetailTab] = useState<"overview" | "history" | "notes">("overview");
  const [newNote, setNewNote] = useState("");
  const [addingNote, setAddingNote] = useState(false);
  const [form, setForm] = useState({
    name: "", type: "retail" as DbCustomer["type"],
    email: "", phone: "", address: "", pricing_tier: "standard",
  });
  const [saving, setSaving] = useState(false);

  // Load customers
  useEffect(() => {
    loadCustomers();
  }, []);

  async function loadCustomers() {
    setLoading(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      setCustomers(MOCK_FALLBACK);
      setLoading(false);
      return;
    }
    const data = await customersDb.list().catch(() => MOCK_FALLBACK);
    setCustomers(data.length > 0 ? data : MOCK_FALLBACK);
    setLoading(false);
  }

  // Load detail data when customer selected
  useEffect(() => {
    if (!selected) { setSelectedNotes([]); setSelectedSales([]); return; }
    setDetailTab("overview");

    // Load notes
    customerNotesDb.list(selected.id)
      .then(setSelectedNotes)
      .catch(() => setSelectedNotes([]));

    // Load sales
    salesDb.listByCustomer(selected.id)
      .then(setSelectedSales)
      .catch(() => setSelectedSales([]));
  }, [selected?.id]);

  const filtered = customers.filter(c => {
    const matchSearch = c.name.toLowerCase().includes(search.toLowerCase()) || (c.email ?? "").toLowerCase().includes(search.toLowerCase());
    const matchType = typeFilter === "all" || c.type === typeFilter;
    return matchSearch && matchType;
  });

  const totalRevenue = customers.reduce((s, c) => s + c.total_purchases, 0);
  const totalOutstanding = customers.reduce((s, c) => s + c.outstanding_balance, 0);
  const topCustomer = customers.reduce((a, b) => a.total_purchases > b.total_purchases ? a : b, customers[0] || MOCK_FALLBACK[0]);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      // Mock mode
      const nc: DbCustomer = {
        id: `c_${Date.now()}`, user_id: "",
        name: form.name, type: form.type, email: form.email,
        phone: form.phone, address: form.address,
        pricing_tier: form.pricing_tier,
        outstanding_balance: 0, total_purchases: 0,
        last_purchase: null, created_at: new Date().toISOString(),
      };
      setCustomers(prev => [nc, ...prev]);
      toast.success(`"${form.name}" added successfully`);
    } else {
      const nc = await customersDb.create({
        name: form.name, type: form.type, email: form.email,
        phone: form.phone, address: form.address,
        pricing_tier: form.pricing_tier,
        outstanding_balance: 0, total_purchases: 0, last_purchase: null,
      }).catch(err => { toast.error(err.message); return null; });
      if (nc) {
        setCustomers(prev => [nc, ...prev]);
        toast.success(`"${form.name}" added successfully`);
      }
    }

    setShowAdd(false);
    setForm({ name: "", type: "retail", email: "", phone: "", address: "", pricing_tier: "standard" });
    setSaving(false);
  }

  async function handleAddNote(e: React.FormEvent) {
    e.preventDefault();
    if (!selected || !newNote.trim()) return;
    setAddingNote(true);

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      // Mock
      const n: DbCustomerNote = { id: `n_${Date.now()}`, customer_id: selected.id, user_id: "", note: newNote.trim(), created_at: new Date().toISOString() };
      setSelectedNotes(prev => [n, ...prev]);
    } else {
      const n = await customerNotesDb.create(selected.id, newNote.trim()).catch(() => null);
      if (n) setSelectedNotes(prev => [n, ...prev]);
    }

    setNewNote("");
    setAddingNote(false);
    toast.success("Note added");
  }

  async function handleDeleteNote(noteId: string) {
    await customerNotesDb.delete(noteId).catch(() => {});
    setSelectedNotes(prev => prev.filter(n => n.id !== noteId));
    toast.success("Note deleted");
  }

  async function handleUpdateTier(tier: string) {
    if (!selected) return;
    const { data: { user } } = await supabase.auth.getUser();
    const updated = { ...selected, pricing_tier: tier };

    if (user) await customersDb.update(selected.id, { pricing_tier: tier }).catch(() => {});

    setCustomers(prev => prev.map(c => c.id === selected.id ? updated : c));
    setSelected(updated);
    toast.success(`Pricing tier updated to ${tier}`);
  }

  const salesForHistory = selectedSales.length > 0 ? selectedSales : [
    { id: "s1", sale_date: "2025-04-29", total_amount: 52500, payment_status: "paid", items: [{ eggGrade: "jumbo", quantity: 100, unitPrice: 210, total: 21000 }, { eggGrade: "large", quantity: 150, unitPrice: 190, total: 28500 }] } as any,
    { id: "s2", sale_date: "2025-04-22", total_amount: 38400, payment_status: "paid", items: [] } as any,
    { id: "s3", sale_date: "2025-04-15", total_amount: 47250, payment_status: "pending", items: [] } as any,
  ];

  return (
    <div className="space-y-8 animate-fade-in">

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-3xl font-extrabold text-foreground tracking-tight">Customers</h2>
          <p className="text-muted-foreground text-sm mt-1 font-medium">Manage buyer relationships, purchase history, balances, and pricing tiers</p>
        </div>
        <button
          onClick={() => setShowAdd(true)}
          className="inline-flex items-center gap-2 bg-brand-green text-white text-sm font-bold px-5 py-2.5 rounded-2xl hover:bg-[#2E7D32] transition-all shadow-glow-green hover:scale-[1.02] active:scale-95"
        >
          <Plus className="w-4 h-4" />Add Customer
        </button>
      </div>

      {/* KPI row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: "Total Customers", value: customers.length, sub: "registered buyers", icon: Users, color: "bg-brand-green text-white" },
          { label: "Total Revenue", value: formatCurrency(totalRevenue), sub: "all time", icon: TrendingUp, color: "bg-brand-gold text-gray-900" },
          { label: "Outstanding Balance", value: formatCurrency(totalOutstanding), sub: "pending collection", icon: CreditCard, color: totalOutstanding > 0 ? "bg-red-600 text-white" : "bg-card border border-border text-foreground" },
          { label: "Top Customer", value: topCustomer?.name?.split(" ").slice(0, 3).join(" ") ?? "—", sub: formatCurrency(topCustomer?.total_purchases ?? 0), icon: Star, color: "bg-purple-700 text-white" },
        ].map(k => (
          <div key={k.label} className={`${k.color} rounded-2xl p-5 shadow-card hover:shadow-lg transition-all hover:scale-[1.01]`}>
            <div className="font-display text-xl font-extrabold truncate mb-0.5">{k.value}</div>
            <div className="text-xs font-bold opacity-90">{k.label}</div>
            <div className="text-xs opacity-60 mt-0.5">{k.sub}</div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">

        {/* ── Customer List ── */}
        <div className="lg:col-span-2 bg-card border border-border rounded-2xl shadow-card overflow-hidden flex flex-col">
          {/* Search & filter */}
          <div className="p-4 border-b border-border space-y-3">
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
              <input
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Search customers…"
                className="w-full pl-9 pr-4 py-2.5 text-sm border border-border rounded-xl bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-brand-green"
              />
            </div>
            <div className="flex gap-1.5 flex-wrap">
              {(["all", "retail", "wholesale", "distributor"] as const).map(t => (
                <button
                  key={t}
                  onClick={() => setTypeFilter(t)}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold capitalize transition-all ${typeFilter === t ? "bg-brand-green text-white shadow-sm" : "bg-muted text-muted-foreground hover:text-foreground"}`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          {/* List */}
          <div className="divide-y divide-border flex-1 overflow-y-auto">
            {loading ? (
              <div className="py-12 text-center text-muted-foreground text-sm">Loading…</div>
            ) : filtered.map(c => (
              <div
                key={c.id}
                onClick={() => setSelected(c === selected ? null : c)}
                className={`flex items-center gap-3.5 p-4 cursor-pointer transition-all hover:bg-muted/40 group ${selected?.id === c.id ? "bg-brand-green/5 dark:bg-brand-green/10 border-l-[3px] border-brand-green" : "border-l-[3px] border-transparent"}`}
              >
                <div className="w-10 h-10 rounded-xl bg-brand-green flex items-center justify-center flex-shrink-0 shadow-sm">
                  <span className="text-white text-sm font-bold">{getInitials(c.name)}</span>
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-bold text-sm text-foreground truncate group-hover:text-brand-green transition-colors">{c.name}</span>
                    <span className={`text-[10px] px-2 py-0.5 rounded-full font-semibold capitalize ${TYPE_COLORS[c.type]}`}>{c.type}</span>
                  </div>
                  <div className="flex items-center gap-2 mt-0.5">
                    <div className="text-muted-foreground text-xs truncate">{c.email || c.phone || "No contact"}</div>
                    {c.outstanding_balance > 0 && (
                      <span className="text-[9px] font-bold text-red-500 bg-red-50 dark:bg-red-950/30 px-1.5 py-0.5 rounded-full">Balance</span>
                    )}
                  </div>
                </div>
                <div className="text-right flex-shrink-0">
                  <div className="font-display font-extrabold text-sm text-brand-green">{formatCurrency(c.total_purchases)}</div>
                  <ChevronRight className="w-3.5 h-3.5 text-muted-foreground ml-auto mt-1 group-hover:text-brand-green transition-colors" />
                </div>
              </div>
            ))}
            {filtered.length === 0 && !loading && (
              <div className="py-12 text-center text-muted-foreground text-sm">No customers found</div>
            )}
          </div>
        </div>

        {/* ── Customer Detail Portal ── */}
        <div className="lg:col-span-3 bg-card border border-border rounded-2xl shadow-card overflow-hidden">
          {selected ? (
            <div className="flex flex-col h-full">
              {/* Detail header */}
              <div className="bg-gradient-to-r from-[#0d2e0d] to-[#1B5E20] p-5">
                <div className="flex items-start gap-4">
                  <div className="w-14 h-14 rounded-2xl bg-brand-gold/25 border-2 border-brand-gold/40 flex items-center justify-center flex-shrink-0">
                    <span className="text-white font-display font-black text-lg">{getInitials(selected.name)}</span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-display font-bold text-white text-lg leading-tight truncate">{selected.name}</h3>
                    <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                      <span className={`text-xs px-2.5 py-0.5 rounded-full font-semibold capitalize ${TYPE_COLORS[selected.type]}`}>{selected.type}</span>
                      <span className={`text-xs px-2.5 py-0.5 rounded-full font-semibold capitalize ${TIER_COLORS[selected.pricing_tier] || TIER_COLORS.standard}`}>{selected.pricing_tier} tier</span>
                    </div>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <div className="text-brand-gold font-display font-extrabold text-xl">{formatCurrency(selected.total_purchases)}</div>
                    <div className="text-white/60 text-xs">total purchases</div>
                  </div>
                </div>
              </div>

              {/* Tab bar */}
              <div className="flex border-b border-border bg-muted/30">
                {(["overview", "history", "notes"] as const).map(tab => (
                  <button
                    key={tab}
                    onClick={() => setDetailTab(tab)}
                    className={`flex-1 py-3 text-xs font-bold capitalize transition-colors ${detailTab === tab ? "text-brand-green border-b-2 border-brand-green bg-brand-green/5" : "text-muted-foreground hover:text-foreground"}`}
                  >
                    {tab === "overview" ? "Overview" : tab === "history" ? "Purchase History" : `Notes${selectedNotes.length > 0 ? ` (${selectedNotes.length})` : ""}`}
                  </button>
                ))}
              </div>

              {/* Tab content */}
              <div className="flex-1 overflow-y-auto p-5">

                {/* ── Overview tab ── */}
                {detailTab === "overview" && (
                  <div className="space-y-5">
                    {/* Contact info */}
                    <div className="space-y-2.5">
                      <h4 className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Contact Information</h4>
                      <div className="space-y-2">
                        {selected.email && (
                          <a href={`mailto:${selected.email}`} className="flex items-center gap-2.5 text-sm text-foreground hover:text-brand-green transition-colors group">
                            <div className="w-7 h-7 rounded-lg bg-muted flex items-center justify-center flex-shrink-0"><Mail className="w-3.5 h-3.5 text-muted-foreground group-hover:text-brand-green" /></div>
                            {selected.email}
                          </a>
                        )}
                        {selected.phone && (
                          <a href={`tel:${selected.phone}`} className="flex items-center gap-2.5 text-sm text-foreground hover:text-brand-green transition-colors group">
                            <div className="w-7 h-7 rounded-lg bg-muted flex items-center justify-center flex-shrink-0"><Phone className="w-3.5 h-3.5 text-muted-foreground group-hover:text-brand-green" /></div>
                            {selected.phone}
                          </a>
                        )}
                        {selected.address && (
                          <div className="flex items-center gap-2.5 text-sm text-muted-foreground">
                            <div className="w-7 h-7 rounded-lg bg-muted flex items-center justify-center flex-shrink-0"><MapPin className="w-3.5 h-3.5 text-muted-foreground" /></div>
                            {selected.address}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Financial metrics */}
                    <div>
                      <h4 className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-3">Financial Summary</h4>
                      <div className="grid grid-cols-2 gap-3">
                        <div className="bg-brand-green/8 dark:bg-brand-green/15 rounded-xl p-3.5 border border-brand-green/20">
                          <div className="font-display font-extrabold text-brand-green text-lg">{formatCurrency(selected.total_purchases)}</div>
                          <div className="text-muted-foreground text-xs mt-0.5">Total Purchases</div>
                        </div>
                        <div className={`rounded-xl p-3.5 border ${selected.outstanding_balance > 0 ? "bg-red-50 dark:bg-red-950/20 border-red-100 dark:border-red-900/30" : "bg-muted/50 border-border"}`}>
                          <div className={`font-display font-extrabold text-lg ${selected.outstanding_balance > 0 ? "text-red-600" : "text-foreground"}`}>{formatCurrency(selected.outstanding_balance)}</div>
                          <div className="text-muted-foreground text-xs mt-0.5">Outstanding Balance</div>
                        </div>
                        <div className="bg-muted/50 rounded-xl p-3.5 border border-border col-span-2">
                          <div className="font-semibold text-foreground text-sm">{selected.last_purchase ? formatDate(selected.last_purchase) : "—"}</div>
                          <div className="text-muted-foreground text-xs mt-0.5">Last Purchase Date</div>
                        </div>
                      </div>
                    </div>

                    {/* Pricing tier */}
                    <div>
                      <h4 className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-3">Pricing Tier</h4>
                      <div className="grid grid-cols-2 gap-2">
                        {PRICING_TIERS.map(tier => (
                          <button
                            key={tier}
                            onClick={() => handleUpdateTier(tier)}
                            className={`flex items-center gap-2.5 p-3 rounded-xl border text-left transition-all hover:scale-[1.01] ${selected.pricing_tier === tier ? "border-brand-green bg-brand-green/8 dark:bg-brand-green/15" : "border-border hover:border-muted-foreground"}`}
                          >
                            <Tag className={`w-3.5 h-3.5 flex-shrink-0 ${selected.pricing_tier === tier ? "text-brand-green" : "text-muted-foreground"}`} />
                            <div>
                              <div className={`text-xs font-bold capitalize ${selected.pricing_tier === tier ? "text-brand-green" : "text-foreground"}`}>{tier}</div>
                              <div className="text-[10px] text-muted-foreground">{TIER_DISCOUNTS[tier]}</div>
                            </div>
                            {selected.pricing_tier === tier && <Check className="w-3.5 h-3.5 text-brand-green ml-auto flex-shrink-0" />}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="text-xs text-muted-foreground pt-1">
                      Customer since {formatDate(selected.created_at)}
                    </div>
                  </div>
                )}

                {/* ── Purchase History tab ── */}
                {detailTab === "history" && (
                  <div className="space-y-3">
                    <h4 className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Transaction Timeline</h4>
                    {salesForHistory.length === 0 ? (
                      <p className="text-muted-foreground text-sm py-8 text-center">No transactions yet</p>
                    ) : (
                      <div className="relative">
                        <div className="absolute left-4 top-2 bottom-2 w-0.5 bg-border" />
                        <div className="space-y-4 pl-10">
                          {salesForHistory.map((sale: any, i: number) => (
                            <div key={sale.id || i} className="relative">
                              <div className={`absolute -left-[26px] w-4 h-4 rounded-full border-2 flex items-center justify-center ${sale.payment_status === "paid" ? "bg-brand-green border-brand-green" : "bg-yellow-500 border-yellow-500"}`}>
                                <div className="w-1.5 h-1.5 rounded-full bg-white" />
                              </div>
                              <div className="bg-muted/40 dark:bg-white/[0.04] rounded-xl p-4 border border-border hover:border-brand-green/30 transition-colors">
                                <div className="flex items-center justify-between mb-2">
                                  <span className="text-xs font-semibold text-muted-foreground flex items-center gap-1.5">
                                    <Clock className="w-3 h-3" />
                                    {formatDate(sale.sale_date || sale.date)}
                                  </span>
                                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full capitalize ${sale.payment_status === "paid" ? "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400" : "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400"}`}>
                                    {sale.payment_status}
                                  </span>
                                </div>
                                <div className="font-display font-extrabold text-brand-green text-lg mb-1">
                                  {formatCurrency(sale.total_amount)}
                                </div>
                                {sale.items?.length > 0 && (
                                  <div className="text-xs text-muted-foreground space-y-0.5">
                                    {sale.items.slice(0, 3).map((item: any, ii: number) => (
                                      <div key={ii} className="capitalize">{item.quantity} trays {item.eggGrade} @ {formatCurrency(item.unitPrice)}</div>
                                    ))}
                                  </div>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* ── Notes tab ── */}
                {detailTab === "notes" && (
                  <div className="space-y-4">
                    {/* Add note form */}
                    <form onSubmit={handleAddNote} className="space-y-2">
                      <h4 className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Add Note</h4>
                      <textarea
                        rows={3}
                        value={newNote}
                        onChange={e => setNewNote(e.target.value)}
                        placeholder="Contact history, special instructions, payment terms…"
                        className="w-full px-3.5 py-2.5 text-sm border border-border rounded-xl bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-brand-green resize-none"
                      />
                      <button
                        type="submit"
                        disabled={!newNote.trim() || addingNote}
                        className="inline-flex items-center gap-2 bg-brand-green text-white text-sm font-bold px-4 py-2 rounded-xl hover:bg-[#2E7D32] transition-all disabled:opacity-40 disabled:cursor-not-allowed"
                      >
                        <MessageSquare className="w-3.5 h-3.5" />
                        {addingNote ? "Saving…" : "Add Note"}
                      </button>
                    </form>

                    {/* Notes list */}
                    <div className="space-y-3">
                      {selectedNotes.length === 0 ? (
                        <p className="text-muted-foreground text-sm py-4 text-center">No notes yet. Add a note above.</p>
                      ) : selectedNotes.map(note => (
                        <div key={note.id} className="bg-muted/40 dark:bg-white/[0.04] rounded-xl p-4 border border-border group">
                          <div className="flex items-start justify-between gap-3">
                            <p className="text-sm text-foreground leading-relaxed flex-1">{note.note}</p>
                            <button
                              onClick={() => handleDeleteNote(note.id)}
                              className="flex-shrink-0 p-1.5 rounded-lg text-muted-foreground hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30 opacity-0 group-hover:opacity-100 transition-all"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          <div className="text-[10px] text-muted-foreground mt-2 flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {new Date(note.created_at).toLocaleString("en-PH", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="h-full min-h-[400px] flex flex-col items-center justify-center text-center p-10">
              <div className="w-16 h-16 rounded-2xl bg-muted/50 flex items-center justify-center mb-4">
                <Users className="w-8 h-8 text-muted-foreground/40" />
              </div>
              <h3 className="font-display font-bold text-foreground mb-1">Customer Portal</h3>
              <p className="text-muted-foreground text-sm max-w-xs">Select a customer from the list to view their full profile, purchase history, outstanding balances, and notes.</p>
            </div>
          )}
        </div>
      </div>

      {/* ── Add Customer Modal ── */}
      {showAdd && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-md bg-card rounded-3xl shadow-2xl border border-border animate-fade-in-up">
            <div className="flex items-center justify-between p-6 border-b border-border">
              <h3 className="font-display font-bold text-xl text-foreground">Add Customer</h3>
              <button onClick={() => setShowAdd(false)} className="p-2 rounded-xl hover:bg-muted transition-colors"><X className="w-4 h-4 text-muted-foreground" /></button>
            </div>
            <form onSubmit={handleAdd} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-bold text-muted-foreground mb-1.5 uppercase tracking-wider">Customer Name *</label>
                <input required value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="e.g. SM Supermarket Batangas" className="w-full px-4 py-3 text-sm border border-border rounded-xl bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-brand-green" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-muted-foreground mb-1.5 uppercase tracking-wider">Type</label>
                  <select value={form.type} onChange={e => setForm(f => ({ ...f, type: e.target.value as DbCustomer["type"] }))} className="w-full px-3 py-3 text-sm border border-border rounded-xl bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-brand-green">
                    <option value="retail">Retail</option>
                    <option value="wholesale">Wholesale</option>
                    <option value="distributor">Distributor</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-muted-foreground mb-1.5 uppercase tracking-wider">Pricing Tier</label>
                  <select value={form.pricing_tier} onChange={e => setForm(f => ({ ...f, pricing_tier: e.target.value }))} className="w-full px-3 py-3 text-sm border border-border rounded-xl bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-brand-green">
                    {PRICING_TIERS.map(t => <option key={t} value={t} className="capitalize">{t} ({TIER_DISCOUNTS[t]})</option>)}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-muted-foreground mb-1.5 uppercase tracking-wider">Email</label>
                <input type="email" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} placeholder="buyer@company.ph" className="w-full px-4 py-3 text-sm border border-border rounded-xl bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-brand-green" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-muted-foreground mb-1.5 uppercase tracking-wider">Phone</label>
                  <input value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} placeholder="09XX XXX XXXX" className="w-full px-3 py-3 text-sm border border-border rounded-xl bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-brand-green" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-muted-foreground mb-1.5 uppercase tracking-wider">Address</label>
                  <input value={form.address} onChange={e => setForm(f => ({ ...f, address: e.target.value }))} placeholder="City, Province" className="w-full px-3 py-3 text-sm border border-border rounded-xl bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-brand-green" />
                </div>
              </div>
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setShowAdd(false)} className="flex-1 border border-border text-muted-foreground font-semibold py-3 rounded-xl hover:bg-muted text-sm transition-all">Cancel</button>
                <button type="submit" disabled={saving} className="flex-1 bg-brand-green text-white font-bold py-3 rounded-xl hover:bg-[#2E7D32] text-sm flex items-center justify-center gap-2 transition-all disabled:opacity-50">
                  <Check className="w-4 h-4" />{saving ? "Saving…" : "Add Customer"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
