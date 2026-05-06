import { useState } from "react";
import { DollarSign, Save, Info, TrendingUp } from "lucide-react";
import { MOCK_PRICING } from "@/lib/mockData";
import { PricingMatrix, EggGrade } from "@/types";
import { formatDate } from "@/lib/utils";
import { toast } from "sonner";

const GRADE_INFO: Record<EggGrade, { label: string; desc: string; color: string }> = {
  jumbo: { label: "Jumbo", desc: "> 70g per egg", color: "bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-400" },
  large: { label: "Large", desc: "60–70g per egg", color: "badge-green" },
  medium: { label: "Medium", desc: "50–60g per egg", color: "badge-blue" },
  small: { label: "Small", desc: "40–50g per egg", color: "badge-yellow" },
  cracked: { label: "Cracked", desc: "Damaged shell", color: "badge-red" },
  reject: { label: "Reject", desc: "Unfit for sale", color: "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-400" },
};

export default function PricingEngine() {
  const [pricing, setPricing] = useState<PricingMatrix[]>(MOCK_PRICING);
  const [editing, setEditing] = useState<string | null>(null);
  const [editVals, setEditVals] = useState<{ retail: string; wholesale: string; distributor: string }>({ retail: "", wholesale: "", distributor: "" });

  function startEdit(item: PricingMatrix) {
    setEditing(item.id);
    setEditVals({ retail: item.retailPrice.toString(), wholesale: item.wholesalePrice.toString(), distributor: item.distributorPrice.toString() });
  }

  function saveEdit(id: string) {
    setPricing(prev => prev.map(p => p.id === id ? {
      ...p,
      retailPrice: Number(editVals.retail),
      wholesalePrice: Number(editVals.wholesale),
      distributorPrice: Number(editVals.distributor),
      effectiveDate: new Date().toISOString().split("T")[0],
    } : p));
    toast.success("Pricing updated successfully. Changes take effect immediately.");
    setEditing(null);
  }

  function cancelEdit() {
    setEditing(null);
  }

  const totalDailyEggs = 28450;
  const estimatedRevenue = pricing.reduce((s, p) => {
    const pct = { jumbo: 0.28, large: 0.42, medium: 0.20, small: 0.07, cracked: 0.02, reject: 0.01 }[p.grade] || 0;
    const eggs = Math.round(totalDailyEggs * pct);
    return s + (eggs / 30) * p.wholesalePrice;
  }, 0);

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-foreground">Pricing Engine</h2>
          <p className="text-muted-foreground text-sm mt-0.5">Dynamic pricing matrix for all egg grades — retail, wholesale, and distributor tiers</p>
        </div>
      </div>

      {/* Info banner */}
      <div className="bg-blue-50 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-900/30 rounded-2xl p-4 flex items-start gap-3">
        <Info className="w-5 h-5 text-blue-500 flex-shrink-0 mt-0.5" />
        <div className="text-sm text-blue-700 dark:text-blue-300">
          <span className="font-semibold">Pricing Auto-Apply:</span> Updated prices automatically apply to all new sales transactions. Prices are per egg unit. Tray price (30 eggs) = unit price × 30.
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
        <div className="bg-brand-green text-white rounded-2xl p-4 shadow-card">
          <div className="text-2xl font-display font-extrabold">₱{estimatedRevenue.toLocaleString(undefined, { maximumFractionDigits: 0 })}</div>
          <div className="text-xs font-medium opacity-80 mt-0.5">Est. Daily Revenue (wholesale avg)</div>
        </div>
        <div className="bg-brand-gold text-gray-900 rounded-2xl p-4 shadow-card">
          <div className="text-2xl font-display font-extrabold">₱{pricing.find(p => p.grade === "jumbo")?.retailPrice.toFixed(2)}</div>
          <div className="text-xs font-medium opacity-80 mt-0.5">Jumbo Retail Price / egg</div>
        </div>
        <div className="bg-card border border-border rounded-2xl p-4 shadow-card col-span-2 lg:col-span-1">
          <div className="text-2xl font-display font-extrabold text-foreground">{formatDate(new Date())}</div>
          <div className="text-xs font-medium text-muted-foreground mt-0.5">Last Updated</div>
        </div>
      </div>

      {/* Pricing table */}
      <div className="bg-card border border-border rounded-2xl shadow-card overflow-hidden">
        <div className="p-5 border-b border-border flex items-center justify-between">
          <h3 className="font-display font-semibold text-foreground">Price Matrix</h3>
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <TrendingUp className="w-3.5 h-3.5" />
            Click any row to edit prices
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-muted/50">
              <tr>
                {["Grade", "Size", "Retail Price (₱/egg)", "Wholesale Price (₱/egg)", "Distributor Price (₱/egg)", "Est. Tray (Retail)", "Actions"].map(h => (
                  <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {pricing.map(p => {
                const info = GRADE_INFO[p.grade];
                const isEditing = editing === p.id;
                return (
                  <tr key={p.id} className={`transition-colors ${isEditing ? "bg-brand-green/5" : "hover:bg-muted/30"}`}>
                    <td className="px-4 py-3">
                      <span className={`text-xs px-2.5 py-1 rounded-full font-semibold capitalize ${info.color}`}>{info.label}</span>
                    </td>
                    <td className="px-4 py-3 text-muted-foreground text-xs">{info.desc}</td>
                    <td className="px-4 py-3">
                      {isEditing
                        ? <input type="number" step="0.01" value={editVals.retail} onChange={e => setEditVals(v => ({ ...v, retail: e.target.value }))} className="w-24 px-2 py-1.5 text-sm border border-brand-green rounded-lg bg-background text-foreground focus:outline-none" />
                        : <span className="font-bold text-foreground">₱{p.retailPrice.toFixed(2)}</span>
                      }
                    </td>
                    <td className="px-4 py-3">
                      {isEditing
                        ? <input type="number" step="0.01" value={editVals.wholesale} onChange={e => setEditVals(v => ({ ...v, wholesale: e.target.value }))} className="w-24 px-2 py-1.5 text-sm border border-brand-green rounded-lg bg-background text-foreground focus:outline-none" />
                        : <span className="font-bold text-foreground">₱{p.wholesalePrice.toFixed(2)}</span>
                      }
                    </td>
                    <td className="px-4 py-3">
                      {isEditing
                        ? <input type="number" step="0.01" value={editVals.distributor} onChange={e => setEditVals(v => ({ ...v, distributor: e.target.value }))} className="w-24 px-2 py-1.5 text-sm border border-brand-green rounded-lg bg-background text-foreground focus:outline-none" />
                        : <span className="font-bold text-foreground">₱{p.distributorPrice.toFixed(2)}</span>
                      }
                    </td>
                    <td className="px-4 py-3">
                      <span className="text-muted-foreground">₱{(p.retailPrice * 30).toFixed(2)}</span>
                    </td>
                    <td className="px-4 py-3">
                      {isEditing ? (
                        <div className="flex gap-2">
                          <button onClick={() => saveEdit(p.id)} className="inline-flex items-center gap-1 bg-brand-green text-white text-xs font-semibold px-3 py-1.5 rounded-lg hover:bg-brand-green-light transition-colors">
                            <Save className="w-3 h-3" />Save
                          </button>
                          <button onClick={cancelEdit} className="text-xs text-muted-foreground hover:text-foreground border border-border px-3 py-1.5 rounded-lg hover:bg-muted transition-colors">
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button onClick={() => startEdit(p)} className="text-xs text-brand-green font-semibold hover:underline">
                          Edit
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Tier comparison */}
      <div className="bg-card border border-border rounded-2xl p-6 shadow-card">
        <h3 className="font-display font-semibold text-foreground mb-5">Tier Comparison — Per Tray (30 eggs)</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left">
                <th className="pb-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide">Grade</th>
                <th className="pb-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide text-center">Retail</th>
                <th className="pb-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide text-center">Wholesale</th>
                <th className="pb-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide text-center">Distributor</th>
                <th className="pb-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide text-center">Retail Margin</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {pricing.map(p => {
                const info = GRADE_INFO[p.grade];
                const margin = ((p.retailPrice - p.distributorPrice) / p.distributorPrice * 100).toFixed(1);
                return (
                  <tr key={p.id} className="hover:bg-muted/30 transition-colors">
                    <td className="py-3">
                      <span className={`text-xs px-2.5 py-1 rounded-full font-medium capitalize ${info.color}`}>{info.label}</span>
                    </td>
                    <td className="py-3 text-center font-bold text-foreground">₱{(p.retailPrice * 30).toFixed(2)}</td>
                    <td className="py-3 text-center font-bold text-foreground">₱{(p.wholesalePrice * 30).toFixed(2)}</td>
                    <td className="py-3 text-center font-bold text-foreground">₱{(p.distributorPrice * 30).toFixed(2)}</td>
                    <td className="py-3 text-center">
                      <span className="badge-green text-xs px-2 py-0.5 rounded-full font-bold">+{margin}%</span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
