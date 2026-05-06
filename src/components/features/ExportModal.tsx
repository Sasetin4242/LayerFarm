// ExportModal — allows users to choose PDF or Excel export for various data types
import { useState } from "react";
import { X, FileText, FileSpreadsheet, Download, Loader2, Check } from "lucide-react";
import { toast } from "sonner";
import {
  exportProductionPDF, exportProductionExcel,
  exportSalesPDF, exportSalesExcel,
  exportInventoryPDF, exportInventoryExcel,
  exportAnalyticsPDF, exportAnalyticsExcel,
} from "@/lib/export";
import { ProductionLog, SaleTransaction, InventoryItem } from "@/types";

type ExportType = "production" | "sales" | "inventory" | "analytics";

interface ExportModalProps {
  type: ExportType;
  onClose: () => void;
  data: {
    productionLogs?: ProductionLog[];
    sales?: SaleTransaction[];
    inventoryItems?: InventoryItem[];
    analyticsData?: {
      prodData: { date: string; eggs: number; mortality: number; feed: number }[];
      salesData: { date: string; revenue: number }[];
      totalEggs: number;
      totalRevenue: number;
      totalMortality: number;
      avgDailyEggs: number;
    };
    farmName?: string;
    period?: string;
  };
}

const TYPE_CONFIG = {
  production: {
    title: "Export Production Report",
    icon: "🥚",
    description: "Daily production logs, egg collection data, feed and mortality records",
  },
  sales: {
    title: "Export Sales Report",
    icon: "💰",
    description: "Sales transactions, customer orders, revenue breakdown, payment status",
  },
  inventory: {
    title: "Export Inventory Audit",
    icon: "📦",
    description: "Full inventory listing, stock levels, valuation, and low-stock alerts",
  },
  analytics: {
    title: "Export Analytics Summary",
    icon: "📊",
    description: "30-day performance summary, production and revenue trends, KPIs",
  },
};

export default function ExportModal({ type, onClose, data }: ExportModalProps) {
  const [loading, setLoading] = useState<"pdf" | "excel" | null>(null);
  const [done, setDone] = useState<"pdf" | "excel" | null>(null);
  const config = TYPE_CONFIG[type];
  const period = data.period || `30-Day Report · ${new Date().toLocaleDateString("en-PH")}`;
  const farmName = data.farmName || "All Farms";

  async function handleExport(format: "pdf" | "excel") {
    setLoading(format);
    setDone(null);

    // Small delay to show loading state
    await new Promise(r => setTimeout(r, 600));

    try {
      if (format === "pdf") {
        if (type === "production" && data.productionLogs) {
          exportProductionPDF(data.productionLogs, farmName, period);
        } else if (type === "sales" && data.sales) {
          exportSalesPDF(data.sales, period);
        } else if (type === "inventory" && data.inventoryItems) {
          exportInventoryPDF(data.inventoryItems);
        } else if (type === "analytics" && data.analyticsData) {
          exportAnalyticsPDF({ ...data.analyticsData, period, prodData: data.analyticsData.prodData, salesData: data.analyticsData.salesData });
        }
      } else {
        if (type === "production" && data.productionLogs) {
          exportProductionExcel(data.productionLogs, farmName, period);
        } else if (type === "sales" && data.sales) {
          exportSalesExcel(data.sales, period);
        } else if (type === "inventory" && data.inventoryItems) {
          exportInventoryExcel(data.inventoryItems);
        } else if (type === "analytics" && data.analyticsData) {
          exportAnalyticsExcel({ ...data.analyticsData, period });
        }
      }

      setDone(format);
      toast.success(`${format.toUpperCase()} exported successfully!`);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Export failed";
      toast.error(`Export failed: ${msg}`);
      console.error("Export error:", err);
    } finally {
      setLoading(null);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
      <div className="w-full max-w-md bg-card border border-border rounded-2xl shadow-2xl animate-fade-in-up">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-border">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-brand-green/10 flex items-center justify-center text-xl">
              {config.icon}
            </div>
            <div>
              <h3 className="font-display font-bold text-foreground text-base">{config.title}</h3>
              <p className="text-muted-foreground text-xs">Choose format to download</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-muted transition-colors">
            <X className="w-4 h-4 text-muted-foreground" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-5">
          <p className="text-sm text-muted-foreground bg-muted/50 rounded-xl p-3 border border-border">
            {config.description}
          </p>

          {/* Period info */}
          <div className="flex items-center justify-between text-xs bg-brand-green/5 border border-brand-green/20 rounded-xl px-3 py-2.5">
            <span className="text-muted-foreground">Report Period</span>
            <span className="font-semibold text-brand-green">{period}</span>
          </div>

          {/* Export options */}
          <div className="grid grid-cols-2 gap-3">
            {/* PDF */}
            <button
              onClick={() => handleExport("pdf")}
              disabled={loading !== null}
              className="group relative flex flex-col items-center gap-3 p-5 rounded-2xl border-2 border-border hover:border-red-400 bg-card hover:bg-red-50 dark:hover:bg-red-950/20 transition-all duration-200 disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {loading === "pdf" ? (
                <Loader2 className="w-8 h-8 text-red-500 animate-spin" />
              ) : done === "pdf" ? (
                <div className="w-8 h-8 rounded-full bg-green-100 flex items-center justify-center">
                  <Check className="w-5 h-5 text-green-600" />
                </div>
              ) : (
                <FileText className="w-8 h-8 text-red-500 group-hover:scale-110 transition-transform" />
              )}
              <div className="text-center">
                <div className="font-display font-bold text-foreground text-sm">PDF Report</div>
                <div className="text-muted-foreground text-xs mt-0.5">Branded document</div>
              </div>
              <div className="text-xs text-red-600 font-medium bg-red-100 dark:bg-red-900/30 px-2 py-0.5 rounded-full">
                {loading === "pdf" ? "Generating..." : done === "pdf" ? "Downloaded!" : ".pdf"}
              </div>
            </button>

            {/* Excel */}
            <button
              onClick={() => handleExport("excel")}
              disabled={loading !== null}
              className="group relative flex flex-col items-center gap-3 p-5 rounded-2xl border-2 border-border hover:border-green-500 bg-card hover:bg-green-50 dark:hover:bg-green-950/20 transition-all duration-200 disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {loading === "excel" ? (
                <Loader2 className="w-8 h-8 text-green-600 animate-spin" />
              ) : done === "excel" ? (
                <div className="w-8 h-8 rounded-full bg-green-100 flex items-center justify-center">
                  <Check className="w-5 h-5 text-green-600" />
                </div>
              ) : (
                <FileSpreadsheet className="w-8 h-8 text-green-600 group-hover:scale-110 transition-transform" />
              )}
              <div className="text-center">
                <div className="font-display font-bold text-foreground text-sm">Excel Spreadsheet</div>
                <div className="text-muted-foreground text-xs mt-0.5">Multi-sheet workbook</div>
              </div>
              <div className="text-xs text-green-700 font-medium bg-green-100 dark:bg-green-900/30 px-2 py-0.5 rounded-full">
                {loading === "excel" ? "Generating..." : done === "excel" ? "Downloaded!" : ".xlsx"}
              </div>
            </button>
          </div>

          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <Download className="w-3.5 h-3.5" />
            Files include LayerFarm Cloud branding and are saved to your Downloads folder
          </div>
        </div>

        <div className="px-6 pb-6">
          <button
            onClick={onClose}
            className="w-full border border-border text-muted-foreground font-medium py-2.5 rounded-xl hover:bg-muted text-sm transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
