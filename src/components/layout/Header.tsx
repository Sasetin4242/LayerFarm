import { useNavigate, useLocation } from "react-router-dom";
import { Menu, Bell, Sun, Moon, LogOut, ChevronRight, Globe } from "lucide-react";
import { getUser, logout } from "@/lib/auth";
import { useI18n } from "@/hooks/useI18n";

const PAGE_TITLE_KEYS: Record<string, string> = {
  "/dashboard": "nav_dashboard",
  "/production": "nav_production",
  "/inventory": "nav_inventory",
  "/sales": "nav_sales",
  "/analytics": "nav_analytics",
  "/customers": "nav_customers",
  "/pricing": "nav_pricing",
  "/notifications": "nav_notifications",
  "/settings": "nav_settings",
  "/admin": "nav_admin",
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

  const titleKey = PAGE_TITLE_KEYS[location.pathname];
  const title = titleKey ? t(titleKey as Parameters<typeof t>[0]) : "LayerFarm Cloud";

  function handleLogout() {
    logout();
    navigate("/login");
  }

  function toggleLanguage() {
    const next = language === "en" ? "tl" : "en";
    setLanguage(next);
  }

  return (
    <header className="h-16 flex-shrink-0 bg-card border-b border-border flex items-center px-4 md:px-6 gap-4 shadow-[0_1px_0_0_hsl(var(--border))]">
      <button
        onClick={onMenuClick}
        className="lg:hidden p-2 rounded-lg hover:bg-muted transition-colors min-w-[44px] min-h-[44px] flex items-center justify-center"
        aria-label="Open menu"
      >
        <Menu className="w-5 h-5 text-muted-foreground" />
      </button>

      {/* Breadcrumb */}
      <div className="flex items-center gap-2 flex-1 min-w-0">
        <span className="text-muted-foreground text-sm hidden sm:block flex-shrink-0">LayerFarm</span>
        <ChevronRight className="w-3.5 h-3.5 text-muted-foreground hidden sm:block flex-shrink-0" />
        <h1 className="font-display font-semibold text-foreground text-base truncate">{title}</h1>
      </div>

      {/* Right actions */}
      <div className="flex items-center gap-1">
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
