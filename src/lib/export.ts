// LayerFarm Cloud — Export Utilities
// Generates PDF reports and Excel spreadsheets with branded headers
// Uses jsPDF for PDF and SheetJS (xlsx) for Excel

import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import * as XLSX from "xlsx";
import { ProductionLog, SaleTransaction, InventoryItem } from "@/types";
import { formatCurrency, formatDate } from "@/lib/utils";

// ─── Brand constants ───────────────────────────────────────────────────────
const BRAND_GREEN = [27, 94, 32] as [number, number, number];
const BRAND_GOLD = [249, 168, 37] as [number, number, number];
const BRAND_LIGHT = [232, 245, 233] as [number, number, number];
const WHITE = [255, 255, 255] as [number, number, number];
const DARK = [30, 30, 30] as [number, number, number];

// ─── PDF Helpers ───────────────────────────────────────────────────────────

function addPDFHeader(doc: jsPDF, title: string, subtitle: string) {
  const pageW = doc.internal.pageSize.getWidth();

  // Header bar
  doc.setFillColor(...BRAND_GREEN);
  doc.rect(0, 0, pageW, 38, "F");

  // Brand name
  doc.setTextColor(...WHITE);
  doc.setFontSize(18);
  doc.setFont("helvetica", "bold");
  doc.text("LayerFarm", 14, 16);

  doc.setTextColor(...BRAND_GOLD);
  doc.text(" Cloud", 14 + doc.getTextWidth("LayerFarm"), 16);

  // Report title
  doc.setTextColor(...WHITE);
  doc.setFontSize(11);
  doc.setFont("helvetica", "normal");
  doc.text(title, 14, 26);

  // Gold accent bar
  doc.setFillColor(...BRAND_GOLD);
  doc.rect(0, 38, pageW, 3, "F");

  // Subtitle & date
  doc.setTextColor(...DARK);
  doc.setFontSize(9);
  doc.text(subtitle, 14, 52);
  doc.setTextColor(120, 120, 120);
  doc.text(`Generated: ${new Date().toLocaleString("en-PH")}`, pageW - 14, 52, { align: "right" });

  return 60; // return Y position after header
}

function addPDFFooter(doc: jsPDF) {
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const pages = doc.getNumberOfPages();

  for (let i = 1; i <= pages; i++) {
    doc.setPage(i);
    doc.setFillColor(240, 240, 240);
    doc.rect(0, pageH - 14, pageW, 14, "F");
    doc.setFontSize(8);
    doc.setTextColor(120, 120, 120);
    doc.text("© 2025 LayerFarm Cloud — Confidential", 14, pageH - 5);
    doc.text(`Page ${i} of ${pages}`, pageW - 14, pageH - 5, { align: "right" });
  }
}

// ─── PDF: Production Report ────────────────────────────────────────────────

export function exportProductionPDF(
  logs: ProductionLog[],
  farmName: string,
  period: string
) {
  const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
  const startY = addPDFHeader(doc, "Production Report", `${farmName} · ${period}`);

  // Summary stats
  const totalEggs = logs.reduce((s, l) => s + l.eggsCollected, 0);
  const totalMortality = logs.reduce((s, l) => s + l.mortalityCount, 0);
  const totalFeed = logs.reduce((s, l) => s + l.feedConsumedKg, 0);
  const avgEggs = Math.round(totalEggs / (logs.length || 1));

  const stats = [
    ["Total Eggs Collected", totalEggs.toLocaleString()],
    ["Daily Average", `${avgEggs.toLocaleString()} eggs/day`],
    ["Total Mortality", `${totalMortality} birds`],
    ["Total Feed Used", `${totalFeed.toLocaleString()} kg`],
    ["Days Logged", logs.length.toString()],
    ["Period", period],
  ];

  // Summary table
  autoTable(doc, {
    startY,
    body: stats,
    theme: "grid",
    tableWidth: 120,
    styles: { fontSize: 9, cellPadding: 3 },
    columnStyles: {
      0: { fontStyle: "bold", fillColor: BRAND_LIGHT, textColor: BRAND_GREEN },
      1: { halign: "right" },
    },
    margin: { left: 14 },
  });

  // Production logs table
  const tableData = logs
    .sort((a, b) => b.date.localeCompare(a.date))
    .map(l => [
      formatDate(l.date),
      l.eggsCollected.toLocaleString(),
      l.mortalityCount.toString(),
      `${l.feedConsumedKg} kg`,
      `${l.waterConsumedL} L`,
      l.notes || "—",
    ]);

  autoTable(doc, {
    startY: (doc as any).lastAutoTable.finalY + 10,
    head: [["Date", "Eggs Collected", "Mortality", "Feed Used", "Water Used", "Notes"]],
    body: tableData,
    theme: "striped",
    headStyles: {
      fillColor: BRAND_GREEN,
      textColor: WHITE,
      fontStyle: "bold",
      fontSize: 9,
    },
    bodyStyles: { fontSize: 9 },
    alternateRowStyles: { fillColor: [245, 252, 245] },
    columnStyles: {
      1: { halign: "right", fontStyle: "bold" },
      2: { halign: "center" },
    },
    margin: { left: 14, right: 14 },
  });

  addPDFFooter(doc);
  doc.save(`LayerFarm_Production_${farmName.replace(/\s+/g, "_")}_${new Date().toISOString().split("T")[0]}.pdf`);
}

// ─── PDF: Sales Report ─────────────────────────────────────────────────────

export function exportSalesPDF(
  sales: SaleTransaction[],
  period: string
) {
  const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
  const startY = addPDFHeader(doc, "Sales Transactions Report", `All Farms · ${period}`);

  const totalRevenue = sales.reduce((s, t) => s + t.totalAmount, 0);
  const paid = sales.filter(s => s.paymentStatus === "paid");
  const pending = sales.filter(s => s.paymentStatus === "pending");

  const stats = [
    ["Total Revenue", formatCurrency(totalRevenue)],
    ["Paid Transactions", `${paid.length} (${formatCurrency(paid.reduce((s, t) => s + t.totalAmount, 0))})`],
    ["Pending Payments", `${pending.length} (${formatCurrency(pending.reduce((s, t) => s + t.totalAmount, 0))})`],
    ["Total Transactions", sales.length.toString()],
  ];

  autoTable(doc, {
    startY,
    body: stats,
    theme: "grid",
    tableWidth: 120,
    styles: { fontSize: 9, cellPadding: 3 },
    columnStyles: {
      0: { fontStyle: "bold", fillColor: BRAND_LIGHT, textColor: BRAND_GREEN },
      1: { halign: "right", fontStyle: "bold" },
    },
    margin: { left: 14 },
  });

  const tableData = sales
    .sort((a, b) => b.date.localeCompare(a.date))
    .map(s => [
      formatDate(s.date),
      s.customerName,
      s.items.map(i => `${i.quantity} trays ${i.eggGrade}`).join(", "),
      formatCurrency(s.totalAmount),
      s.paymentMethod.toUpperCase(),
      s.paymentStatus.toUpperCase(),
    ]);

  autoTable(doc, {
    startY: (doc as any).lastAutoTable.finalY + 10,
    head: [["Date", "Customer", "Items", "Total Amount", "Method", "Status"]],
    body: tableData,
    theme: "striped",
    headStyles: {
      fillColor: BRAND_GREEN,
      textColor: WHITE,
      fontStyle: "bold",
      fontSize: 9,
    },
    bodyStyles: { fontSize: 9 },
    alternateRowStyles: { fillColor: [245, 252, 245] },
    columnStyles: {
      3: { halign: "right", fontStyle: "bold" },
      4: { halign: "center" },
      5: { halign: "center" },
    },
    margin: { left: 14, right: 14 },
  });

  addPDFFooter(doc);
  doc.save(`LayerFarm_Sales_${new Date().toISOString().split("T")[0]}.pdf`);
}

// ─── PDF: Inventory Audit ──────────────────────────────────────────────────

export function exportInventoryPDF(items: InventoryItem[]) {
  const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
  const startY = addPDFHeader(doc, "Inventory Audit Report", `All Farms · As of ${new Date().toLocaleDateString("en-PH")}`);

  const totalValue = items.reduce((s, i) => s + i.quantity * i.unitCost, 0);
  const lowStock = items.filter(i => i.quantity < i.minStock);

  const stats = [
    ["Total Items", items.length.toString()],
    ["Total Stock Value", formatCurrency(totalValue)],
    ["Low Stock Items", lowStock.length.toString()],
    ["Critical Items", lowStock.filter(i => i.quantity === 0).length.toString()],
  ];

  autoTable(doc, {
    startY,
    body: stats,
    theme: "grid",
    tableWidth: 100,
    styles: { fontSize: 9, cellPadding: 3 },
    columnStyles: {
      0: { fontStyle: "bold", fillColor: BRAND_LIGHT, textColor: BRAND_GREEN },
      1: { halign: "right", fontStyle: "bold" },
    },
    margin: { left: 14 },
  });

  const tableData = items.map(i => {
    const isLow = i.quantity < i.minStock;
    return [
      i.name,
      i.category.toUpperCase(),
      `${i.quantity} ${i.unit}`,
      `${i.minStock} ${i.unit}`,
      formatCurrency(i.unitCost),
      formatCurrency(i.quantity * i.unitCost),
      i.location,
      isLow ? "LOW STOCK" : "OK",
      formatDate(i.lastUpdated),
    ];
  });

  autoTable(doc, {
    startY: (doc as any).lastAutoTable.finalY + 10,
    head: [["Item Name", "Category", "Quantity", "Min Stock", "Unit Cost", "Total Value", "Location", "Status", "Last Updated"]],
    body: tableData,
    theme: "striped",
    headStyles: {
      fillColor: BRAND_GREEN,
      textColor: WHITE,
      fontStyle: "bold",
      fontSize: 8,
    },
    bodyStyles: { fontSize: 8 },
    alternateRowStyles: { fillColor: [245, 252, 245] },
    columnStyles: {
      5: { halign: "right", fontStyle: "bold" },
      7: { halign: "center" },
    },
    willDrawCell: (data: any) => {
      if (data.column.index === 7 && data.cell.text[0] === "LOW STOCK") {
        doc.setFillColor(255, 235, 235);
        doc.setTextColor(180, 0, 0);
      }
    },
    margin: { left: 14, right: 14 },
  });

  addPDFFooter(doc);
  doc.save(`LayerFarm_Inventory_Audit_${new Date().toISOString().split("T")[0]}.pdf`);
}

// ─── PDF: Analytics Summary ────────────────────────────────────────────────

export function exportAnalyticsPDF(stats: {
  totalEggs: number;
  totalRevenue: number;
  totalMortality: number;
  avgDailyEggs: number;
  period: string;
  prodData: { date: string; eggs: number }[];
  salesData: { date: string; revenue: number }[];
}) {
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const pageW = doc.internal.pageSize.getWidth();
  const startY = addPDFHeader(doc, "Analytics Summary Report", stats.period);

  // KPI boxes
  const kpis = [
    { label: "Total Eggs Collected", value: stats.totalEggs.toLocaleString(), unit: "eggs" },
    { label: "Total Revenue", value: formatCurrency(stats.totalRevenue), unit: "" },
    { label: "Avg Daily Production", value: stats.avgDailyEggs.toLocaleString(), unit: "eggs/day" },
    { label: "Total Mortality", value: stats.totalMortality.toString(), unit: "birds" },
  ];

  let kpiX = 14;
  const kpiW = (pageW - 28 - 9) / 4;
  kpis.forEach((kpi, i) => {
    doc.setFillColor(...BRAND_GREEN);
    doc.roundedRect(kpiX, startY, kpiW, 24, 3, 3, "F");
    doc.setTextColor(...WHITE);
    doc.setFontSize(14);
    doc.setFont("helvetica", "bold");
    doc.text(kpi.value, kpiX + kpiW / 2, startY + 11, { align: "center" });
    doc.setFontSize(7);
    doc.setFont("helvetica", "normal");
    doc.text(kpi.label, kpiX + kpiW / 2, startY + 18, { align: "center" });
    kpiX += kpiW + 3;
  });

  // Production data table
  const prodY = startY + 34;
  autoTable(doc, {
    startY: prodY,
    head: [["Date", "Eggs Collected", "Date", "Revenue"]],
    body: stats.prodData.slice(0, 15).map((p, i) => [
      p.date,
      p.eggs.toLocaleString(),
      stats.salesData[i]?.date || "",
      formatCurrency(stats.salesData[i]?.revenue || 0),
    ]),
    theme: "striped",
    headStyles: { fillColor: BRAND_GREEN, textColor: WHITE, fontStyle: "bold", fontSize: 8 },
    bodyStyles: { fontSize: 8 },
    alternateRowStyles: { fillColor: [245, 252, 245] },
    columnStyles: {
      1: { halign: "right", fontStyle: "bold" },
      3: { halign: "right", fontStyle: "bold" },
    },
    margin: { left: 14, right: 14 },
  });

  addPDFFooter(doc);
  doc.save(`LayerFarm_Analytics_${new Date().toISOString().split("T")[0]}.pdf`);
}

// ─── Excel: Production Report ──────────────────────────────────────────────

export function exportProductionExcel(logs: ProductionLog[], farmName: string, period: string) {
  const wb = XLSX.utils.book_new();

  // Summary sheet
  const summaryData = [
    ["LayerFarm Cloud — Production Report", "", "", ""],
    [`Farm: ${farmName}`, `Period: ${period}`, "", ""],
    [`Generated: ${new Date().toLocaleString("en-PH")}`, "", "", ""],
    ["", "", "", ""],
    ["Metric", "Value", "", ""],
    ["Total Eggs Collected", logs.reduce((s, l) => s + l.eggsCollected, 0), "", ""],
    ["Daily Average", Math.round(logs.reduce((s, l) => s + l.eggsCollected, 0) / (logs.length || 1)), "", ""],
    ["Total Mortality", logs.reduce((s, l) => s + l.mortalityCount, 0), "", ""],
    ["Total Feed Consumed (kg)", logs.reduce((s, l) => s + l.feedConsumedKg, 0), "", ""],
    ["Days Logged", logs.length, "", ""],
  ];

  const summarySheet = XLSX.utils.aoa_to_sheet(summaryData);
  XLSX.utils.book_append_sheet(wb, summarySheet, "Summary");

  // Production logs sheet
  const headers = ["Date", "Eggs Collected", "Mortality (Birds)", "Feed Used (kg)", "Water Used (L)", "Notes", "Logged At"];
  const rows = logs
    .sort((a, b) => b.date.localeCompare(a.date))
    .map(l => [l.date, l.eggsCollected, l.mortalityCount, l.feedConsumedKg, l.waterConsumedL, l.notes || "", formatDate(l.createdAt)]);

  const logsSheet = XLSX.utils.aoa_to_sheet([headers, ...rows]);
  logsSheet["!cols"] = [{ wch: 12 }, { wch: 18 }, { wch: 18 }, { wch: 16 }, { wch: 16 }, { wch: 30 }, { wch: 16 }];
  XLSX.utils.book_append_sheet(wb, logsSheet, "Production Logs");

  XLSX.writeFile(wb, `LayerFarm_Production_${farmName.replace(/\s+/g, "_")}_${new Date().toISOString().split("T")[0]}.xlsx`);
}

// ─── Excel: Sales Report ───────────────────────────────────────────────────

export function exportSalesExcel(sales: SaleTransaction[], period: string) {
  const wb = XLSX.utils.book_new();

  const totalRevenue = sales.reduce((s, t) => s + t.totalAmount, 0);
  const summaryData = [
    ["LayerFarm Cloud — Sales Report", "", "", ""],
    [`Period: ${period}`, `Generated: ${new Date().toLocaleString("en-PH")}`, "", ""],
    ["", "", "", ""],
    ["Metric", "Value"],
    ["Total Revenue", totalRevenue],
    ["Total Transactions", sales.length],
    ["Paid", sales.filter(s => s.paymentStatus === "paid").length],
    ["Pending", sales.filter(s => s.paymentStatus === "pending").length],
    ["Cash Payments", sales.filter(s => s.paymentMethod === "cash").length],
    ["Transfer Payments", sales.filter(s => s.paymentMethod === "transfer").length],
  ];

  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(summaryData), "Summary");

  const headers = ["Date", "Customer", "Egg Grade", "Quantity (Trays)", "Unit Price", "Total", "Payment Method", "Status"];
  const rows: unknown[][] = [];
  sales.sort((a, b) => b.date.localeCompare(a.date)).forEach(s => {
    s.items.forEach((item, idx) => {
      rows.push([
        idx === 0 ? s.date : "",
        idx === 0 ? s.customerName : "",
        item.eggGrade,
        item.quantity,
        item.unitPrice,
        item.total,
        idx === 0 ? s.paymentMethod : "",
        idx === 0 ? s.paymentStatus : "",
      ]);
    });
  });

  const salesSheet = XLSX.utils.aoa_to_sheet([headers, ...rows]);
  salesSheet["!cols"] = [{ wch: 12 }, { wch: 30 }, { wch: 12 }, { wch: 18 }, { wch: 12 }, { wch: 14 }, { wch: 16 }, { wch: 10 }];
  XLSX.utils.book_append_sheet(wb, salesSheet, "Transactions");

  XLSX.writeFile(wb, `LayerFarm_Sales_${new Date().toISOString().split("T")[0]}.xlsx`);
}

// ─── Excel: Inventory Audit ────────────────────────────────────────────────

export function exportInventoryExcel(items: InventoryItem[]) {
  const wb = XLSX.utils.book_new();

  const totalValue = items.reduce((s, i) => s + i.quantity * i.unitCost, 0);
  const summaryData = [
    ["LayerFarm Cloud — Inventory Audit", "", "", ""],
    [`As of: ${new Date().toLocaleDateString("en-PH")}`, `Generated: ${new Date().toLocaleString("en-PH")}`, "", ""],
    ["", "", ""],
    ["Metric", "Value"],
    ["Total Items", items.length],
    ["Total Stock Value", totalValue],
    ["Low Stock Items", items.filter(i => i.quantity < i.minStock).length],
    ["Out of Stock", items.filter(i => i.quantity === 0).length],
  ];

  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(summaryData), "Summary");

  const headers = ["Item Name", "Category", "Farm ID", "Quantity", "Unit", "Min Stock", "Unit Cost (₱)", "Total Value (₱)", "Location", "Status", "Last Updated"];
  const rows = items.map(i => [
    i.name,
    i.category,
    i.farmId,
    i.quantity,
    i.unit,
    i.minStock,
    i.unitCost,
    i.quantity * i.unitCost,
    i.location,
    i.quantity < i.minStock ? "LOW STOCK" : "OK",
    i.lastUpdated,
  ]);

  const sheet = XLSX.utils.aoa_to_sheet([headers, ...rows]);
  sheet["!cols"] = [{ wch: 25 }, { wch: 12 }, { wch: 12 }, { wch: 10 }, { wch: 12 }, { wch: 12 }, { wch: 14 }, { wch: 16 }, { wch: 18 }, { wch: 12 }, { wch: 14 }];
  XLSX.utils.book_append_sheet(wb, sheet, "Inventory");

  XLSX.writeFile(wb, `LayerFarm_Inventory_Audit_${new Date().toISOString().split("T")[0]}.xlsx`);
}

// ─── Excel: Analytics Summary ──────────────────────────────────────────────

export function exportAnalyticsExcel(data: {
  prodData: { date: string; eggs: number; mortality: number; feed: number }[];
  salesData: { date: string; revenue: number }[];
  period: string;
}) {
  const wb = XLSX.utils.book_new();

  // Production sheet
  const prodHeaders = ["Date", "Eggs Collected", "Mortality", "Feed (kg)"];
  const prodRows = data.prodData.map(p => [p.date, p.eggs, p.mortality, p.feed]);
  const prodSheet = XLSX.utils.aoa_to_sheet([prodHeaders, ...prodRows]);
  prodSheet["!cols"] = [{ wch: 12 }, { wch: 18 }, { wch: 12 }, { wch: 12 }];
  XLSX.utils.book_append_sheet(wb, prodSheet, "Production");

  // Revenue sheet
  const revHeaders = ["Date", "Revenue (₱)"];
  const revRows = data.salesData.map(s => [s.date, s.revenue]);
  const revSheet = XLSX.utils.aoa_to_sheet([revHeaders, ...revRows]);
  revSheet["!cols"] = [{ wch: 12 }, { wch: 16 }];
  XLSX.utils.book_append_sheet(wb, revSheet, "Revenue");

  XLSX.writeFile(wb, `LayerFarm_Analytics_${new Date().toISOString().split("T")[0]}.xlsx`);
}
