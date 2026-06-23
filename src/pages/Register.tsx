import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { Egg, Check, Building2, User, Mail, Lock, MapPin } from "lucide-react";
import { login, register } from "@/lib/auth";
import { toast } from "sonner";

const STEPS = ["Account", "Organization", "Plan"];

const PLANS = [
  { id: "free", name: "Free Trial", price: "₱0", desc: "14 days, 1 farm, 3 users" },
  { id: "basic", name: "Basic", price: "₱990/mo", desc: "3 farms, 10 users" },
  { id: "pro", name: "Pro", price: "₱2,490/mo", desc: "10 farms, unlimited users" },
  { id: "enterprise", name: "Enterprise", price: "Custom", desc: "Unlimited everything" },
];

export default function Register() {
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    name: "", email: "", password: "",
    orgName: "", location: "", farmCount: "1",
    plan: "free",
  });

  function update(key: string, val: string) {
    setForm(f => ({ ...f, [key]: val }));
  }

  async function handleFinish() {
    setLoading(true);
    const user = await register(
      form.email,
      form.password,
      form.name,
      form.orgName,
      form.location,
      form.plan
    );
    setLoading(false);
    if (user) {
      toast.success("Welcome to LayerFarm Cloud! Your account is ready.");
      navigate("/dashboard");
    } else {
      toast.error("Failed to create account. Please try a different email or password.");
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950 flex items-center justify-center p-4">
      <div className="w-full max-w-lg">
        <div className="flex items-center gap-3 justify-center mb-8">
          <div className="w-9 h-9 rounded-xl bg-brand-green flex items-center justify-center">
            <Egg className="w-5 h-5 text-brand-gold" />
          </div>
          <span className="font-display font-bold text-xl text-gray-900 dark:text-white">LayerFarm Cloud</span>
        </div>

        <div className="bg-white dark:bg-gray-900 rounded-3xl shadow-lg border border-gray-100 dark:border-gray-800 p-8">
          {/* Steps */}
          <div className="flex items-center justify-center gap-3 mb-8">
            {STEPS.map((s, i) => (
              <div key={s} className="flex items-center gap-2">
                <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold transition-colors ${i < step ? "bg-brand-green text-white" : i === step ? "bg-brand-gold text-gray-900" : "bg-gray-100 dark:bg-gray-800 text-gray-400"}`}>
                  {i < step ? <Check className="w-3.5 h-3.5" /> : i + 1}
                </div>
                <span className={`text-xs font-medium ${i === step ? "text-gray-900 dark:text-white" : "text-gray-400"}`}>{s}</span>
                {i < STEPS.length - 1 && <div className="w-8 h-px bg-gray-200 dark:bg-gray-700 ml-1" />}
              </div>
            ))}
          </div>

          {/* Step 0: Account */}
          {step === 0 && (
            <div className="space-y-4">
              <div>
                <h2 className="font-display font-bold text-xl text-gray-900 dark:text-white mb-1">Create your account</h2>
                <p className="text-gray-400 text-sm mb-6">Start your 14-day free trial. No credit card required.</p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5"><User className="inline w-3.5 h-3.5 mr-1" />Full Name</label>
                <input value={form.name} onChange={e => update("name", e.target.value)} placeholder="Juan dela Cruz" className="w-full px-4 py-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-brand-green" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5"><Mail className="inline w-3.5 h-3.5 mr-1" />Email Address</label>
                <input type="email" value={form.email} onChange={e => update("email", e.target.value)} placeholder="juan@yourfarm.ph" className="w-full px-4 py-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-brand-green" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5"><Lock className="inline w-3.5 h-3.5 mr-1" />Password</label>
                <input type="password" value={form.password} onChange={e => update("password", e.target.value)} placeholder="Min 8 characters" className="w-full px-4 py-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-brand-green" />
              </div>
              <button onClick={() => setStep(1)} disabled={!form.name || !form.email || !form.password} className="w-full bg-brand-green text-white font-bold py-3.5 rounded-xl hover:bg-brand-green-light transition-all disabled:opacity-50 text-sm mt-2">
                Continue
              </button>
            </div>
          )}

          {/* Step 1: Organization */}
          {step === 1 && (
            <div className="space-y-4">
              <div>
                <h2 className="font-display font-bold text-xl text-gray-900 dark:text-white mb-1">Set up your organization</h2>
                <p className="text-gray-400 text-sm mb-6">Tell us about your farm business.</p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5"><Building2 className="inline w-3.5 h-3.5 mr-1" />Organization / Farm Name</label>
                <input value={form.orgName} onChange={e => update("orgName", e.target.value)} placeholder="Dela Cruz Poultry Farm" className="w-full px-4 py-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-brand-green" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5"><MapPin className="inline w-3.5 h-3.5 mr-1" />Primary Location</label>
                <input value={form.location} onChange={e => update("location", e.target.value)} placeholder="Batangas, Philippines" className="w-full px-4 py-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-brand-green" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">Number of Farms</label>
                <select value={form.farmCount} onChange={e => update("farmCount", e.target.value)} className="w-full px-4 py-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-brand-green">
                  {["1", "2-5", "6-10", "10+"].map(v => <option key={v} value={v}>{v}</option>)}
                </select>
              </div>
              <div className="flex gap-3 pt-2">
                <button onClick={() => setStep(0)} className="flex-1 border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 font-semibold py-3.5 rounded-xl hover:bg-gray-50 dark:hover:bg-gray-800 transition-all text-sm">Back</button>
                <button onClick={() => setStep(2)} disabled={!form.orgName || !form.location} className="flex-1 bg-brand-green text-white font-bold py-3.5 rounded-xl hover:bg-brand-green-light transition-all disabled:opacity-50 text-sm">Continue</button>
              </div>
            </div>
          )}

          {/* Step 2: Plan */}
          {step === 2 && (
            <div>
              <h2 className="font-display font-bold text-xl text-gray-900 dark:text-white mb-1">Choose your plan</h2>
              <p className="text-gray-400 text-sm mb-6">Start free, upgrade anytime.</p>
              <div className="grid grid-cols-2 gap-3 mb-6">
                {PLANS.map(p => (
                  <button key={p.id} onClick={() => update("plan", p.id)}
                    className={`p-4 rounded-xl border-2 text-left transition-all ${form.plan === p.id ? "border-brand-green bg-brand-green/5" : "border-gray-200 dark:border-gray-700 hover:border-brand-green/30"}`}>
                    <div className="font-semibold text-sm text-gray-900 dark:text-white">{p.name}</div>
                    <div className="text-brand-green font-bold text-xs mt-0.5">{p.price}</div>
                    <div className="text-gray-400 text-xs mt-1">{p.desc}</div>
                  </button>
                ))}
              </div>
              <div className="flex gap-3">
                <button onClick={() => setStep(1)} className="flex-1 border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 font-semibold py-3.5 rounded-xl hover:bg-gray-50 dark:hover:bg-gray-800 transition-all text-sm">Back</button>
                <button onClick={handleFinish} disabled={loading} className="flex-1 bg-brand-gold text-gray-900 font-bold py-3.5 rounded-xl hover:bg-brand-gold-light transition-all disabled:opacity-60 text-sm">
                  {loading ? "Setting up..." : "Launch My Farm"}
                </button>
              </div>
            </div>
          )}
        </div>

        <p className="text-center text-sm text-gray-500 dark:text-gray-400 mt-6">
          Already have an account?{" "}
          <Link to="/login" className="text-brand-green font-semibold hover:underline">Sign in</Link>
        </p>
      </div>
    </div>
  );
}
