"use client";

import { useCallback, useEffect, useState } from "react";
import {
  ArrowDownLeft,
  ArrowUpRight,
  Ban,
  Car,
  CheckCircle2,
  Coins,
  IndianRupee,
  KeyRound,
  LayoutDashboard,
  Loader2,
  Plus,
  Power,
  RefreshCw,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Star,
  Tag,
  Trash2,
  TrendingUp,
  Users,
  Wallet,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { api } from "@/lib/api";
import {
  AdminOverview,
  AdminTransactionRow,
  AdminUserRow,
  CaptainProfile,
  PromoCode,
  Ride,
  RideStatus,
  UserRole,
  VehicleConfig,
  VehicleType,
} from "@/types";
import { RIDE_STATUS_META, formatDateTime, formatINR } from "@/lib/utils";
import { VehicleIcon, vehicleBadgeTone } from "@/components/VehicleIcon";
import { YaraLogo } from "@/components/YaraLogo";

type AdminTab =
  | "overview"
  | "users"
  | "captains"
  | "rides"
  | "promos"
  | "pricing"
  | "transactions";

const TABS: { id: AdminTab; label: string; icon: typeof LayoutDashboard }[] = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "users", label: "Users", icon: Users },
  { id: "captains", label: "Captains", icon: Car },
  { id: "rides", label: "Rides", icon: TrendingUp },
  { id: "promos", label: "Promos", icon: Tag },
  { id: "pricing", label: "Pricing", icon: SlidersHorizontal },
  { id: "transactions", label: "Ledger", icon: Wallet },
];

const RIDE_STATUS_LIST: RideStatus[] = [
  "SEARCHING",
  "DRIVER_ASSIGNED",
  "ARRIVING",
  "ARRIVED",
  "IN_PROGRESS",
  "COMPLETED",
  "CANCELLED",
];

const VEHICLE_TYPES: VehicleType[] = ["bike", "auto", "mini", "sedan", "xl", "parcel"];

export default function AdminPortalPage() {
  const { user, login, logout, notify } = useAuth();
  const [tab, setTab] = useState<AdminTab>("overview");
  const [loading, setLoading] = useState(false);

  // Admin Login Gate state
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  // Data stores
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [captains, setCaptains] = useState<CaptainProfile[]>([]);
  const [rides, setRides] = useState<Ride[]>([]);
  const [promos, setPromos] = useState<PromoCode[]>([]);
  const [vehicles, setVehicles] = useState<VehicleConfig[]>([]);
  const [transactions, setTransactions] = useState<AdminTransactionRow[]>([]);

  // Filters
  const [userSearch, setUserSearch] = useState("");
  const [userRoleFilter, setUserRoleFilter] = useState("ALL");
  const [rideSearch, setRideSearch] = useState("");
  const [rideStatusFilter, setRideStatusFilter] = useState("ALL");

  // Forms
  const [newUser, setNewUser] = useState({
    name: "",
    email: "",
    phone: "",
    password: "",
    role: "rider" as UserRole,
    walletBalance: "0",
  });
  const [showAddUser, setShowAddUser] = useState(false);

  const [newCaptain, setNewCaptain] = useState({
    name: "",
    phone: "",
    vehicleType: "auto" as VehicleType,
    vehicleModel: "",
    vehicleNumber: "",
  });
  const [showAddCaptain, setShowAddCaptain] = useState(false);

  const [newPromo, setNewPromo] = useState({
    code: "",
    title: "",
    description: "",
    discountType: "flat" as "flat" | "percent",
    value: "40",
    maxDiscount: "60",
    minFare: "80",
  });
  const [showAddPromo, setShowAddPromo] = useState(false);

  const [pricingDraft, setPricingDraft] = useState<Record<string, VehicleConfig>>({});
  const [savingPricing, setSavingPricing] = useState<string | null>(null);

  const isAdmin = user?.role === "admin";

  const loadAll = useCallback(async () => {
    if (!isAdmin) return;
    setLoading(true);
    try {
      const [ov, us, cp, rd, pr, vh, tx] = await Promise.all([
        api.getAdminOverview(),
        api.getAdminUsers(userSearch, userRoleFilter),
        api.getAdminCaptains(),
        api.getAdminRides(rideSearch, rideStatusFilter),
        api.getAdminPromos(),
        api.getAdminVehicles(),
        api.getAdminTransactions(),
      ]);
      setOverview(ov);
      setUsers(us.users);
      setCaptains(cp.captains);
      setRides(rd.rides);
      setPromos(pr.promos);
      setVehicles(vh.vehicles);
      const draft: Record<string, VehicleConfig> = {};
      vh.vehicles.forEach((v) => (draft[v.type] = { ...v }));
      setPricingDraft(draft);
      setTransactions(tx.transactions);
    } catch (err) {
      notify(err instanceof Error ? err.message : "Failed to load admin data", "error");
    } finally {
      setLoading(false);
    }
  }, [isAdmin, userSearch, userRoleFilter, rideSearch, rideStatusFilter, notify]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleAdminSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthLoading(true);
    try {
      await login(email, password);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : "Invalid credentials");
    } finally {
      setAuthLoading(false);
    }
  };

  // Show Admin Login Gate if not signed in as admin
  if (!isAdmin) {
    return (
      <div className="flex-1 flex items-center justify-center px-4 py-12 bg-slate-50">
        <div className="w-full max-w-md rounded-3xl bg-white border border-slate-200 shadow-float overflow-hidden">
          <div className="bg-[#1E3A8A] px-7 py-6 text-white border-b border-[#F2C14E]/40 space-y-3">
            <YaraLogo variant="dark" size="sm" />
            <div>
              <h1 className="text-xl font-black tracking-tight flex items-center gap-2">
                <KeyRound size={19} className="text-[#E89D24]" />
                Admin Command Center
              </h1>
              <p className="text-xs text-slate-300 mt-1">
                Restricted access for Yara platform administrators
              </p>
            </div>
          </div>

          <div className="p-7 space-y-5">
            {user && user.role !== "admin" && (
              <div className="rounded-2xl bg-amber-50 border border-amber-300 p-3.5 text-xs text-slate-800 space-y-2">
                <p>
                  You are currently signed in as <strong>{user.email}</strong> ({user.role}).
                  Sign in with an administrator account to continue.
                </p>
                <button
                  type="button"
                  onClick={logout}
                  className="font-bold text-[#061838] underline"
                >
                  Sign out of current account
                </button>
              </div>
            )}

            <form onSubmit={handleAdminSignIn} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Admin Email
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@yara.ride"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-[#061838] focus:ring-2 focus:ring-[#E89D24]/40"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Password
                </label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter admin password"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-[#061838] focus:ring-2 focus:ring-[#E89D24]/40"
                />
              </div>

              {authError && (
                <div className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs font-semibold text-rose-700">
                  {authError}
                </div>
              )}

              <button
                type="submit"
                disabled={authLoading}
                className="w-full rounded-2xl bg-[#061838] hover:bg-[#0E244D] text-white font-black py-3 text-sm flex items-center justify-center gap-2 transition"
              >
                {authLoading && <Loader2 size={16} className="animate-spin text-[#E89D24]" />}
                Sign In to Admin Portal
              </button>
            </form>

            <div className="rounded-2xl bg-amber-50/70 border border-dashed border-[#E89D24]/60 p-4 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-bold text-[#061838]">Default Admin Login</span>
                <button
                  type="button"
                  onClick={() => {
                    setEmail("admin@yara.ride");
                    setPassword("YaraAdmin@2026");
                  }}
                  className="text-[11px] font-bold text-[#061838] bg-[#E89D24]/25 hover:bg-[#E89D24]/40 px-2.5 py-1 rounded-lg transition"
                >
                  Auto-fill
                </button>
              </div>
              <p className="font-mono text-slate-700">
                Email: <strong className="text-[#061838]">admin@yara.ride</strong>
              </p>
              <p className="font-mono text-slate-700">
                Password: <strong className="text-[#061838]">YaraAdmin@2026</strong>
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ---- Action Handlers ----
  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.createAdminUser({
        ...newUser,
        walletBalance: Number(newUser.walletBalance) || 0,
      });
      setShowAddUser(false);
      setNewUser({ name: "", email: "", phone: "", password: "", role: "rider", walletBalance: "0" });
      notify("User created successfully", "success");
      loadAll();
    } catch (err) {
      notify(err instanceof Error ? err.message : "Could not create user", "error");
    }
  };

  const handleUpdateUser = async (
    id: string,
    payload: Parameters<typeof api.updateAdminUser>[1],
    msg: string
  ) => {
    try {
      await api.updateAdminUser(id, payload);
      notify(msg, "success");
      loadAll();
    } catch (err) {
      notify(err instanceof Error ? err.message : "Update failed", "error");
    }
  };

  const handleDeleteUser = async (id: string, name: string) => {
    try {
      await api.deleteAdminUser(id);
      notify(`Deleted user ${name}`, "info");
      loadAll();
    } catch (err) {
      notify(err instanceof Error ? err.message : "Could not delete user", "error");
    }
  };

  const handleCreateCaptain = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.createAdminCaptain(newCaptain);
      setShowAddCaptain(false);
      setNewCaptain({ name: "", phone: "", vehicleType: "auto", vehicleModel: "", vehicleNumber: "" });
      notify("Captain added to fleet", "success");
      loadAll();
    } catch (err) {
      notify(err instanceof Error ? err.message : "Could not add captain", "error");
    }
  };

  const handleToggleCaptain = async (c: CaptainProfile) => {
    try {
      await api.updateAdminCaptain(c.id, { isOnline: !c.isOnline });
      notify(`${c.name} is now ${!c.isOnline ? "Online" : "Offline"}`, "info");
      loadAll();
    } catch (err) {
      notify(err instanceof Error ? err.message : "Failed to update captain", "error");
    }
  };

  const handleDeleteCaptain = async (id: string) => {
    try {
      await api.deleteAdminCaptain(id);
      notify("Captain removed from fleet", "info");
      loadAll();
    } catch (err) {
      notify(err instanceof Error ? err.message : "Could not remove captain", "error");
    }
  };

  const handleUpdateRideStatus = async (rideId: string, status: RideStatus) => {
    try {
      await api.updateAdminRideStatus(rideId, status);
      notify(`Ride updated to ${status}`, "success");
      loadAll();
    } catch (err) {
      notify(err instanceof Error ? err.message : "Failed to update ride", "error");
    }
  };

  const handleCreatePromo = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.createAdminPromo({
        code: newPromo.code.toUpperCase(),
        title: newPromo.title,
        description: newPromo.description,
        discountType: newPromo.discountType,
        value: Number(newPromo.value),
        maxDiscount: Number(newPromo.maxDiscount),
        minFare: Number(newPromo.minFare),
      });
      setShowAddPromo(false);
      setNewPromo({
        code: "",
        title: "",
        description: "",
        discountType: "flat",
        value: "40",
        maxDiscount: "60",
        minFare: "80",
      });
      notify("Promo code created", "success");
      loadAll();
    } catch (err) {
      notify(err instanceof Error ? err.message : "Could not create promo", "error");
    }
  };

  const handleDeletePromo = async (code: string) => {
    try {
      await api.deleteAdminPromo(code);
      notify(`Removed promo ${code}`, "info");
      loadAll();
    } catch (err) {
      notify(err instanceof Error ? err.message : "Could not delete promo", "error");
    }
  };

  const handleSavePricing = async (type: VehicleType) => {
    const cfg = pricingDraft[type];
    if (!cfg) return;
    setSavingPricing(type);
    try {
      await api.updateAdminVehicle(type, {
        baseFare: Number(cfg.baseFare),
        perKm: Number(cfg.perKm),
        perMin: Number(cfg.perMin),
        minFare: Number(cfg.minFare),
        avgSpeedKmh: Number(cfg.avgSpeedKmh),
        etaBaseMin: Number(cfg.etaBaseMin),
      });
      notify(`Updated ${cfg.name} pricing — live immediately!`, "success");
      loadAll();
    } catch (err) {
      notify(err instanceof Error ? err.message : "Could not update pricing", "error");
    } finally {
      setSavingPricing(null);
    }
  };

  const stats = overview?.stats;
  const maxRevenue = Math.max(
    1,
    ...(overview?.revenueByVehicle.map((v) => v.revenue) || [1])
  );

  return (
    <div className="max-w-[1440px] w-full mx-auto px-4 sm:px-6 py-7 space-y-6">
      {/* Header Banner */}
      <div className="rounded-3xl bg-[#1E3A8A] text-white p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-float border border-[#F2C14E]/35">
        <div className="flex items-center gap-4">
          <div className="h-12 w-12 rounded-2xl bg-[#E89D24] text-[#061838] flex items-center justify-center shrink-0">
            <ShieldCheck size={26} />
          </div>
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#E89D24]">
              Yara Admin Portal
            </p>
            <h1 className="text-2xl font-black tracking-tight">
              Platform Command Center
            </h1>
            <p className="text-xs text-slate-300 mt-0.5">
              Signed in as {user.email} · Full access to users, fleet, rides, promos &amp; live pricing
            </p>
          </div>
        </div>

        <button
          onClick={loadAll}
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 rounded-2xl bg-white/10 hover:bg-[#E89D24] hover:text-[#061838] border border-white/15 px-4 py-2.5 text-xs font-bold transition"
        >
          <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
          Refresh Data
        </button>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto yara-scroll pb-1">
        {TABS.map(({ id, label, icon: Icon }) => {
          const active = tab === id;
          return (
            <button
              key={id}
              onClick={() => setTab(id)}
              className={`shrink-0 flex items-center gap-2 rounded-2xl px-4 py-2.5 text-xs font-bold border transition ${
                active
                  ? "bg-[#061838] text-white border-[#061838] shadow-sm"
                  : "bg-white text-slate-600 border-slate-200 hover:border-[#E89D24] hover:text-[#061838]"
              }`}
            >
              <Icon size={15} className={active ? "text-[#E89D24]" : ""} />
              {label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: OVERVIEW */}
      {tab === "overview" && stats && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
            {[
              { label: "Total Revenue", value: formatINR(stats.totalRevenue), icon: IndianRupee, sub: `${stats.completedRides} completed` },
              { label: "Commission (18%)", value: formatINR(stats.platformCommission), icon: Coins, sub: "Net platform fee" },
              { label: "Total Users", value: String(stats.totalUsers), icon: Users, sub: `${stats.suspendedCount} suspended` },
              { label: "Online Captains", value: `${stats.onlineCaptains}/${stats.totalCaptains}`, icon: Car, sub: "Ready for dispatch" },
              { label: "Active Rides", value: String(stats.activeRides), icon: TrendingUp, sub: `${stats.totalRides} total trips` },
              { label: "Wallet Float", value: formatINR(stats.totalWalletFloat), icon: Wallet, sub: `Avg ★ ${stats.avgRating}` },
            ].map((kpi) => (
              <div
                key={kpi.label}
                className="rounded-2xl bg-white border border-slate-200 p-4 shadow-sm"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    {kpi.label}
                  </span>
                  <kpi.icon size={15} className="text-[#E89D24]" />
                </div>
                <p className="text-2xl font-black text-[#061838] mt-1.5">{kpi.value}</p>
                <p className="text-[11px] text-slate-500 mt-0.5">{kpi.sub}</p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Revenue by vehicle chart */}
            <div className="lg:col-span-1 rounded-3xl bg-white border border-slate-200 p-6 space-y-4 shadow-sm">
              <h2 className="text-base font-black text-[#061838]">Revenue by Vehicle</h2>
              <div className="space-y-3">
                {overview?.revenueByVehicle.map((item) => (
                  <div key={item.type} className="space-y-1">
                    <div className="flex justify-between text-xs font-semibold">
                      <span className="text-slate-800">{item.type}</span>
                      <span className="text-[#061838] font-bold">
                        {formatINR(item.revenue)} · {item.rides} rides
                      </span>
                    </div>
                    <div className="h-2.5 rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#061838] to-[#E89D24] transition-all"
                        style={{
                          width: `${Math.max(item.rides > 0 ? 8 : 0, (item.revenue / maxRevenue) * 100)}%`,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Recent rides */}
            <div className="lg:col-span-2 rounded-3xl bg-white border border-slate-200 overflow-hidden shadow-sm">
              <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
                <h2 className="text-base font-black text-[#061838]">Recent Bookings</h2>
                <button
                  onClick={() => setTab("rides")}
                  className="text-xs font-bold text-[#E89D24] hover:text-[#061838]"
                >
                  View all →
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead className="bg-slate-50 text-slate-500 uppercase tracking-wider text-[10px]">
                    <tr>
                      <th className="text-left px-5 py-3">Code</th>
                      <th className="text-left px-5 py-3">Rider</th>
                      <th className="text-left px-5 py-3">Route</th>
                      <th className="text-left px-5 py-3">Status</th>
                      <th className="text-right px-5 py-3">Fare</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {overview?.recentRides.map((r) => (
                      <tr key={r.id} className="hover:bg-slate-50/70">
                        <td className="px-5 py-3 font-mono font-bold text-[#061838]">
                          {r.bookingCode}
                        </td>
                        <td className="px-5 py-3 font-semibold text-slate-800">{r.riderName}</td>
                        <td className="px-5 py-3 text-slate-600 max-w-[220px] truncate">
                          {r.pickup.name || r.pickup.address} → {r.drop.name || r.drop.address}
                        </td>
                        <td className="px-5 py-3">
                          <span
                            className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${
                              RIDE_STATUS_META[r.status].badgeClass
                            }`}
                          >
                            {RIDE_STATUS_META[r.status].label}
                          </span>
                        </td>
                        <td className="px-5 py-3 text-right font-black text-[#061838]">
                          {formatINR(r.fare)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: USERS */}
      {tab === "users" && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  placeholder="Search name, email, phone..."
                  className="rounded-xl border border-slate-300 bg-white pl-9 pr-3 py-2 text-xs outline-none focus:border-[#061838] w-64"
                />
              </div>
              {["ALL", "RIDER", "CAPTAIN", "ADMIN"].map((r) => (
                <button
                  key={r}
                  onClick={() => setUserRoleFilter(r)}
                  className={`rounded-xl px-3 py-2 text-xs font-bold border transition ${
                    userRoleFilter === r
                      ? "bg-[#061838] text-white border-[#061838]"
                      : "bg-white text-slate-600 border-slate-200"
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>

            <button
              onClick={() => setShowAddUser((v) => !v)}
              className="inline-flex items-center justify-center gap-1.5 rounded-2xl bg-[#E89D24] hover:bg-[#d88e1b] text-[#061838] font-black px-4 py-2.5 text-xs transition"
            >
              <Plus size={15} /> Add User
            </button>
          </div>

          {showAddUser && (
            <form
              onSubmit={handleCreateUser}
              className="rounded-3xl bg-white border border-slate-200 p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 shadow-sm"
            >
              <input
                required
                placeholder="Full Name"
                value={newUser.name}
                onChange={(e) => setNewUser({ ...newUser, name: e.target.value })}
                className="rounded-xl border border-slate-300 px-3 py-2 text-xs outline-none"
              />
              <input
                required
                type="email"
                placeholder="Email"
                value={newUser.email}
                onChange={(e) => setNewUser({ ...newUser, email: e.target.value })}
                className="rounded-xl border border-slate-300 px-3 py-2 text-xs outline-none"
              />
              <input
                required
                placeholder="Phone"
                value={newUser.phone}
                onChange={(e) => setNewUser({ ...newUser, phone: e.target.value })}
                className="rounded-xl border border-slate-300 px-3 py-2 text-xs outline-none"
              />
              <input
                required
                type="password"
                minLength={6}
                placeholder="Password (min 6)"
                value={newUser.password}
                onChange={(e) => setNewUser({ ...newUser, password: e.target.value })}
                className="rounded-xl border border-slate-300 px-3 py-2 text-xs outline-none"
              />
              <select
                value={newUser.role}
                onChange={(e) => setNewUser({ ...newUser, role: e.target.value as UserRole })}
                className="rounded-xl border border-slate-300 px-3 py-2 text-xs font-bold outline-none bg-white"
              >
                <option value="rider">Rider</option>
                <option value="captain">Captain</option>
                <option value="admin">Admin</option>
              </select>
              <button
                type="submit"
                className="rounded-xl bg-[#061838] text-white font-bold px-4 py-2 text-xs hover:bg-[#0E244D]"
              >
                Create Account
              </button>
            </form>
          )}

          <div className="rounded-3xl bg-white border border-slate-200 overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-slate-50 text-slate-500 uppercase tracking-wider text-[10px]">
                  <tr>
                    <th className="text-left px-5 py-3">User</th>
                    <th className="text-left px-5 py-3">Role</th>
                    <th className="text-left px-5 py-3">Status</th>
                    <th className="text-right px-5 py-3">Rides / Spent</th>
                    <th className="text-right px-5 py-3">Wallet</th>
                    <th className="text-right px-5 py-3">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {users.map((u) => (
                    <tr key={u.id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3.5">
                        <p className="font-bold text-[#061838]">{u.name}</p>
                        <p className="text-[11px] text-slate-500">
                          {u.email} · {u.phone}
                        </p>
                      </td>
                      <td className="px-5 py-3.5">
                        <select
                          value={u.role}
                          onChange={(e) =>
                            handleUpdateUser(
                              u.id,
                              { role: e.target.value as UserRole },
                              `Updated ${u.name}'s role to ${e.target.value}`
                            )
                          }
                          className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-bold text-[#061838]"
                        >
                          <option value="rider">rider</option>
                          <option value="captain">captain</option>
                          <option value="admin">admin</option>
                        </select>
                      </td>
                      <td className="px-5 py-3.5">
                        {u.isSuspended ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 text-rose-700 border border-rose-200 px-2.5 py-0.5 text-[10px] font-bold">
                            <Ban size={11} /> Suspended
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200 px-2.5 py-0.5 text-[10px] font-bold">
                            <CheckCircle2 size={11} /> Active
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-3.5 text-right font-semibold text-slate-700">
                        {u.ridesCount} · {formatINR(u.totalSpent)}
                      </td>
                      <td className="px-5 py-3.5 text-right font-black text-[#061838]">
                        {formatINR(u.walletBalance)}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            onClick={() =>
                              handleUpdateUser(
                                u.id,
                                { walletAdjustment: 100 },
                                `Credited ₹100 to ${u.name}'s wallet`
                              )
                            }
                            className="rounded-lg bg-amber-50 hover:bg-amber-100 border border-amber-200 px-2 py-1 text-[10px] font-bold text-[#061838]"
                            title="Credit ₹100"
                          >
                            +₹100
                          </button>
                          <button
                            onClick={() =>
                              handleUpdateUser(
                                u.id,
                                { isSuspended: !u.isSuspended },
                                `${u.name} ${!u.isSuspended ? "suspended" : "reactivated"}`
                              )
                            }
                            className="rounded-lg bg-slate-100 hover:bg-slate-200 px-2 py-1 text-[10px] font-bold text-slate-700"
                          >
                            {u.isSuspended ? "Activate" : "Suspend"}
                          </button>
                          {u.id !== user.id && (
                            <button
                              onClick={() => handleDeleteUser(u.id, u.name)}
                              className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                              aria-label="Delete user"
                            >
                              <Trash2 size={14} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: CAPTAINS */}
      {tab === "captains" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-black text-[#061838]">
              Fleet Captains ({captains.length})
            </h2>
            <button
              onClick={() => setShowAddCaptain((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-2xl bg-[#E89D24] hover:bg-[#d88e1b] text-[#061838] font-black px-4 py-2.5 text-xs transition"
            >
              <Plus size={15} /> Add Captain
            </button>
          </div>

          {showAddCaptain && (
            <form
              onSubmit={handleCreateCaptain}
              className="rounded-3xl bg-white border border-slate-200 p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 shadow-sm"
            >
              <input
                required
                placeholder="Captain Name"
                value={newCaptain.name}
                onChange={(e) => setNewCaptain({ ...newCaptain, name: e.target.value })}
                className="rounded-xl border border-slate-300 px-3 py-2 text-xs outline-none"
              />
              <input
                required
                placeholder="Phone"
                value={newCaptain.phone}
                onChange={(e) => setNewCaptain({ ...newCaptain, phone: e.target.value })}
                className="rounded-xl border border-slate-300 px-3 py-2 text-xs outline-none"
              />
              <select
                value={newCaptain.vehicleType}
                onChange={(e) =>
                  setNewCaptain({ ...newCaptain, vehicleType: e.target.value as VehicleType })
                }
                className="rounded-xl border border-slate-300 px-3 py-2 text-xs font-bold outline-none bg-white"
              >
                {VEHICLE_TYPES.map((vt) => (
                  <option key={vt} value={vt}>
                    {vt.toUpperCase()}
                  </option>
                ))}
              </select>
              <input
                required
                placeholder="Vehicle Model"
                value={newCaptain.vehicleModel}
                onChange={(e) => setNewCaptain({ ...newCaptain, vehicleModel: e.target.value })}
                className="rounded-xl border border-slate-300 px-3 py-2 text-xs outline-none"
              />
              <input
                required
                placeholder="Plate (KA 01 AB 1234)"
                value={newCaptain.vehicleNumber}
                onChange={(e) => setNewCaptain({ ...newCaptain, vehicleNumber: e.target.value })}
                className="rounded-xl border border-slate-300 px-3 py-2 text-xs uppercase outline-none"
              />
              <button
                type="submit"
                className="rounded-xl bg-[#061838] text-white font-bold px-4 py-2 text-xs"
              >
                Save Captain
              </button>
            </form>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {captains.map((c) => (
              <div
                key={c.id}
                className="rounded-3xl bg-white border border-slate-200 p-5 space-y-3 shadow-sm"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div
                      className={`h-11 w-11 rounded-2xl border flex items-center justify-center ${vehicleBadgeTone(
                        c.vehicleType
                      )}`}
                    >
                      <VehicleIcon type={c.vehicleType} size={20} />
                    </div>
                    <div>
                      <p className="text-sm font-black text-[#061838]">{c.name}</p>
                      <p className="text-[11px] text-slate-500">{c.phone}</p>
                    </div>
                  </div>
                  <button
                    onClick={() => handleDeleteCaptain(c.id)}
                    className="p-1.5 text-slate-400 hover:text-rose-600"
                    aria-label="Remove captain"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>

                <div className="flex items-center justify-between text-xs bg-slate-50 rounded-xl px-3 py-2">
                  <span className="font-semibold text-slate-700">{c.vehicleModel}</span>
                  <span className="font-mono font-bold text-[#061838]">{c.vehicleNumber}</span>
                </div>

                <div className="flex items-center justify-between text-xs">
                  <span className="inline-flex items-center gap-1 font-bold text-slate-800">
                    <Star size={12} className="fill-[#E89D24] text-[#E89D24]" />
                    {c.rating.toFixed(1)} · {c.tripsCount} trips
                  </span>
                  <button
                    onClick={() => handleToggleCaptain(c)}
                    className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-bold transition ${
                      c.isOnline
                        ? "bg-emerald-100 text-emerald-800 hover:bg-emerald-200"
                        : "bg-slate-200 text-slate-600 hover:bg-slate-300"
                    }`}
                  >
                    <Power size={11} />
                    {c.isOnline ? "Online" : "Offline"}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 4: RIDES */}
      {tab === "rides" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                value={rideSearch}
                onChange={(e) => setRideSearch(e.target.value)}
                placeholder="Search booking code, rider, route..."
                className="rounded-xl border border-slate-300 bg-white pl-9 pr-3 py-2 text-xs outline-none focus:border-[#061838] w-64"
              />
            </div>
            <select
              value={rideStatusFilter}
              onChange={(e) => setRideStatusFilter(e.target.value)}
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold outline-none"
            >
              <option value="ALL">All Statuses</option>
              {RIDE_STATUS_LIST.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>

          <div className="rounded-3xl bg-white border border-slate-200 overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-slate-50 text-slate-500 uppercase tracking-wider text-[10px]">
                  <tr>
                    <th className="text-left px-5 py-3">Booking</th>
                    <th className="text-left px-5 py-3">Rider</th>
                    <th className="text-left px-5 py-3">Route</th>
                    <th className="text-left px-5 py-3">Captain</th>
                    <th className="text-right px-5 py-3">Fare</th>
                    <th className="text-right px-5 py-3">Override Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {rides.map((r) => (
                    <tr key={r.id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3.5">
                        <p className="font-mono font-bold text-[#061838]">{r.bookingCode}</p>
                        <p className="text-[10px] text-slate-400">{formatDateTime(r.createdAt)}</p>
                      </td>
                      <td className="px-5 py-3.5 font-semibold text-slate-800">{r.riderName}</td>
                      <td className="px-5 py-3.5 text-slate-600 max-w-[230px] truncate">
                        {r.pickup.name || r.pickup.address} → {r.drop.name || r.drop.address}
                      </td>
                      <td className="px-5 py-3.5 text-slate-700">
                        {r.captain?.name || "Unassigned"}
                      </td>
                      <td className="px-5 py-3.5 text-right font-black text-[#061838]">
                        {formatINR(r.fare)}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <select
                          value={r.status}
                          onChange={(e) =>
                            handleUpdateRideStatus(r.id, e.target.value as RideStatus)
                          }
                          className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-bold text-[#061838]"
                        >
                          {RIDE_STATUS_LIST.map((st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ))}
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: PROMOS */}
      {tab === "promos" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-black text-[#061838]">
              Promo Codes &amp; Coupons ({promos.length})
            </h2>
            <button
              onClick={() => setShowAddPromo((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-2xl bg-[#E89D24] hover:bg-[#d88e1b] text-[#061838] font-black px-4 py-2.5 text-xs transition"
            >
              <Plus size={15} /> Create Promo
            </button>
          </div>

          {showAddPromo && (
            <form
              onSubmit={handleCreatePromo}
              className="rounded-3xl bg-white border border-slate-200 p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 shadow-sm"
            >
              <input
                required
                placeholder="Code (e.g. YARA100)"
                value={newPromo.code}
                onChange={(e) => setNewPromo({ ...newPromo, code: e.target.value.toUpperCase() })}
                className="rounded-xl border border-slate-300 px-3 py-2 text-xs font-mono uppercase outline-none"
              />
              <input
                required
                placeholder="Title (e.g. Flat ₹40 Off)"
                value={newPromo.title}
                onChange={(e) => setNewPromo({ ...newPromo, title: e.target.value })}
                className="rounded-xl border border-slate-300 px-3 py-2 text-xs outline-none"
              />
              <input
                required
                placeholder="Description"
                value={newPromo.description}
                onChange={(e) => setNewPromo({ ...newPromo, description: e.target.value })}
                className="rounded-xl border border-slate-300 px-3 py-2 text-xs outline-none sm:col-span-2"
              />
              <select
                value={newPromo.discountType}
                onChange={(e) =>
                  setNewPromo({ ...newPromo, discountType: e.target.value as "flat" | "percent" })
                }
                className="rounded-xl border border-slate-300 px-3 py-2 text-xs font-bold bg-white outline-none"
              >
                <option value="flat">Flat ₹ Off</option>
                <option value="percent">Percent % Off</option>
              </select>
              <input
                required
                type="number"
                placeholder="Value"
                value={newPromo.value}
                onChange={(e) => setNewPromo({ ...newPromo, value: e.target.value })}
                className="rounded-xl border border-slate-300 px-3 py-2 text-xs outline-none"
              />
              <input
                required
                type="number"
                placeholder="Max Discount ₹"
                value={newPromo.maxDiscount}
                onChange={(e) => setNewPromo({ ...newPromo, maxDiscount: e.target.value })}
                className="rounded-xl border border-slate-300 px-3 py-2 text-xs outline-none"
              />
              <input
                required
                type="number"
                placeholder="Min Fare ₹"
                value={newPromo.minFare}
                onChange={(e) => setNewPromo({ ...newPromo, minFare: e.target.value })}
                className="rounded-xl border border-slate-300 px-3 py-2 text-xs outline-none"
              />
              <button
                type="submit"
                className="sm:col-span-2 lg:col-span-4 rounded-xl bg-[#061838] text-white font-bold py-2.5 text-xs"
              >
                Publish Promo Code
              </button>
            </form>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {promos.map((p) => (
              <div
                key={p.code}
                className="rounded-3xl bg-white border border-dashed border-[#E89D24] p-5 space-y-2 shadow-sm"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono font-black text-sm text-[#061838] bg-amber-50 border border-[#E89D24]/60 px-3 py-1 rounded-lg">
                    {p.code}
                  </span>
                  <button
                    onClick={() => handleDeletePromo(p.code)}
                    className="p-1.5 text-slate-400 hover:text-rose-600"
                    aria-label="Delete promo"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
                <p className="text-sm font-bold text-[#061838]">{p.title}</p>
                <p className="text-xs text-slate-600">{p.description}</p>
                <p className="text-[11px] font-semibold text-slate-500 pt-1">
                  {p.discountType === "flat" ? `₹${p.value} flat` : `${p.value}% (max ₹${p.maxDiscount})`} · Min fare ₹{p.minFare}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 6: LIVE PRICING */}
      {tab === "pricing" && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {vehicles.map((v) => {
            const draft = pricingDraft[v.type] || v;
            const updateField = (field: keyof VehicleConfig, value: string) => {
              setPricingDraft((prev) => ({
                ...prev,
                [v.type]: { ...draft, [field]: Number(value) },
              }));
            };
            return (
              <div
                key={v.type}
                className="rounded-3xl bg-white border border-slate-200 p-5 space-y-4 shadow-sm"
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`h-11 w-11 rounded-2xl border flex items-center justify-center ${vehicleBadgeTone(
                      v.type
                    )}`}
                  >
                    <VehicleIcon type={v.type} size={20} />
                  </div>
                  <div>
                    <h3 className="text-sm font-black text-[#061838]">{v.name}</h3>
                    <p className="text-[11px] text-slate-500">{v.tagline}</p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5 text-xs">
                  {[
                    { key: "baseFare", label: "Base Fare (₹)" },
                    { key: "perKm", label: "Per km (₹)" },
                    { key: "perMin", label: "Per min (₹)" },
                    { key: "minFare", label: "Min Fare (₹)" },
                    { key: "avgSpeedKmh", label: "Avg Speed (km/h)" },
                    { key: "etaBaseMin", label: "Base ETA (min)" },
                  ].map((f) => (
                    <label key={f.key} className="space-y-1 block">
                      <span className="text-[10px] font-bold text-slate-500 uppercase">
                        {f.label}
                      </span>
                      <input
                        type="number"
                        step="0.5"
                        value={draft[f.key as keyof VehicleConfig] as number}
                        onChange={(e) => updateField(f.key as keyof VehicleConfig, e.target.value)}
                        className="w-full rounded-xl border border-slate-300 px-3 py-1.5 font-bold text-[#061838] outline-none focus:border-[#061838]"
                      />
                    </label>
                  ))}
                </div>

                <button
                  disabled={savingPricing === v.type}
                  onClick={() => handleSavePricing(v.type)}
                  className="w-full rounded-2xl bg-[#061838] hover:bg-[#0E244D] text-white font-bold py-2.5 text-xs transition"
                >
                  {savingPricing === v.type ? "Saving..." : `Save ${v.name} Pricing`}
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* TAB 7: TRANSACTIONS LEDGER */}
      {tab === "transactions" && (
        <div className="rounded-3xl bg-white border border-slate-200 overflow-hidden shadow-sm">
          <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
            <h2 className="text-base font-black text-[#061838]">Platform Wallet Ledger</h2>
            <span className="text-xs text-slate-400 font-semibold">
              {transactions.length} entries
            </span>
          </div>
          <div className="divide-y divide-slate-100">
            {transactions.map((txn) => (
              <div key={txn.id} className="px-6 py-4 flex items-center gap-3.5">
                <div
                  className={`h-10 w-10 rounded-xl flex items-center justify-center shrink-0 ${
                    txn.type === "credit"
                      ? "bg-emerald-100 text-emerald-700"
                      : "bg-slate-100 text-slate-700"
                  }`}
                >
                  {txn.type === "credit" ? (
                    <ArrowDownLeft size={18} />
                  ) : (
                    <ArrowUpRight size={18} />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold text-[#061838] truncate">{txn.title}</p>
                  <p className="text-xs text-slate-500 truncate">
                    {txn.userName} ({txn.userEmail}) · {txn.subtitle} ·{" "}
                    {formatDateTime(txn.createdAt)}
                  </p>
                </div>
                <span
                  className={`text-sm font-black shrink-0 ${
                    txn.type === "credit" ? "text-emerald-700" : "text-[#061838]"
                  }`}
                >
                  {txn.type === "credit" ? "+" : "-"}
                  {formatINR(txn.amount)}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
