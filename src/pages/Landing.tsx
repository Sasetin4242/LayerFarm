import { useNavigate } from "react-router-dom";
import {
  Egg, BarChart3, Package, Users, ShieldCheck, Zap,
  Globe, ArrowRight, Check, Star, ChevronRight
} from "lucide-react";
import heroImg from "@/assets/hero-farm.jpg";
import dashImg from "@/assets/dashboard-preview.jpg";

const features = [
  { icon: Egg, title: "Production Tracking", desc: "Log daily egg collection, mortality, feed & water consumption per house with real-time analytics." },
  { icon: Package, title: "Inventory Control", desc: "Track feeds, medicine, and supplies across all farms with low-stock alerts and transfer workflows." },
  { icon: BarChart3, title: "Sales & Revenue", desc: "Manage egg grading, customer orders, pricing tiers, and revenue analytics in one place." },
  { icon: Users, title: "Multi-Tenant SaaS", desc: "Each farm business gets isolated data, independent users, and custom branding." },
  { icon: ShieldCheck, title: "Role-Based Access", desc: "Owner, Admin, Encoder, and Viewer roles with granular permissions across all modules." },
  { icon: Zap, title: "AI-Ready Analytics", desc: "Production forecasting, trend analysis, and performance benchmarking across your entire farm network." },
];

const plans = [
  {
    name: "Free Trial", price: 0, period: "14 days", color: "border-border",
    features: ["1 Farm", "3 Users", "Basic Production Logs", "Standard Reports"],
    cta: "Start Free", popular: false,
  },
  {
    name: "Basic", price: 990, period: "/month", color: "border-brand-green",
    features: ["3 Farms", "10 Users", "Full Production Suite", "Inventory Module", "Email Notifications"],
    cta: "Get Basic", popular: false,
  },
  {
    name: "Pro", price: 2490, period: "/month", color: "border-brand-gold",
    features: ["10 Farms", "Unlimited Users", "All Modules", "Advanced Analytics", "Pricing Engine", "Priority Support"],
    cta: "Start Pro", popular: true,
  },
  {
    name: "Enterprise", price: null, period: "custom", color: "border-brand-green",
    features: ["Unlimited Farms", "White-label Ready", "API Access", "Custom Branding", "Dedicated Support", "SLA Guarantee"],
    cta: "Contact Sales", popular: false,
  },
];

const testimonials = [
  { name: "Roberto Lim", company: "Sunrise Layer Farms Inc.", stars: 5, text: "LayerFarm Cloud transformed how we manage our 12-farm operation. Production tracking alone saves us 3 hours daily." },
  { name: "Maribel Cruz", company: "Maribel's Poultry", stars: 5, text: "The pricing engine is a game changer. Automatic wholesale vs retail pricing has increased our margins by 18%." },
  { name: "Danilo Reyes", company: "AgriVentures PH", stars: 5, text: "Finally a farm management system built for Philippine poultry operations. The multi-farm dashboard is excellent." },
];

export default function Landing() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-white dark:bg-[#070f07] font-sans">

      {/* ── Fixed Navbar ── */}
      <nav className="fixed top-0 left-0 right-0 z-50 bg-white/92 dark:bg-[#070f07]/92 backdrop-blur-xl border-b border-gray-100 dark:border-white/8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          {/* Brand */}
          <div className="flex items-center gap-2.5 flex-shrink-0">
            <div className="w-9 h-9 rounded-xl bg-brand-green flex items-center justify-center shadow-glow-green">
              <Egg className="w-5 h-5 text-brand-gold" />
            </div>
            <div className="leading-none">
              <span className="font-display font-bold text-gray-900 dark:text-white text-lg">LayerFarm</span>
              <span className="font-display font-bold text-brand-gold text-lg"> Cloud</span>
            </div>
          </div>

          {/* Nav links */}
          <div className="hidden md:flex items-center gap-7 text-sm font-medium text-gray-500 dark:text-gray-400">
            <a href="#features" className="hover:text-brand-green dark:hover:text-green-400 transition-colors">Features</a>
            <a href="#pricing" className="hover:text-brand-green dark:hover:text-green-400 transition-colors">Pricing</a>
            <a href="#testimonials" className="hover:text-brand-green dark:hover:text-green-400 transition-colors">Reviews</a>
          </div>

          {/* Auth CTAs */}
          <div className="flex items-center gap-2 flex-shrink-0">
            <button
              onClick={() => navigate("/login")}
              className="hidden sm:block text-sm font-semibold text-gray-600 dark:text-gray-300 hover:text-brand-green dark:hover:text-green-400 transition-colors px-3 py-2 rounded-lg hover:bg-gray-50 dark:hover:bg-white/5"
            >
              Sign In
            </button>
            <button
              onClick={() => navigate("/register")}
              className="bg-brand-green text-white text-sm font-bold px-4 py-2.5 rounded-xl hover:bg-[#2E7D32] transition-colors shadow-glow-green"
            >
              Start Free Trial
            </button>
          </div>
        </div>
      </nav>

      {/* ── Hero ── */}
      <section className="relative min-h-screen flex items-center overflow-hidden">
        {/* Full bleed background image */}
        <div className="absolute inset-0 z-0">
          <img
            src={heroImg}
            alt="LayerFarm Cloud — aerial farm view"
            className="w-full h-full object-cover object-center"
          />
          {/* Layered gradient overlay for readability */}
          <div className="absolute inset-0 bg-gradient-to-r from-black/85 via-black/65 to-black/30" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-black/40" />
        </div>

        {/* Hero content — offset by navbar height */}
        <div className="relative z-10 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16 pb-20">
          <div className="max-w-2xl">
            {/* Badge */}
            <div className="inline-flex items-center gap-2 bg-brand-gold/15 border border-brand-gold/40 text-brand-gold text-xs font-bold px-4 py-2 rounded-full mb-7 backdrop-blur-sm">
              <Globe className="w-3.5 h-3.5" />
              Multi-Tenant SaaS · Philippines Ready
            </div>

            {/* Headline */}
            <h1 className="font-display text-5xl sm:text-6xl lg:text-[68px] font-extrabold text-white leading-[1.05] mb-6 tracking-tight">
              Manage Every<br />
              <span className="text-brand-gold">Layer Farm</span><br />
              <span className="text-white/90">Smarter</span>
            </h1>

            {/* Sub */}
            <p className="text-white/70 text-lg leading-relaxed mb-9 max-w-xl">
              The all-in-one SaaS platform for modern poultry operations — production tracking, inventory, sales, AI analytics, and multi-farm management in one place.
            </p>

            {/* CTAs */}
            <div className="flex flex-col sm:flex-row gap-3">
              <button
                onClick={() => navigate("/register")}
                className="inline-flex items-center justify-center gap-2 bg-brand-gold text-gray-900 font-bold text-base px-8 py-4 rounded-2xl hover:bg-[#FFB300] transition-all duration-200 shadow-glow-gold group"
              >
                Start Free 14-Day Trial
                <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
              </button>
              <button
                onClick={() => navigate("/login")}
                className="inline-flex items-center justify-center gap-2 bg-white/10 border border-white/25 text-white font-semibold text-base px-8 py-4 rounded-2xl hover:bg-white/18 transition-all duration-200 backdrop-blur-sm"
              >
                View Demo Dashboard
              </button>
            </div>

            {/* Trust signals */}
            <div className="flex flex-wrap items-center gap-5 mt-9">
              {["No credit card required", "3 farms free", "Setup in 5 min"].map(text => (
                <div key={text} className="flex items-center gap-1.5 text-white/60 text-sm">
                  <Check className="w-4 h-4 text-brand-gold flex-shrink-0" />
                  {text}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Bottom fade for smooth transition */}
        <div className="absolute bottom-0 left-0 right-0 h-24 bg-gradient-to-t from-white dark:from-[#070f07] to-transparent z-10 pointer-events-none" />
      </section>

      {/* ── Stats bar ── */}
      <section className="bg-brand-green py-10 relative z-10">
        <div className="max-w-6xl mx-auto px-6 grid grid-cols-2 md:grid-cols-4 gap-8">
          {[
            { value: "2,400+", label: "Farms Managed" },
            { value: "18M+", label: "Eggs Tracked Daily" },
            { value: "₱4.2B", label: "Revenue Processed" },
            { value: "99.9%", label: "Uptime SLA" },
          ].map(s => (
            <div key={s.label} className="text-center">
              <div className="font-display text-3xl font-extrabold text-brand-gold">{s.value}</div>
              <div className="text-white/70 text-sm mt-1 font-medium">{s.label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* ── Dashboard preview ── */}
      <section className="py-20 bg-gray-50 dark:bg-[#0c160c]">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center mb-12">
            <h2 className="font-display text-4xl font-bold text-gray-900 dark:text-white mb-4">
              One Dashboard. Total Control.
            </h2>
            <p className="text-gray-500 dark:text-gray-400 text-lg max-w-2xl mx-auto">
              Real-time visibility across all farms, production lines, and sales channels.
            </p>
          </div>
          <div className="relative rounded-3xl overflow-hidden shadow-2xl border border-gray-200 dark:border-white/8">
            <img src={dashImg} alt="LayerFarm Dashboard Preview" className="w-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-brand-green/25 to-transparent pointer-events-none" />
          </div>
        </div>
      </section>

      {/* ── Features ── */}
      <section id="features" className="py-24 bg-white dark:bg-[#070f07]">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center mb-16">
            <span className="inline-block bg-brand-green/10 dark:bg-brand-green/15 text-brand-green dark:text-green-400 text-xs font-bold uppercase tracking-wider px-4 py-2 rounded-full mb-4">
              Platform Features
            </span>
            <h2 className="font-display text-4xl font-bold text-gray-900 dark:text-white mb-4">
              Everything Your Farm Business Needs
            </h2>
            <p className="text-gray-500 dark:text-gray-400 text-lg max-w-2xl mx-auto">
              Built specifically for Philippine layer farm operations, with every feature you need from day one.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((f, i) => (
              <div
                key={i}
                className="p-6 rounded-2xl border border-gray-100 dark:border-white/8 dark:bg-white/[0.03] hover:border-brand-green/40 dark:hover:border-green-700/50 hover:shadow-lg dark:hover:shadow-none transition-all duration-300 group"
              >
                <div className="w-12 h-12 rounded-xl bg-brand-green/10 dark:bg-brand-green/15 flex items-center justify-center mb-5 group-hover:bg-brand-green transition-colors duration-300">
                  <f.icon className="w-6 h-6 text-brand-green dark:text-green-400 group-hover:text-white transition-colors duration-300" />
                </div>
                <h3 className="font-display font-bold text-gray-900 dark:text-white text-lg mb-2">{f.title}</h3>
                <p className="text-gray-500 dark:text-gray-400 text-sm leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Pricing ── */}
      <section id="pricing" className="py-24 bg-gray-50 dark:bg-[#0c160c]">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center mb-16">
            <h2 className="font-display text-4xl font-bold text-gray-900 dark:text-white mb-4">
              Simple, Transparent Pricing
            </h2>
            <p className="text-gray-500 dark:text-gray-400 text-lg">
              Scale with your business. Start free, upgrade when you're ready.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 items-start">
            {plans.map((plan, i) => (
              <div
                key={i}
                className={`relative rounded-2xl p-6 border-2 transition-all duration-200 ${
                  plan.popular
                    ? "bg-brand-green text-white shadow-glow-green scale-[1.03] border-brand-green"
                    : `bg-white dark:bg-[#0f1f0f] ${plan.color} dark:border-green-900/50`
                }`}
              >
                {plan.popular && (
                  <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 bg-brand-gold text-gray-900 text-xs font-black px-4 py-1.5 rounded-full shadow-glow-gold whitespace-nowrap">
                    Most Popular
                  </div>
                )}
                <h3 className={`font-display font-bold text-lg mb-2 ${plan.popular ? "text-white" : "text-gray-900 dark:text-white"}`}>
                  {plan.name}
                </h3>
                <div className="mb-6">
                  {plan.price !== null ? (
                    <>
                      <span className={`text-4xl font-display font-extrabold ${plan.popular ? "text-brand-gold" : "text-brand-green dark:text-green-400"}`}>
                        ₱{plan.price.toLocaleString()}
                      </span>
                      <span className={`text-sm ${plan.popular ? "text-white/65" : "text-gray-400 dark:text-gray-500"}`}>{plan.period}</span>
                    </>
                  ) : (
                    <span className={`text-3xl font-display font-extrabold ${plan.popular ? "text-brand-gold" : "text-brand-green dark:text-green-400"}`}>
                      Custom
                    </span>
                  )}
                </div>
                <ul className="space-y-2.5 mb-8">
                  {plan.features.map((feat, fi) => (
                    <li key={fi} className="flex items-center gap-2 text-sm">
                      <Check className={`w-4 h-4 flex-shrink-0 ${plan.popular ? "text-brand-gold" : "text-brand-green dark:text-green-400"}`} />
                      <span className={plan.popular ? "text-white/85" : "text-gray-600 dark:text-gray-300"}>{feat}</span>
                    </li>
                  ))}
                </ul>
                <button
                  onClick={() => navigate("/register")}
                  className={`w-full py-3 rounded-xl font-bold text-sm transition-all duration-200 min-h-[44px] ${
                    plan.popular
                      ? "bg-brand-gold text-gray-900 hover:bg-[#FFB300]"
                      : "bg-brand-green text-white hover:bg-[#2E7D32]"
                  }`}
                >
                  {plan.cta}
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Testimonials ── */}
      <section id="testimonials" className="py-24 bg-white dark:bg-[#070f07]">
        <div className="max-w-6xl mx-auto px-6">
          <div className="text-center mb-16">
            <h2 className="font-display text-4xl font-bold text-gray-900 dark:text-white mb-4">
              Trusted by Farm Owners
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {testimonials.map((t, i) => (
              <div
                key={i}
                className="p-6 rounded-2xl border border-gray-100 dark:border-white/8 bg-gray-50 dark:bg-white/[0.03] hover:border-brand-green/30 dark:hover:border-green-700/40 transition-colors"
              >
                <div className="flex gap-1 mb-4">
                  {Array(t.stars).fill(0).map((_, si) => (
                    <Star key={si} className="w-4 h-4 fill-brand-gold text-brand-gold" />
                  ))}
                </div>
                <p className="text-gray-700 dark:text-gray-300 text-sm leading-relaxed mb-5 italic">"{t.text}"</p>
                <div>
                  <div className="font-semibold text-gray-900 dark:text-white text-sm">{t.name}</div>
                  <div className="text-gray-400 dark:text-gray-500 text-xs mt-0.5">{t.company}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── CTA banner ── */}
      <section className="py-24 bg-brand-green relative overflow-hidden">
        <div className="absolute inset-0 opacity-10 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAiIGhlaWdodD0iNDAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PGNpcmNsZSBjeD0iMjAiIGN5PSIyMCIgcj0iMiIgZmlsbD0id2hpdGUiLz48L3N2Zz4=')]" />
        <div className="relative z-10 max-w-4xl mx-auto px-6 text-center">
          <h2 className="font-display text-4xl font-bold text-white mb-4">
            Ready to Modernize Your Farm?
          </h2>
          <p className="text-white/70 text-lg mb-10">
            Join hundreds of farm businesses managing smarter with LayerFarm Cloud.
          </p>
          <button
            onClick={() => navigate("/register")}
            className="inline-flex items-center gap-2 bg-brand-gold text-gray-900 font-bold text-lg px-10 py-4 rounded-2xl hover:bg-[#FFB300] transition-colors shadow-glow-gold group"
          >
            Get Started Free
            <ChevronRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
          </button>
        </div>
      </section>

      {/* ── Footer ── */}
      <footer className="bg-gray-900 dark:bg-[#040c04] py-10 text-center text-gray-400 text-sm border-t border-white/5">
        <div className="flex items-center justify-center gap-3 mb-3">
          <div className="w-7 h-7 rounded-lg bg-brand-green flex items-center justify-center">
            <Egg className="w-4 h-4 text-brand-gold" />
          </div>
          <span className="text-white font-display font-bold">LayerFarm Cloud</span>
        </div>
        <p className="text-gray-500">© 2025 LayerFarm Cloud. All rights reserved. Built for Philippine Poultry Farms.</p>
      </footer>
    </div>
  );
}
