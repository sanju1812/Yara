"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Clock,
  Loader2,
  MapPin,
  Receipt,
  Star,
  X,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { api } from "@/lib/api";
import { Ride } from "@/types";
import { RIDE_STATUS_META, formatDateTime, formatINR } from "@/lib/utils";
import { VehicleIcon, vehicleBadgeTone } from "@/components/VehicleIcon";

const FILTERS = ["ALL", "COMPLETED", "IN_PROGRESS", "CANCELLED"] as const;

export default function RidesPage() {
  const { user, setAuthModalOpen, notify } = useAuth();
  const [rides, setRides] = useState<Ride[]>([]);
  const [filter, setFilter] = useState<string>("ALL");
  const [loading, setLoading] = useState(false);
  const [selectedReceipt, setSelectedReceipt] = useState<Ride | null>(null);

  useEffect(() => {
    if (!user) return;
    setLoading(true);
    api
      .getRides(filter)
      .then((res) => setRides(res.rides))
      .catch((err) => notify(err.message, "error"))
      .finally(() => setLoading(false));
  }, [user, filter, notify]);

  if (!user) {
    return (
      <div className="max-w-lg mx-auto px-4 py-20 text-center space-y-4">
        <div className="h-14 w-14 rounded-2xl bg-slate-900 text-amber-400 flex items-center justify-center mx-auto">
          <Clock size={26} />
        </div>
        <h1 className="text-2xl font-black text-slate-900">Your Ride History</h1>
        <p className="text-sm text-slate-500">
          Sign in to view all your past trips, fare receipts, and active bookings.
        </p>
        <button
          onClick={() => setAuthModalOpen(true)}
          className="rounded-2xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black px-6 py-3 text-sm transition"
        >
          Sign In / Try Demo Rider
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-5xl w-full mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black tracking-tight text-slate-900">My Rides</h1>
          <p className="text-sm text-slate-500 mt-1">
            Review past trips, receipts, and captain ratings
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {FILTERS.map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`rounded-full px-4 py-1.5 text-xs font-bold border transition ${
                filter === f
                  ? "bg-[#1E3A8A] text-white border-[#1E3A8A]"
                  : "bg-white text-[#4B5563] border-[#F1E6CE] hover:border-[#1E3A8A]"
              }`}
            >
              {f === "ALL" ? "All Rides" : f.replace("_", " ")}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="py-20 flex items-center justify-center gap-2 text-slate-500 text-sm font-semibold">
          <Loader2 size={20} className="animate-spin text-amber-500" />
          Loading your rides...
        </div>
      ) : rides.length === 0 ? (
        <div className="rounded-3xl bg-white border border-slate-200 p-12 text-center space-y-3">
          <MapPin size={28} className="mx-auto text-slate-300" />
          <p className="text-base font-bold text-slate-800">No rides found</p>
          <p className="text-xs text-slate-500">Ready to head out? Book your next ride in seconds.</p>
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-2xl bg-slate-900 text-white px-5 py-2.5 text-xs font-bold hover:bg-slate-800"
          >
            Book a Ride <ArrowRight size={14} />
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {rides.map((ride) => {
            const meta = RIDE_STATUS_META[ride.status];
            return (
              <div
                key={ride.id}
                className="rounded-3xl bg-white border border-slate-200 p-5 hover:border-slate-300 transition shadow-sm flex flex-col md:flex-row md:items-center gap-4"
              >
                <div
                  className={`h-12 w-12 rounded-2xl border flex items-center justify-center shrink-0 ${vehicleBadgeTone(
                    ride.vehicleType
                  )}`}
                >
                  <VehicleIcon type={ride.vehicleType} size={22} />
                </div>

                <div className="flex-1 min-w-0 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-black text-slate-900">{ride.vehicleName}</span>
                    <span className="text-xs font-mono text-slate-400">{ride.bookingCode}</span>
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${meta.badgeClass}`}
                    >
                      {meta.label}
                    </span>
                  </div>

                  <p className="text-xs font-medium text-slate-700 truncate">
                    <span className="font-bold text-emerald-700">From:</span>{" "}
                    {ride.pickup.name || ride.pickup.address}{" "}
                    <span className="text-slate-400 mx-1">→</span>{" "}
                    <span className="font-bold text-amber-700">To:</span>{" "}
                    {ride.drop.name || ride.drop.address}
                  </p>

                  <p className="text-[11px] text-slate-500 flex flex-wrap items-center gap-2">
                    <span>{formatDateTime(ride.createdAt)}</span>
                    <span>·</span>
                    <span>{ride.distanceKm} km</span>
                    <span>·</span>
                    <span>{ride.paymentMethod.toUpperCase()}</span>
                    {ride.rating && (
                      <>
                        <span>·</span>
                        <span className="inline-flex items-center gap-0.5 font-bold text-slate-800">
                          <Star size={11} className="fill-amber-400 text-amber-400" />
                          {ride.rating}.0
                        </span>
                      </>
                    )}
                  </p>
                </div>

                <div className="flex md:flex-col items-center md:items-end justify-between gap-2 shrink-0">
                  <span className="text-xl font-black text-slate-900">
                    {formatINR(ride.fare)}
                  </span>
                  <button
                    onClick={() => setSelectedReceipt(ride)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-700 transition"
                  >
                    <Receipt size={13} />
                    Receipt
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Receipt Modal */}
      {selectedReceipt && (
        <div className="fixed inset-0 z-[1100] flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-3xl bg-white shadow-float border border-slate-200 overflow-hidden">
            <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between">
              <div>
                <p className="text-xs font-bold text-amber-400 uppercase tracking-wider">
                  Trip Receipt
                </p>
                <h2 className="text-lg font-black">{selectedReceipt.bookingCode}</h2>
              </div>
              <button
                onClick={() => setSelectedReceipt(null)}
                className="h-8 w-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center"
              >
                <X size={16} />
              </button>
            </div>

            <div className="p-6 space-y-4 text-sm">
              <div className="space-y-2 pb-4 border-b border-slate-100">
                <p className="text-xs text-slate-500">
                  {formatDateTime(selectedReceipt.createdAt)} · {selectedReceipt.vehicleName}
                </p>
                <p className="font-semibold text-slate-900">
                  {selectedReceipt.pickup.name || selectedReceipt.pickup.address}
                </p>
                <p className="text-xs text-slate-400">to</p>
                <p className="font-semibold text-slate-900">
                  {selectedReceipt.drop.name || selectedReceipt.drop.address}
                </p>
              </div>

              <div className="space-y-2 text-xs">
                <div className="flex justify-between text-slate-600">
                  <span>Base fare</span>
                  <span className="font-semibold">{formatINR(selectedReceipt.baseFare)}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Distance fare ({selectedReceipt.distanceKm} km)</span>
                  <span className="font-semibold">{formatINR(selectedReceipt.distanceFare)}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Time fare ({selectedReceipt.durationMin} min)</span>
                  <span className="font-semibold">{formatINR(selectedReceipt.timeFare)}</span>
                </div>
                {selectedReceipt.discount > 0 && (
                  <div className="flex justify-between text-emerald-700 font-semibold">
                    <span>Promo discount ({selectedReceipt.promoCode})</span>
                    <span>-{formatINR(selectedReceipt.discount)}</span>
                  </div>
                )}
                <div className="pt-3 border-t border-slate-200 flex justify-between text-base font-black text-slate-900">
                  <span>Total Paid ({selectedReceipt.paymentMethod.toUpperCase()})</span>
                  <span>{formatINR(selectedReceipt.fare)}</span>
                </div>
              </div>

              <button
                onClick={() => window.print()}
                className="w-full rounded-2xl bg-slate-900 hover:bg-slate-800 text-white py-3 text-xs font-bold transition"
              >
                Print Receipt
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
