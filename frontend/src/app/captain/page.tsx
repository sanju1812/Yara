"use client";

import { useEffect, useState } from "react";
import {
  CheckCircle2,
  IndianRupee,
  Loader2,
  MapPin,
  Power,
  ShieldCheck,
  Star,
  TrendingUp,
} from "lucide-react";
import { api } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { CaptainProfile, Ride } from "@/types";
import { formatINR } from "@/lib/utils";
import { VehicleIcon, vehicleBadgeTone } from "@/components/VehicleIcon";

export default function CaptainPage() {
  const { notify } = useAuth();
  const [captain, setCaptain] = useState<CaptainProfile | null>(null);
  const [requests, setRequests] = useState<Ride[]>([]);
  const [stats, setStats] = useState({
    todayEarnings: 0,
    completedTrips: 0,
    rating: 4.9,
    acceptanceRate: 96,
  });
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = async () => {
    try {
      const data = await api.getCaptainDashboard();
      setCaptain(data.captain);
      setRequests(data.pendingRequests);
      setStats(data.stats);
    } catch (err) {
      notify(err instanceof Error ? err.message : "Could not load captain portal", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    const timer = setInterval(load, 5000);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const toggleOnline = async () => {
    if (!captain) return;
    try {
      const { captain: updated } = await api.setCaptainOnline(!captain.isOnline);
      setCaptain(updated);
      notify(updated.isOnline ? "You are now Online and receiving rides" : "You are now Offline", "info");
    } catch (err) {
      notify(err instanceof Error ? err.message : "Failed to toggle status", "error");
    }
  };

  const handleAccept = async (id: string) => {
    setBusyId(id);
    try {
      await api.captainAcceptRide(id);
      notify("Ride accepted! Heading to pickup.", "success");
      await load();
    } catch (err) {
      notify(err instanceof Error ? err.message : "Could not accept ride", "error");
    } finally {
      setBusyId(null);
    }
  };

  const handleComplete = async (id: string) => {
    setBusyId(id);
    try {
      await api.captainCompleteRide(id);
      notify("Trip marked complete!", "success");
      await load();
    } catch (err) {
      notify(err instanceof Error ? err.message : "Could not complete ride", "error");
    } finally {
      setBusyId(null);
    }
  };

  if (loading) {
    return (
      <div className="py-24 flex items-center justify-center gap-2 text-slate-500 text-sm font-semibold">
        <Loader2 size={20} className="animate-spin text-amber-500" />
        Loading Captain Portal...
      </div>
    );
  }

  return (
    <div className="max-w-5xl w-full mx-auto px-4 sm:px-6 py-8 space-y-6">
      {/* Header card */}
      <div className="rounded-3xl bg-[#1E3A8A] text-white p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-float">
        <div className="flex items-center gap-4">
          <div className="h-14 w-14 rounded-2xl bg-amber-400 text-slate-950 flex items-center justify-center shrink-0">
            <ShieldCheck size={28} />
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-amber-400">
              Yara Captain Portal
            </p>
            <h1 className="text-2xl font-black">{captain?.name}</h1>
            <p className="text-xs text-slate-300">
              {captain?.vehicleModel} · {captain?.vehicleNumber}
            </p>
          </div>
        </div>

        <button
          onClick={toggleOnline}
          className={`inline-flex items-center justify-center gap-2 rounded-2xl px-5 py-3 text-sm font-black transition ${
            captain?.isOnline
              ? "bg-emerald-500 hover:bg-emerald-400 text-slate-950"
              : "bg-white/15 hover:bg-white/25 text-white border border-white/20"
          }`}
        >
          <Power size={16} />
          {captain?.isOnline ? "Online · Taking Rides" : "Offline · Go Online"}
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-white border border-slate-200 p-4 shadow-sm">
          <p className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
            <IndianRupee size={13} className="text-emerald-600" /> Today
          </p>
          <p className="text-2xl font-black text-slate-900 mt-1">{formatINR(stats.todayEarnings)}</p>
        </div>
        <div className="rounded-2xl bg-white border border-slate-200 p-4 shadow-sm">
          <p className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
            <CheckCircle2 size={13} className="text-sky-600" /> Trips
          </p>
          <p className="text-2xl font-black text-slate-900 mt-1">{stats.completedTrips}</p>
        </div>
        <div className="rounded-2xl bg-white border border-slate-200 p-4 shadow-sm">
          <p className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
            <Star size={13} className="text-amber-500" /> Rating
          </p>
          <p className="text-2xl font-black text-slate-900 mt-1">{stats.rating.toFixed(1)}</p>
        </div>
        <div className="rounded-2xl bg-white border border-slate-200 p-4 shadow-sm">
          <p className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
            <TrendingUp size={13} className="text-amber-600" /> Acceptance
          </p>
          <p className="text-2xl font-black text-slate-900 mt-1">{stats.acceptanceRate}%</p>
        </div>
      </div>

      {/* Incoming requests */}
      <div className="rounded-3xl bg-white border border-slate-200 overflow-hidden shadow-sm">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <h2 className="text-base font-black text-slate-900">Live Ride Requests</h2>
          <span className="rounded-full bg-amber-100 text-amber-900 px-3 py-0.5 text-xs font-bold">
            {requests.length} active
          </span>
        </div>

        {requests.length === 0 ? (
          <div className="p-12 text-center space-y-2">
            <MapPin size={28} className="mx-auto text-slate-300" />
            <p className="text-sm font-bold text-slate-700">No live ride requests right now</p>
            <p className="text-xs text-slate-500">
              Book a ride from the main Book Ride page to see it appear here in real time.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {requests.map((ride) => (
              <div
                key={ride.id}
                className="p-5 flex flex-col sm:flex-row sm:items-center gap-4"
              >
                <div
                  className={`h-11 w-11 rounded-xl border flex items-center justify-center shrink-0 ${vehicleBadgeTone(
                    ride.vehicleType
                  )}`}
                >
                  <VehicleIcon type={ride.vehicleType} size={20} />
                </div>

                <div className="flex-1 min-w-0 space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-black text-slate-900">{ride.riderName}</span>
                    <span className="text-xs font-mono text-slate-400">{ride.bookingCode}</span>
                  </div>
                  <p className="text-xs text-slate-600 truncate">
                    {ride.pickup.name || ride.pickup.address} → {ride.drop.name || ride.drop.address}
                  </p>
                  <p className="text-[11px] font-semibold text-slate-500">
                    {ride.distanceKm} km · Est. captain payout {formatINR(Math.round(ride.fare * 0.82))}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    disabled={busyId === ride.id}
                    onClick={() => handleAccept(ride.id)}
                    className="rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black px-4 py-2 text-xs transition"
                  >
                    Accept
                  </button>
                  <button
                    disabled={busyId === ride.id}
                    onClick={() => handleComplete(ride.id)}
                    className="rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold px-4 py-2 text-xs transition"
                  >
                    Complete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
