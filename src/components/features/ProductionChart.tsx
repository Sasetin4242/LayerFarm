import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Legend
} from "recharts";
import { MOCK_PRODUCTION_LOGS } from "@/lib/mockData";

const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-card border border-border rounded-xl p-3 shadow-lg text-xs">
        <p className="font-semibold text-foreground mb-2">{label}</p>
        {payload.map((p: any) => (
          <div key={p.name} className="flex items-center gap-2 mb-1">
            <span className="w-2 h-2 rounded-full" style={{ background: p.color }} />
            <span className="text-muted-foreground">{p.name}:</span>
            <span className="font-bold text-foreground">{p.value?.toLocaleString()}</span>
          </div>
        ))}
      </div>
    );
  }
  return null;
};

export default function ProductionChart() {
  // Aggregate by date, last 14 days
  const today = new Date();
  const dateMap: Record<string, { date: string; alpha: number; beta: number }> = {};
  for (let i = 13; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    const key = d.toISOString().split("T")[0];
    const label = d.toLocaleDateString("en", { month: "short", day: "numeric" });
    dateMap[key] = { date: label, alpha: 0, beta: 0 };
  }

  MOCK_PRODUCTION_LOGS.forEach(log => {
    if (dateMap[log.date]) {
      if (log.farmId === "farm_001") dateMap[log.date].alpha += log.eggsCollected;
      else if (log.farmId === "farm_002") dateMap[log.date].beta += log.eggsCollected;
    }
  });

  const data = Object.values(dateMap);

  return (
    <ResponsiveContainer width="100%" height={220}>
      <AreaChart data={data} margin={{ top: 5, right: 10, left: -10, bottom: 5 }}>
        <defs>
          <linearGradient id="gradAlpha" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#1B5E20" stopOpacity={0.4} />
            <stop offset="100%" stopColor="#1B5E20" stopOpacity={0} />
          </linearGradient>
          <linearGradient id="gradBeta" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#F9A825" stopOpacity={0.4} />
            <stop offset="100%" stopColor="#F9A825" stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke="currentColor" className="text-border" strokeOpacity={0.5} />
        <XAxis dataKey="date" tick={{ fontSize: 10, fill: "currentColor" }} className="text-muted-foreground" tickLine={false} axisLine={false} />
        <YAxis tick={{ fontSize: 10, fill: "currentColor" }} className="text-muted-foreground" tickLine={false} axisLine={false} tickFormatter={v => `${(v/1000).toFixed(0)}k`} />
        <Tooltip content={<CustomTooltip />} />
        <Legend wrapperStyle={{ fontSize: 11, paddingTop: 8 }} />
        <Area type="monotone" dataKey="alpha" name="Farm Alpha" stroke="#1B5E20" strokeWidth={2} fill="url(#gradAlpha)" dot={false} />
        <Area type="monotone" dataKey="beta" name="Farm Beta" stroke="#F9A825" strokeWidth={2} fill="url(#gradBeta)" dot={false} />
      </AreaChart>
    </ResponsiveContainer>
  );
}
