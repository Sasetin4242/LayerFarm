// LayerFarm Cloud — Supabase Data Layer
// CRUD operations for all core modules, linked to authenticated user via Supabase

import { supabase } from "@/lib/supabaseClient";
import { getUser } from "@/lib/auth";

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

// Helper to get active user ID
function getActiveUserId(): string {
  const localUser = getUser();
  if (localUser?.id) return localUser.id;
  throw new Error("User not authenticated");
}

// ─── Farms ────────────────────────────────────────────────────────────────────

export const farmsDb = {
  async list(): Promise<DbFarm[]> {
    const userId = getActiveUserId();
    const { data, error } = await supabase
      .from("farms")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: true });
    if (error) throw error;
    return data || [];
  },

  async create(farm: Omit<DbFarm, "id" | "user_id" | "created_at">): Promise<DbFarm> {
    const userId = getActiveUserId();
    const { data, error } = await supabase
      .from("farms")
      .insert([
        {
          ...farm,
          user_id: userId,
        },
      ])
      .select()
      .single();
    if (error) throw error;
    return data;
  },

  async update(id: string, updates: Partial<DbFarm>): Promise<DbFarm> {
    const { data, error } = await supabase
      .from("farms")
      .update(updates)
      .eq("id", id)
      .select()
      .single();
    if (error) throw error;
    return data;
  },
};

// ─── Production Logs ──────────────────────────────────────────────────────────

export const productionDb = {
  async list(limitCount = 50): Promise<DbProductionLog[]> {
    const userId = getActiveUserId();
    const { data, error } = await supabase
      .from("production_logs")
      .select("*")
      .eq("user_id", userId)
      .order("log_date", { ascending: false })
      .limit(limitCount);
    if (error) throw error;
    return data || [];
  },

  async listByDateRange(from: string, to: string): Promise<DbProductionLog[]> {
    const userId = getActiveUserId();
    const { data, error } = await supabase
      .from("production_logs")
      .select("*")
      .eq("user_id", userId)
      .gte("log_date", from)
      .lte("log_date", to)
      .order("log_date", { ascending: false });
    if (error) throw error;
    return data || [];
  },

  async create(log: Omit<DbProductionLog, "id" | "user_id" | "created_at">): Promise<DbProductionLog> {
    const userId = getActiveUserId();
    const { data, error } = await supabase
      .from("production_logs")
      .insert([
        {
          ...log,
          user_id: userId,
        },
      ])
      .select()
      .single();
    if (error) throw error;
    return data;
  },

  async delete(id: string): Promise<void> {
    const { error } = await supabase.from("production_logs").delete().eq("id", id);
    if (error) throw error;
  },
};

// ─── Inventory ────────────────────────────────────────────────────────────────

export const inventoryDb = {
  async list(): Promise<DbInventoryItem[]> {
    const userId = getActiveUserId();
    const { data, error } = await supabase
      .from("inventory_items")
      .select("*")
      .eq("user_id", userId)
      .order("name", { ascending: true });
    if (error) throw error;
    return data || [];
  },

  async create(item: Omit<DbInventoryItem, "id" | "user_id" | "updated_at">): Promise<DbInventoryItem> {
    const userId = getActiveUserId();
    const { data, error } = await supabase
      .from("inventory_items")
      .insert([
        {
          ...item,
          user_id: userId,
          updated_at: new Date().toISOString(),
        },
      ])
      .select()
      .single();
    if (error) throw error;
    return data;
  },

  async update(id: string, updates: Partial<DbInventoryItem>): Promise<DbInventoryItem> {
    const { data, error } = await supabase
      .from("inventory_items")
      .update({
        ...updates,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .select()
      .single();
    if (error) throw error;
    return data;
  },

  async delete(id: string): Promise<void> {
    const { error } = await supabase.from("inventory_items").delete().eq("id", id);
    if (error) throw error;
  },
};

// ─── Customers ────────────────────────────────────────────────────────────────

export const customersDb = {
  async list(): Promise<DbCustomer[]> {
    const userId = getActiveUserId();
    const { data, error } = await supabase
      .from("customers")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false });
    if (error) throw error;
    return data || [];
  },

  async create(customer: Omit<DbCustomer, "id" | "user_id" | "created_at">): Promise<DbCustomer> {
    const userId = getActiveUserId();
    const { data, error } = await supabase
      .from("customers")
      .insert([
        {
          ...customer,
          user_id: userId,
        },
      ])
      .select()
      .single();
    if (error) throw error;
    return data;
  },

  async update(id: string, updates: Partial<DbCustomer>): Promise<DbCustomer> {
    const { data, error } = await supabase
      .from("customers")
      .update(updates)
      .eq("id", id)
      .select()
      .single();
    if (error) throw error;
    return data;
  },

  async delete(id: string): Promise<void> {
    const { error } = await supabase.from("customers").delete().eq("id", id);
    if (error) throw error;
  },
};

// ─── Customer Notes ───────────────────────────────────────────────────────────

export const customerNotesDb = {
  async list(customerId: string): Promise<DbCustomerNote[]> {
    const userId = getActiveUserId();
    const { data, error } = await supabase
      .from("customer_notes")
      .select("*")
      .eq("user_id", userId)
      .eq("customer_id", customerId)
      .order("created_at", { ascending: false });
    if (error) throw error;
    return data || [];
  },

  async create(customerId: string, note: string): Promise<DbCustomerNote> {
    const userId = getActiveUserId();
    const { data, error } = await supabase
      .from("customer_notes")
      .insert([
        {
          customer_id: customerId,
          user_id: userId,
          note,
        },
      ])
      .select()
      .single();
    if (error) throw error;
    return data;
  },

  async delete(id: string): Promise<void> {
    const { error } = await supabase.from("customer_notes").delete().eq("id", id);
    if (error) throw error;
  },
};

// ─── Sales ────────────────────────────────────────────────────────────────────

export const salesDb = {
  async list(limitCount = 100): Promise<DbSaleTransaction[]> {
    const userId = getActiveUserId();
    const { data, error } = await supabase
      .from("sales_transactions")
      .select("*")
      .eq("user_id", userId)
      .order("sale_date", { ascending: false })
      .limit(limitCount);
    if (error) throw error;
    return data || [];
  },

  async listByCustomer(customerId: string): Promise<DbSaleTransaction[]> {
    const userId = getActiveUserId();
    const { data, error } = await supabase
      .from("sales_transactions")
      .select("*")
      .eq("user_id", userId)
      .eq("customer_id", customerId)
      .order("sale_date", { ascending: false })
      .limit(20);
    if (error) throw error;
    return data || [];
  },

  async create(sale: Omit<DbSaleTransaction, "id" | "user_id" | "created_at">): Promise<DbSaleTransaction> {
    const userId = getActiveUserId();
    const { data, error } = await supabase
      .from("sales_transactions")
      .insert([
        {
          ...sale,
          user_id: userId,
        },
      ])
      .select()
      .single();
    if (error) throw error;
    return data;
  },

  async markPaid(id: string): Promise<void> {
    const { error } = await supabase
      .from("sales_transactions")
      .update({ payment_status: "paid" })
      .eq("id", id);
    if (error) throw error;
  },
};

// ─── Production Ledger ────────────────────────────────────────────────────────

export const productionLedgerDb = {
  async listByDateRange(
    from: string,
    to: string,
    filters?: { type?: string; houseId?: string; flockId?: string }
  ): Promise<DbProductionLedgerEntry[]> {
    const userId = getActiveUserId();
    let queryBuilder = supabase
      .from("production_ledger")
      .select("*")
      .eq("user_id", userId)
      .gte("event_date", from)
      .lte("event_date", to);

    if (filters?.type && filters.type !== "all") {
      queryBuilder = queryBuilder.eq("event_type", filters.type);
    }
    if (filters?.houseId && filters.houseId !== "all") {
      queryBuilder = queryBuilder.eq("house_id", filters.houseId);
    }
    if (filters?.flockId && filters.flockId !== "all") {
      queryBuilder = queryBuilder.eq("flock_id", filters.flockId);
    }

    const { data, error } = await queryBuilder.order("event_date", { ascending: false });
    if (error) throw error;
    return data || [];
  },

  async create(entry: Omit<DbProductionLedgerEntry, "id" | "user_id" | "created_at">): Promise<DbProductionLedgerEntry> {
    const userId = getActiveUserId();
    const { data, error } = await supabase
      .from("production_ledger")
      .insert([
        {
          ...entry,
          user_id: userId,
        },
      ])
      .select()
      .single();
    if (error) throw error;
    return data;
  },

  async delete(id: string): Promise<void> {
    const { error } = await supabase.from("production_ledger").delete().eq("id", id);
    if (error) throw error;
  },
};
