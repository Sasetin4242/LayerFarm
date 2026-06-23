import { User, Tenant, UserRole } from "@/types";
import { auth, firestore } from "@/lib/firebaseClient";
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
} from "firebase/auth";
import {
  doc,
  getDoc,
  setDoc,
  collection,
  getDocs,
  query,
  where,
  writeBatch,
} from "firebase/firestore";
import {
  MOCK_FARMS,
  MOCK_INVENTORY,
  MOCK_CUSTOMERS,
  MOCK_PRODUCTION_LOGS,
  MOCK_SALES,
} from "./mockData";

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

// Map of demo emails to their roles and names for auto-seeding
const DEMO_PROFILES: Record<string, { name: string; role: UserRole }> = {
  "owner@layerfarm.demo": { name: "Juan dela Cruz", role: "owner" },
  "admin@layerfarm.demo": { name: "Maria Santos", role: "admin" },
  "encoder@layerfarm.demo": { name: "Pedro Reyes", role: "encoder" },
};

/**
 * Seeds a user's Firestore workspace with rich, realistic layer farm data.
 */
async function seedUserDatabase(userId: string, tenantId: string, orgName: string, location: string) {
  try {
    const batch = writeBatch(firestore);
    const idSuffix = userId.substring(0, 6);

    // 1. Seed Farms
    const seededFarms = MOCK_FARMS.map(f => {
      const newFarmId = f.id.replace("farm_", `farm_${idSuffix}_`);
      const data = {
        id: newFarmId,
        user_id: userId,
        name: f.name === "Farm Alpha" ? `${orgName} - Alpha` : f.name === "Farm Beta" ? `${orgName} - Beta` : f.name,
        location: f.name === "Farm Alpha" ? location : f.location,
        house_count: f.houseCount,
        capacity: f.capacity,
        status: f.status,
        created_at: new Date().toISOString(),
      };
      batch.set(doc(firestore, "farms", newFarmId), data);
      return { oldId: f.id, newId: newFarmId };
    });

    const getNewFarmId = (oldId: string) => {
      return seededFarms.find(sf => sf.oldId === oldId)?.newId || `farm_${idSuffix}_001`;
    };

    // 2. Seed Customers
    const seededCustomers = MOCK_CUSTOMERS.map(c => {
      const newCustomerId = c.id.replace("cus_", `cus_${idSuffix}_`);
      const data = {
        id: newCustomerId,
        user_id: userId,
        name: c.name,
        type: c.type,
        email: c.email || "",
        phone: c.phone || "",
        address: c.address || "",
        pricing_tier: "wholesale",
        outstanding_balance: 0,
        total_purchases: c.totalPurchases,
        last_purchase: c.lastPurchase || null,
        created_at: new Date().toISOString(),
      };
      batch.set(doc(firestore, "customers", newCustomerId), data);
      return { oldId: c.id, newId: newCustomerId };
    });

    const getNewCustomerId = (oldId: string) => {
      return seededCustomers.find(sc => sc.oldId === oldId)?.newId || `cus_${idSuffix}_001`;
    };

    // 3. Seed Inventory Items
    MOCK_INVENTORY.forEach(i => {
      const newInvId = i.id.replace("inv_", `inv_${idSuffix}_`);
      const data = {
        id: newInvId,
        user_id: userId,
        farm_id: getNewFarmId(i.farmId),
        farm_name: i.farmId === "farm_001" ? `${orgName} - Alpha` : `${orgName} - Beta`,
        name: i.name,
        category: i.category,
        unit: i.unit,
        quantity: i.quantity,
        min_stock: i.minStock,
        unit_cost: i.unitCost,
        location: i.location,
        updated_at: new Date().toISOString(),
      };
      batch.set(doc(firestore, "inventory_items", newInvId), data);
    });

    // 4. Seed Production Logs (Limit to last 15 to keep it lightweight)
    MOCK_PRODUCTION_LOGS.slice(0, 15).forEach(l => {
      const newLogId = l.id.replace("log_", `log_${idSuffix}_`);
      const data = {
        id: newLogId,
        user_id: userId,
        farm_id: getNewFarmId(l.farmId),
        farm_name: l.farmId === "farm_001" ? `${orgName} - Alpha` : `${orgName} - Beta`,
        log_date: l.date,
        eggs_collected: l.eggsCollected,
        mortality_count: l.mortalityCount,
        feed_consumed_kg: l.feedConsumedKg,
        water_consumed_l: l.waterConsumedL,
        notes: l.notes || "",
        created_at: new Date().toISOString(),
      };
      batch.set(doc(firestore, "production_logs", newLogId), data);
    });

    // 5. Seed Sales Transactions (Limit to last 15)
    MOCK_SALES.slice(0, 15).forEach(s => {
      const newSaleId = s.id.replace("sale_", `sale_${idSuffix}_`);
      const data = {
        id: newSaleId,
        user_id: userId,
        customer_id: getNewCustomerId(s.customerId),
        customer_name: s.customerName,
        farm_name: s.farmId === "farm_001" ? `${orgName} - Alpha` : `${orgName} - Beta`,
        sale_date: s.date,
        items: s.items,
        total_amount: s.totalAmount,
        payment_status: s.paymentStatus,
        payment_method: s.paymentMethod,
        created_at: new Date().toISOString(),
      };
      batch.set(doc(firestore, "sales_transactions", newSaleId), data);
    });

    await batch.commit();
    console.log("Firestore seeding completed successfully for user:", userId);
  } catch (err) {
    console.error("Error seeding Firestore:", err);
  }
}

export async function login(email: string, passwordInput: string): Promise<User | null> {
  // If the email belongs to a demo account, bypass Firebase network/Auth checks entirely
  // and resolve instantly with the mock user to guarantee offline compatibility and instant access.
  if (email.endsWith(".demo")) {
    const demoData = DEMO_PROFILES[email] || { name: email.split("@")[0], role: "owner" as UserRole };
    const mockUser: User = MOCK_USERS.find(u => u.email === email) || {
      id: `usr_${email.split("@")[0]}`,
      name: demoData.name,
      email: email,
      role: demoData.role,
      tenantId: "ten_001",
      isActive: true,
      createdAt: "2024-01-15",
      lastLogin: new Date().toISOString(),
    };
    
    localStorage.setItem(USER_KEY, JSON.stringify(mockUser));
    localStorage.setItem(TENANT_KEY, JSON.stringify(MOCK_TENANT));
    return mockUser;
  }

  const password = passwordInput === "demo" ? "demo123456" : passwordInput;

  try {
    let userCredential;
    try {
      userCredential = await signInWithEmailAndPassword(auth, email, password);
    } catch (signInErr: any) {
      if (email in DEMO_PROFILES && (signInErr.code === "auth/user-not-found" || signInErr.code === "auth/invalid-credential")) {
        userCredential = await createUserWithEmailAndPassword(auth, email, password);
      } else {
        throw signInErr;
      }
    }

    const fbUser = userCredential.user;
    const userDocRef = doc(firestore, "users", fbUser.uid);
    const userDocSnap = await getDoc(userDocRef);
    
    let userProfile: User;
    let tenantInfo: Tenant;

    if (userDocSnap.exists()) {
      userProfile = userDocSnap.data() as User;
      
      const tenantDocRef = doc(firestore, "tenants", userProfile.tenantId);
      const tenantDocSnap = await getDoc(tenantDocRef);
      if (tenantDocSnap.exists()) {
        tenantInfo = tenantDocSnap.data() as Tenant;
      } else {
        tenantInfo = { ...MOCK_TENANT, id: userProfile.tenantId };
        await setDoc(tenantDocRef, tenantInfo);
      }
    } else {
      const isDemo = email in DEMO_PROFILES;
      const demoData = DEMO_PROFILES[email] || { name: email.split("@")[0], role: "owner" as UserRole };
      const tenantId = isDemo ? "ten_001" : `ten_${fbUser.uid.substring(0, 6)}`;

      userProfile = {
        id: fbUser.uid,
        name: demoData.name,
        email: fbUser.email || email,
        role: demoData.role,
        tenantId: tenantId,
        isActive: true,
        createdAt: new Date().toISOString().split("T")[0],
        lastLogin: new Date().toISOString(),
      };

      tenantInfo = {
        id: tenantId,
        name: isDemo ? "Dela Cruz Poultry Farm" : `${demoData.name}'s Farm`,
        slug: isDemo ? "delacruz-farms" : `${demoData.name.toLowerCase().replace(/\s+/g, "-")}-farms`,
        plan: "pro",
        planStatus: "active",
        createdAt: new Date().toISOString().split("T")[0],
        owner: demoData.name,
        farmCount: 3,
        userCount: 8,
      };

      await setDoc(userDocRef, userProfile);
      await setDoc(doc(firestore, "tenants", tenantId), tenantInfo);

      // Auto-seed for new demo logins
      await seedUserDatabase(fbUser.uid, tenantId, tenantInfo.name, "Batangas, PH");
    }

    // Double check if this user has any farms; if not, seed to guarantee fully functional state
    const farmCheck = query(collection(firestore, "farms"), where("user_id", "==", fbUser.uid));
    const farmSnap = await getDocs(farmCheck);
    if (farmSnap.empty) {
      await seedUserDatabase(fbUser.uid, userProfile.tenantId, tenantInfo.name, "Batangas, PH");
    }

    localStorage.setItem(USER_KEY, JSON.stringify(userProfile));
    localStorage.setItem(TENANT_KEY, JSON.stringify(tenantInfo));
    
    return userProfile;
  } catch (error) {
    console.error("Error in Firebase login:", error);
    return null;
  }
}

export async function register(
  email: string,
  passwordInput: string,
  name: string,
  orgName: string,
  location: string,
  plan: string
): Promise<User | null> {
  const password = passwordInput.length < 6 ? passwordInput + "123456".substring(passwordInput.length) : passwordInput;
  
  try {
    const userCredential = await createUserWithEmailAndPassword(auth, email, password);
    const fbUser = userCredential.user;
    
    const tenantId = `ten_${fbUser.uid.substring(0, 6)}`;
    
    const userProfile: User = {
      id: fbUser.uid,
      name: name,
      email: email,
      role: "owner",
      tenantId: tenantId,
      isActive: true,
      createdAt: new Date().toISOString().split("T")[0],
      lastLogin: new Date().toISOString(),
    };
    
    const tenantInfo: Tenant = {
      id: tenantId,
      name: orgName,
      slug: orgName.toLowerCase().replace(/\s+/g, "-"),
      plan: (plan as any) || "free",
      planStatus: "trial",
      createdAt: new Date().toISOString().split("T")[0],
      owner: name,
      farmCount: 3,
      userCount: 1,
    };
    
    await setDoc(doc(firestore, "users", fbUser.uid), userProfile);
    await setDoc(doc(firestore, "tenants", tenantId), tenantInfo);
    
    // Seed fully realistic initial database content in Firestore for this new user!
    await seedUserDatabase(fbUser.uid, tenantId, orgName, location);
    
    localStorage.setItem(USER_KEY, JSON.stringify(userProfile));
    localStorage.setItem(TENANT_KEY, JSON.stringify(tenantInfo));
    
    return userProfile;
  } catch (error) {
    console.error("Error in Firebase registration:", error);
    return null;
  }
}

export async function logout(): Promise<void> {
  try {
    await signOut(auth);
  } catch (e) {
    console.error("Sign out error", e);
  }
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
