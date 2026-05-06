// Types for LayerFarm Cloud

export interface Tenant {
  id: string;
  name: string;
  slug: string;
  logo?: string;
  primaryColor?: string;
  plan: SubscriptionPlan;
  planStatus: 'active' | 'trial' | 'expired' | 'cancelled';
  trialEndsAt?: string;
  createdAt: string;
  owner: string;
  farmCount: number;
  userCount: number;
}

export type SubscriptionPlan = 'free' | 'basic' | 'pro' | 'enterprise';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  tenantId: string;
  avatar?: string;
  isActive: boolean;
  createdAt: string;
  lastLogin?: string;
}

export type UserRole = 'owner' | 'admin' | 'encoder' | 'viewer';

export interface Farm {
  id: string;
  tenantId: string;
  name: string;
  location: string;
  capacity: number;
  status: 'active' | 'inactive' | 'maintenance';
  houseCount: number;
  flockCount: number;
  createdAt: string;
}

export interface House {
  id: string;
  farmId: string;
  tenantId: string;
  name: string;
  capacity: number;
  currentBirds: number;
  status: 'active' | 'empty' | 'cleaning';
}

export interface Flock {
  id: string;
  houseId: string;
  farmId: string;
  tenantId: string;
  breed: string;
  ageWeeks: number;
  initialCount: number;
  currentCount: number;
  mortality: number;
  status: 'laying' | 'growing' | 'culled';
  entryDate: string;
}

export interface ProductionLog {
  id: string;
  farmId: string;
  houseId: string;
  tenantId: string;
  date: string;
  eggsCollected: number;
  mortalityCount: number;
  feedConsumedKg: number;
  waterConsumedL: number;
  notes?: string;
  createdBy: string;
  createdAt: string;
}

export interface InventoryItem {
  id: string;
  tenantId: string;
  farmId: string;
  name: string;
  category: 'feeds' | 'medicine' | 'supplies' | 'eggs';
  unit: string;
  quantity: number;
  minStock: number;
  unitCost: number;
  location: string;
  lastUpdated: string;
}

export interface StockTransfer {
  id: string;
  tenantId: string;
  fromFarmId: string;
  toFarmId: string;
  itemId: string;
  quantity: number;
  status: 'pending' | 'approved' | 'rejected' | 'completed';
  requestedBy: string;
  approvedBy?: string;
  createdAt: string;
}

export interface Customer {
  id: string;
  tenantId: string;
  name: string;
  type: 'retail' | 'wholesale' | 'distributor';
  email?: string;
  phone?: string;
  address?: string;
  totalPurchases: number;
  lastPurchase?: string;
  createdAt: string;
}

export interface SaleTransaction {
  id: string;
  tenantId: string;
  farmId: string;
  customerId: string;
  customerName: string;
  date: string;
  items: SaleItem[];
  totalAmount: number;
  paymentStatus: 'paid' | 'pending' | 'partial';
  paymentMethod: 'cash' | 'transfer' | 'credit';
  createdBy: string;
  createdAt: string;
}

export interface SaleItem {
  eggGrade: EggGrade;
  quantity: number;
  unitPrice: number;
  total: number;
}

export type EggGrade = 'jumbo' | 'large' | 'medium' | 'small' | 'cracked' | 'reject';

export interface PricingMatrix {
  id: string;
  tenantId: string;
  grade: EggGrade;
  retailPrice: number;
  wholesalePrice: number;
  distributorPrice: number;
  effectiveDate: string;
  isActive: boolean;
}

export interface Notification {
  id: string;
  tenantId: string;
  type: 'low_stock' | 'production_alert' | 'subscription' | 'transfer' | 'system';
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
  link?: string;
}

export interface DashboardStats {
  totalEggsToday: number;
  totalEggsYesterday: number;
  totalSalesThisMonth: number;
  totalSalesLastMonth: number;
  activeFarms: number;
  totalBirds: number;
  mortalityToday: number;
  lowStockItems: number;
}
