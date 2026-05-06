import { useState } from "react";
import Sidebar from "./Sidebar";
import Header from "./Header";
import { useNotificationPoller } from "@/hooks/useNotificationPoller";

interface AppLayoutProps {
  children: React.ReactNode;
  theme: "light" | "dark";
  onToggleTheme: () => void;
  badgeCount: number;
  onBadgeUpdate: (count: number) => void;
}

export default function AppLayout({ children, theme, onToggleTheme, badgeCount, onBadgeUpdate }: AppLayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Start the notification poller — checks every 30s for new alerts
  useNotificationPoller({ onBadgeUpdate, enabled: true });

  return (
    <div className="flex h-screen bg-background overflow-hidden">
      {/* Sidebar */}
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} badgeCount={badgeCount} />

      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-20 bg-black/60 lg:hidden backdrop-blur-sm"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Main content */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden lg:ml-64">
        <Header
          onMenuClick={() => setSidebarOpen(true)}
          theme={theme}
          onToggleTheme={onToggleTheme}
          badgeCount={badgeCount}
        />
        <main className="flex-1 overflow-y-auto p-4 md:p-6 bg-background">
          <div className="max-w-[1400px] mx-auto">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
