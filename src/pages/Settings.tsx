import { useState } from "react";
import { Building2, Users, Shield, Bell, Save, Check, Globe } from "lucide-react";
import { getTenant, getUser, MOCK_USERS } from "@/lib/auth";
import { formatDate, getInitials } from "@/lib/utils";
import { toast } from "sonner";
import { useI18n } from "@/hooks/useI18n";
import { Language } from "@/lib/i18n";

const ROLE_COLORS: Record<string, string> = {
  owner: "bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-400",
  admin: "badge-green",
  encoder: "badge-blue",
  viewer: "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-400",
};

export default function Settings() {
  const tenant = getTenant();
  const user = getUser();
  const { t, language, setLanguage } = useI18n();
  const [activeTab, setActiveTab] = useState<"org" | "users" | "security" | "notifications" | "language">("org");
  const [orgForm, setOrgForm] = useState({
    name: tenant?.name || "",
    location: "Batangas, Philippines",
    timezone: "Asia/Manila",
    currency: "PHP",
  });
  const [notifForm, setNotifForm] = useState({
    lowStock: true,
    mortality: true,
    subscription: true,
    dailySummary: false,
    weeklySummary: true,
  });

  function saveOrg(e: React.FormEvent) {
    e.preventDefault();
    toast.success(t("settings_save"));
  }

  function saveNotifications(e: React.FormEvent) {
    e.preventDefault();
    toast.success(t("settings_notifications"));
  }

  function handleSetLanguage(lang: Language) {
    setLanguage(lang);
    toast.success(lang === "en" ? t("settings_lang_saved") : t("settings_lang_saved_tl"));
  }

  const TABS = [
    { id: "org", labelKey: "settings_org", icon: Building2 },
    { id: "users", labelKey: "settings_users", icon: Users },
    { id: "security", labelKey: "settings_security", icon: Shield },
    { id: "notifications", labelKey: "settings_notifications", icon: Bell },
    { id: "language", labelKey: "settings_language", icon: Globe },
  ] as const;

  return (
    <div className="space-y-6 animate-fade-in max-w-4xl">
      <div>
        <h2 className="font-display text-2xl font-bold text-foreground">{t("settings_title")}</h2>
        <p className="text-muted-foreground text-sm mt-0.5">{t("settings_subtitle")}</p>
      </div>

      {/* Tab bar — scrollable on mobile */}
      <div className="flex gap-1 bg-muted dark:bg-muted/60 p-1 rounded-xl overflow-x-auto scrollbar-hide w-fit max-w-full">
        {TABS.map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-all whitespace-nowrap min-h-[36px] ${
              activeTab === tab.id
                ? "bg-card text-foreground shadow-card dark:bg-gray-700 dark:shadow-none"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <tab.icon className="w-4 h-4 flex-shrink-0" />
            <span>{t(tab.labelKey)}</span>
          </button>
        ))}
      </div>

      {/* ── Organization ── */}
      {activeTab === "org" && (
        <div className="bg-card border border-border rounded-2xl p-6 shadow-card dark:shadow-none">
          <h3 className="font-display font-semibold text-foreground mb-5 flex items-center gap-2">
            <Building2 className="w-5 h-5 text-brand-green" />
            {t("settings_org")}
          </h3>
          <form onSubmit={saveOrg} className="space-y-4 max-w-md">
            <div>
              <label className="block text-xs font-semibold text-muted-foreground mb-1.5 uppercase tracking-wide">{t("settings_org_name")}</label>
              <input
                value={orgForm.name}
                onChange={e => setOrgForm(f => ({ ...f, name: e.target.value }))}
                className="w-full px-4 py-3 text-sm border border-border rounded-xl bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-brand-green dark:bg-gray-800/50 dark:border-gray-700"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-muted-foreground mb-1.5 uppercase tracking-wide">{t("settings_location")}</label>
              <input
                value={orgForm.location}
                onChange={e => setOrgForm(f => ({ ...f, location: e.target.value }))}
                className="w-full px-4 py-3 text-sm border border-border rounded-xl bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-brand-green dark:bg-gray-800/50 dark:border-gray-700"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-muted-foreground mb-1.5 uppercase tracking-wide">{t("settings_timezone")}</label>
              <select
                value={orgForm.timezone}
                onChange={e => setOrgForm(f => ({ ...f, timezone: e.target.value }))}
                className="w-full px-4 py-3 text-sm border border-border rounded-xl bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-brand-green dark:bg-gray-800/50 dark:border-gray-700"
              >
                <option value="Asia/Manila">Asia/Manila (PHT, UTC+8)</option>
                <option value="UTC">UTC</option>
                <option value="Asia/Singapore">Asia/Singapore (SGT, UTC+8)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-muted-foreground mb-1.5 uppercase tracking-wide">{t("settings_currency")}</label>
              <select
                value={orgForm.currency}
                onChange={e => setOrgForm(f => ({ ...f, currency: e.target.value }))}
                className="w-full px-4 py-3 text-sm border border-border rounded-xl bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-brand-green dark:bg-gray-800/50 dark:border-gray-700"
              >
                <option value="PHP">Philippine Peso (₱ PHP)</option>
                <option value="USD">US Dollar ($ USD)</option>
              </select>
            </div>
            <div className="p-4 bg-muted/50 dark:bg-gray-800/40 rounded-xl text-sm space-y-2 border border-border">
              <div className="flex justify-between">
                <span className="text-muted-foreground">{t("settings_plan")}</span>
                <span className="font-semibold text-brand-green capitalize">{tenant?.plan} — Active</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">{t("settings_farms")}</span>
                <span className="font-semibold text-foreground">{tenant?.farmCount} / 10</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">{t("settings_users_count")}</span>
                <span className="font-semibold text-foreground">{tenant?.userCount} / Unlimited</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">{t("settings_member_since")}</span>
                <span className="font-semibold text-foreground">{formatDate(tenant?.createdAt || "")}</span>
              </div>
            </div>
            <button
              type="submit"
              className="inline-flex items-center gap-2 bg-brand-green text-white font-bold px-5 py-2.5 rounded-xl hover:bg-brand-green-light transition-colors text-sm min-h-[44px]"
            >
              <Save className="w-4 h-4" />{t("settings_save")}
            </button>
          </form>
        </div>
      )}

      {/* ── Users & Roles ── */}
      {activeTab === "users" && (
        <div className="bg-card border border-border rounded-2xl shadow-card dark:shadow-none overflow-hidden">
          <div className="p-5 border-b border-border flex items-center justify-between">
            <h3 className="font-display font-semibold text-foreground flex items-center gap-2">
              <Users className="w-5 h-5 text-brand-green" />
              {t("settings_users")}
            </h3>
            <button
              onClick={() => toast.info("User invitation would open here")}
              className="text-sm font-semibold bg-brand-green text-white px-4 py-2 rounded-xl hover:bg-brand-green-light transition-colors min-h-[40px]"
            >
              + {t("settings_invite")}
            </button>
          </div>
          <div className="divide-y divide-border">
            {MOCK_USERS.map(u => (
              <div key={u.id} className="flex items-center gap-4 px-5 py-4 hover:bg-muted/30 dark:hover:bg-gray-800/30 transition-colors">
                <div className="w-10 h-10 rounded-xl bg-brand-green flex items-center justify-center flex-shrink-0">
                  <span className="text-white text-sm font-bold">{getInitials(u.name)}</span>
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-semibold text-sm text-foreground">{u.name}</span>
                    {u.id === user?.id && (
                      <span className="text-[10px] bg-brand-gold/20 text-brand-gold font-bold px-2 py-0.5 rounded-full border border-brand-gold/20">You</span>
                    )}
                  </div>
                  <div className="text-muted-foreground text-xs mt-0.5">{u.email}</div>
                </div>
                <span className={`text-xs px-2.5 py-1 rounded-full font-medium capitalize ${ROLE_COLORS[u.role]}`}>{u.role}</span>
                <span className={`w-2 h-2 rounded-full flex-shrink-0 ${u.isActive ? "bg-green-500" : "bg-gray-400"}`} />
              </div>
            ))}
          </div>
          <div className="p-5 border-t border-border">
            <h4 className="font-semibold text-sm text-foreground mb-3">{t("settings_role_permissions")}</h4>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="text-left">
                    {["Permission", "Owner", "Admin", "Encoder", "Viewer"].map(h => (
                      <th key={h} className="pb-2 pr-6 font-semibold text-muted-foreground uppercase tracking-wide">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {[
                    ["View Dashboard", true, true, true, true],
                    ["Log Production", true, true, true, false],
                    ["Manage Inventory", true, true, true, false],
                    ["Create Sales", true, true, true, false],
                    ["Manage Pricing", true, true, false, false],
                    ["Manage Users", true, true, false, false],
                    ["Admin Panel", true, true, false, false],
                    ["Billing & Plans", true, false, false, false],
                  ].map(([perm, ...perms]) => (
                    <tr key={perm as string}>
                      <td className="py-2 pr-6 text-muted-foreground">{perm}</td>
                      {(perms as boolean[]).map((has, i) => (
                        <td key={i} className="py-2 pr-6">
                          {has
                            ? <Check className="w-3.5 h-3.5 text-brand-green" />
                            : <span className="text-muted-foreground/30">—</span>}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ── Security ── */}
      {activeTab === "security" && (
        <div className="space-y-4">
          {[
            { title: "Change Password", desc: "Update your login password. We recommend a strong, unique password.", action: "Update Password" },
            { title: "Two-Factor Authentication", desc: "Add an extra layer of security to your account with 2FA via authenticator app.", action: "Enable 2FA" },
            { title: "Active Sessions", desc: "View and manage all active login sessions across devices.", action: "View Sessions" },
            { title: "API Access Keys", desc: "Generate API keys for third-party integrations and developer access.", action: "Manage Keys" },
          ].map(s => (
            <div key={s.title} className="bg-card border border-border rounded-2xl p-5 shadow-card dark:shadow-none flex items-center justify-between gap-4">
              <div>
                <div className="font-semibold text-foreground text-sm">{s.title}</div>
                <div className="text-muted-foreground text-xs mt-0.5 max-w-sm">{s.desc}</div>
              </div>
              <button
                onClick={() => toast.info(`${s.action} — Coming soon in connected mode`)}
                className="text-sm font-semibold text-brand-green border border-brand-green px-4 py-2 rounded-xl hover:bg-brand-green hover:text-white transition-all flex-shrink-0 min-h-[40px]"
              >
                {s.action}
              </button>
            </div>
          ))}
        </div>
      )}

      {/* ── Notifications ── */}
      {activeTab === "notifications" && (
        <div className="bg-card border border-border rounded-2xl p-6 shadow-card dark:shadow-none">
          <h3 className="font-display font-semibold text-foreground mb-5 flex items-center gap-2">
            <Bell className="w-5 h-5 text-brand-green" />
            {t("settings_notifications")}
          </h3>
          <form onSubmit={saveNotifications} className="space-y-4 max-w-md">
            {[
              { key: "lowStock", label: "Low Stock Alerts", desc: "Get notified when inventory falls below minimum threshold" },
              { key: "mortality", label: "Mortality Alerts", desc: "Alert when mortality exceeds normal daily threshold" },
              { key: "subscription", label: "Subscription Updates", desc: "Plan renewals, upgrades, and billing notifications" },
              { key: "dailySummary", label: "Daily Production Summary", desc: "Receive a daily email summary of all farm production" },
              { key: "weeklySummary", label: "Weekly Analytics Report", desc: "Weekly performance digest across all farms" },
            ].map(n => (
              <div key={n.key} className="flex items-start justify-between gap-4 py-3 border-b border-border last:border-0">
                <div>
                  <div className="font-medium text-sm text-foreground">{n.label}</div>
                  <div className="text-muted-foreground text-xs mt-0.5">{n.desc}</div>
                </div>
                <button
                  type="button"
                  onClick={() => setNotifForm(f => ({ ...f, [n.key]: !f[n.key as keyof typeof f] }))}
                  className={`w-11 h-6 rounded-full transition-colors flex-shrink-0 relative ${
                    notifForm[n.key as keyof typeof notifForm] ? "bg-brand-green" : "bg-muted dark:bg-gray-700"
                  }`}
                  role="switch"
                  aria-checked={notifForm[n.key as keyof typeof notifForm]}
                >
                  <div className={`absolute top-1 w-4 h-4 rounded-full bg-white shadow-sm transition-all ${
                    notifForm[n.key as keyof typeof notifForm] ? "left-6" : "left-1"
                  }`} />
                </button>
              </div>
            ))}
            <button
              type="submit"
              className="inline-flex items-center gap-2 bg-brand-green text-white font-bold px-5 py-2.5 rounded-xl hover:bg-brand-green-light transition-colors text-sm mt-4 min-h-[44px]"
            >
              <Save className="w-4 h-4" />{t("settings_save")}
            </button>
          </form>
        </div>
      )}

      {/* ── Language ── */}
      {activeTab === "language" && (
        <div className="bg-card border border-border rounded-2xl p-6 shadow-card dark:shadow-none">
          <h3 className="font-display font-semibold text-foreground mb-2 flex items-center gap-2">
            <Globe className="w-5 h-5 text-brand-green" />
            {t("settings_language_title")}
          </h3>
          <p className="text-muted-foreground text-sm mb-6">{t("settings_language_desc")}</p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-md">
            {/* English */}
            <button
              onClick={() => handleSetLanguage("en")}
              className={`relative flex flex-col items-center gap-3 p-6 rounded-2xl border-2 transition-all duration-200 text-center ${
                language === "en"
                  ? "border-brand-green bg-brand-green/5 dark:bg-brand-green/10"
                  : "border-border hover:border-muted-foreground bg-card dark:bg-gray-800/30"
              }`}
            >
              {language === "en" && (
                <div className="absolute top-3 right-3 w-5 h-5 rounded-full bg-brand-green flex items-center justify-center">
                  <Check className="w-3 h-3 text-white" />
                </div>
              )}
              <span className="text-4xl">🇺🇸</span>
              <div>
                <div className="font-display font-bold text-foreground">{t("settings_lang_en")}</div>
                <div className="text-muted-foreground text-xs mt-0.5">English</div>
              </div>
              {language === "en" && (
                <span className="text-xs bg-brand-green text-white font-bold px-3 py-1 rounded-full">Active</span>
              )}
            </button>

            {/* Filipino */}
            <button
              onClick={() => handleSetLanguage("tl")}
              className={`relative flex flex-col items-center gap-3 p-6 rounded-2xl border-2 transition-all duration-200 text-center ${
                language === "tl"
                  ? "border-brand-green bg-brand-green/5 dark:bg-brand-green/10"
                  : "border-border hover:border-muted-foreground bg-card dark:bg-gray-800/30"
              }`}
            >
              {language === "tl" && (
                <div className="absolute top-3 right-3 w-5 h-5 rounded-full bg-brand-green flex items-center justify-center">
                  <Check className="w-3 h-3 text-white" />
                </div>
              )}
              <span className="text-4xl">🇵🇭</span>
              <div>
                <div className="font-display font-bold text-foreground">{t("settings_lang_tl")}</div>
                <div className="text-muted-foreground text-xs mt-0.5">Tagalog</div>
              </div>
              {language === "tl" && (
                <span className="text-xs bg-brand-green text-white font-bold px-3 py-1 rounded-full">Aktibo</span>
              )}
            </button>
          </div>

          <p className="text-xs text-muted-foreground mt-6 flex items-start gap-1.5">
            <span className="text-brand-gold mt-0.5">ℹ</span>
            Language changes apply immediately across all pages and navigation.
            {" "}Ang pagbabago ng wika ay agad na ilalapat sa lahat ng pahina.
          </p>
        </div>
      )}
    </div>
  );
}
