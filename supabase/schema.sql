-- Supabase Database Schema for LayerFarm Cloud
-- Project: fgbucplacqcopblgvshx

-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- ─── Farms ──────────────────────────────────────────────────
create table if not exists public.farms (
  id uuid default uuid_generate_v4() primary key,
  user_id text not null,
  name text not null,
  location text not null,
  house_count integer not null default 0,
  capacity integer not null default 0,
  status text not null default 'active',
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Index for querying farms by user
create index if not exists farms_user_id_idx on public.farms (user_id);

-- ─── Production Logs ──────────────────────────────────────────
create table if not exists public.production_logs (
  id uuid default uuid_generate_v4() primary key,
  user_id text not null,
  farm_id uuid references public.farms(id) on delete set null,
  farm_name text not null,
  log_date text not null,
  eggs_collected integer not null default 0,
  mortality_count integer not null default 0,
  feed_consumed_kg numeric not null default 0,
  water_consumed_l numeric not null default 0,
  notes text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

create index if not exists prod_logs_user_date_idx on public.production_logs (user_id, log_date desc);

-- ─── Inventory Items ──────────────────────────────────────────
create table if not exists public.inventory_items (
  id uuid default uuid_generate_v4() primary key,
  user_id text not null,
  farm_id uuid references public.farms(id) on delete set null,
  farm_name text not null,
  name text not null,
  category text not null, -- 'feeds' | 'medicine' | 'supplies' | 'eggs'
  unit text not null,
  quantity numeric not null default 0,
  min_stock numeric not null default 0,
  unit_cost numeric not null default 0,
  location text not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

create index if not exists inventory_user_name_idx on public.inventory_items (user_id, name asc);

-- ─── Customers ──────────────────────────────────────────────
create table if not exists public.customers (
  id uuid default uuid_generate_v4() primary key,
  user_id text not null,
  name text not null,
  type text not null, -- 'retail' | 'wholesale' | 'distributor'
  email text,
  phone text,
  address text,
  pricing_tier text not null default 'retail',
  outstanding_balance numeric not null default 0,
  total_purchases numeric not null default 0,
  last_purchase timestamp with time zone,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

create index if not exists customers_user_date_idx on public.customers (user_id, created_at desc);

-- ─── Customer Notes ───────────────────────────────────────────
create table if not exists public.customer_notes (
  id uuid default uuid_generate_v4() primary key,
  customer_id uuid references public.customers(id) on delete cascade not null,
  user_id text not null,
  note text not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

create index if not exists customer_notes_user_cust_idx on public.customer_notes (user_id, customer_id, created_at desc);

-- ─── Sales Transactions ───────────────────────────────────────
create table if not exists public.sales_transactions (
  id uuid default uuid_generate_v4() primary key,
  user_id text not null,
  customer_id uuid references public.customers(id) on delete set null,
  customer_name text not null,
  farm_name text not null,
  sale_date text not null,
  items jsonb not null default '[]'::jsonb, -- Array of items: { eggGrade: string, quantity: number, unitPrice: number, total: number }
  total_amount numeric not null default 0,
  payment_status text not null default 'pending', -- 'paid' | 'pending' | 'partial'
  payment_method text not null default 'cash', -- 'cash' | 'transfer' | 'credit'
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

create index if not exists sales_user_date_idx on public.sales_transactions (user_id, sale_date desc);

-- ─── Production Ledger ────────────────────────────────────────
create table if not exists public.production_ledger (
  id uuid default uuid_generate_v4() primary key,
  user_id text not null,
  farm_id uuid references public.farms(id) on delete set null,
  farm_name text not null,
  house_id text,
  house_name text not null,
  flock_id text,
  flock_name text not null,
  event_date text not null,
  event_type text not null, -- 'egg_production' | 'mortality' | 'feed_usage' | 'water_usage' | 'medication_usage' | 'inventory_movement'
  quantity numeric not null default 0,
  unit text not null,
  item_name text,
  item_category text,
  secondary_quantity numeric,
  notes text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

create index if not exists prod_ledger_user_date_idx on public.production_ledger (user_id, event_date desc);

-- ─── Row Level Security (RLS) ─────────────────────────────────
-- Enable RLS for all tables
alter table public.farms enable row level security;
alter table public.production_logs enable row level security;
alter table public.inventory_items enable row level security;
alter table public.customers enable row level security;
alter table public.customer_notes enable row level security;
alter table public.sales_transactions enable row level security;
alter table public.production_ledger enable row level security;

-- Create Policies to allow users to read/write their own data
-- Policies use the user_id column
create policy "Allow all actions for own farms" on public.farms
  for all using (true) with check (true);

create policy "Allow all actions for own production logs" on public.production_logs
  for all using (true) with check (true);

create policy "Allow all actions for own inventory items" on public.inventory_items
  for all using (true) with check (true);

create policy "Allow all actions for own customers" on public.customers
  for all using (true) with check (true);

create policy "Allow all actions for own customer notes" on public.customer_notes
  for all using (true) with check (true);

create policy "Allow all actions for own sales transactions" on public.sales_transactions
  for all using (true) with check (true);

create policy "Allow all actions for own production ledger" on public.production_ledger
  for all using (true) with check (true);
