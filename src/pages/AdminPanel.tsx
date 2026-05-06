import { useState } from "react";
import { ShieldCheck, Building2, Users, TrendingUp, Search, Crown, AlertTriangle } from "lucide-react";
import { MOCK_ADMIN_TENANTS } from "@/lib/mockData";
import { Tenant } from "@/types";
import { formatDate, formatCurrency } from "@/lib/utils";
import { toast } from "sonner";

const PLAN_COLORS: Record<string, string> = {
  free: "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-400",
  basic: "badge-blue",
  pro: "badge-green",
  enterprise: "bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-400",
};

const STATUS_COLORS: Record<string, string> = {
  active: "badge-green",
  trial: "badge-yellow",
  expired: "badge-red",
  cancelled: "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400",
};

const PLAN_MRR: Record<string, number> = { free: 0, basic: 990, pro: 2490, enterprise: 8000 };

export default function AdminPanel() {
  const [tenants] = useState<Tenant[]>(MOCK_ADMIN_TENANTS);
  const [search, setSearch] = useState("");
  const [planFilter, setPlanFilter] = useState("all");
  const [selected, setSelected] = useState<Tenant | null>(null);

  const filtered = tenants.filter(t =>
    (planFilter === "all" || t.plan === planFilter) &&
    (t.name.toLowerCase().includes(search.toLowerCase()) || t.slug.includes(search.toLowerCase()))
  );

  const totalMRR = tenants.filter(t => t.planStatus === "active").reduce((s, t) => s + PLAN_MRR[t.plan], 0);
  const totalFarms = tenants.reduce((s, t) => s + t.farmCount, 0);
  const activeCount = tenants.filter(t => t.planStatus === "active").length;
  const trialCount = tenants.filter(t => t.planStatus === "trial").length;

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-brand-green/10 flex items-center justify-center">
          <ShieldCheck className="w-5 h-5 text-brand-green" />
        </div>
        <div>
          <h2 className="font-display text-2xl font-bold text-foreground">SaaS Admin Panel</h2>
          <p className="text-muted-foreground text-sm">Manage all tenants, subscriptions, and platform health</p>
        </div>
      </div>

      {/* Platform KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: "Monthly Recurring Revenue", value: formatCurrency(totalMRR), icon: TrendingUp, color: "bg-brand-green text-white" },
          { label: "Total Tenants", value: tenants.length, icon: Building2, color: "bg-brand-gold text-gray-900" },
          { label: "Active Subscriptions", value: activeCount, icon: Crown, color: "bg-purple-700 text-white" },
          { label: "On Trial", value: trialCount, icon: AlertTriangle, color: "bg-teal-700 text-white" },
        ].map(k => (
          <div key={k.label} className={`${k.color} rounded-2xl p-4 shadow-card`}>
            <k.icon className="w-5 h-5 opacity-80 mb-2" />
            <div className="text-2xl font-display font-extrabold">{k.value}</div>
            <div className="text-xs font-medium opacity-80 mt-0.5">{k.label}</div>
          </div>
        ))}
      </div>

      {/* Plan distribution */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {["free", "basic", "pro", "enterprise"].map(plan => {
          const count = tenants.filter(t => t.plan === plan).length;
          const mrr = tenants.filter(t => t.plan === plan && t.planStatus === "active").length * PLAN_MRR[plan];
          return (
            <div key={plan} className="bg-card border border-border rounded-2xl p-4 shadow-card">
              <div className="flex items-center justify-between mb-2">
                <span className={`text-xs px-2 py-0.5 rounded-full font-semibold capitalize ${PLAN_COLORS[plan]}`}>{plan}</span>
                <span className="text-lg font-display font-extrabold text-foreground">{count}</span>
              </div>
              <div className="text-xs text-muted-foreground">MRR: <span className="font-semibold text-brand-green">{formatCurrency(mrr)}</span></div>
            </div>
          );
        })}
      </div>

      {/* Tenant management */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-card border border-border rounded-2xl shadow-card overflow-hidden">
          <div className="p-4 border-b border-border flex gap-3 flex-wrap">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search tenants..." className="w-full pl-9 pr-4 py-2.5 text-sm border border-border rounded-xl bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-brand-green" />
            </div>
            <select value={planFilter} onChange={e => setPlanFilter(e.target.value)} className="px-3 py-2.5 text-sm border border-border rounded-xl bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-brand-green">
              <option value="all">All Plans</option>
              <option value="free">Free</option>
              <option value="basic">Basic</option>
              <option value="pro">Pro</option>
              <option value="enterprise">Enterprise</option>
            </select>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-muted/50">
                <tr>{["Organization", "Plan", "Status", "Farms", "Users", "Joined", "MRR"].map(h => (
                  <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide whitespace-nowrap">{h}</th>
                ))}</tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filtered.map(t => (
                  <tr key={t.id} onClick={() => setSelected(t === selected ? null : t)}
                    className={`cursor-pointer transition-colors hover:bg-muted/30 ${selected?.id === t.id ? "bg-brand-green/5 border-l-2 border-brand-green" : ""}`}>
                    <td className="px-4 py-3">
                      <div className="font-semibold text-foreground text-sm">{t.name}</div>
                      <div className="text-muted-foreground text-xs">{t.slug}.layerfarm.cloud</div>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`text-xs px-2.5 py-1 rounded-full font-semibold capitalize ${PLAN_COLORS[t.plan]}`}>{t.plan}</span>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`text-xs px-2.5 py-1 rounded-full font-medium capitalize ${STATUS_COLORS[t.planStatus]}`}>{t.planStatus}</span>
                    </td>
                    <td className="px-4 py-3 text-foreground font-medium">{t.farmCount}</td>
                    <td className="px-4 py-3 text-foreground font-medium">{t.userCount}</td>
                    <td className="px-4 py-3 text-muted-foreground text-xs">{formatDate(t.createdAt)}</td>
                    <td className="px-4 py-3 font-bold text-brand-green">
                      {t.planStatus === "active" ? formatCurrency(PLAN_MRR[t.plan]) : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Tenant detail */}
        <div className="bg-card border border-border rounded-2xl shadow-card p-6">
          {selected ? (
            <div className="space-y-5">
              <div>
                <div className="flex items-center gap-2 flex-wrap mb-1">
                  <span className={`text-xs px-2.5 py-1 rounded-full font-semibold capitalize ${PLAN_COLORS[selected.plan]}`}>{selected.plan}</span>
                  <span className={`text-xs px-2.5 py-1 rounded-full font-medium capitalize ${STATUS_COLORS[selected.planStatus]}`}>{selected.planStatus}</span>
                </div>
                <h3 className="font-display font-bold text-foreground text-lg">{selected.name}</h3>
                <p className="text-muted-foreground text-xs">{selected.slug}.layerfarm.cloud</p>
              </div>

              <div className="space-y-2.5 text-sm">
                {[
                  { label: "Owner", value: selected.owner },
                  { label: "Farms", value: selected.farmCount },
                  { label: "Users", value: selected.userCount },
                  { label: "Joined", value: formatDate(selected.createdAt) },
                  { label: "MRR", value: selected.planStatus === "active" ? formatCurrency(PLAN_MRR[selected.plan]) : "—" },
                  ...(selected.trialEndsAt ? [{ label: "Trial Ends", value: formatDate(selected.trialEndsAt) }] : []),
                ].map(r => (
                  <div key={r.label} className="flex justify-between">
                    <span className="text-muted-foreground">{r.label}</span>
                    <span className="font-semibold text-foreground">{r.value}</span>
                  </div>
                ))}
              </div>

              <div className="space-y-2 pt-2">
                <button onClick={() => toast.success("Tenant impersonation — available in production mode")} className="w-full text-sm font-semibold bg-brand-green text-white py-2.5 rounded-xl hover:bg-brand-green-light transition-colors">
                  Impersonate Tenant
                </button>
                <button onClick={() => toast.info("Plan upgrade modal — billing integration required")} className="w-full text-sm font-semibold border border-brand-gold text-brand-gold py-2.5 rounded-xl hover:bg-brand-gold/10 transition-colors">
                  Change Plan
                </button>
                <button onClick={() => toast.error("Suspend tenant — requires confirmation")} className="w-full text-sm font-medium border border-red-200 dark:border-red-900/30 text-red-600 py-2.5 rounded-xl hover:bg-red-50 dark:hover:bg-red-950/20 transition-colors">
                  Suspend Tenant
                </button>
              </div>
            </div>
          ) : (
            <div className="h-full flex flex-col items-center justify-center text-center py-12">
              <Building2 className="w-10 h-10 text-muted-foreground/30 mb-3" />
              <p className="text-muted-foreground text-sm">Select a tenant to manage</p>
            </div>
          )}
        </div>
      </div>

      {/* Revenue summary */}
      <div className="bg-card border border-border rounded-2xl p-6 shadow-card">
        <h3 className="font-display font-semibold text-foreground mb-4">Revenue Breakdown by Plan</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {["free", "basic", "pro", "enterprise"].map(plan => {
            const active = tenants.filter(t => t.plan === plan && t.planStatus === "active").length;
            const mrr = active * PLAN_MRR[plan];
            const arr = mrr * 12;
            return (
              <div key={plan} className="p-4 bg-muted/50 rounded-xl">
                <span className={`text-xs px-2 py-0.5 rounded-full font-semibold capitalize ${PLAN_COLORS[plan]}`}>{plan}</span>
                <div className="mt-3 font-display font-bold text-xl text-brand-green">{formatCurrency(mrr)}</div>
                <div className="text-xs text-muted-foreground mt-0.5">{active} active tenants</div>
                <div className="text-xs text-muted-foreground">ARR: {formatCurrency(arr)}</div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
