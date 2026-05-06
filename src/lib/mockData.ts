import {
  Farm, House, Flock, ProductionLog, InventoryItem,
  Customer, SaleTransaction, PricingMatrix, Notification, Tenant
} from "@/types";

export const MOCK_FARMS: Farm[] = [
  { id: "farm_001", tenantId: "ten_001", name: "Farm Alpha", location: "Batangas, PH", capacity: 50000, status: "active", houseCount: 4, flockCount: 4, createdAt: "2024-01-20" },
  { id: "farm_002", tenantId: "ten_001", name: "Farm Beta", location: "Cavite, PH", capacity: 30000, status: "active", houseCount: 3, flockCount: 3, createdAt: "2024-03-10" },
  { id: "farm_003", tenantId: "ten_001", name: "Farm Gamma", location: "Laguna, PH", capacity: 20000, status: "maintenance", houseCount: 2, flockCount: 1, createdAt: "2024-05-01" },
];

export const MOCK_HOUSES: House[] = [
  { id: "house_001", farmId: "farm_001", tenantId: "ten_001", name: "House A1", capacity: 12000, currentBirds: 11800, status: "active" },
  { id: "house_002", farmId: "farm_001", tenantId: "ten_001", name: "House A2", capacity: 12000, currentBirds: 11500, status: "active" },
  { id: "house_003", farmId: "farm_001", tenantId: "ten_001", name: "House A3", capacity: 13000, currentBirds: 12800, status: "active" },
  { id: "house_004", farmId: "farm_001", tenantId: "ten_001", name: "House A4", capacity: 13000, currentBirds: 0, status: "empty" },
  { id: "house_005", farmId: "farm_002", tenantId: "ten_001", name: "House B1", capacity: 10000, currentBirds: 9800, status: "active" },
  { id: "house_006", farmId: "farm_002", tenantId: "ten_001", name: "House B2", capacity: 10000, currentBirds: 9600, status: "active" },
];

export const MOCK_FLOCKS: Flock[] = [
  { id: "flock_001", houseId: "house_001", farmId: "farm_001", tenantId: "ten_001", breed: "ISA Brown", ageWeeks: 32, initialCount: 12000, currentCount: 11800, mortality: 200, status: "laying", entryDate: "2024-04-10" },
  { id: "flock_002", houseId: "house_002", farmId: "farm_001", tenantId: "ten_001", breed: "ISA Brown", ageWeeks: 28, initialCount: 12000, currentCount: 11500, mortality: 500, status: "laying", entryDate: "2024-05-08" },
  { id: "flock_003", houseId: "house_005", farmId: "farm_002", tenantId: "ten_001", breed: "Lohmann Brown", ageWeeks: 45, initialCount: 10000, currentCount: 9800, mortality: 200, status: "laying", entryDate: "2024-01-05" },
];

export function generateProductionLogs(): ProductionLog[] {
  const logs: ProductionLog[] = [];
  const farms = ["farm_001", "farm_002"];
  const houses = ["house_001", "house_002", "house_005"];
  const today = new Date();
  for (let i = 29; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    const dateStr = d.toISOString().split("T")[0];
    farms.forEach((farmId, fi) => {
      const houseId = houses[fi];
      logs.push({
        id: `log_${farmId}_${dateStr}`,
        farmId,
        houseId,
        tenantId: "ten_001",
        date: dateStr,
        eggsCollected: Math.floor(8000 + Math.random() * 2000 + (fi === 0 ? 2000 : 0)),
        mortalityCount: Math.floor(Math.random() * 5),
        feedConsumedKg: Math.floor(400 + Math.random() * 100),
        waterConsumedL: Math.floor(1200 + Math.random() * 300),
        notes: i === 0 ? "Normal operations" : undefined,
        createdBy: "usr_003",
        createdAt: d.toISOString(),
      });
    });
  }
  return logs;
}

export const MOCK_PRODUCTION_LOGS = generateProductionLogs();

export const MOCK_INVENTORY: InventoryItem[] = [
  { id: "inv_001", tenantId: "ten_001", farmId: "farm_001", name: "Layer Mash Feed", category: "feeds", unit: "bags (50kg)", quantity: 120, minStock: 50, unitCost: 1200, location: "Warehouse A", lastUpdated: "2025-04-29" },
  { id: "inv_002", tenantId: "ten_001", farmId: "farm_001", name: "Pre-Lay Mash", category: "feeds", unit: "bags (50kg)", quantity: 35, minStock: 40, unitCost: 1350, location: "Warehouse A", lastUpdated: "2025-04-28" },
  { id: "inv_003", tenantId: "ten_001", farmId: "farm_002", name: "Layer Crumble", category: "feeds", unit: "bags (50kg)", quantity: 80, minStock: 30, unitCost: 1100, location: "Warehouse B", lastUpdated: "2025-04-29" },
  { id: "inv_004", tenantId: "ten_001", farmId: "farm_001", name: "Coccidiostat", category: "medicine", unit: "vials", quantity: 24, minStock: 10, unitCost: 850, location: "Medicine Cabinet", lastUpdated: "2025-04-25" },
  { id: "inv_005", tenantId: "ten_001", farmId: "farm_001", name: "Newcastle Vaccine", category: "medicine", unit: "vials", quantity: 8, minStock: 15, unitCost: 320, location: "Cold Storage", lastUpdated: "2025-04-20" },
  { id: "inv_006", tenantId: "ten_001", farmId: "farm_001", name: "Egg Trays (30s)", category: "supplies", unit: "pcs", quantity: 2500, minStock: 1000, unitCost: 12, location: "Supply Room", lastUpdated: "2025-04-29" },
  { id: "inv_007", tenantId: "ten_001", farmId: "farm_002", name: "Disinfectant", category: "supplies", unit: "liters", quantity: 45, minStock: 20, unitCost: 280, location: "Supply Room B", lastUpdated: "2025-04-27" },
  { id: "inv_008", tenantId: "ten_001", farmId: "farm_001", name: "Jumbo Eggs (ready)", category: "eggs", unit: "trays", quantity: 480, minStock: 100, unitCost: 210, location: "Egg Storage", lastUpdated: "2025-04-30" },
];

export const MOCK_CUSTOMERS: Customer[] = [
  { id: "cus_001", tenantId: "ten_001", name: "SM Supermarket – Batangas", type: "wholesale", email: "procurement@sm.ph", phone: "09171234567", address: "SM City Batangas", totalPurchases: 485000, lastPurchase: "2025-04-29", createdAt: "2024-02-01" },
  { id: "cus_002", tenantId: "ten_001", name: "Robinsons Fresh", type: "wholesale", email: "fresh@robinsons.ph", phone: "09181234567", address: "Robinsons Cavite", totalPurchases: 320000, lastPurchase: "2025-04-28", createdAt: "2024-03-15" },
  { id: "cus_003", tenantId: "ten_001", name: "Aling Nena's Grocery", type: "retail", phone: "09191234567", address: "Tanauan, Batangas", totalPurchases: 42000, lastPurchase: "2025-04-30", createdAt: "2024-04-10" },
  { id: "cus_004", tenantId: "ten_001", name: "Golden Egg Distributor", type: "distributor", email: "orders@goldenegg.ph", phone: "09201234567", address: "Dasmariñas, Cavite", totalPurchases: 892000, lastPurchase: "2025-04-30", createdAt: "2024-01-20" },
  { id: "cus_005", tenantId: "ten_001", name: "Jollibee Supply Chain", type: "distributor", email: "supply@jollibee.com.ph", totalPurchases: 1250000, lastPurchase: "2025-04-29", createdAt: "2024-05-01" },
];

export function generateSales(): SaleTransaction[] {
  const sales: SaleTransaction[] = [];
  const customers = MOCK_CUSTOMERS;
  const today = new Date();
  for (let i = 29; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    const dateStr = d.toISOString().split("T")[0];
    const cust = customers[Math.floor(Math.random() * customers.length)];
    const qtyJumbo = Math.floor(80 + Math.random() * 120);
    const qtyLarge = Math.floor(60 + Math.random() * 100);
    const jPrice = 210; const lPrice = 190;
    const total = qtyJumbo * jPrice + qtyLarge * lPrice;
    sales.push({
      id: `sale_${i}_${dateStr}`,
      tenantId: "ten_001",
      farmId: "farm_001",
      customerId: cust.id,
      customerName: cust.name,
      date: dateStr,
      items: [
        { eggGrade: "jumbo", quantity: qtyJumbo, unitPrice: jPrice, total: qtyJumbo * jPrice },
        { eggGrade: "large", quantity: qtyLarge, unitPrice: lPrice, total: qtyLarge * lPrice },
      ],
      totalAmount: total,
      paymentStatus: i < 3 ? "pending" : "paid",
      paymentMethod: Math.random() > 0.5 ? "cash" : "transfer",
      createdBy: "usr_003",
      createdAt: d.toISOString(),
    });
  }
  return sales;
}

export const MOCK_SALES = generateSales();

export const MOCK_PRICING: PricingMatrix[] = [
  { id: "price_001", tenantId: "ten_001", grade: "jumbo", retailPrice: 10.50, wholesalePrice: 9.80, distributorPrice: 9.20, effectiveDate: "2025-04-01", isActive: true },
  { id: "price_002", tenantId: "ten_001", grade: "large", retailPrice: 9.50, wholesalePrice: 8.80, distributorPrice: 8.30, effectiveDate: "2025-04-01", isActive: true },
  { id: "price_003", tenantId: "ten_001", grade: "medium", retailPrice: 8.50, wholesalePrice: 7.80, distributorPrice: 7.30, effectiveDate: "2025-04-01", isActive: true },
  { id: "price_004", tenantId: "ten_001", grade: "small", retailPrice: 7.00, wholesalePrice: 6.50, distributorPrice: 6.00, effectiveDate: "2025-04-01", isActive: true },
  { id: "price_005", tenantId: "ten_001", grade: "cracked", retailPrice: 4.50, wholesalePrice: 4.00, distributorPrice: 3.80, effectiveDate: "2025-04-01", isActive: true },
  { id: "price_006", tenantId: "ten_001", grade: "reject", retailPrice: 2.00, wholesalePrice: 1.80, distributorPrice: 1.60, effectiveDate: "2025-04-01", isActive: true },
];

export const MOCK_NOTIFICATIONS: Notification[] = [
  { id: "notif_001", tenantId: "ten_001", type: "low_stock", title: "Low Stock Alert", message: "Newcastle Vaccine is below minimum stock level (8 < 15 vials). Please reorder immediately.", isRead: false, createdAt: new Date(Date.now() - 3600000).toISOString(), link: "/inventory" },
  { id: "notif_002", tenantId: "ten_001", type: "low_stock", title: "Low Stock Alert", message: "Pre-Lay Mash stock is critical (35 bags). Reorder threshold: 40 bags.", isRead: false, createdAt: new Date(Date.now() - 7200000).toISOString(), link: "/inventory" },
  { id: "notif_003", tenantId: "ten_001", type: "production_alert", title: "Mortality Spike Detected", message: "Farm Alpha House A2 reported 12 mortalities today — above normal threshold.", isRead: false, createdAt: new Date(Date.now() - 14400000).toISOString(), link: "/production" },
  { id: "notif_004", tenantId: "ten_001", type: "subscription", title: "Pro Plan Active", message: "Your Pro subscription is active until June 30, 2025. Enjoy unlimited farms & users.", isRead: true, createdAt: new Date(Date.now() - 86400000).toISOString() },
  { id: "notif_005", tenantId: "ten_001", type: "transfer", title: "Transfer Approved", message: "Stock transfer of 20 bags Layer Mash from Farm Alpha to Farm Beta has been approved.", isRead: true, createdAt: new Date(Date.now() - 172800000).toISOString(), link: "/inventory" },
  { id: "notif_006", tenantId: "ten_001", type: "system", title: "New Feature: Analytics Export", message: "You can now export production and sales reports as PDF or Excel files.", isRead: true, createdAt: new Date(Date.now() - 259200000).toISOString() },
];

export const MOCK_ADMIN_TENANTS: Tenant[] = [
  { id: "ten_001", name: "Dela Cruz Poultry Farm", slug: "delacruz-farms", plan: "pro", planStatus: "active", createdAt: "2024-01-15", owner: "Juan dela Cruz", farmCount: 3, userCount: 8 },
  { id: "ten_002", name: "Sunrise Layer Farms Inc.", slug: "sunrise-farms", plan: "enterprise", planStatus: "active", createdAt: "2024-02-20", owner: "Roberto Lim", farmCount: 12, userCount: 35 },
  { id: "ten_003", name: "Maribel's Poultry", slug: "maribels-poultry", plan: "basic", planStatus: "active", createdAt: "2024-03-05", owner: "Maribel Cruz", farmCount: 1, userCount: 3 },
  { id: "ten_004", name: "AgriVentures PH", slug: "agriventures", plan: "pro", planStatus: "trial", trialEndsAt: "2025-05-15", createdAt: "2025-04-15", owner: "Danilo Reyes", farmCount: 2, userCount: 5 },
  { id: "ten_005", name: "Golden Cluck Farms", slug: "golden-cluck", plan: "free", planStatus: "trial", trialEndsAt: "2025-05-10", createdAt: "2025-04-10", owner: "Linda Aquino", farmCount: 1, userCount: 2 },
  { id: "ten_006", name: "Batangas Egg Cooperative", slug: "batangas-coop", plan: "enterprise", planStatus: "active", createdAt: "2023-11-01", owner: "Coop Admin", farmCount: 20, userCount: 60 },
];
