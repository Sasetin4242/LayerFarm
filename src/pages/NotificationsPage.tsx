import { useState } from "react";
import { Bell, Package, AlertTriangle, CreditCard, ArrowLeftRight, Info, Check, CheckCheck } from "lucide-react";
import { MOCK_NOTIFICATIONS } from "@/lib/mockData";
import { Notification } from "@/types";
import { formatDateTime } from "@/lib/utils";
import { toast } from "sonner";

const TYPE_CONFIG: Record<Notification["type"], { icon: typeof Bell; color: string; bg: string }> = {
  low_stock: { icon: Package, color: "text-red-600 dark:text-red-400", bg: "bg-red-100 dark:bg-red-900/30" },
  production_alert: { icon: AlertTriangle, color: "text-yellow-600 dark:text-yellow-400", bg: "bg-yellow-100 dark:bg-yellow-900/30" },
  subscription: { icon: CreditCard, color: "text-blue-600 dark:text-blue-400", bg: "bg-blue-100 dark:bg-blue-900/30" },
  transfer: { icon: ArrowLeftRight, color: "text-purple-600 dark:text-purple-400", bg: "bg-purple-100 dark:bg-purple-900/30" },
  system: { icon: Info, color: "text-brand-green dark:text-green-400", bg: "bg-brand-green/10 dark:bg-green-900/20" },
};

const FILTER_TABS = ["all", "unread", "low_stock", "production_alert", "subscription", "system"] as const;

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState<Notification[]>(MOCK_NOTIFICATIONS);
  const [filter, setFilter] = useState<typeof FILTER_TABS[number]>("all");

  const filtered = notifications.filter(n => {
    if (filter === "all") return true;
    if (filter === "unread") return !n.isRead;
    return n.type === filter;
  }).sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  const unreadCount = notifications.filter(n => !n.isRead).length;

  function markRead(id: string) {
    setNotifications(prev => prev.map(n => n.id === id ? { ...n, isRead: true } : n));
  }

  function markAllRead() {
    setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
    toast.success("All notifications marked as read");
  }

  return (
    <div className="space-y-6 animate-fade-in max-w-3xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-foreground">Notifications</h2>
          <p className="text-muted-foreground text-sm mt-0.5">
            {unreadCount > 0 ? <><span className="text-brand-green font-semibold">{unreadCount} unread</span> — stay on top of alerts and updates</> : "All caught up — no unread notifications"}
          </p>
        </div>
        {unreadCount > 0 && (
          <button onClick={markAllRead} className="inline-flex items-center gap-2 text-sm font-medium text-brand-green hover:underline">
            <CheckCheck className="w-4 h-4" />Mark all as read
          </button>
        )}
      </div>

      {/* Filter tabs */}
      <div className="flex gap-2 flex-wrap">
        {FILTER_TABS.map(f => {
          const count = f === "all" ? notifications.length : f === "unread" ? unreadCount : notifications.filter(n => n.type === f).length;
          return (
            <button key={f} onClick={() => setFilter(f)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium capitalize transition-colors ${filter === f ? "bg-brand-green text-white" : "bg-muted text-muted-foreground hover:text-foreground"}`}>
              {f.replace("_", " ")} ({count})
            </button>
          );
        })}
      </div>

      {/* Notification list */}
      <div className="space-y-3">
        {filtered.map(n => {
          const cfg = TYPE_CONFIG[n.type];
          const Icon = cfg.icon;
          return (
            <div
              key={n.id}
              onClick={() => markRead(n.id)}
              className={`flex gap-4 p-4 rounded-2xl border cursor-pointer transition-all duration-200 hover:shadow-card ${
                !n.isRead
                  ? "bg-card border-border shadow-card"
                  : "bg-muted/30 border-transparent"
              }`}
            >
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${cfg.bg}`}>
                <Icon className={`w-5 h-5 ${cfg.color}`} />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className={`font-semibold text-sm ${!n.isRead ? "text-foreground" : "text-muted-foreground"}`}>{n.title}</span>
                      {!n.isRead && <span className="w-2 h-2 rounded-full bg-brand-green flex-shrink-0" />}
                    </div>
                    <p className={`text-sm mt-1 leading-relaxed ${!n.isRead ? "text-muted-foreground" : "text-muted-foreground/60"}`}>{n.message}</p>
                  </div>
                  {n.isRead && (
                    <Check className="w-4 h-4 text-brand-green flex-shrink-0 mt-0.5" />
                  )}
                </div>
                <div className="flex items-center justify-between mt-2">
                  <span className="text-xs text-muted-foreground">{formatDateTime(n.createdAt)}</span>
                  <span className={`text-[10px] font-medium px-2 py-0.5 rounded-full capitalize ${cfg.bg} ${cfg.color}`}>{n.type.replace("_", " ")}</span>
                </div>
              </div>
            </div>
          );
        })}
        {filtered.length === 0 && (
          <div className="text-center py-16">
            <Bell className="w-12 h-12 text-muted-foreground/30 mx-auto mb-3" />
            <p className="text-muted-foreground">No notifications in this category</p>
          </div>
        )}
      </div>
    </div>
  );
}
