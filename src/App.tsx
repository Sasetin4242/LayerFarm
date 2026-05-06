import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { Toaster } from "sonner";
import { useEffect, useState, useCallback } from "react";
import Landing from "@/pages/Landing";
import Login from "@/pages/Login";
import Register from "@/pages/Register";
import Dashboard from "@/pages/Dashboard";
import Production from "@/pages/Production";
import Inventory from "@/pages/Inventory";
import Sales from "@/pages/Sales";
import Analytics from "@/pages/Analytics";
import Customers from "@/pages/Customers";
import PricingEngine from "@/pages/PricingEngine";
import Settings from "@/pages/Settings";
import AdminPanel from "@/pages/AdminPanel";
import NotificationsPage from "@/pages/NotificationsPage";
import NotFound from "@/pages/NotFound";
import AppLayout from "@/components/layout/AppLayout";
import { getUser } from "@/lib/auth";
import { I18nProvider } from "@/hooks/useI18n";
import { MOCK_NOTIFICATIONS } from "@/lib/mockData";

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const user = getUser();
  if (!user) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

function AdminRoute({ children }: { children: React.ReactNode }) {
  const user = getUser();
  if (!user) return <Navigate to="/login" replace />;
  if (user.role !== "owner" && user.role !== "admin") return <Navigate to="/dashboard" replace />;
  return <>{children}</>;
}

export default function App() {
  const [theme, setTheme] = useState<"light" | "dark">(() => {
    return (localStorage.getItem("lf_theme") as "light" | "dark") || "light";
  });

  // Global notification badge count — updated by poller
  const [badgeCount, setBadgeCount] = useState<number>(
    MOCK_NOTIFICATIONS.filter(n => !n.isRead).length
  );

  const handleBadgeUpdate = useCallback((count: number) => {
    setBadgeCount(count);
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === "dark") {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
    localStorage.setItem("lf_theme", theme);
  }, [theme]);

  const toggleTheme = () => setTheme(t => t === "light" ? "dark" : "light");

  const sharedLayoutProps = {
    theme,
    onToggleTheme: toggleTheme,
    badgeCount,
    onBadgeUpdate: handleBadgeUpdate,
  };

  return (
    <I18nProvider>
      <BrowserRouter>
        <Toaster
          position="top-right"
          toastOptions={{
            style: { fontFamily: "Inter, sans-serif" },
            classNames: {
              toast: "dark:bg-gray-800 dark:border-gray-700 dark:text-white",
              description: "dark:text-gray-300",
            },
          }}
        />
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/dashboard" element={<ProtectedRoute><AppLayout {...sharedLayoutProps}><Dashboard /></AppLayout></ProtectedRoute>} />
          <Route path="/production" element={<ProtectedRoute><AppLayout {...sharedLayoutProps}><Production /></AppLayout></ProtectedRoute>} />
          <Route path="/inventory" element={<ProtectedRoute><AppLayout {...sharedLayoutProps}><Inventory /></AppLayout></ProtectedRoute>} />
          <Route path="/sales" element={<ProtectedRoute><AppLayout {...sharedLayoutProps}><Sales /></AppLayout></ProtectedRoute>} />
          <Route path="/analytics" element={<ProtectedRoute><AppLayout {...sharedLayoutProps}><Analytics /></AppLayout></ProtectedRoute>} />
          <Route path="/customers" element={<ProtectedRoute><AppLayout {...sharedLayoutProps}><Customers /></AppLayout></ProtectedRoute>} />
          <Route path="/pricing" element={<ProtectedRoute><AppLayout {...sharedLayoutProps}><PricingEngine /></AppLayout></ProtectedRoute>} />
          <Route path="/notifications" element={<ProtectedRoute><AppLayout {...sharedLayoutProps}><NotificationsPage /></AppLayout></ProtectedRoute>} />
          <Route path="/settings" element={<ProtectedRoute><AppLayout {...sharedLayoutProps}><Settings /></AppLayout></ProtectedRoute>} />
          <Route path="/admin" element={<AdminRoute><AppLayout {...sharedLayoutProps}><AdminPanel /></AppLayout></AdminRoute>} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </I18nProvider>
  );
}
