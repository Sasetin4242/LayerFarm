import { User, Tenant } from "@/types";

const USER_KEY = "lf_user";
const TENANT_KEY = "lf_tenant";

export const MOCK_USERS: User[] = [
  {
    id: "usr_001",
    name: "Juan dela Cruz",
    email: "owner@layerfarm.demo",
    role: "owner",
    tenantId: "ten_001",
    isActive: true,
    createdAt: "2024-01-15",
    lastLogin: new Date().toISOString(),
  },
  {
    id: "usr_002",
    name: "Maria Santos",
    email: "admin@layerfarm.demo",
    role: "admin",
    tenantId: "ten_001",
    isActive: true,
    createdAt: "2024-02-01",
    lastLogin: new Date().toISOString(),
  },
  {
    id: "usr_003",
    name: "Pedro Reyes",
    email: "encoder@layerfarm.demo",
    role: "encoder",
    tenantId: "ten_001",
    isActive: true,
    createdAt: "2024-02-10",
  },
];

export const MOCK_TENANT: Tenant = {
  id: "ten_001",
  name: "Dela Cruz Poultry Farm",
  slug: "delacruz-farms",
  plan: "pro",
  planStatus: "active",
  createdAt: "2024-01-15",
  owner: "Juan dela Cruz",
  farmCount: 3,
  userCount: 8,
};

export function login(email: string, _password: string): User | null {
  const user = MOCK_USERS.find(u => u.email === email);
  if (user) {
    localStorage.setItem(USER_KEY, JSON.stringify(user));
    localStorage.setItem(TENANT_KEY, JSON.stringify(MOCK_TENANT));
    return user;
  }
  return null;
}

export function logout(): void {
  localStorage.removeItem(USER_KEY);
  localStorage.removeItem(TENANT_KEY);
}

export function getUser(): User | null {
  const raw = localStorage.getItem(USER_KEY);
  if (!raw) return null;
  try { return JSON.parse(raw) as User; } catch { return null; }
}

export function getTenant(): Tenant | null {
  const raw = localStorage.getItem(TENANT_KEY);
  if (!raw) return null;
  try { return JSON.parse(raw) as Tenant; } catch { return null; }
}

export function canWrite(role: string): boolean {
  return role === "owner" || role === "admin" || role === "encoder";
}

export function canAdmin(role: string): boolean {
  return role === "owner" || role === "admin";
}
