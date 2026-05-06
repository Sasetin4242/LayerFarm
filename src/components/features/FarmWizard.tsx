// FarmWizard — Interactive multi-step wizard for setting up a new farm
// Steps: Farm Info → Houses → Flock → Users → Review

import { useState } from "react";
import {
  Building2, Home, Bird, Users, ClipboardCheck,
  ChevronRight, ChevronLeft, X, Check, Plus, Trash2, MapPin
} from "lucide-react";
import { toast } from "sonner";
import { Farm, House, Flock } from "@/types";
import { MOCK_USERS } from "@/lib/auth";

interface WizardHouse {
  name: string;
  capacity: string;
  status: House["status"];
}

interface WizardFlock {
  houseIdx: number;
  breed: string;
  ageWeeks: string;
  initialCount: string;
}

interface WizardUser {
  userId: string;
  role: string;
}

interface FarmWizardProps {
  onClose: () => void;
  onComplete: (farm: Farm, houses: Omit<House, "id" | "farmId" | "tenantId">[], flocks: Omit<Flock, "id" | "houseId" | "farmId" | "tenantId">[]) => void;
}

const STEPS = [
  { id: 1, label: "Farm Info", icon: Building2 },
  { id: 2, label: "Houses", icon: Home },
  { id: 3, label: "Flock", icon: Bird },
  { id: 4, label: "Users", icon: Users },
  { id: 5, label: "Review", icon: ClipboardCheck },
];

const BREEDS = ["ISA Brown", "Lohmann Brown", "Hyline Brown", "Babcock B-380", "Dekalb White", "Other"];
const ROLES = ["admin", "encoder", "viewer"];

export default function FarmWizard({ onClose, onComplete }: FarmWizardProps) {
  const [step, setStep] = useState(1);
  const [submitting, setSubmitting] = useState(false);

  // Step 1: Farm info
  const [farmInfo, setFarmInfo] = useState({
    name: "",
    location: "",
    capacity: "",
    status: "active" as Farm["status"],
  });

  // Step 2: Houses
  const [houses, setHouses] = useState<WizardHouse[]>([
    { name: "House 1", capacity: "10000", status: "active" },
  ]);

  // Step 3: Flocks
  const [flocks, setFlocks] = useState<WizardFlock[]>([]);

  // Step 4: Users
  const [assignedUsers, setAssignedUsers] = useState<WizardUser[]>([]);

  // Validation per step
  function isStep1Valid() {
    return farmInfo.name.trim() !== "" && farmInfo.location.trim() !== "" && Number(farmInfo.capacity) > 0;
  }

  function isStep2Valid() {
    return houses.length > 0 && houses.every(h => h.name.trim() !== "" && Number(h.capacity) > 0);
  }

  function isStep3Valid() {
    return true; // flocks are optional
  }

  function isStep4Valid() {
    return true; // user assignment is optional
  }

  function canProceed() {
    if (step === 1) return isStep1Valid();
    if (step === 2) return isStep2Valid();
    if (step === 3) return isStep3Valid();
    if (step === 4) return isStep4Valid();
    return true;
  }

  function addHouse() {
    setHouses(h => [...h, { name: `House ${h.length + 1}`, capacity: "10000", status: "active" }]);
  }

  function removeHouse(idx: number) {
    setHouses(h => h.filter((_, i) => i !== idx));
    setFlocks(f => f.filter(fl => fl.houseIdx !== idx).map(fl => ({
      ...fl, houseIdx: fl.houseIdx > idx ? fl.houseIdx - 1 : fl.houseIdx,
    })));
  }

  function updateHouse(idx: number, key: keyof WizardHouse, value: string) {
    setHouses(h => h.map((house, i) => i === idx ? { ...house, [key]: value } : house));
  }

  function addFlock() {
    if (houses.length === 0) return;
    setFlocks(f => [...f, { houseIdx: 0, breed: "ISA Brown", ageWeeks: "20", initialCount: "" }]);
  }

  function removeFlock(idx: number) {
    setFlocks(f => f.filter((_, i) => i !== idx));
  }

  function updateFlock(idx: number, key: keyof WizardFlock, value: string | number) {
    setFlocks(f => f.map((fl, i) => i === idx ? { ...fl, [key]: value } : fl));
  }

  function toggleUser(userId: string) {
    setAssignedUsers(u => {
      const exists = u.find(x => x.userId === userId);
      if (exists) return u.filter(x => x.userId !== userId);
      return [...u, { userId, role: "encoder" }];
    });
  }

  function updateUserRole(userId: string, role: string) {
    setAssignedUsers(u => u.map(x => x.userId === userId ? { ...x, role } : x));
  }

  async function handleFinish() {
    setSubmitting(true);
    await new Promise(r => setTimeout(r, 800));

    const farm: Farm = {
      id: `farm_${Date.now()}`,
      tenantId: "ten_001",
      name: farmInfo.name,
      location: farmInfo.location,
      capacity: Number(farmInfo.capacity),
      status: farmInfo.status,
      houseCount: houses.length,
      flockCount: flocks.length,
      createdAt: new Date().toISOString().split("T")[0],
    };

    const houseData = houses.map(h => ({
      name: h.name,
      capacity: Number(h.capacity),
      currentBirds: 0,
      status: h.status,
      tenantId: "ten_001",
    }));

    const flockData = flocks.map(fl => ({
      breed: fl.breed,
      ageWeeks: Number(fl.ageWeeks),
      initialCount: Number(fl.initialCount),
      currentCount: Number(fl.initialCount),
      mortality: 0,
      status: Number(fl.ageWeeks) >= 18 ? "laying" : "growing" as Flock["status"],
      entryDate: new Date().toISOString().split("T")[0],
    }));

    onComplete(farm, houseData, flockData);
    setSubmitting(false);
    toast.success(`🎉 ${farmInfo.name} has been set up successfully!`);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <div className="w-full max-w-2xl bg-card border border-border rounded-3xl shadow-2xl animate-fade-in-up flex flex-col max-h-[90vh]">

        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-border flex-shrink-0">
          <div>
            <h2 className="font-display font-bold text-xl text-foreground">New Farm Setup Wizard</h2>
            <p className="text-muted-foreground text-sm mt-0.5">Complete all steps to create your farm</p>
          </div>
          <button onClick={onClose} className="p-2 rounded-xl hover:bg-muted transition-colors">
            <X className="w-5 h-5 text-muted-foreground" />
          </button>
        </div>

        {/* Step indicator */}
        <div className="px-6 py-4 border-b border-border flex-shrink-0">
          <div className="flex items-center gap-0">
            {STEPS.map((s, i) => (
              <div key={s.id} className="flex items-center flex-1 last:flex-none">
                <div className="flex flex-col items-center gap-1">
                  <div className={`w-9 h-9 rounded-xl flex items-center justify-center transition-all duration-200 ${
                    step > s.id
                      ? "bg-brand-green text-white"
                      : step === s.id
                        ? "bg-brand-green text-white shadow-glow-green"
                        : "bg-muted text-muted-foreground"
                  }`}>
                    {step > s.id ? <Check className="w-4 h-4" /> : <s.icon className="w-4 h-4" />}
                  </div>
                  <span className={`text-[10px] font-medium hidden sm:block ${step >= s.id ? "text-brand-green" : "text-muted-foreground"}`}>
                    {s.label}
                  </span>
                </div>
                {i < STEPS.length - 1 && (
                  <div className={`flex-1 h-0.5 mx-2 transition-colors duration-300 ${step > s.id ? "bg-brand-green" : "bg-border"}`} />
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Step content */}
        <div className="flex-1 overflow-y-auto p-6">
          {/* STEP 1: Farm Info */}
          {step === 1 && (
            <div className="space-y-5 animate-fade-in">
              <div className="flex items-center gap-3 mb-2">
                <div className="w-10 h-10 rounded-xl bg-brand-green flex items-center justify-center">
                  <Building2 className="w-5 h-5 text-white" />
                </div>
                <div>
                  <h3 className="font-display font-bold text-foreground">Farm Information</h3>
                  <p className="text-muted-foreground text-xs">Set up your farm's basic details and location</p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-muted-foreground mb-1.5 uppercase tracking-wide">Farm Name *</label>
                  <input
                    value={farmInfo.name}
                    onChange={e => setFarmInfo(f => ({ ...f, name: e.target.value }))}
                    placeholder="e.g. Farm Delta"
                    className="w-full px-4 py-3 text-sm border border-border rounded-xl bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-brand-green"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-muted-foreground mb-1.5 uppercase tracking-wide">Location *</label>
                  <div className="relative">
                    <MapPin className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                    <input
                      value={farmInfo.location}
                      onChange={e => setFarmInfo(f => ({ ...f, location: e.target.value }))}
                      placeholder="e.g. Quezon City, PH"
                      className="w-full pl-10 pr-4 py-3 text-sm border border-border rounded-xl bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-brand-green"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-muted-foreground mb-1.5 uppercase tracking-wide">Total Capacity (birds) *</label>
                  <input
                    type="number"
                    value={farmInfo.capacity}
                    onChange={e => setFarmInfo(f => ({ ...f, capacity: e.target.value }))}
                    placeholder="e.g. 50000"
                    className="w-full px-4 py-3 text-sm border border-border rounded-xl bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-brand-green"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-muted-foreground mb-1.5 uppercase tracking-wide">Initial Status</label>
                  <select
                    value={farmInfo.status}
                    onChange={e => setFarmInfo(f => ({ ...f, status: e.target.value as Farm["status"] }))}
                    className="w-full px-4 py-3 text-sm border border-border rounded-xl bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-brand-green"
                  >
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                    <option value="maintenance">Under Maintenance</option>
                  </select>
                </div>
              </div>

              {!isStep1Valid() && farmInfo.name && (
                <p className="text-xs text-amber-600 flex items-center gap-1.5">
                  <span>⚠️</span> Please fill in all required fields to continue
                </p>
              )}
            </div>
          )}

          {/* STEP 2: Houses */}
          {step === 2 && (
            <div className="space-y-5 animate-fade-in">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-brand-green flex items-center justify-center">
                    <Home className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <h3 className="font-display font-bold text-foreground">Configure Houses</h3>
                    <p className="text-muted-foreground text-xs">Add all poultry houses in this farm</p>
                  </div>
                </div>
                <button
                  onClick={addHouse}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-green border border-brand-green px-3 py-1.5 rounded-xl hover:bg-brand-green hover:text-white transition-all"
                >
                  <Plus className="w-3.5 h-3.5" /> Add House
                </button>
              </div>

              <div className="space-y-3">
                {houses.map((house, idx) => (
                  <div key={idx} className="bg-muted/40 border border-border rounded-2xl p-4">
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-xs font-bold text-brand-green uppercase tracking-wide">House {idx + 1}</span>
                      {houses.length > 1 && (
                        <button onClick={() => removeHouse(idx)} className="p-1 text-muted-foreground hover:text-red-500 transition-colors">
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                    <div className="grid grid-cols-3 gap-3">
                      <div className="col-span-2">
                        <label className="block text-xs text-muted-foreground mb-1">House Name *</label>
                        <input
                          value={house.name}
                          onChange={e => updateHouse(idx, "name", e.target.value)}
                          placeholder="e.g. House A1"
                          className="w-full px-3 py-2 text-sm border border-border rounded-xl bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-brand-green"
                        />
                      </div>
                      <div>
                        <label className="block text-xs text-muted-foreground mb-1">Capacity *</label>
                        <input
                          type="number"
                          value={house.capacity}
                          onChange={e => updateHouse(idx, "capacity", e.target.value)}
                          placeholder="10000"
                          className="w-full px-3 py-2 text-sm border border-border rounded-xl bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-brand-green"
                        />
                      </div>
                      <div>
                        <label className="block text-xs text-muted-foreground mb-1">Status</label>
                        <select
                          value={house.status}
                          onChange={e => updateHouse(idx, "status", e.target.value)}
                          className="w-full px-3 py-2 text-sm border border-border rounded-xl bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-brand-green"
                        >
                          <option value="active">Active</option>
                          <option value="empty">Empty</option>
                          <option value="cleaning">Cleaning</option>
                        </select>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="bg-brand-green/5 border border-brand-green/20 rounded-xl p-3 text-xs text-muted-foreground">
                <span className="font-semibold text-brand-green">Tip:</span> Each house is an independent poultry structure. Add all houses you plan to manage in this farm.
              </div>
            </div>
          )}

          {/* STEP 3: Flocks */}
          {step === 3 && (
            <div className="space-y-5 animate-fade-in">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-brand-green flex items-center justify-center">
                    <Bird className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <h3 className="font-display font-bold text-foreground">Initial Flock Data</h3>
                    <p className="text-muted-foreground text-xs">Add existing flocks to houses (optional)</p>
                  </div>
                </div>
                <button
                  onClick={addFlock}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-green border border-brand-green px-3 py-1.5 rounded-xl hover:bg-brand-green hover:text-white transition-all"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Flock
                </button>
              </div>

              {flocks.length === 0 ? (
                <div className="border-2 border-dashed border-border rounded-2xl p-10 text-center">
                  <Bird className="w-10 h-10 text-muted-foreground/30 mx-auto mb-3" />
                  <p className="text-muted-foreground text-sm font-medium">No flocks added yet</p>
                  <p className="text-muted-foreground/60 text-xs mt-1">You can add flocks now or later from the Production module</p>
                  <button
                    onClick={addFlock}
                    className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-brand-green border border-brand-green px-4 py-2 rounded-xl hover:bg-brand-green hover:text-white transition-all"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add First Flock
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  {flocks.map((flock, idx) => (
                    <div key={idx} className="bg-muted/40 border border-border rounded-2xl p-4">
                      <div className="flex items-center justify-between mb-3">
                        <span className="text-xs font-bold text-brand-green uppercase tracking-wide">Flock {idx + 1}</span>
                        <button onClick={() => removeFlock(idx)} className="p-1 text-muted-foreground hover:text-red-500 transition-colors">
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs text-muted-foreground mb-1">Assign to House</label>
                          <select
                            value={flock.houseIdx}
                            onChange={e => updateFlock(idx, "houseIdx", Number(e.target.value))}
                            className="w-full px-3 py-2 text-sm border border-border rounded-xl bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-brand-green"
                          >
                            {houses.map((h, i) => <option key={i} value={i}>{h.name}</option>)}
                          </select>
                        </div>
                        <div>
                          <label className="block text-xs text-muted-foreground mb-1">Breed</label>
                          <select
                            value={flock.breed}
                            onChange={e => updateFlock(idx, "breed", e.target.value)}
                            className="w-full px-3 py-2 text-sm border border-border rounded-xl bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-brand-green"
                          >
                            {BREEDS.map(b => <option key={b} value={b}>{b}</option>)}
                          </select>
                        </div>
                        <div>
                          <label className="block text-xs text-muted-foreground mb-1">Age (weeks)</label>
                          <input
                            type="number"
                            value={flock.ageWeeks}
                            onChange={e => updateFlock(idx, "ageWeeks", e.target.value)}
                            placeholder="20"
                            className="w-full px-3 py-2 text-sm border border-border rounded-xl bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-brand-green"
                          />
                        </div>
                        <div>
                          <label className="block text-xs text-muted-foreground mb-1">Bird Count *</label>
                          <input
                            type="number"
                            value={flock.initialCount}
                            onChange={e => updateFlock(idx, "initialCount", e.target.value)}
                            placeholder="e.g. 10000"
                            className="w-full px-3 py-2 text-sm border border-border rounded-xl bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-brand-green"
                          />
                        </div>
                      </div>
                      {flock.ageWeeks && (
                        <div className="mt-2 text-xs text-muted-foreground">
                          Status:{" "}
                          <span className={`font-semibold ${Number(flock.ageWeeks) >= 18 ? "text-brand-green" : "text-amber-600"}`}>
                            {Number(flock.ageWeeks) >= 18 ? "Laying" : "Growing (pre-lay)"}
                          </span>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* STEP 4: Users */}
          {step === 4 && (
            <div className="space-y-5 animate-fade-in">
              <div className="flex items-center gap-3 mb-2">
                <div className="w-10 h-10 rounded-xl bg-brand-green flex items-center justify-center">
                  <Users className="w-5 h-5 text-white" />
                </div>
                <div>
                  <h3 className="font-display font-bold text-foreground">Assign Team Members</h3>
                  <p className="text-muted-foreground text-xs">Grant access to users for this farm (optional)</p>
                </div>
              </div>

              <div className="space-y-2">
                {MOCK_USERS.map(u => {
                  const assigned = assignedUsers.find(a => a.userId === u.id);
                  return (
                    <div key={u.id} className={`border rounded-2xl p-4 transition-all cursor-pointer ${
                      assigned ? "border-brand-green bg-brand-green/5" : "border-border hover:border-muted-foreground"
                    }`} onClick={() => toggleUser(u.id)}>
                      <div className="flex items-center gap-3">
                        <div className={`w-5 h-5 rounded-md border-2 flex items-center justify-center flex-shrink-0 transition-all ${
                          assigned ? "bg-brand-green border-brand-green" : "border-border"
                        }`}>
                          {assigned && <Check className="w-3 h-3 text-white" />}
                        </div>
                        <div className="w-9 h-9 rounded-xl bg-brand-green flex items-center justify-center flex-shrink-0">
                          <span className="text-white text-xs font-bold">{u.name.split(" ").map(n => n[0]).join("").slice(0, 2)}</span>
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="font-semibold text-sm text-foreground">{u.name}</div>
                          <div className="text-muted-foreground text-xs">{u.email}</div>
                        </div>
                        <span className={`text-xs px-2 py-0.5 rounded-full font-medium capitalize ${
                          u.role === "owner" ? "bg-purple-100 text-purple-700" :
                          u.role === "admin" ? "badge-green" : "badge-blue"
                        }`}>{u.role}</span>
                      </div>
                      {assigned && (
                        <div className="mt-3 flex items-center gap-2 pl-8" onClick={e => e.stopPropagation()}>
                          <span className="text-xs text-muted-foreground">Farm role:</span>
                          <div className="flex gap-1">
                            {ROLES.map(role => (
                              <button
                                key={role}
                                onClick={() => updateUserRole(u.id, role)}
                                className={`text-xs px-2.5 py-1 rounded-lg font-medium capitalize transition-colors ${
                                  assigned.role === role ? "bg-brand-green text-white" : "bg-muted text-muted-foreground hover:text-foreground"
                                }`}
                              >
                                {role}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {assignedUsers.length === 0 && (
                <p className="text-xs text-muted-foreground text-center py-2">
                  No users assigned. You can manage access from Settings → Users & Roles.
                </p>
              )}
            </div>
          )}

          {/* STEP 5: Review */}
          {step === 5 && (
            <div className="space-y-5 animate-fade-in">
              <div className="flex items-center gap-3 mb-2">
                <div className="w-10 h-10 rounded-xl bg-brand-green flex items-center justify-center">
                  <ClipboardCheck className="w-5 h-5 text-white" />
                </div>
                <div>
                  <h3 className="font-display font-bold text-foreground">Review & Confirm</h3>
                  <p className="text-muted-foreground text-xs">Review your farm setup before creating</p>
                </div>
              </div>

              <div className="space-y-3">
                {/* Farm summary */}
                <div className="bg-brand-green/5 border border-brand-green/20 rounded-2xl p-4">
                  <div className="text-xs font-bold text-brand-green uppercase tracking-wide mb-3">Farm Details</div>
                  <div className="grid grid-cols-2 gap-y-2 text-sm">
                    <span className="text-muted-foreground">Name</span><span className="font-semibold text-foreground">{farmInfo.name}</span>
                    <span className="text-muted-foreground">Location</span><span className="font-semibold text-foreground">{farmInfo.location}</span>
                    <span className="text-muted-foreground">Capacity</span><span className="font-semibold text-foreground">{Number(farmInfo.capacity).toLocaleString()} birds</span>
                    <span className="text-muted-foreground">Status</span>
                    <span className={`font-semibold capitalize text-xs w-fit px-2 py-0.5 rounded-full ${farmInfo.status === "active" ? "badge-green" : "badge-yellow"}`}>{farmInfo.status}</span>
                  </div>
                </div>

                {/* Houses summary */}
                <div className="bg-muted/40 border border-border rounded-2xl p-4">
                  <div className="text-xs font-bold text-muted-foreground uppercase tracking-wide mb-3">{houses.length} Houses</div>
                  <div className="space-y-1.5">
                    {houses.map((h, i) => (
                      <div key={i} className="flex items-center justify-between text-sm">
                        <span className="text-foreground font-medium">{h.name}</span>
                        <span className="text-muted-foreground">{Number(h.capacity).toLocaleString()} capacity · <span className="capitalize">{h.status}</span></span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Flocks summary */}
                <div className="bg-muted/40 border border-border rounded-2xl p-4">
                  <div className="text-xs font-bold text-muted-foreground uppercase tracking-wide mb-3">
                    {flocks.length > 0 ? `${flocks.length} Flocks` : "No Flocks Added"}
                  </div>
                  {flocks.length > 0 ? (
                    <div className="space-y-1.5">
                      {flocks.map((f, i) => (
                        <div key={i} className="flex items-center justify-between text-sm">
                          <span className="text-foreground font-medium">{f.breed}</span>
                          <span className="text-muted-foreground">{Number(f.initialCount).toLocaleString()} birds · {f.ageWeeks} wks · {houses[f.houseIdx]?.name}</span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-muted-foreground text-xs">Flocks can be added later from Production module</p>
                  )}
                </div>

                {/* Users summary */}
                <div className="bg-muted/40 border border-border rounded-2xl p-4">
                  <div className="text-xs font-bold text-muted-foreground uppercase tracking-wide mb-3">
                    {assignedUsers.length > 0 ? `${assignedUsers.length} Users Assigned` : "No Additional Users"}
                  </div>
                  {assignedUsers.length > 0 ? (
                    <div className="flex flex-wrap gap-2">
                      {assignedUsers.map(a => {
                        const u = MOCK_USERS.find(u => u.id === a.userId);
                        return u ? (
                          <span key={a.userId} className="text-xs bg-brand-green/10 text-brand-green px-2.5 py-1 rounded-full font-medium">
                            {u.name.split(" ")[0]} ({a.role})
                          </span>
                        ) : null;
                      })}
                    </div>
                  ) : (
                    <p className="text-muted-foreground text-xs">Manage team access from Settings</p>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer navigation */}
        <div className="flex items-center justify-between p-6 border-t border-border flex-shrink-0">
          <button
            onClick={() => step > 1 ? setStep(s => s - 1) : onClose()}
            className="inline-flex items-center gap-2 px-4 py-2.5 border border-border rounded-xl text-sm font-medium text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
            {step === 1 ? "Cancel" : "Back"}
          </button>

          <div className="text-xs text-muted-foreground">
            Step {step} of {STEPS.length}
          </div>

          {step < STEPS.length ? (
            <button
              onClick={() => setStep(s => s + 1)}
              disabled={!canProceed()}
              className="inline-flex items-center gap-2 bg-brand-green text-white font-bold px-5 py-2.5 rounded-xl hover:bg-brand-green-light transition-colors text-sm disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Next <ChevronRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              onClick={handleFinish}
              disabled={submitting}
              className="inline-flex items-center gap-2 bg-brand-green text-white font-bold px-6 py-2.5 rounded-xl hover:bg-brand-green-light transition-colors text-sm disabled:opacity-70"
            >
              {submitting ? (
                <><span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />Creating Farm...</>
              ) : (
                <><Check className="w-4 h-4" />Create Farm</>
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
