import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from "recharts";
import { MOCK_SALES } from "@/lib/mockData";

const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload?.length) {
    return (
      <div className="bg-card border border-border rounded-xl p-3 shadow-lg text-xs">
        <p className="font-semibold text-foreground mb-1">{label}</p>
        <p className="text-muted-foreground">Revenue: <span className="font-bold text-foreground">₱{payload[0]?.value?.toLocaleString()}</span></p>
      </div>
    );
  }
  return null;
};

export default function SalesChart() {
  const today = new Date();
  const weeks: Record<string, number> = {};
  for (let i = 6; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    const label = d.toLocaleDateString("en", { weekday: "short", month: "short", day: "numeric" });
    weeks[d.toISOString().split("T")[0]] = 0;
  }
  const keys = Object.keys(weeks);
  MOCK_SALES.forEach(s => {
    if (weeks[s.date] !== undefined) weeks[s.date] += s.totalAmount;
  });
  const data = keys.map(k => ({
    day: new Date(k).toLocaleDateString("en", { weekday: "short" }),
    revenue: weeks[k],
  }));
  const max = Math.max(...data.map(d => d.revenue));

  return (
    <ResponsiveContainer width="100%" height={180}>
      <BarChart data={data} margin={{ top: 5, right: 10, left: -15, bottom: 5 }} barCategoryGap="35%">
        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="currentColor" className="text-border" strokeOpacity={0.5} />
        <XAxis dataKey="day" tick={{ fontSize: 11, fill: "currentColor" }} className="text-muted-foreground" tickLine={false} axisLine={false} />
        <YAxis tick={{ fontSize: 10, fill: "currentColor" }} className="text-muted-foreground" tickLine={false} axisLine={false} tickFormatter={v => `₱${(v/1000).toFixed(0)}k`} />
        <Tooltip content={<CustomTooltip />} cursor={{ fill: "rgba(27,94,32,0.06)" }} />
        <Bar dataKey="revenue" radius={[6, 6, 0, 0]}>
          {data.map((entry, i) => (
            <Cell key={i} fill={entry.revenue === max ? "#F9A825" : "#1B5E20"} opacity={entry.revenue === max ? 1 : 0.75} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}
