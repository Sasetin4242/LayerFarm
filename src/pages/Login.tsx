import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { Egg, Eye, EyeOff, AlertCircle } from "lucide-react";
import { login } from "@/lib/auth";
import { toast } from "sonner";

const DEMO_ACCOUNTS = [
  { label: "Owner", email: "owner@layerfarm.demo", password: "demo" },
  { label: "Admin", email: "admin@layerfarm.demo", password: "demo" },
  { label: "Encoder", email: "encoder@layerfarm.demo", password: "demo" },
];

export default function Login() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    await new Promise(r => setTimeout(r, 600));
    const user = await login(email, password);
    setLoading(false);
    if (user) {
      toast.success(`Welcome back, ${user.name.split(" ")[0]}!`);
      navigate("/dashboard");
    } else {
      setError("Invalid credentials or error logging in. Please check your network or try again.");
    }
  }

  function fillDemo(acc: typeof DEMO_ACCOUNTS[0]) {
    setEmail(acc.email);
    setPassword(acc.password);
    setError("");
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950 flex">
      {/* Left panel */}
      <div className="hidden lg:flex lg:w-1/2 bg-green-gradient relative overflow-hidden flex-col justify-between p-12">
        <div className="absolute inset-0 opacity-10">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="absolute rounded-full border border-white/30"
              style={{ width: `${(i + 1) * 150}px`, height: `${(i + 1) * 150}px`, top: "50%", left: "50%", transform: "translate(-50%, -50%)" }} />
          ))}
        </div>
        <div className="relative z-10">
          <div className="flex items-center gap-3 mb-12">
            <div className="w-10 h-10 rounded-xl bg-brand-gold flex items-center justify-center">
              <Egg className="w-6 h-6 text-brand-green" />
            </div>
            <div>
              <span className="font-display font-bold text-white text-xl">LayerFarm</span>
              <span className="font-display font-bold text-brand-gold text-xl"> Cloud</span>
            </div>
          </div>
          <h2 className="font-display text-4xl font-extrabold text-white leading-tight mb-4">
            Welcome Back to<br />Your Farm HQ
          </h2>
          <p className="text-white/70 text-lg leading-relaxed">
            Access real-time production data, manage inventory, and drive sales — all from one powerful dashboard.
          </p>
        </div>
        <div className="relative z-10 grid grid-cols-2 gap-4">
          {[
            { label: "Eggs Today", value: "28,450" },
            { label: "Active Farms", value: "3" },
            { label: "Monthly Revenue", value: "₱1.2M" },
            { label: "Uptime", value: "99.9%" },
          ].map(s => (
            <div key={s.label} className="bg-white/10 rounded-xl p-4 border border-white/10">
              <div className="text-brand-gold font-display font-bold text-xl">{s.value}</div>
              <div className="text-white/60 text-xs mt-1">{s.label}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Right panel */}
      <div className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md">
          <div className="lg:hidden flex items-center gap-3 justify-center mb-8">
            <div className="w-9 h-9 rounded-xl bg-brand-green flex items-center justify-center">
              <Egg className="w-5 h-5 text-brand-gold" />
            </div>
            <span className="font-display font-bold text-xl text-gray-900 dark:text-white">LayerFarm Cloud</span>
          </div>

          <div className="bg-white dark:bg-gray-900 rounded-3xl shadow-lg border border-gray-100 dark:border-gray-800 p-8">
            <h1 className="font-display font-bold text-2xl text-gray-900 dark:text-white mb-1">Sign in</h1>
            <p className="text-gray-400 text-sm mb-8">Enter your credentials to access your dashboard.</p>

            {/* Demo accounts */}
            <div className="mb-6 p-4 bg-brand-green/5 rounded-2xl border border-brand-green/20">
              <p className="text-xs font-semibold text-brand-green mb-3">Demo Accounts (click to fill)</p>
              <div className="flex gap-2 flex-wrap">
                {DEMO_ACCOUNTS.map(a => (
                  <button key={a.label} onClick={() => fillDemo(a)}
                    className="text-xs bg-brand-green text-white px-3 py-1.5 rounded-lg hover:bg-brand-green-light transition-colors font-medium">
                    {a.label}
                  </button>
                ))}
              </div>
            </div>

            {error && (
              <div className="mb-4 flex items-center gap-2 text-red-600 bg-red-50 dark:bg-red-950/20 border border-red-100 dark:border-red-900/30 rounded-xl px-4 py-3 text-sm">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">Email Address</label>
                <input
                  type="email" value={email} onChange={e => setEmail(e.target.value)} required
                  placeholder="owner@layerfarm.demo"
                  className="w-full px-4 py-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-brand-green focus:border-transparent transition-all"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">Password</label>
                <div className="relative">
                  <input
                    type={showPw ? "text" : "password"} value={password} onChange={e => setPassword(e.target.value)} required
                    placeholder="••••••••"
                    className="w-full px-4 py-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-brand-green focus:border-transparent transition-all pr-12"
                  />
                  <button type="button" onClick={() => setShowPw(s => !s)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors">
                    {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
              <button
                type="submit" disabled={loading}
                className="w-full bg-brand-green text-white font-bold py-3.5 rounded-xl hover:bg-brand-green-light transition-all duration-200 disabled:opacity-60 disabled:cursor-not-allowed text-sm"
              >
                {loading ? "Signing in..." : "Sign In"}
              </button>
            </form>

            <p className="text-center text-sm text-gray-500 dark:text-gray-400 mt-6">
              New to LayerFarm?{" "}
              <Link to="/register" className="text-brand-green font-semibold hover:underline">Create an account</Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
