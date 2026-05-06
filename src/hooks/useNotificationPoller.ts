// useNotificationPoller — polls every 30 seconds to check for new alerts
// Generates notifications from: low stock, mortality spikes, production anomalies
// Shows toast + updates badge count via callback

import { useEffect, useRef, useCallback } from "react";
import { toast } from "sonner";
import { MOCK_INVENTORY, MOCK_PRODUCTION_LOGS } from "@/lib/mockData";

interface PollerOptions {
  onBadgeUpdate: (count: number) => void;
  enabled?: boolean;
}

type AlertType = "low_stock" | "mortality" | "production";

interface Alert {
  type: AlertType;
  title: string;
  message: string;
  key: string;
}

// Track which alerts have already been shown in this session
const shownAlerts = new Set<string>();

function checkForAlerts(): Alert[] {
  const alerts: Alert[] = [];

  // 1. Low stock check
  const lowStockItems = MOCK_INVENTORY.filter(i => i.quantity < i.minStock);
  lowStockItems.forEach(item => {
    const key = `low_stock_${item.id}`;
    alerts.push({
      type: "low_stock",
      title: "Low Stock Alert",
      message: `${item.name}: ${item.quantity}/${item.minStock} ${item.unit} remaining`,
      key,
    });
  });

  // 2. Mortality spike check (today's logs)
  const today = new Date().toISOString().split("T")[0];
  const todayLogs = MOCK_PRODUCTION_LOGS.filter(l => l.date === today);
  todayLogs.forEach(log => {
    if (log.mortalityCount > 8) {
      const key = `mortality_${log.farmId}_${today}`;
      alerts.push({
        type: "mortality",
        title: "Mortality Spike Detected",
        message: `Farm ${log.farmId.replace("farm_", "").toUpperCase()} reported ${log.mortalityCount} mortalities today`,
        key,
      });
    }
  });

  // 3. Production anomaly — eggs below 7-day average by > 15%
  const last7 = MOCK_PRODUCTION_LOGS.slice(-14);
  const avgEggs = last7.reduce((s, l) => s + l.eggsCollected, 0) / Math.max(last7.length, 1);
  const todayTotal = todayLogs.reduce((s, l) => s + l.eggsCollected, 0);
  if (todayLogs.length > 0 && todayTotal < avgEggs * 0.85) {
    const key = `prod_drop_${today}`;
    alerts.push({
      type: "production",
      title: "Production Drop Detected",
      message: `Today's collection (${todayTotal.toLocaleString()} eggs) is 15%+ below 7-day average`,
      key,
    });
  }

  return alerts;
}

export function useNotificationPoller({ onBadgeUpdate, enabled = true }: PollerOptions) {
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const newAlertsRef = useRef<number>(0);

  const poll = useCallback(() => {
    const alerts = checkForAlerts();
    let newCount = 0;

    alerts.forEach(alert => {
      if (!shownAlerts.has(alert.key)) {
        shownAlerts.add(alert.key);
        newCount++;

        // Show toast based on type
        if (alert.type === "low_stock") {
          toast.warning(alert.message, {
            description: alert.title,
            duration: 6000,
            icon: "📦",
          });
        } else if (alert.type === "mortality") {
          toast.error(alert.message, {
            description: alert.title,
            duration: 8000,
            icon: "⚠️",
          });
        } else {
          toast.info(alert.message, {
            description: alert.title,
            duration: 6000,
            icon: "📊",
          });
        }
      }
    });

    // Update badge: base unread + any new unclosed alerts
    newAlertsRef.current += newCount;
    const baseUnread = 3; // From MOCK_NOTIFICATIONS unread count
    onBadgeUpdate(baseUnread + newAlertsRef.current);
  }, [onBadgeUpdate]);

  useEffect(() => {
    if (!enabled) return;

    // Initial poll after 3 seconds (let app settle)
    const initTimer = setTimeout(poll, 3000);

    // Recurring poll every 30 seconds
    intervalRef.current = setInterval(poll, 30_000);

    return () => {
      clearTimeout(initTimer);
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [enabled, poll]);

  return { poll };
}
