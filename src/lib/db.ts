// LayerFarm Cloud — Firestore Data Layer
// CRUD operations for all core modules, linked to authenticated user via Firebase

import { firestore, auth } from "@/lib/firebaseClient";
import { getUser } from "@/lib/auth";
import {
  collection,
  doc,
  getDocs,
  setDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  limit as firestoreLimit,
} from "firebase/firestore";

// ─── Types ────────────────────────────────────────────────────────────────────

export interface DbFarm {
  id: string;
  user_id: string;
  name: string;
  location: string;
  house_count: number;
  capacity: number;
  status: "active" | "maintenance" | "inactive";
  created_at: string;
}

export interface DbProductionLog {
  id: string;
  user_id: string;
  farm_id: string | null;
  farm_name: string;
  log_date: string;
  eggs_collected: number;
  mortality_count: number;
  feed_consumed_kg: number;
  water_consumed_l: number;
  notes: string;
  created_at: string;
}

export interface DbInventoryItem {
  id: string;
  user_id: string;
  farm_id: string | null;
  farm_name: string;
  name: string;
  category: "feeds" | "medicine" | "supplies" | "eggs";
  unit: string;
  quantity: number;
  min_stock: number;
  unit_cost: number;
  location: string;
  updated_at: string;
}

export interface DbCustomer {
  id: string;
  user_id: string;
  name: string;
  type: "retail" | "wholesale" | "distributor";
  email: string;
  phone: string;
  address: string;
  pricing_tier: string;
  outstanding_balance: number;
  total_purchases: number;
  last_purchase: string | null;
  created_at: string;
}

export interface DbCustomerNote {
  id: string;
  customer_id: string;
  user_id: string;
  note: string;
  created_at: string;
}

export interface DbSaleTransaction {
  id: string;
  user_id: string;
  customer_id: string | null;
  customer_name: string;
  farm_name: string;
  sale_date: string;
  items: Array<{ eggGrade: string; quantity: number; unitPrice: number; total: number }>;
  total_amount: number;
  payment_status: "paid" | "pending" | "partial";
  payment_method: "cash" | "transfer" | "credit";
  created_at: string;
}

// Helper to get active user ID
function getActiveUserId(): string {
  const localUser = getUser();
  if (localUser?.id) return localUser.id;
  const currentFbUser = auth.currentUser;
  if (currentFbUser?.uid) return currentFbUser.uid;
  throw new Error("User not authenticated");
}

// Helper to map Firestore docs to typed arrays
function mapDocs<T>(snapshot: any): T[] {
  const items: T[] = [];
  snapshot.forEach((d: any) => {
    items.push({ id: d.id, ...d.data() } as T);
  });
  return items;
}

// ─── Farms ────────────────────────────────────────────────────────────────────

export const farmsDb = {
  async list(): Promise<DbFarm[]> {
    const userId = getActiveUserId();
    const q = query(
      collection(firestore, "farms"),
      where("user_id", "==", userId)
    );
    const snap = await getDocs(q);
    return mapDocs<DbFarm>(snap);
  },

  async create(farm: Omit<DbFarm, "id" | "user_id" | "created_at">): Promise<DbFarm> {
    const userId = getActiveUserId();
    const farmRef = doc(collection(firestore, "farms"));
    const newFarm: DbFarm = {
      ...farm,
      id: farmRef.id,
      user_id: userId,
      created_at: new Date().toISOString(),
    };
    await setDoc(farmRef, newFarm);
    return newFarm;
  },

  async update(id: string, updates: Partial<DbFarm>): Promise<DbFarm> {
    const docRef = doc(firestore, "farms", id);
    await updateDoc(docRef, updates as any);
    return { id, ...updates } as DbFarm;
  },
};

// ─── Production Logs ──────────────────────────────────────────────────────────

export const productionDb = {
  async list(limitCount = 50): Promise<DbProductionLog[]> {
    const userId = getActiveUserId();
    const q = query(
      collection(firestore, "production_logs"),
      where("user_id", "==", userId),
      orderBy("log_date", "desc"),
      firestoreLimit(limitCount)
    );
    const snap = await getDocs(q);
    return mapDocs<DbProductionLog>(snap);
  },

  async listByDateRange(from: string, to: string): Promise<DbProductionLog[]> {
    const userId = getActiveUserId();
    const q = query(
      collection(firestore, "production_logs"),
      where("user_id", "==", userId),
      where("log_date", ">=", from),
      where("log_date", "<=", to),
      orderBy("log_date", "desc")
    );
    const snap = await getDocs(q);
    return mapDocs<DbProductionLog>(snap);
  },

  async create(log: Omit<DbProductionLog, "id" | "user_id" | "created_at">): Promise<DbProductionLog> {
    const userId = getActiveUserId();
    const docRef = doc(collection(firestore, "production_logs"));
    const newLog: DbProductionLog = {
      ...log,
      id: docRef.id,
      user_id: userId,
      created_at: new Date().toISOString(),
    };
    await setDoc(docRef, newLog);
    return newLog;
  },

  async delete(id: string): Promise<void> {
    const docRef = doc(firestore, "production_logs", id);
    await deleteDoc(docRef);
  },
};

// ─── Inventory ────────────────────────────────────────────────────────────────

export const inventoryDb = {
  async list(): Promise<DbInventoryItem[]> {
    const userId = getActiveUserId();
    const q = query(
      collection(firestore, "inventory_items"),
      where("user_id", "==", userId),
      orderBy("name", "asc")
    );
    const snap = await getDocs(q);
    return mapDocs<DbInventoryItem>(snap);
  },

  async create(item: Omit<DbInventoryItem, "id" | "user_id" | "updated_at">): Promise<DbInventoryItem> {
    const userId = getActiveUserId();
    const docRef = doc(collection(firestore, "inventory_items"));
    const newItem: DbInventoryItem = {
      ...item,
      id: docRef.id,
      user_id: userId,
      updated_at: new Date().toISOString(),
    };
    await setDoc(docRef, newItem);
    return newItem;
  },

  async update(id: string, updates: Partial<DbInventoryItem>): Promise<DbInventoryItem> {
    const docRef = doc(firestore, "inventory_items", id);
    const changes = { ...updates, updated_at: new Date().toISOString() };
    await updateDoc(docRef, changes as any);
    return { id, ...changes } as DbInventoryItem;
  },

  async delete(id: string): Promise<void> {
    const docRef = doc(firestore, "inventory_items", id);
    await deleteDoc(docRef);
  },
};

// ─── Customers ────────────────────────────────────────────────────────────────

export const customersDb = {
  async list(): Promise<DbCustomer[]> {
    const userId = getActiveUserId();
    const q = query(
      collection(firestore, "customers"),
      where("user_id", "==", userId),
      orderBy("created_at", "desc")
    );
    const snap = await getDocs(q);
    return mapDocs<DbCustomer>(snap);
  },

  async create(customer: Omit<DbCustomer, "id" | "user_id" | "created_at">): Promise<DbCustomer> {
    const userId = getActiveUserId();
    const docRef = doc(collection(firestore, "customers"));
    const newCustomer: DbCustomer = {
      ...customer,
      id: docRef.id,
      user_id: userId,
      created_at: new Date().toISOString(),
    };
    await setDoc(docRef, newCustomer);
    return newCustomer;
  },

  async update(id: string, updates: Partial<DbCustomer>): Promise<DbCustomer> {
    const docRef = doc(firestore, "customers", id);
    await updateDoc(docRef, updates as any);
    return { id, ...updates } as DbCustomer;
  },

  async delete(id: string): Promise<void> {
    const docRef = doc(firestore, "customers", id);
    await deleteDoc(docRef);
  },
};

// ─── Customer Notes ───────────────────────────────────────────────────────────

export const customerNotesDb = {
  async list(customerId: string): Promise<DbCustomerNote[]> {
    const userId = getActiveUserId();
    const q = query(
      collection(firestore, "customer_notes"),
      where("user_id", "==", userId),
      where("customer_id", "==", customerId),
      orderBy("created_at", "desc")
    );
    const snap = await getDocs(q);
    return mapDocs<DbCustomerNote>(snap);
  },

  async create(customerId: string, note: string): Promise<DbCustomerNote> {
    const userId = getActiveUserId();
    const docRef = doc(collection(firestore, "customer_notes"));
    const newNote: DbCustomerNote = {
      id: docRef.id,
      customer_id: customerId,
      user_id: userId,
      note,
      created_at: new Date().toISOString(),
    };
    await setDoc(docRef, newNote);
    return newNote;
  },

  async delete(id: string): Promise<void> {
    const docRef = doc(firestore, "customer_notes", id);
    await deleteDoc(docRef);
  },
};

// ─── Sales ────────────────────────────────────────────────────────────────────

export const salesDb = {
  async list(limitCount = 100): Promise<DbSaleTransaction[]> {
    const userId = getActiveUserId();
    const q = query(
      collection(firestore, "sales_transactions"),
      where("user_id", "==", userId),
      orderBy("sale_date", "desc"),
      firestoreLimit(limitCount)
    );
    const snap = await getDocs(q);
    return mapDocs<DbSaleTransaction>(snap);
  },

  async listByCustomer(customerId: string): Promise<DbSaleTransaction[]> {
    const userId = getActiveUserId();
    const q = query(
      collection(firestore, "sales_transactions"),
      where("user_id", "==", userId),
      where("customer_id", "==", customerId),
      orderBy("sale_date", "desc"),
      firestoreLimit(20)
    );
    const snap = await getDocs(q);
    return mapDocs<DbSaleTransaction>(snap);
  },

  async create(sale: Omit<DbSaleTransaction, "id" | "user_id" | "created_at">): Promise<DbSaleTransaction> {
    const userId = getActiveUserId();
    const docRef = doc(collection(firestore, "sales_transactions"));
    const newSale: DbSaleTransaction = {
      ...sale,
      id: docRef.id,
      user_id: userId,
      created_at: new Date().toISOString(),
    };
    await setDoc(docRef, newSale);
    return newSale;
  },

  async markPaid(id: string): Promise<void> {
    const docRef = doc(firestore, "sales_transactions", id);
    await updateDoc(docRef, { payment_status: "paid" });
  },
};

// ─── Production Ledger ────────────────────────────────────────────────────────

export interface DbProductionLedgerEntry {
  id: string;
  user_id: string;
  farm_id: string | null;
  farm_name: string;
  house_id: string | null;
  house_name: string;
  flock_id: string | null;
  flock_name: string;
  event_date: string;
  event_type: "egg_production" | "mortality" | "feed_usage" | "water_usage" | "medication_usage" | "inventory_movement";
  quantity: number;
  unit: string;
  item_name?: string;
  item_category?: string;
  secondary_quantity?: number;
  notes?: string;
  created_at: string;
}

export const productionLedgerDb = {
  async listByDateRange(
    from: string,
    to: string,
    filters?: { type?: string; houseId?: string; flockId?: string }
  ): Promise<DbProductionLedgerEntry[]> {
    const userId = getActiveUserId();
    let q = query(
      collection(firestore, "production_ledger"),
      where("user_id", "==", userId),
      where("event_date", ">=", from),
      where("event_date", "<=", to),
      orderBy("event_date", "desc")
    );

    if (filters?.type && filters.type !== "all") {
      q = query(q, where("event_type", "==", filters.type));
    }
    if (filters?.houseId && filters.houseId !== "all") {
      q = query(q, where("house_id", "==", filters.houseId));
    }
    if (filters?.flockId && filters.flockId !== "all") {
      q = query(q, where("flock_id", "==", filters.flockId));
    }

    const snap = await getDocs(q);
    return mapDocs<DbProductionLedgerEntry>(snap);
  },

  async create(entry: Omit<DbProductionLedgerEntry, "id" | "user_id" | "created_at">): Promise<DbProductionLedgerEntry> {
    const userId = getActiveUserId();
    const docRef = doc(collection(firestore, "production_ledger"));
    const newEntry: DbProductionLedgerEntry = {
      ...entry,
      id: docRef.id,
      user_id: userId,
      created_at: new Date().toISOString(),
    };
    await setDoc(docRef, newEntry);
    return newEntry;
  },

  async delete(id: string): Promise<void> {
    const docRef = doc(firestore, "production_ledger", id);
    await deleteDoc(docRef);
  },
};

