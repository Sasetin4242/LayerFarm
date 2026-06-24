import { useNavigate, useLocation } from "react-router-dom";
import { useState, useEffect, useMemo } from "react";
import {
  Menu, Bell, Sun, Moon, LogOut, Globe,
  LayoutDashboard, Egg, Package, ShoppingCart,
  BarChart3, Users, DollarSign, Settings, ShieldCheck
} from "lucide-react";
import { getUser, logout } from "@/lib/auth";
import { useI18n } from "@/hooks/useI18n";

const PAGE_DETAILS: Record<
  string,
  {
    titleKey: string;
    descKey: string;
    icon: any;
    colorClass: string;
  }
> = {
  "/dashboard": { titleKey: "dash_title", descKey: "dash_subtitle", icon: LayoutDashboard, colorClass: "text-blue-500 bg-blue-500/10 dark:bg-blue-500/15" },
  "/production": { titleKey: "prod_title", descKey: "prod_subtitle", icon: Egg, colorClass: "text-emerald-500 bg-emerald-500/10 dark:bg-emerald-500/15" },
  "/inventory": { titleKey: "inv_title", descKey: "inv_subtitle", icon: Package, colorClass: "text-amber-500 bg-amber-500/10 dark:bg-amber-500/15" },
  "/sales": { titleKey: "sales_title", descKey: "sales_subtitle", icon: ShoppingCart, colorClass: "text-violet-500 bg-violet-500/10 dark:bg-violet-500/15" },
  "/analytics": { titleKey: "analytics_title", descKey: "analytics_subtitle", icon: BarChart3, colorClass: "text-pink-500 bg-pink-500/10 dark:bg-pink-500/15" },
  "/customers": { titleKey: "nav_customers", descKey: "", icon: Users, colorClass: "text-indigo-500 bg-indigo-500/10 dark:bg-indigo-500/15" },
  "/pricing": { titleKey: "nav_pricing", descKey: "", icon: DollarSign, colorClass: "text-emerald-500 bg-emerald-500/10 dark:bg-emerald-500/15" },
  "/notifications": { titleKey: "notif_title", descKey: "", icon: Bell, colorClass: "text-rose-500 bg-rose-500/10 dark:bg-rose-500/15" },
  "/settings": { titleKey: "settings_title", descKey: "settings_subtitle", icon: Settings, colorClass: "text-slate-500 bg-slate-500/10 dark:bg-slate-500/15" },
  "/admin": { titleKey: "nav_admin", descKey: "", icon: ShieldCheck, colorClass: "text-red-500 bg-red-500/10 dark:bg-red-500/15" },
};

interface HeaderProps {
  onMenuClick: () => void;
  theme: "light" | "dark";
  onToggleTheme: () => void;
  badgeCount: number;
}

export default function Header({ onMenuClick, theme, onToggleTheme, badgeCount }: HeaderProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const user = getUser();
  const { t, language, setLanguage } = useI18n();

  const details = PAGE_DETAILS[location.pathname] || { titleKey: "", descKey: "", icon: null, colorClass: "" };
  const title = details.titleKey ? t(details.titleKey as any) : "LayerFarm Cloud";

  const description = useMemo(() => {
    if (location.pathname === "/customers") {
      return language === "en"
        ? "Manage buyer relationships, purchase history, balances, and pricing tiers"
        : "Pamahalaan ang mga mamimili, kasaysayan ng pagbili, balanse, at antas ng presyo";
    }
    if (location.pathname === "/pricing") {
      return language === "en"
        ? "Dynamic pricing matrix for all egg grades — retail, wholesale, and distributor tiers"
        : "Dinamikong matris ng presyo para sa lahat ng uri ng itlog";
    }
    if (location.pathname === "/admin") {
      return language === "en"
        ? "Manage all tenants, subscriptions, and platform health"
        : "Pamahalaan ang lahat ng nangungupahan, subscription, at kalusugan ng platform";
    }
    if (location.pathname === "/notifications") {
      return language === "en"
        ? "View alerts and system messages"
        : "Tingnan ang mga alerto at mensahe ng system";
    }
    return details.descKey ? t(details.descKey as any) : "";
  }, [details.descKey, location.pathname, language, t]);

  const [time, setTime] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const formattedTime = time.toLocaleTimeString(language === "en" ? "en-US" : "fil-PH", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: true,
  });

  const formattedHeaderDate = time.toLocaleDateString(language === "en" ? "en-US" : "fil-PH", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  });

  function handleLogout() {
    logout();
    navigate("/login");
  }

  function toggleLanguage() {
    const next = language === "en" ? "tl" : "en";
    setLanguage(next);
  }

  const IconComponent = details.icon;

  return (
    <header className="h-16 flex-shrink-0 bg-card border-b border-border flex items-center px-4 md:px-6 gap-4 shadow-[0_1px_0_0_hsl(var(--border))]">
      <button
        onClick={onMenuClick}
        className="lg:hidden p-2 rounded-lg hover:bg-muted transition-colors min-w-[44px] min-h-[44px] flex items-center justify-center"
        aria-label="Open menu"
      >
        <Menu className="w-5 h-5 text-muted-foreground" />
      </button>

      {/* Page Title & Description with Colorized Icon */}
      <div className="flex items-center gap-3 flex-1 min-w-0">
        {IconComponent && (
          <div className={`p-2 rounded-xl flex-shrink-0 flex items-center justify-center ${details.colorClass}`}>
            <IconComponent className="w-4 h-4 md:w-5 md:h-5" />
          </div>
        )}
        <div className="flex flex-col min-w-0">
          <h1 className="font-display font-extrabold text-foreground text-base md:text-lg leading-tight tracking-tight truncate">
            {title}
          </h1>
          {description && (
            <p className="text-muted-foreground text-[10px] md:text-[11px] mt-0.5 font-medium leading-none truncate hidden sm:block">
              {description}
            </p>
          )}
        </div>
      </div>

      {/* Right actions */}
      <div className="flex items-center gap-1.5">
        {/* Live Realtime Date & Time */}
        <div className="hidden md:flex items-center gap-2 px-3 py-1.5 bg-muted/50 border border-border rounded-xl text-[10.5px] font-semibold text-muted-foreground shadow-sm">
          <span className="text-foreground font-bold tracking-tight">{formattedHeaderDate}</span>
          <span className="w-px h-3.5 bg-border" />
          <span className="font-mono text-brand-green font-bold tracking-wider tabular-nums uppercase">{formattedTime}</span>
        </div>

        {/* Language toggle */}
        <button
          onClick={toggleLanguage}
          className="p-2 rounded-lg hover:bg-muted transition-colors min-w-[44px] min-h-[44px] flex items-center justify-center gap-1"
          title={language === "en" ? "Switch to Filipino" : "Switch to English"}
        >
          <Globe className="w-4 h-4 text-muted-foreground" />
          <span className="text-[10px] font-bold text-muted-foreground uppercase hidden sm:block">{language}</span>
        </button>

        {/* Theme toggle */}
        <button
          onClick={onToggleTheme}
          className="p-2 rounded-lg hover:bg-muted transition-colors min-w-[44px] min-h-[44px] flex items-center justify-center"
          title={t("header_toggle_theme")}
        >
          {theme === "light"
            ? <Moon className="text-muted-foreground" size={18} />
            : <Sun className="text-muted-foreground" size={18} />}
        </button>

        {/* Notifications bell */}
        <button
          onClick={() => navigate("/notifications")}
          className="relative p-2 rounded-lg hover:bg-muted transition-colors min-w-[44px] min-h-[44px] flex items-center justify-center"
          aria-label={`${badgeCount} unread notifications`}
        >
          <Bell className="text-muted-foreground" size={18} />
          {badgeCount > 0 && (
            <span className="absolute top-1.5 right-1.5 min-w-[16px] h-4 bg-red-500 rounded-full text-white text-[9px] font-bold flex items-center justify-center px-0.5 animate-pulse-green">
              {badgeCount > 99 ? "99+" : badgeCount}
            </span>
          )}
        </button>

        <div className="h-8 w-px bg-border mx-1 hidden sm:block" />

        {/* User info */}
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-full bg-brand-green flex items-center justify-center flex-shrink-0">
            <span className="text-white text-xs font-bold">
              {user?.name.split(" ").map(n => n[0]).join("").slice(0, 2)}
            </span>
          </div>
          <div className="hidden md:block">
            <div className="text-sm font-medium text-foreground leading-tight">{user?.name}</div>
            <div className="text-[11px] text-muted-foreground capitalize">{user?.role}</div>
          </div>
        </div>

        <button
          onClick={handleLogout}
          className="p-2 rounded-lg hover:bg-red-50 dark:hover:bg-red-950/30 hover:text-red-600 text-muted-foreground transition-colors ml-1 min-w-[44px] min-h-[44px] flex items-center justify-center"
          title={t("header_logout")}
        >
          <LogOut size={16} />
        </button>
      </div>
    </header>
  );
}
