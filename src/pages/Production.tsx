import { useState, useEffect, useMemo } from "react";
import {
  Egg,
  AlertTriangle,
  Wheat,
  Droplets,
  Plus,
  ArrowRightLeft,
  Activity,
  LayoutDashboard,
  List,
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  X,
  CheckCircle2,
  Users,
  TrendingUp,
  Check,
  Download,
  Info,
  RefreshCw,
  Filter,
  BadgePercent,
} from "lucide-react";
import { MOCK_FARMS, MOCK_HOUSES, MOCK_FLOCKS } from "@/lib/mockData";
import { productionLedgerDb, DbProductionLedgerEntry } from "@/lib/db";
import { formatDate } from "@/lib/utils";
import { toast } from "sonner";
import { supabase } from "@/lib/supabaseClient";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { AnimatePresence, motion } from "framer-motion";
import ExportModal from "@/components/features/ExportModal";

// ─────────────────────────────────────────────────────────────────
// Constants
// ─────────────────────────────────────────────────────────────────
const GOOD_EGG_GRADES = ["DY", "SJ", "J", "XL", "L", "M", "SM", "PL", "PW", "NW"];
const BAD_EGG_GRADES = ["SC", "VC", "SP"];
const MORTALITY_TYPES = ["CULLED", "ASCITIS", "CRUSHED", "EGG BOUND", "PROLAPSE"];
const FEED_TYPES = ["Layer Mash", "Pre-Lay", "Booster"];
const MEDICATION_TYPES = ["Vitamins", "Antibiotics", "Probiotics", "Electrolytes", "Vaccine"];

/** Farm code mapping — matches the live site's PAM / LPK / MER labels */
const FARM_CODE_MAP: Record<string, string> = {
  farm_001: "PAM",
  farm_002: "LPK",
  farm_003: "MER",
};

const BRAND_GREEN = "#1B5E20";
const DANGER_RED = "#ef4444";

// ─────────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────────
const formatAge = (flock?: any) => {
  if (!flock?.entryDate) return "—";
  const diff = Math.max(1, Math.ceil((Date.now() - new Date(flock.entryDate).getTime()) / 86_400_000));
  return `${Math.floor((diff - 1) / 7)}/${((diff - 1) % 7) + 1}`;
};

const enrichHouse = (house: (typeof MOCK_HOUSES)[number]) => {
  const flock = MOCK_FLOCKS.find((f) => f.houseId === house.id);
  const farm = MOCK_FARMS.find((f) => f.id === house.farmId);
  return {
    ...house,
    flock,
    farmName: farm?.name ?? "Unknown Farm",
    farmCode: FARM_CODE_MAP[house.farmId] ?? "???",
  };
};

type EnrichedHouse = ReturnType<typeof enrichHouse>;

// ─────────────────────────────────────────────────────────────────
// Rich Mock Ledger (30-day × all-houses × all-event-types)
// ─────────────────────────────────────────────────────────────────
function buildMockLedger(): DbProductionLedgerEntry[] {
  const entries: DbProductionLedgerEntry[] = [];
  const today = new Date();

  MOCK_HOUSES.forEach((house) => {
    const flock = MOCK_FLOCKS.find((f) => f.houseId === house.id);
    const farm = MOCK_FARMS.find((f) => f.id === house.farmId);
    const birdCount = flock?.currentCount ?? house.currentBirds ?? 0;

    for (let day = 0; day < 30; day++) {
      const d = new Date(today);
      d.setDate(d.getDate() - day);
      const dateStr = d.toISOString().split("T")[0];

      const base = {
        user_id: "",
        farm_id: farm?.id ?? null,
        farm_name: farm?.name ?? "",
        house_id: house.id,
        house_name: house.name,
        flock_id: flock?.id ?? null,
        flock_name: flock ? `Age ${formatAge(flock)}` : "No Flock",
        event_date: dateStr,
        created_at: d.toISOString(),
      };

      if (birdCount > 0) {
        // Good eggs — multiple grades
        const goodGrades = ["L", "M", "XL", "J", "SM"];
        goodGrades.forEach((grade, gi) => {
          const qty = Math.floor(birdCount * (0.12 + Math.random() * 0.04) * (gi < 2 ? 1.5 : 1));
          entries.push({
            ...base,
            id: `mock_${day}_${house.id}_good_${grade}`,
            event_type: "egg_production",
            quantity: qty,
            unit: "eggs",
            item_name: grade,
            item_category: "good",
          });
        });

        // Bad eggs
        ["SC", "VC"].forEach((grade) => {
          const qty = Math.floor(Math.random() * 8);
          if (qty > 0) {
            entries.push({
              ...base,
              id: `mock_${day}_${house.id}_bad_${grade}`,
              event_type: "egg_production",
              quantity: qty,
              unit: "eggs",
              item_name: grade,
              item_category: "bad",
            });
          }
        });

        // Mortality (every 2–3 days)
        if (day % 3 === 0) {
          const qty = Math.floor(Math.random() * 4);
          if (qty > 0) {
            entries.push({
              ...base,
              id: `mock_${day}_${house.id}_mort`,
              event_type: "mortality",
              quantity: qty,
              unit: "birds",
              item_name: MORTALITY_TYPES[day % MORTALITY_TYPES.length],
            });
          }
        }

        // Feed
        entries.push({
          ...base,
          id: `mock_${day}_${house.id}_feed`,
          event_type: "feed_usage",
          quantity: Math.floor(birdCount * 0.11 + Math.random() * 20),
          unit: "kg",
          item_name: "Layer Mash",
        });

        // Water
        entries.push({
          ...base,
          id: `mock_${day}_${house.id}_water`,
          event_type: "water_usage",
          quantity: Math.floor(birdCount * 0.22 + Math.random() * 50),
          unit: "m³",
        });

        // Medication (occasional)
        if (day % 5 === 0) {
          entries.push({
            ...base,
            id: `mock_${day}_${house.id}_med`,
            event_type: "medication_usage",
            quantity: Math.floor(1 + Math.random() * 3),
            unit: "units",
            item_name: MEDICATION_TYPES[day % MEDICATION_TYPES.length],
          });
        }
      }
    }
  });

  return entries.sort((a, b) => b.event_date.localeCompare(a.event_date));
}

const MOCK_LEDGER_ENTRIES = buildMockLedger();

// ─────────────────────────────────────────────────────────────────
// Custom Tooltip
// ─────────────────────────────────────────────────────────────────
const ChartTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-card border border-border rounded-2xl p-3 shadow-xl text-xs min-w-[120px]">
      <p className="font-bold text-foreground mb-2">{label}</p>
      {payload.map((p: any, i: number) => (
        <p key={i} style={{ color: p.color }} className="font-bold flex items-center justify-between gap-4">
          <span className="opacity-70 capitalize">{p.name?.replace(/([A-Z])/g, " $1")}</span>
          <span>{typeof p.value === "number" ? p.value.toLocaleString() : p.value}</span>
        </p>
      ))}
    </div>
  );
};

// ─────────────────────────────────────────────────────────────────
// Event badge colours
// ─────────────────────────────────────────────────────────────────
const EVENT_BADGE: Record<string, { bg: string; text: string; label: string }> = {
  egg_production: { bg: "bg-emerald-100 dark:bg-emerald-900/30", text: "text-emerald-700 dark:text-emerald-400", label: "Egg Production" },
  mortality: { bg: "bg-red-100 dark:bg-red-900/30", text: "text-red-700 dark:text-red-400", label: "Mortality" },
  feed_usage: { bg: "bg-amber-100 dark:bg-amber-900/30", text: "text-amber-700 dark:text-amber-400", label: "Feed Usage" },
  water_usage: { bg: "bg-blue-100 dark:bg-blue-900/30", text: "text-blue-700 dark:text-blue-400", label: "Water Usage" },
  medication_usage: { bg: "bg-purple-100 dark:bg-purple-900/30", text: "text-purple-700 dark:text-purple-400", label: "Medication" },
  inventory_movement: { bg: "bg-slate-100 dark:bg-slate-900/30", text: "text-slate-700 dark:text-slate-400", label: "Inventory" },
};

// ─────────────────────────────────────────────────────────────────
// Component
// ─────────────────────────────────────────────────────────────────
export default function Production() {
  // ── UI state ────────────────────────────────────────────────────
  const [activeTab, setActiveTab] = useState<"dashboard" | "ledger">("dashboard");
  const [showLogModal, setShowLogModal] = useState(false);
  const [showExport, setShowExport] = useState(false);
  const [showFilters, setShowFilters] = useState(false);

  // ── Date ────────────────────────────────────────────────────────
  const [selectedDate, setSelectedDate] = useState(() => new Date().toISOString().split("T")[0]);
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  // ── Filters ─────────────────────────────────────────────────────
  const [locationFilter, setLocationFilter] = useState("all");
  const [activeMetric, setActiveMetric] = useState<
    "eggs" | "mortality" | "feed" | "water" | "medication" | "prodPercent" | "goodEggs" | "badEggs" | "totalBirds"
  >("eggs");
  const [filteredHouseIds, setFilteredHouseIds] = useState<string[]>([]);

  // ── Ledger filters ──────────────────────────────────────────────
  const [ledgerHouse, setLedgerHouse] = useState("all");
  const [ledgerEventType, setLedgerEventType] = useState("all");
  const [ledgerStart, setLedgerStart] = useState("");
  const [ledgerEnd, setLedgerEnd] = useState("");

  // ── Data ────────────────────────────────────────────────────────
  const [logs, setLogs] = useState<DbProductionLedgerEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // ── Auth ────────────────────────────────────────────────────────
  const [userRole, setUserRole] = useState<string>("owner");
  const [assignedFarmId, setAssignedFarmId] = useState<string | null>(null);

  // ── Modal house ─────────────────────────────────────────────────
  const [activeHouseIndex, setActiveHouseIndex] = useState(0);

  // ── Log form ────────────────────────────────────────────────────
  const [logForm, setLogForm] = useState<{
    eggs: Record<string, string>;
    mortalities: Array<{ type: string; quantity: string }>;
    medications: Array<{ type: string; quantity: string }>;
    feeds: Array<{ type: string; quantity: string }>;
    water_m3: string;
    remarks: string;
  }>({ eggs: {}, mortalities: [], medications: [], feeds: [], water_m3: "0.0", remarks: "" });

  const isOwnerOrAdmin = userRole === "owner" || userRole === "admin";

  // ── User fetch ──────────────────────────────────────────────────
  useEffect(() => {
    (async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        const { data: profile } = await supabase
          .from("profiles")
          .select("role, assigned_farm_id")
          .eq("id", user.id)
          .single();
        if (profile) { setUserRole(profile.role); setAssignedFarmId(profile.assigned_farm_id); return; }
      }
      const lf = localStorage.getItem("lf_user");
      if (lf) {
        const p = JSON.parse(lf);
        setUserRole(p.role ?? "owner");
        setAssignedFarmId(p.assignedFarmId ?? null);
      }
    })();
  }, []);

  // ── Date range bookkeeping ───────────────────────────────────────
  useEffect(() => {
    const d = new Date(selectedDate);
    d.setDate(d.getDate() - 30);
    const from = d.toISOString().split("T")[0];
    setStartDate(from);
    setEndDate(selectedDate);
    setLedgerStart(from);
    setLedgerEnd(selectedDate);
  }, [selectedDate]);

  // ── Load ledger ─────────────────────────────────────────────────
  useEffect(() => {
    if (!startDate || !endDate) return;

    let unsubscribe = () => {};

    const setupRealtime = async () => {
      setLoading(true);
      const { data: { user } } = await supabase.auth.getUser();

      if (!user) {
        setLogs(MOCK_LEDGER_ENTRIES.filter((e) => e.event_date >= startDate && e.event_date <= endDate));
        setLoading(false);
        return;
      }

      try {
        const { query, collection, where, orderBy, onSnapshot } = await import("firebase/firestore");
        const { firestore } = await import("@/lib/firebaseClient");

        const q = query(
          collection(firestore, "production_ledger"),
          where("user_id", "==", user.id),
          where("event_date", ">=", startDate),
          where("event_date", "<=", endDate),
          orderBy("event_date", "desc")
        );

        unsubscribe = onSnapshot(
          q,
          (snapshot) => {
            const items: DbProductionLedgerEntry[] = [];
            snapshot.forEach((docSnap) => {
              items.push({ id: docSnap.id, ...docSnap.data() } as DbProductionLedgerEntry);
            });
            setLogs(items.length > 0 ? items : MOCK_LEDGER_ENTRIES.filter((e) => e.event_date >= startDate && e.event_date <= endDate));
            setLoading(false);
          },
          (error) => {
            console.error("Firestore real-time error, falling back to manual load:", error);
            loadLedger();
          }
        );
      } catch (err) {
        console.error("Failed to setup real-time listener, falling back:", err);
        loadLedger();
      }
    };

    setupRealtime();

    return () => {
      unsubscribe();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [startDate, endDate]);

  async function loadLedger() {
    setLoading(true);
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      setLogs(MOCK_LEDGER_ENTRIES.filter((e) => e.event_date >= startDate && e.event_date <= endDate));
      setLoading(false);
      return;
    }

    const data = await productionLedgerDb.listByDateRange(startDate, endDate).catch(() => []);
    setLogs(data.length > 0 ? data : MOCK_LEDGER_ENTRIES.filter((e) => e.event_date >= startDate && e.event_date <= endDate));
    setLoading(false);
  }

  // ── Houses (enriched + sorted) ───────────────────────────────────
  const allHouses = useMemo<EnrichedHouse[]>(() => {
    return MOCK_HOUSES.map(enrichHouse).sort((a, b) => {
      const at = a.flock ? new Date(a.flock.entryDate).getTime() : Infinity;
      const bt = b.flock ? new Date(b.flock.entryDate).getTime() : Infinity;
      return at - bt;
    });
  }, []);

  const filteredHouses = useMemo<EnrichedHouse[]>(() => {
    let houses = allHouses;
    if (userRole === "encoder" && assignedFarmId) {
      houses = houses.filter((h) => h.farmId === assignedFarmId);
    } else if (isOwnerOrAdmin && locationFilter !== "all") {
      const reverseMap = Object.fromEntries(Object.entries(FARM_CODE_MAP).map(([k, v]) => [v, k]));
      const farmId = reverseMap[locationFilter];
      houses = houses.filter((h) => h.farmId === farmId);
    }
    return houses;
  }, [allHouses, userRole, assignedFarmId, locationFilter, isOwnerOrAdmin]);

  // ── KPI stats (period-wide + today) ─────────────────────────────
  const stats = useMemo(() => {
    const todayLogs = logs.filter((e) => e.event_date === selectedDate);
    const sum = (arr: DbProductionLedgerEntry[]) => arr.reduce((s, e) => s + Number(e.quantity ?? 0), 0);

    const eggLogs = logs.filter((e) => e.event_type === "egg_production");
    const todayEggLogs = todayLogs.filter((e) => e.event_type === "egg_production");

    const activeBirds = filteredHouses.reduce((s, h) => s + Number(h.flock?.currentCount ?? h.currentBirds ?? 0), 0);
    const todayGoodEggs = sum(todayEggLogs.filter((e) => e.item_category === "good"));
    const prodPercent = activeBirds > 0 ? (todayGoodEggs / activeBirds) * 100 : 0;

    return {
      eggs: sum(eggLogs),
      todayEggs: sum(todayEggLogs),
      mortality: sum(logs.filter((e) => e.event_type === "mortality")),
      todayMortality: sum(todayLogs.filter((e) => e.event_type === "mortality")),
      feed: sum(logs.filter((e) => e.event_type === "feed_usage")),
      water: sum(logs.filter((e) => e.event_type === "water_usage")),
      medication: sum(logs.filter((e) => e.event_type === "medication_usage")),
      todayMedication: sum(todayLogs.filter((e) => e.event_type === "medication_usage")),
      goodEggs: sum(eggLogs.filter((e) => e.item_category === "good")),
      todayGoodEggs,
      badEggs: sum(eggLogs.filter((e) => e.item_category === "bad")),
      todayBadEggs: sum(todayEggLogs.filter((e) => e.item_category === "bad")),
      activeBirds,
      prodPercent,
    };
  }, [logs, selectedDate, filteredHouses]);

  // ── Chart data (30-day trend) ────────────────────────────────────
  const chartData = useMemo(() => {
    const dates: string[] = [];
    for (let i = 29; i >= 0; i--) {
      const d = new Date(selectedDate);
      d.setDate(d.getDate() - i);
      dates.push(d.toISOString().split("T")[0]);
    }
    return dates.map((dateStr) => {
      const dayLogs = logs.filter(
        (e) => e.event_date === dateStr && (filteredHouseIds.length === 0 || filteredHouseIds.includes(e.house_id ?? ""))
      );
      const sum = (type: string) => dayLogs.filter((e) => e.event_type === type).reduce((s, e) => s + Number(e.quantity ?? 0), 0);
      const eggs = sum("egg_production");
      const goodEggs = dayLogs.filter((e) => e.event_type === "egg_production" && e.item_category === "good").reduce((s, e) => s + Number(e.quantity ?? 0), 0);
      const badEggs = dayLogs.filter((e) => e.event_type === "egg_production" && e.item_category === "bad").reduce((s, e) => s + Number(e.quantity ?? 0), 0);

      const activeHousesForBirds = filteredHouses.filter(h => filteredHouseIds.length === 0 || filteredHouseIds.includes(h.id));
      const totalBirds = activeHousesForBirds.reduce((s, h) => {
        if (h.flock?.entryDate && dateStr < h.flock.entryDate) {
          return s;
        }
        const current = Number(h.flock?.currentCount ?? h.currentBirds ?? 0);
        const mortalitiesAfterDate = logs
          .filter((e) => e.house_id === h.id && e.event_type === "mortality" && e.event_date > dateStr && e.event_date <= selectedDate)
          .reduce((sumM, e) => sumM + Number(e.quantity ?? 0), 0);
        return s + current + mortalitiesAfterDate;
      }, 0);

      const prodPercent = totalBirds > 0 ? (eggs / totalBirds) * 100 : 0;
      const [, mm, dd] = dateStr.split("-");
      return {
        date: `${mm}/${dd}`,
        dateStr,
        eggs,
        goodEggs,
        badEggs,
        totalBirds,
        mortality: sum("mortality"),
        feed: sum("feed_usage"),
        water: sum("water_usage"),
        medication: sum("medication_usage"),
        prodPercent
      };
    });
  }, [logs, selectedDate, filteredHouseIds, filteredHouses]);

  // ── Ledger-tab filtered entries ──────────────────────────────────
  const ledgerEntries = useMemo(() => {
    let data = logs;
    if (ledgerEventType !== "all") data = data.filter((e) => e.event_type === ledgerEventType);
    if (ledgerHouse !== "all") data = data.filter((e) => e.house_name === ledgerHouse);
    if (ledgerStart) data = data.filter((e) => e.event_date >= ledgerStart);
    if (ledgerEnd) data = data.filter((e) => e.event_date <= ledgerEnd);
    return data.slice(0, 60);
  }, [logs, ledgerEventType, ledgerHouse, ledgerStart, ledgerEnd]);

  // ── Per-house rate for daily overview ───────────────────────────
  function houseProductionRate(house: EnrichedHouse) {
    const eggs = logs
      .filter((e) => e.house_id === house.id && e.event_date === selectedDate && e.event_type === "egg_production" && e.item_category === "good")
      .reduce((s, e) => s + Number(e.quantity ?? 0), 0);
    const birds = Number(house.flock?.currentCount ?? house.currentBirds ?? 0);
    return { eggs, rate: birds > 0 ? (eggs / birds) * 100 : 0 };
  }

  // ── Log submit ──────────────────────────────────────────────────
  async function handleLogSubmit(ev: React.FormEvent) {
    ev.preventDefault();
    setSaving(true);

    const activeHouse = filteredHouses[activeHouseIndex] ?? filteredHouses[0];
    if (!activeHouse) { toast.error("No house selected"); setSaving(false); return; }

    const farmObj = MOCK_FARMS.find((f) => f.id === activeHouse.farmId);
    const flockObj = activeHouse.flock;
    const base = {
      farm_id: farmObj?.id ?? null,
      farm_name: farmObj?.name ?? "",
      house_id: activeHouse.id,
      house_name: activeHouse.name,
      flock_id: flockObj?.id ?? null,
      flock_name: flockObj ? `Age ${formatAge(flockObj)}` : "No Flock",
      event_date: selectedDate,
      notes: logForm.remarks,
    };

    const entriesToSave: Omit<DbProductionLedgerEntry, "id" | "user_id" | "created_at">[] = [];

    Object.entries(logForm.eggs).forEach(([grade, qtyStr]) => {
      const qty = Number(qtyStr);
      if (qty > 0) entriesToSave.push({ ...base, event_type: "egg_production", quantity: qty, unit: "eggs", item_name: grade, item_category: BAD_EGG_GRADES.includes(grade) ? "bad" : "good" });
    });
    logForm.mortalities.forEach((m) => {
      if (Number(m.quantity) > 0) entriesToSave.push({ ...base, event_type: "mortality", quantity: Number(m.quantity), unit: "birds", item_name: m.type });
    });
    logForm.medications.forEach((m) => {
      if (Number(m.quantity) > 0) entriesToSave.push({ ...base, event_type: "medication_usage", quantity: Number(m.quantity), unit: "units", item_name: m.type });
    });
    logForm.feeds.forEach((f) => {
      if (Number(f.quantity) > 0) entriesToSave.push({ ...base, event_type: "feed_usage", quantity: Number(f.quantity), unit: "kg", item_name: f.type });
    });
    const wQty = Number(logForm.water_m3);
    if (wQty > 0) entriesToSave.push({ ...base, event_type: "water_usage", quantity: wQty, unit: "m³" });

    if (entriesToSave.length === 0) { toast.error("Enter at least one value."); setSaving(false); return; }

    const { data: { user } } = await supabase.auth.getUser();
    const saved: DbProductionLedgerEntry[] = [];
    for (const entry of entriesToSave) {
      if (user) {
        const rec = await productionLedgerDb.create(entry).catch(() => null);
        if (rec) saved.push(rec);
      } else {
        saved.push({ ...entry, id: `l_${Date.now()}_${Math.random()}`, user_id: "", created_at: new Date().toISOString() });
      }
    }

    if (saved.length > 0) {
      if (!user) {
        setLogs((prev) => [...saved, ...prev].sort((a, b) => b.event_date.localeCompare(a.event_date)));
      }
      toast.success(`✅ Logged ${saved.length} events for ${activeHouse.name}`);
      setShowLogModal(false);
    } else {
      toast.error("Save failed. Please try again.");
    }

    setSaving(false);
    setLogForm({ eggs: {}, mortalities: [], medications: [], feeds: [], water_m3: "0.0", remarks: "" });
  }

  const navHouse = (dir: "next" | "prev") => {
    setActiveHouseIndex((i) => dir === "next" ? (i + 1) % filteredHouses.length : (i - 1 + filteredHouses.length) % filteredHouses.length);
    setLogForm({ eggs: {}, mortalities: [], medications: [], feeds: [], water_m3: "0.0", remarks: "" });
  };

  const getEventIcon = (type: string) => {
    switch (type) {
      case "egg_production": return <Egg className="w-4 h-4 text-emerald-500" />;
      case "mortality": return <AlertTriangle className="w-4 h-4 text-red-500" />;
      case "feed_usage": return <Wheat className="w-4 h-4 text-amber-600" />;
      case "water_usage": return <Droplets className="w-4 h-4 text-blue-500" />;
      case "medication_usage": return <Plus className="w-4 h-4 text-purple-600" />;
      case "inventory_movement": return <ArrowRightLeft className="w-4 h-4 text-slate-500" />;
      default: return <Activity className="w-4 h-4 text-gray-500" />;
    }
  };

  // ── KPI card config ──────────────────────────────────────────────
  const kpiCards = [
    {
      id: "eggs",
      label: "TOTAL EGGS",
      value: stats.eggs.toLocaleString(),
      badge: stats.todayEggs > 0 ? `+${stats.todayEggs.toLocaleString()}` : null,
      icon: Egg,
      iconBg: "bg-emerald-100 dark:bg-emerald-900/30",
      iconColor: "text-emerald-600",
      badgeColor: "bg-emerald-50 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-400",
    },
    {
      id: "mortality",
      label: "MORTALITY",
      value: stats.mortality.toLocaleString(),
      badge: stats.todayMortality > 0 ? `+${stats.todayMortality}` : null,
      icon: AlertTriangle,
      iconBg: "bg-red-100 dark:bg-red-900/30",
      iconColor: "text-red-500",
      badgeColor: "bg-red-50 text-red-700 dark:bg-red-900/40 dark:text-red-400",
    },
    {
      id: "feed",
      label: "FEED USED",
      value: stats.feed.toLocaleString(),
      unit: "kg",
      badge: null,
      icon: Wheat,
      iconBg: "bg-amber-100 dark:bg-amber-900/30",
      iconColor: "text-amber-600",
      badgeColor: "",
    },
    {
      id: "water",
      label: "WATER USED",
      value: stats.water.toLocaleString(),
      unit: "m³",
      badge: null,
      icon: Droplets,
      iconBg: "bg-blue-100 dark:bg-blue-900/30",
      iconColor: "text-blue-500",
      badgeColor: "",
    },
    {
      id: "medication",
      label: "MEDICATION",
      value: stats.medication.toLocaleString(),
      badge: stats.todayMedication > 0 ? `+${stats.todayMedication}` : null,
      icon: Plus,
      iconBg: "bg-purple-100 dark:bg-purple-900/30",
      iconColor: "text-purple-600",
      badgeColor: "bg-purple-50 text-purple-700 dark:bg-purple-900/40 dark:text-purple-400",
    },
    {
      id: "prodPercent",
      label: "PROD. %",
      value: `${stats.prodPercent.toFixed(1)}%`,
      badge: null,
      icon: BadgePercent,
      iconBg: "bg-green-100 dark:bg-green-900/30",
      iconColor: "text-brand-green",
      badgeColor: "",
    },
  ] as const;

  const metricStrokeColor = useMemo(() => {
    switch (activeMetric) {
      case "mortality":
      case "badEggs":
        return DANGER_RED;
      case "water":
      case "totalBirds":
        return "#3b82f6"; // Blue
      case "medication":
        return "#a855f7"; // Purple
      case "goodEggs":
      case "eggs":
      case "prodPercent":
      default:
        return BRAND_GREEN;
    }
  }, [activeMetric]);

  // ─────────────────────────────────────────────────────────────────
  // Render
  // ─────────────────────────────────────────────────────────────────
  return (
    <div className="space-y-5 animate-fade-in pb-24">

      {/* ── Page Header ─────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-3xl font-extrabold text-foreground tracking-tight">Production</h2>
          <p className="text-muted-foreground text-sm mt-0.5 font-medium">Monitor daily yield and manage flock inputs.</p>
        </div>
        <div className="flex items-center gap-2 bg-muted/50 p-1 rounded-xl border border-border shadow-sm">
          {(["dashboard", "ledger"] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-bold transition-all ${activeTab === tab ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"}`}
            >
              {tab === "dashboard" ? <LayoutDashboard className="w-4 h-4" /> : <List className="w-4 h-4" />}
              {tab.charAt(0).toUpperCase() + tab.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {/* ── Date Selector ────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row items-center justify-between bg-card border border-border p-4 sm:p-5 rounded-2xl shadow-sm gap-4">
        <div className="flex items-center gap-4">
          <div className="p-2.5 bg-brand-green/10 rounded-xl text-brand-green">
            <CalendarIcon className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[9px] font-bold text-muted-foreground uppercase tracking-[0.2em] leading-none mb-2">Production For</p>
            <div className="flex items-center gap-1">
              <button
                onClick={() => setSelectedDate((p) => { const d = new Date(p); d.setDate(d.getDate() - 1); return d.toISOString().split("T")[0]; })}
                className="p-1.5 hover:bg-muted rounded-xl transition-all active:scale-95"
              >
                <ChevronLeft className="w-5 h-5 text-muted-foreground" />
              </button>
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="bg-transparent border-none text-2xl font-bold focus:outline-none cursor-pointer text-foreground tracking-tight"
              />
              <button
                onClick={() => setSelectedDate((p) => { const d = new Date(p); d.setDate(d.getDate() + 1); return d.toISOString().split("T")[0]; })}
                className="p-1.5 hover:bg-muted rounded-xl transition-all active:scale-95"
              >
                <ChevronRight className="w-5 h-5 text-muted-foreground" />
              </button>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <button
            onClick={() => setShowExport(true)}
            className="flex items-center gap-2 border border-border text-sm font-semibold px-4 py-2.5 rounded-xl hover:bg-muted transition-all text-foreground"
          >
            <Download className="w-4 h-4" /> Export
          </button>
          <button
            onClick={() => setSelectedDate(new Date().toISOString().split("T")[0])}
            className="flex-1 sm:flex-none px-5 py-2.5 text-sm font-bold uppercase tracking-widest text-brand-green bg-brand-green/5 hover:bg-brand-green/10 border border-brand-green/20 rounded-xl transition-all active:scale-95"
          >
            Go to Today
          </button>
        </div>
      </div>

      {/* ══════════════════════════════════════════════════════════
          DASHBOARD TAB
      ══════════════════════════════════════════════════════════ */}
      {activeTab === "dashboard" && (
        <div className="space-y-5 animate-fade-in">

          {/* ── KPI Cards ──────────────────────────────────────── */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {kpiCards.map((card) => {
              const isActive = activeMetric === card.id;
              const Icon = card.icon;
              return (
                <button
                  key={card.id}
                  onClick={() => setActiveMetric(card.id as any)}
                  className={`text-left p-4 rounded-2xl border-2 transition-all hover:shadow-md ${
                    isActive
                      ? "border-brand-green bg-card shadow-md scale-[1.02]"
                      : "border-border bg-card hover:border-brand-green/30 opacity-85 hover:opacity-100"
                  }`}
                >
                  <div className="flex justify-between items-start mb-3">
                    <div className={`p-2 rounded-xl ${card.iconBg}`}>
                      <Icon className={`w-3.5 h-3.5 ${card.iconColor}`} />
                    </div>
                    {card.badge && (
                      <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded-lg leading-none ${card.badgeColor}`}>
                        {card.badge}
                      </span>
                    )}
                  </div>
                  <p className="text-[9px] font-bold text-muted-foreground uppercase tracking-widest leading-none mb-1.5">
                    {card.label}
                  </p>
                  <div className="flex items-baseline gap-1">
                    <span className="text-xl font-bold text-foreground leading-none">{card.value}</span>
                    {"unit" in card && card.unit && (
                      <span className="text-[10px] text-muted-foreground font-bold">{card.unit}</span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          {/* ── Summary: Good Eggs / Bad Eggs / Total Birds ─────── */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {/* Good Eggs */}
            <button
              onClick={() => setActiveMetric("goodEggs")}
              className={`flex items-center justify-between border rounded-2xl p-5 text-left transition-all ${
                activeMetric === "goodEggs"
                  ? "ring-2 ring-emerald-500 bg-emerald-50/80 dark:bg-emerald-950/20 border-transparent scale-[1.02] shadow-md"
                  : "bg-emerald-50/30 dark:bg-emerald-950/10 border-emerald-100 dark:border-emerald-900/30 hover:border-emerald-300 dark:hover:border-emerald-800 hover:shadow-sm hover:scale-[1.01]"
              }`}
            >
              <div>
                <p className="text-[9px] font-bold text-emerald-600 uppercase tracking-widest mb-2">GOOD EGGS</p>
                <h3 className="text-3xl font-bold text-emerald-900 dark:text-emerald-100 leading-none">{stats.goodEggs.toLocaleString()}</h3>
                {stats.todayGoodEggs > 0 && (
                  <p className="text-[10px] text-emerald-500 font-bold mt-1">+{stats.todayGoodEggs.toLocaleString()} today</p>
                )}
              </div>
              <div className="w-12 h-12 rounded-2xl bg-emerald-100 dark:bg-emerald-900/40 flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-6 h-6 text-emerald-600" />
              </div>
            </button>

            {/* Bad Eggs */}
            <button
              onClick={() => setActiveMetric("badEggs")}
              className={`flex items-center justify-between border rounded-2xl p-5 text-left transition-all ${
                activeMetric === "badEggs"
                  ? "ring-2 ring-red-500 bg-red-50/80 dark:bg-red-950/20 border-transparent scale-[1.02] shadow-md"
                  : "bg-red-50/30 dark:bg-red-950/10 border-red-100 dark:border-red-900/30 hover:border-red-300 dark:hover:border-red-800 hover:shadow-sm hover:scale-[1.01]"
              }`}
            >
              <div>
                <p className="text-[9px] font-bold text-red-600 uppercase tracking-widest mb-2">BAD EGGS</p>
                <h3 className="text-3xl font-bold text-red-900 dark:text-red-100 leading-none">{stats.badEggs.toLocaleString()}</h3>
                {stats.todayBadEggs > 0 && (
                  <p className="text-[10px] text-red-500 font-bold mt-1">+{stats.todayBadEggs} today</p>
                )}
              </div>
              <div className="w-12 h-12 rounded-2xl bg-red-100 dark:bg-red-900/40 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-6 h-6 text-red-500" />
              </div>
            </button>

            {/* Total Birds */}
            <button
              onClick={() => setActiveMetric("totalBirds")}
              className={`flex items-center justify-between border rounded-2xl p-5 text-left transition-all ${
                activeMetric === "totalBirds"
                  ? "ring-2 ring-blue-500 bg-blue-50/80 dark:bg-blue-950/20 border-transparent scale-[1.02] shadow-md"
                  : "bg-blue-50/30 dark:bg-blue-950/10 border-blue-100 dark:border-blue-900/30 hover:border-blue-300 dark:hover:border-blue-800 hover:shadow-sm hover:scale-[1.01]"
              }`}
            >
              <div>
                <p className="text-[9px] font-bold text-blue-600 uppercase tracking-widest mb-2">TOTAL BIRDS</p>
                <h3 className="text-3xl font-bold text-blue-900 dark:text-blue-100 leading-none">{stats.activeBirds.toLocaleString()}</h3>
                <p className="text-[10px] text-blue-500 font-bold mt-1">{filteredHouses.length} active houses</p>
              </div>
              <div className="w-12 h-12 rounded-2xl bg-blue-100 dark:bg-blue-900/40 flex items-center justify-center shrink-0">
                <Users className="w-6 h-6 text-blue-600" />
              </div>
            </button>
          </div>

          {/* ── Chart + Daily Overview ──────────────────────────── */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">

            {/* Performance Trend */}
            <div className="lg:col-span-2 bg-card border border-border rounded-2xl p-6 shadow-sm flex flex-col">
              <div className="flex items-start justify-between mb-5">
                <div>
                  <h3 className="text-sm font-bold uppercase tracking-tight text-foreground">Performance Trend</h3>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Showing <span className="font-bold text-foreground capitalize">{activeMetric.replace(/([A-Z])/g, " $1")}</span>{" "}
                    across {filteredHouseIds.length > 0 ? `${filteredHouseIds.length} selected house${filteredHouseIds.length > 1 ? "s" : ""}` : "all houses"}
                  </p>
                </div>
                <button
                  onClick={() => setFilteredHouseIds([])}
                  className="text-[10px] font-bold text-brand-green uppercase tracking-widest hover:underline flex-shrink-0"
                >
                  Clear Filters
                </button>
              </div>

              <ResponsiveContainer width="100%" height={280}>
                <AreaChart data={chartData} margin={{ top: 5, right: 5, left: -25, bottom: 5 }}>
                  <defs>
                    <linearGradient id="metricGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor={metricStrokeColor} stopOpacity={0.18} />
                      <stop offset="100%" stopColor={metricStrokeColor} stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(0,0,0,0.04)" />
                  <XAxis
                    dataKey="date"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 9, fontWeight: 700, fill: "var(--muted-foreground)" }}
                    interval={3}
                    dy={8}
                  />
                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 9, fontWeight: 700, fill: "var(--muted-foreground)" }}
                    width={45}
                    tickFormatter={(v) => v >= 1000 ? `${(v / 1000).toFixed(1)}k` : v}
                  />
                  <Tooltip content={<ChartTooltip />} cursor={{ stroke: metricStrokeColor, strokeWidth: 1, strokeDasharray: "4 4" }} />
                  <Area
                    type="monotone"
                    dataKey={activeMetric}
                    stroke={metricStrokeColor}
                    strokeWidth={2.5}
                    fill="url(#metricGradient)"
                    dot={false}
                    activeDot={{ r: 5, fill: metricStrokeColor, stroke: "var(--card)", strokeWidth: 2 }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>

            {/* Daily Overview */}
            <div className="bg-card border border-border rounded-2xl overflow-hidden shadow-sm flex flex-col">
              <div className="p-5 pb-3 border-b border-border">
                <h3 className="font-bold text-base text-foreground">Daily Overview</h3>
                <p className="text-xs text-muted-foreground mt-0.5">Select a house to encode data</p>

                {/* Location tabs */}
                {isOwnerOrAdmin && (
                  <div className="flex gap-1 mt-3 bg-muted/40 p-1 rounded-xl overflow-x-auto no-scrollbar">
                    {["all", "PAM", "LPK", "MER"].map((loc) => (
                      <button
                        key={loc}
                        onClick={() => setLocationFilter(loc)}
                        className={`flex-shrink-0 px-3 py-1.5 rounded-lg text-[9px] font-bold uppercase tracking-widest transition-all ${
                          locationFilter === loc
                            ? "bg-brand-green text-white shadow-sm"
                            : "text-muted-foreground hover:text-foreground"
                        }`}
                      >
                        {loc === "all" ? "All" : loc}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="divide-y divide-border flex-1 overflow-y-auto no-scrollbar">
                {filteredHouses.length === 0 ? (
                  <div className="p-8 text-center text-xs text-muted-foreground">No houses for this location.</div>
                ) : (
                  filteredHouses.map((house, idx) => {
                    const { eggs, rate } = houseProductionRate(house);
                    const isChecked = filteredHouseIds.includes(house.id);
                    const rateHigh = rate > 80;
                    const rateOk = rate > 50;
                    return (
                      <div
                        key={house.id}
                        className={`flex items-center gap-3 px-5 py-3.5 transition-colors ${isChecked ? "bg-brand-green/5 dark:bg-brand-green/10" : "hover:bg-muted/40"}`}
                      >
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => setFilteredHouseIds((prev) => (isChecked ? prev.filter((id) => id !== house.id) : [...prev, house.id]))}
                          className="w-4 h-4 rounded accent-brand-green cursor-pointer flex-shrink-0"
                        />
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-bold text-foreground truncate">{house.name}</p>
                          <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                            <span className="text-[9px] font-bold text-muted-foreground uppercase tracking-tighter">
                              AGE {formatAge(house.flock)}
                            </span>
                            <span
                              className={`text-[9px] font-bold px-1.5 py-0.5 rounded-md ${
                                rateHigh
                                  ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400"
                                  : rateOk
                                  ? "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400"
                                  : "bg-muted text-muted-foreground"
                              }`}
                            >
                              {rate.toFixed(1)}%
                            </span>
                          </div>
                        </div>
                        <button
                          onClick={() => { setActiveHouseIndex(idx); setShowLogModal(true); }}
                          className="flex-shrink-0 w-8 h-8 flex items-center justify-center rounded-xl hover:bg-brand-green/10 text-brand-green transition-all active:scale-95"
                          title={`Log production for ${house.name}`}
                        >
                          <Plus className="w-5 h-5" />
                        </button>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>

          {/* ── House Summary Cards ─────────────────────────────── */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-bold uppercase tracking-tight text-foreground">House Summary — <span className="text-muted-foreground font-semibold normal-case tracking-normal">{formatDate(selectedDate)}</span></h3>
              <span className="text-[10px] text-muted-foreground font-bold">{filteredHouses.length} houses</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {filteredHouses.map((house, idx) => {
                const { eggs, rate } = houseProductionRate(house);
                const birds = Number(house.flock?.currentCount ?? house.currentBirds ?? 0);
                const mort = logs.filter((e) => e.house_id === house.id && e.event_date === selectedDate && e.event_type === "mortality").reduce((s, e) => s + Number(e.quantity ?? 0), 0);
                const hasData = eggs > 0 || mort > 0;
                return (
                  <div key={house.id} className={`bg-card border rounded-2xl p-4 shadow-sm transition-all hover:shadow-md ${hasData ? "border-brand-green/20" : "border-border"}`}>
                    <div className="flex items-start justify-between mb-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-[9px] font-bold bg-muted px-2 py-0.5 rounded-full text-muted-foreground uppercase tracking-widest">{house.farmCode}</span>
                          {hasData && <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />}
                        </div>
                        <h4 className="font-bold text-foreground text-base mt-1">{house.name}</h4>
                        <p className="text-[10px] text-muted-foreground font-bold">Age {formatAge(house.flock)} · {house.farmName}</p>
                      </div>
                      <button
                        onClick={() => { setActiveHouseIndex(idx); setShowLogModal(true); }}
                        className="p-2 bg-brand-green/10 hover:bg-brand-green/20 text-brand-green rounded-xl transition-all active:scale-95"
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="grid grid-cols-3 gap-2 mt-2">
                      <div className="text-center">
                        <p className="text-[9px] font-bold text-muted-foreground uppercase tracking-wider">Eggs</p>
                        <p className="text-base font-bold text-foreground">{eggs.toLocaleString()}</p>
                      </div>
                      <div className="text-center">
                        <p className="text-[9px] font-bold text-muted-foreground uppercase tracking-wider">Rate</p>
                        <p className={`text-base font-bold ${rate > 80 ? "text-emerald-600" : rate > 50 ? "text-amber-500" : "text-red-500"}`}>{rate.toFixed(1)}%</p>
                      </div>
                      <div className="text-center">
                        <p className="text-[9px] font-bold text-muted-foreground uppercase tracking-wider">Birds</p>
                        <p className="text-base font-bold text-foreground">{birds.toLocaleString()}</p>
                      </div>
                    </div>
                    {mort > 0 && (
                      <div className="mt-2 flex items-center gap-1.5 bg-red-50 dark:bg-red-950/20 text-red-600 rounded-lg px-2.5 py-1.5">
                        <AlertTriangle className="w-3 h-3 flex-shrink-0" />
                        <span className="text-[10px] font-bold">{mort} mortality reported today</span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════
          LEDGER TAB
      ══════════════════════════════════════════════════════════ */}
      {activeTab === "ledger" && (
        <div className="space-y-4 animate-fade-in">
          {/* Controls row */}
          <div className="flex items-center gap-2 flex-wrap">
            <button
              onClick={() => setShowFilters((v) => !v)}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold border transition-all ${showFilters ? "bg-brand-green text-white border-brand-green" : "bg-card border-border text-foreground hover:bg-muted"}`}
            >
              <Filter className="w-4 h-4" /> Filters
            </button>
            <button
              onClick={() => { setActiveHouseIndex(0); setShowLogModal(true); }}
              className="inline-flex items-center gap-2 bg-brand-green text-white text-sm font-bold px-4 py-2.5 rounded-xl hover:bg-[#2E7D32] transition-all shadow-glow-green"
            >
              <Plus className="w-4 h-4" /> Log Entry
            </button>
            <button
              onClick={loadLedger}
              className="inline-flex items-center gap-2 border border-border text-sm font-semibold px-4 py-2.5 rounded-xl hover:bg-muted transition-all bg-card"
            >
              <RefreshCw className="w-4 h-4" /> Refresh
            </button>
            <div className="ml-auto flex items-center gap-2">
              <span className="text-xs text-muted-foreground font-semibold">{ledgerEntries.length} events</span>
              <button onClick={() => setShowExport(true)} className="inline-flex items-center gap-1.5 border border-border text-sm font-semibold px-3 py-2 rounded-xl hover:bg-muted transition-all bg-card">
                <Download className="w-3.5 h-3.5" /> Export
              </button>
            </div>
          </div>

          {/* Filter panel */}
          {showFilters && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-card border border-border p-4 rounded-2xl shadow-sm grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3"
            >
              {[
                { label: "Start Date", node: <input type="date" value={ledgerStart} onChange={(e) => setLedgerStart(e.target.value)} className="w-full px-3 py-2.5 text-sm border border-border rounded-xl bg-background text-foreground focus:ring-2 focus:ring-brand-green outline-none" /> },
                { label: "End Date", node: <input type="date" value={ledgerEnd} onChange={(e) => setLedgerEnd(e.target.value)} className="w-full px-3 py-2.5 text-sm border border-border rounded-xl bg-background text-foreground focus:ring-2 focus:ring-brand-green outline-none" /> },
                { label: "Event Type", node: (
                  <select value={ledgerEventType} onChange={(e) => setLedgerEventType(e.target.value)} className="w-full px-3 py-2.5 text-sm border border-border rounded-xl bg-background text-foreground focus:ring-2 focus:ring-brand-green outline-none">
                    <option value="all">All Events</option>
                    <option value="egg_production">Egg Production</option>
                    <option value="feed_usage">Feed Usage</option>
                    <option value="water_usage">Water Usage</option>
                    <option value="mortality">Mortality</option>
                    <option value="medication_usage">Medication</option>
                    <option value="inventory_movement">Inventory</option>
                  </select>
                )},
                { label: "House", node: (
                  <select value={ledgerHouse} onChange={(e) => setLedgerHouse(e.target.value)} className="w-full px-3 py-2.5 text-sm border border-border rounded-xl bg-background text-foreground focus:ring-2 focus:ring-brand-green outline-none">
                    <option value="all">All Houses</option>
                    {MOCK_HOUSES.map((h) => <option key={h.id}>{h.name}</option>)}
                  </select>
                )},
                { label: " ", node: (
                  <button
                    onClick={() => { setLedgerEventType("all"); setLedgerHouse("all"); setLedgerStart(startDate); setLedgerEnd(endDate); }}
                    className="w-full px-3 py-2.5 text-sm font-bold border border-border rounded-xl hover:bg-muted transition-all text-muted-foreground mt-auto"
                  >
                    Reset
                  </button>
                )},
              ].map((field, i) => (
                <div key={i} className="flex flex-col gap-1">
                  <label className="text-[9px] font-bold uppercase tracking-widest text-muted-foreground">{field.label}</label>
                  {field.node}
                </div>
              ))}
            </motion.div>
          )}

          {/* Ledger list */}
          {loading ? (
            <div className="text-center py-12 text-muted-foreground animate-pulse text-sm font-medium">Loading ledger events…</div>
          ) : ledgerEntries.length === 0 ? (
            <div className="text-center py-16 bg-card border border-border rounded-2xl">
              <Info className="w-10 h-10 mx-auto mb-3 text-muted-foreground/30" />
              <h3 className="font-bold text-foreground">No events found</h3>
              <p className="text-sm text-muted-foreground mt-1">Try adjusting the filters or selecting a different date range.</p>
            </div>
          ) : (
            <div className="space-y-2">
              {ledgerEntries.map((log) => {
                const badge = EVENT_BADGE[log.event_type] ?? EVENT_BADGE.egg_production;
                return (
                  <div
                    key={log.id}
                    className="bg-card border border-border rounded-2xl p-4 hover:shadow-sm transition-shadow flex flex-col sm:flex-row sm:items-center gap-3"
                  >
                    {/* Icon + type */}
                    <div className="flex items-center gap-3 sm:w-52 shrink-0">
                      <div className="w-10 h-10 rounded-xl bg-muted flex items-center justify-center shrink-0">
                        {getEventIcon(log.event_type)}
                      </div>
                      <div>
                        <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider ${badge.bg} ${badge.text}`}>
                          {badge.label}
                        </span>
                        <p className="text-xs text-muted-foreground mt-0.5">{formatDate(log.event_date)}</p>
                      </div>
                    </div>

                    {/* Details */}
                    <div className="flex-1 grid grid-cols-2 sm:grid-cols-3 gap-x-4 gap-y-1">
                      <div>
                        <span className="text-[9px] font-bold uppercase text-muted-foreground tracking-wider">House</span>
                        <p className="text-sm font-semibold text-foreground truncate">{log.house_name || "—"}</p>
                      </div>
                      <div>
                        <span className="text-[9px] font-bold uppercase text-muted-foreground tracking-wider">Flock</span>
                        <p className="text-sm font-semibold text-foreground truncate">{log.flock_name || "—"}</p>
                      </div>
                      {log.item_name && (
                        <div>
                          <span className="text-[9px] font-bold uppercase text-muted-foreground tracking-wider">Item</span>
                          <p className="text-sm font-semibold text-foreground flex items-center gap-1">
                            {log.item_name}
                            {log.item_category === "good" && <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 inline-block" />}
                            {log.item_category === "bad" && <span className="w-1.5 h-1.5 rounded-full bg-red-500 inline-block" />}
                          </p>
                        </div>
                      )}
                    </div>

                    {/* Quantity */}
                    <div className="shrink-0 text-right">
                      <span className="text-base font-bold text-brand-green">{Number(log.quantity).toLocaleString()}</span>
                      <span className="text-xs text-muted-foreground ml-1">{log.unit}</span>
                    </div>
                  </div>
                );
              })}
              {logs.length > 60 && (
                <p className="text-center text-xs text-muted-foreground py-2">Showing top 60 of {logs.length} events</p>
              )}
            </div>
          )}
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════
          EXPORT MODAL
      ══════════════════════════════════════════════════════════ */}
      {showExport && (
        <ExportModal
          type="production"
          onClose={() => setShowExport(false)}
          data={{
            productionLogs: logs.map((l) => ({
              eggsCollected: l.event_type === "egg_production" ? l.quantity : 0,
              mortalityCount: l.event_type === "mortality" ? l.quantity : 0,
              feedConsumedKg: l.event_type === "feed_usage" ? l.quantity : 0,
              waterConsumedL: l.event_type === "water_usage" ? l.quantity : 0,
              date: l.event_date,
              createdAt: l.created_at,
              farmId: l.farm_id ?? "",
              tenantId: "ten_001",
              houseId: l.house_id ?? "",
              createdBy: l.user_id,
            })),
            farmName: locationFilter === "all" ? "All Farms" : locationFilter,
            period: `${startDate} to ${endDate}`,
          }}
        />
      )}

      {/* ══════════════════════════════════════════════════════════
          LOG ENTRY MODAL
      ══════════════════════════════════════════════════════════ */}
      <AnimatePresence>
        {showLogModal && (
          <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 bg-black/60 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, y: 80 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 80 }}
              transition={{ type: "spring", damping: 28, stiffness: 300 }}
              className="w-full max-w-xl max-h-[95vh] sm:max-h-[90vh] bg-card sm:rounded-3xl rounded-t-3xl shadow-2xl border-t sm:border border-border flex flex-col"
            >
              {/* Modal header */}
              <div className="flex items-center justify-between px-6 py-5 border-b border-border shrink-0">
                <div className="flex items-center gap-3">
                  <button type="button" onClick={() => navHouse("prev")} className="p-1.5 hover:bg-muted rounded-full transition-colors">
                    <ChevronLeft className="w-5 h-5 text-muted-foreground" />
                  </button>
                  <div className="text-center">
                    <h3 className="font-bold text-lg text-foreground leading-tight">
                      {filteredHouses[activeHouseIndex]?.farmName} — {filteredHouses[activeHouseIndex]?.name}
                    </h3>
                    <p className="text-xs font-bold text-brand-green uppercase tracking-tight mt-0.5">
                      Age {formatAge(filteredHouses[activeHouseIndex]?.flock)} &nbsp;·&nbsp; {selectedDate}
                    </p>
                  </div>
                  <button type="button" onClick={() => navHouse("next")} className="p-1.5 hover:bg-muted rounded-full transition-colors">
                    <ChevronRight className="w-5 h-5 text-muted-foreground" />
                  </button>
                </div>
                <button type="button" onClick={() => setShowLogModal(false)} className="p-2 hover:bg-muted rounded-xl transition-colors">
                  <X className="w-4 h-4 text-muted-foreground" />
                </button>
              </div>

              {/* Scrollable form body */}
              <form id="log-entry-form" onSubmit={handleLogSubmit} className="flex-1 overflow-y-auto px-6 py-6 space-y-7">

                {/* Egg Production */}
                <section className="space-y-3">
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-xl bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center">
                      <Egg className="w-3.5 h-3.5 text-emerald-600" />
                    </div>
                    <h4 className="font-bold text-xs uppercase tracking-wider text-foreground">Egg Production</h4>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {/* Good eggs */}
                    <div className="bg-emerald-50/70 dark:bg-emerald-950/10 border border-emerald-100 dark:border-emerald-900/20 rounded-2xl p-4">
                      <p className="text-[9px] font-bold text-emerald-600 uppercase tracking-widest mb-3">Good Eggs</p>
                      <div className="grid grid-cols-2 gap-2">
                        {GOOD_EGG_GRADES.map((grade) => (
                          <div key={grade}>
                            <label className="text-[9px] font-bold text-muted-foreground pl-1 block mb-1">{grade}</label>
                            <input
                              type="number" min="0"
                              value={logForm.eggs[grade] ?? ""}
                              onChange={(e) => setLogForm((p) => ({ ...p, eggs: { ...p.eggs, [grade]: e.target.value } }))}
                              placeholder="0"
                              className="w-full px-2.5 py-2 text-sm font-bold border border-border rounded-xl bg-background text-foreground focus:ring-2 focus:ring-emerald-400 outline-none"
                            />
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Bad eggs */}
                    <div className="bg-red-50/70 dark:bg-red-950/10 border border-red-100 dark:border-red-900/20 rounded-2xl p-4">
                      <p className="text-[9px] font-bold text-red-600 uppercase tracking-widest mb-3">Bad Eggs</p>
                      <div className="space-y-2">
                        {BAD_EGG_GRADES.map((grade) => (
                          <div key={grade}>
                            <label className="text-[9px] font-bold text-muted-foreground pl-1 block mb-1">{grade}</label>
                            <input
                              type="number" min="0"
                              value={logForm.eggs[grade] ?? ""}
                              onChange={(e) => setLogForm((p) => ({ ...p, eggs: { ...p.eggs, [grade]: e.target.value } }))}
                              placeholder="0"
                              className="w-full px-2.5 py-2 text-sm font-bold border border-border rounded-xl bg-background text-foreground focus:ring-2 focus:ring-red-400 outline-none"
                            />
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </section>

                {/* Mortality */}
                <section className="space-y-3">
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-xl bg-red-100 dark:bg-red-900/30 flex items-center justify-center">
                      <AlertTriangle className="w-3.5 h-3.5 text-red-500" />
                    </div>
                    <h4 className="font-bold text-xs uppercase tracking-wider text-foreground">Mortality</h4>
                  </div>
                  <div className="space-y-2">
                    {logForm.mortalities.map((m, i) => (
                      <div key={i} className="flex gap-2 items-center">
                        <div className="flex-1 bg-muted/50 px-3 py-2.5 rounded-xl text-sm font-bold border border-border text-foreground truncate">{m.type}</div>
                        <input
                          type="number" min="0"
                          value={m.quantity}
                          onChange={(e) => { const u = [...logForm.mortalities]; u[i].quantity = e.target.value; setLogForm((p) => ({ ...p, mortalities: u })); }}
                          placeholder="0"
                          className="w-20 px-3 py-2.5 text-sm font-bold border border-border rounded-xl bg-background text-foreground focus:ring-2 focus:ring-red-400 outline-none"
                        />
                        <button type="button" onClick={() => setLogForm((p) => ({ ...p, mortalities: p.mortalities.filter((_, j) => j !== i) }))} className="p-2.5 text-red-500 hover:bg-red-50 dark:hover:bg-red-950/20 rounded-xl transition-colors"><X className="w-4 h-4" /></button>
                      </div>
                    ))}
                    <select
                      value=""
                      onChange={(e) => { if (e.target.value) setLogForm((p) => ({ ...p, mortalities: [...p.mortalities, { type: e.target.value, quantity: "" }] })); }}
                      className="w-full px-3 py-2.5 text-sm font-bold border-2 border-dashed border-border rounded-xl bg-transparent text-muted-foreground hover:border-red-400 hover:text-red-500 transition-all cursor-pointer outline-none"
                    >
                      <option value="" disabled>+ Add Mortality Case…</option>
                      {MORTALITY_TYPES.map((m) => <option key={m} value={m} disabled={logForm.mortalities.some((x) => x.type === m)}>{m}</option>)}
                    </select>
                  </div>
                </section>

                {/* Feeds */}
                <section className="space-y-3">
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-xl bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center">
                      <Wheat className="w-3.5 h-3.5 text-amber-600" />
                    </div>
                    <h4 className="font-bold text-xs uppercase tracking-wider text-foreground">Feeds</h4>
                  </div>
                  <div className="space-y-2">
                    {logForm.feeds.map((f, i) => (
                      <div key={i} className="flex gap-2 items-center">
                        <div className="flex-1 bg-muted/50 px-3 py-2.5 rounded-xl text-sm font-bold border border-border text-foreground">{f.type}</div>
                        <input
                          type="number" min="0"
                          value={f.quantity}
                          onChange={(e) => { const u = [...logForm.feeds]; u[i].quantity = e.target.value; setLogForm((p) => ({ ...p, feeds: u })); }}
                          placeholder="kg"
                          className="w-20 px-3 py-2.5 text-sm font-bold border border-border rounded-xl bg-background text-foreground focus:ring-2 focus:ring-amber-400 outline-none"
                        />
                        <button type="button" onClick={() => setLogForm((p) => ({ ...p, feeds: p.feeds.filter((_, j) => j !== i) }))} className="p-2.5 text-red-500 hover:bg-red-50 dark:hover:bg-red-950/20 rounded-xl transition-colors"><X className="w-4 h-4" /></button>
                      </div>
                    ))}
                    <select
                      value=""
                      onChange={(e) => { if (e.target.value) setLogForm((p) => ({ ...p, feeds: [...p.feeds, { type: e.target.value, quantity: "" }] })); }}
                      className="w-full px-3 py-2.5 text-sm font-bold border-2 border-dashed border-border rounded-xl bg-transparent text-muted-foreground hover:border-amber-400 hover:text-amber-500 transition-all cursor-pointer outline-none"
                    >
                      <option value="" disabled>+ Add Feed Type…</option>
                      {FEED_TYPES.map((f) => <option key={f} value={f} disabled={logForm.feeds.some((x) => x.type === f)}>{f}</option>)}
                    </select>
                  </div>
                </section>

                {/* Medications */}
                <section className="space-y-3">
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-xl bg-purple-100 dark:bg-purple-900/30 flex items-center justify-center">
                      <Plus className="w-3.5 h-3.5 text-purple-600" />
                    </div>
                    <h4 className="font-bold text-xs uppercase tracking-wider text-foreground">Medications</h4>
                  </div>
                  <div className="space-y-2">
                    {logForm.medications.map((m, i) => (
                      <div key={i} className="flex gap-2 items-center">
                        <div className="flex-1 bg-muted/50 px-3 py-2.5 rounded-xl text-sm font-bold border border-border text-foreground">{m.type}</div>
                        <input
                          type="number" min="0"
                          value={m.quantity}
                          onChange={(e) => { const u = [...logForm.medications]; u[i].quantity = e.target.value; setLogForm((p) => ({ ...p, medications: u })); }}
                          placeholder="qty"
                          className="w-20 px-3 py-2.5 text-sm font-bold border border-border rounded-xl bg-background text-foreground focus:ring-2 focus:ring-purple-400 outline-none"
                        />
                        <button type="button" onClick={() => setLogForm((p) => ({ ...p, medications: p.medications.filter((_, j) => j !== i) }))} className="p-2.5 text-red-500 hover:bg-red-50 dark:hover:bg-red-950/20 rounded-xl transition-colors"><X className="w-4 h-4" /></button>
                      </div>
                    ))}
                    <select
                      value=""
                      onChange={(e) => { if (e.target.value) setLogForm((p) => ({ ...p, medications: [...p.medications, { type: e.target.value, quantity: "" }] })); }}
                      className="w-full px-3 py-2.5 text-sm font-bold border-2 border-dashed border-border rounded-xl bg-transparent text-muted-foreground hover:border-purple-400 hover:text-purple-500 transition-all cursor-pointer outline-none"
                    >
                      <option value="" disabled>+ Add Medication…</option>
                      {MEDICATION_TYPES.map((m) => <option key={m} value={m} disabled={logForm.medications.some((x) => x.type === m)}>{m}</option>)}
                    </select>
                  </div>
                </section>

                {/* Water */}
                <section className="space-y-3">
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-xl bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center">
                      <Droplets className="w-3.5 h-3.5 text-blue-500" />
                    </div>
                    <h4 className="font-bold text-xs uppercase tracking-wider text-foreground">Water Consumption</h4>
                  </div>
                  <div className="flex items-center gap-3">
                    <input
                      type="number" step="0.1" min="0"
                      value={logForm.water_m3}
                      onChange={(e) => setLogForm((p) => ({ ...p, water_m3: e.target.value }))}
                      className="flex-1 px-4 py-3.5 text-xl font-bold border border-border rounded-2xl bg-background text-foreground focus:ring-2 focus:ring-blue-400 outline-none"
                    />
                    <div className="bg-blue-50 dark:bg-blue-950/20 px-5 py-3.5 rounded-2xl font-bold text-blue-600 text-base">m³</div>
                  </div>
                </section>

                {/* Remarks */}
                <section>
                  <label className="text-[9px] font-bold uppercase tracking-widest text-muted-foreground block mb-2">Remarks</label>
                  <textarea
                    rows={2}
                    value={logForm.remarks}
                    onChange={(e) => setLogForm((p) => ({ ...p, remarks: e.target.value }))}
                    placeholder="Observations, anomalies, or special notes…"
                    className="w-full px-4 py-3 text-sm border border-border rounded-2xl bg-background text-foreground focus:ring-2 focus:ring-brand-green outline-none resize-none"
                  />
                </section>
              </form>

              {/* Modal footer */}
              <div className="px-6 py-5 border-t border-border shrink-0 space-y-3">
                <div className="flex gap-3">
                  <button type="button" onClick={() => setShowLogModal(false)} className="flex-1 py-3.5 rounded-2xl border border-border font-bold text-sm text-muted-foreground hover:bg-muted transition-all">
                    Cancel
                  </button>
                  <button
                    type="submit"
                    form="log-entry-form"
                    disabled={
                      saving ||
                      (Object.values(logForm.eggs).every((v) => !v || Number(v) <= 0) &&
                        logForm.mortalities.length === 0 &&
                        logForm.feeds.length === 0 &&
                        Number(logForm.water_m3) <= 0)
                    }
                    className="flex-[2] py-3.5 bg-brand-green text-white font-bold text-sm rounded-2xl hover:bg-[#2E7D32] shadow-glow-green hover:scale-[1.01] active:scale-[0.99] transition-all disabled:opacity-50 flex items-center justify-center gap-2"
                  >
                    {saving ? (
                      <><RefreshCw className="w-4 h-4 animate-spin" /> Saving…</>
                    ) : (
                      <><Check className="w-4 h-4" /> Save Entry</>
                    )}
                  </button>
                </div>

                {/* House indicator dots */}
                <div className="flex items-center justify-center gap-1">
                  {filteredHouses.map((_, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => { setActiveHouseIndex(i); setLogForm({ eggs: {}, mortalities: [], medications: [], feeds: [], water_m3: "0.0", remarks: "" }); }}
                      className={`h-1.5 rounded-full transition-all ${i === activeHouseIndex ? "w-6 bg-brand-green" : "w-1.5 bg-muted-foreground/30 hover:bg-muted-foreground/50"}`}
                    />
                  ))}
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
