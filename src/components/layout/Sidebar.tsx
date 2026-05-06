import { Link, useLocation } from "react-router-dom";
import { cn } from "@/lib/utils";
import { getUser, getTenant } from "@/lib/auth";
import { useI18n } from "@/hooks/useI18n";
import {
  LayoutDashboard, Egg, Package, ShoppingCart, BarChart3,
  Users, DollarSign, Bell, Settings, ShieldCheck, X, ChevronRight
} from "lucide-react";

const navItems = [
  { labelKey: "nav_dashboard", icon: LayoutDashboard, href: "/dashboard", roles: ["owner","admin","encoder","viewer"] },
  { labelKey: "nav_production", icon: Egg, href: "/production", roles: ["owner","admin","encoder","viewer"] },
  { labelKey: "nav_inventory", icon: Package, href: "/inventory", roles: ["owner","admin","encoder","viewer"] },
  { labelKey: "nav_sales", icon: ShoppingCart, href: "/sales", roles: ["owner","admin","encoder","viewer"] },
  { labelKey: "nav_analytics", icon: BarChart3, href: "/analytics", roles: ["owner","admin","viewer"] },
  { labelKey: "nav_customers", icon: Users, href: "/customers", roles: ["owner","admin","encoder"] },
  { labelKey: "nav_pricing", icon: DollarSign, href: "/pricing", roles: ["owner","admin"] },
  { labelKey: "nav_notifications", icon: Bell, href: "/notifications", roles: ["owner","admin","encoder","viewer"] },
  { labelKey: "nav_settings", icon: Settings, href: "/settings", roles: ["owner","admin"] },
  { labelKey: "nav_admin", icon: ShieldCheck, href: "/admin", roles: ["owner","admin"] },
] as const;

interface SidebarProps {
  open: boolean;
  onClose: () => void;
  badgeCount: number;
}

export default function Sidebar({ open, onClose, badgeCount }: SidebarProps) {
  const location = useLocation();
  const user = getUser();
  const tenant = getTenant();
  const { t } = useI18n();

  return (
    <aside
      className={cn(
        "fixed left-0 top-0 h-full w-64 z-30 flex flex-col transition-transform duration-300 ease-in-out",
        "shadow-[4px_0_24px_rgba(0,0,0,0.3)]",
        "bg-gradient-to-b from-[#071a07] via-[#0d2e0d] to-[#0a2410]",
        open ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
      )}
    >
      {/* Logo */}
      <div className="flex items-center justify-between px-5 py-5 border-b border-white/10">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl flex items-center justify-center bg-brand-gold shadow-glow-gold">
            <Egg className="w-5 h-5 text-[#071a07]" />
          </div>
          <div>
            <div className="text-white font-display font-bold text-base leading-tight">LayerFarm</div>
            <div className="text-brand-gold text-xs font-semibold tracking-wide">Cloud</div>
          </div>
        </div>
        <button
          onClick={onClose}
          className="lg:hidden text-white/60 hover:text-white transition-colors p-1 rounded-lg hover:bg-white/10 min-w-[36px] min-h-[36px] flex items-center justify-center"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Tenant info */}
      <div className="px-4 py-3 mx-3 mt-3 rounded-xl bg-white/5 border border-white/10">
        <div className="text-white/40 text-[10px] uppercase tracking-wider font-semibold mb-1">{t("nav_workspace")}</div>
        <div className="text-white text-sm font-semibold truncate">{tenant?.name}</div>
        <div className="flex items-center gap-2 mt-1.5">
          <span className="inline-flex items-center gap-1.5 text-[10px] font-semibold px-2 py-1 rounded-full bg-brand-gold/20 text-brand-gold capitalize border border-brand-gold/20">
            <span className="w-1.5 h-1.5 rounded-full bg-brand-gold" />
            {tenant?.plan} {t("nav_plan")}
          </span>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
        {navItems
          .filter(item => user && item.roles.includes(user.role as typeof item.roles[number]))
          .map(item => {
            const isActive = location.pathname === item.href;
            const Icon = item.icon;
            const isNotifItem = item.href === "/notifications";
            const showBadge = isNotifItem && badgeCount > 0;
            return (
              <Link
                key={item.href}
                to={item.href}
                onClick={onClose}
                className={cn(
                  "flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 group min-h-[44px]",
                  isActive
                    ? "bg-brand-gold text-[#0d2e0d] shadow-[0_2px_12px_rgba(249,168,37,0.35)]"
                    : "text-white/70 hover:text-white hover:bg-white/10"
                )}
              >
                <Icon
                  className={cn(
                    "flex-shrink-0 transition-colors",
                    isActive ? "text-[#0d2e0d]" : "text-white/50 group-hover:text-white"
                  )}
                  size={18}
                />
                <span className="flex-1 truncate">{t(item.labelKey)}</span>
                {showBadge && (
                  <span className={cn(
                    "flex-shrink-0 min-w-[20px] h-5 rounded-full text-white text-[10px] font-bold flex items-center justify-center px-1.5",
                    isActive ? "bg-[#0d2e0d] text-brand-gold" : "bg-red-500"
                  )}>
                    {badgeCount > 99 ? "99+" : badgeCount}
                  </span>
                )}
                {isActive && <ChevronRight className="w-3.5 h-3.5 text-[#0d2e0d]/60 flex-shrink-0" />}
              </Link>
            );
          })}
      </nav>

      {/* User info */}
      <div className="px-3 pb-5">
        <div className="flex items-center gap-3 px-3 py-3 rounded-xl bg-white/5 border border-white/10">
          <div className="w-8 h-8 rounded-full bg-brand-gold flex items-center justify-center flex-shrink-0">
            <span className="text-[#0d2e0d] text-xs font-bold">
              {user?.name.split(" ").map(n => n[0]).join("").slice(0, 2)}
            </span>
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-white text-xs font-semibold truncate">{user?.name}</div>
            <div className="text-white/40 text-[10px] capitalize mt-0.5">{user?.role}</div>
          </div>
          <div className="w-2 h-2 rounded-full bg-green-400 flex-shrink-0" title="Online" />
        </div>
      </div>
    </aside>
  );
}
