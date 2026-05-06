import { cn } from "@/lib/utils";
import { TrendingUp, TrendingDown, Minus } from "lucide-react";

interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  change?: number;
  changeLabel?: string;
  icon: React.ReactNode;
  variant?: "green" | "gold" | "teal" | "red" | "default";
  className?: string;
}

export default function StatCard({
  title, value, subtitle, change, changeLabel, icon, variant = "default", className
}: StatCardProps) {
  const isColored = variant !== "default";

  const bgMap = {
    green: "stat-card-green",
    gold: "stat-card-gold",
    teal: "stat-card-teal",
    red: "stat-card-red",
    default: "",
  };

  const textColor = isColored ? "text-white" : "text-foreground";
  const mutedColor = isColored ? "text-white/70" : "text-muted-foreground";

  const trendIcon = change === undefined ? null
    : change > 0 ? <TrendingUp className="w-3.5 h-3.5" />
    : change < 0 ? <TrendingDown className="w-3.5 h-3.5" />
    : <Minus className="w-3.5 h-3.5" />;

  const trendColor = change === undefined ? ""
    : change > 0
      ? isColored ? "text-white/90 bg-white/20" : "text-green-700 bg-green-100 dark:text-green-400 dark:bg-green-900/30"
      : change < 0
        ? isColored ? "text-white/90 bg-white/20" : "text-red-700 bg-red-100 dark:text-red-400 dark:bg-red-900/30"
        : isColored ? "text-white/90 bg-white/20" : "text-muted-foreground bg-muted";

  return (
    <div className={cn(
      "rounded-2xl p-5 relative overflow-hidden transition-all duration-200 hover:shadow-card-hover",
      isColored ? bgMap[variant] : "bg-card border border-border shadow-card",
      className
    )}>
      {/* Background decoration */}
      {isColored && (
        <div className="absolute top-0 right-0 w-24 h-24 rounded-full bg-white/10 -translate-y-8 translate-x-8" />
      )}

      <div className="relative flex items-start justify-between gap-4">
        <div className="flex-1">
          <p className={cn("text-xs font-medium uppercase tracking-wider mb-2", mutedColor)}>{title}</p>
          <p className={cn("text-2xl font-display font-bold leading-none mb-1", textColor)}>{value}</p>
          {subtitle && <p className={cn("text-xs mt-1", mutedColor)}>{subtitle}</p>}
          {change !== undefined && (
            <div className={cn("inline-flex items-center gap-1 text-[11px] font-semibold mt-2 px-2 py-0.5 rounded-full", trendColor)}>
              {trendIcon}
              <span>{change > 0 ? "+" : ""}{change.toFixed(1)}%</span>
              {changeLabel && <span className="opacity-75 ml-0.5">{changeLabel}</span>}
            </div>
          )}
        </div>
        <div className={cn(
          "w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0",
          isColored ? "bg-white/20" : "bg-muted"
        )}>
          <div className={isColored ? "text-white" : "text-muted-foreground"}>
            {icon}
          </div>
        </div>
      </div>
    </div>
  );
}
