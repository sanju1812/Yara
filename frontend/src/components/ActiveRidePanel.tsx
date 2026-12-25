"use client";

import { useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  ChevronRight,
  Clock,
  Loader2,
  Phone,
  Share2,
  ShieldAlert,
  Star,
  XCircle,
} from "lucide-react";
import { Ride } from "@/types";
import { RIDE_STATUS_META, formatINR, formatShortTime } from "@/lib/utils";
import { VehicleIcon, vehicleBadgeTone } from "./VehicleIcon";

interface ActiveRidePanelProps {
  ride: Ride;
  onAdvance: () => Promise<void>;
  onCancel: (reason: string) => Promise<void>;
  onRate: (rating: number, feedback: string) => Promise<void>;
  onDone: () => void;
  onNotify: (msg: string, type?: "success" | "error" | "info") => void;
}

const STEPS = [
  { key: "SEARCHING", label: "Search" },
  { key: "DRIVER_ASSIGNED", label: "Matched" },
  { key: "ARRIVED", label: "Arrived" },
  { key: "IN_PROGRESS", label: "Riding" },
  { key: "COMPLETED", label: "Done" },
];

const CANCEL_REASONS = [
  "Captain is taking too long",
  "Booked by mistake",
  "Changed my plans",
  "Found another ride",
];

function stepIndex(status: Ride["status"]): number {
  switch (status) {
    case "SEARCHING":
      return 0;
    case "DRIVER_ASSIGNED":
    case "ARRIVING":
      return 1;
    case "ARRIVED":
      return 2;
    case "IN_PROGRESS":
      return 3;
    case "COMPLETED":
      return 4;
    default:
      return 0;
  }
}

export function ActiveRidePanel({
  ride,
  onAdvance,
  onCancel,
  onRate,
  onDone,
  onNotify,
}: ActiveRidePanelProps) {
  const [advancing, setAdvancing] = useState(false);
  const [showCancel, setShowCancel] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [rating, setRating] = useState(5);
  const [feedback, setFeedback] = useState("");
  const [ratingSubmitting, setRatingSubmitting] = useState(false);

  const meta = RIDE_STATUS_META[ride.status];
  const currentIdx = stepIndex(ride.status);

  const handleAdvance = async () => {
    setAdvancing(true);
    try {
      await onAdvance();
    } finally {
      setAdvancing(false);
    }
  };

  const handleCancel = async (reason: string) => {
    setCancelling(true);
    try {
      await onCancel(reason);
      setShowCancel(false);
    } finally {
      setCancelling(false);
    }
  };

  const handleRate = async () => {
    setRatingSubmitting(true);
    try {
      await onRate(rating, feedback);
      onDone();
    } finally {
      setRatingSubmitting(false);
    }
  };

  const handleShare = () => {
    const shareText = `Track my Yara ride ${ride.bookingCode}: ${ride.pickup.name || "Pickup"} to ${
      ride.drop.name || "Drop"
    }${ride.captain ? ` with ${ride.captain.name} (${ride.captain.vehicleNumber})` : ""}.`;
    navigator.clipboard?.writeText(shareText).catch(() => {});
    onNotify("Trip tracking summary copied to clipboard", "success");
  };

  return (
    <div className="flex flex-col h-full bg-white lg:rounded-none lg:border-r lg:border-slate-200/80 overflow-hidden">
      {/* Status Banner */}
      <div className="bg-[#1E3A8A] text-white px-5 pt-5 pb-4">
        <div className="flex items-center justify-between gap-2 mb-2">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${meta.badgeClass}`}
          >
            {ride.status !== "COMPLETED" && ride.status !== "CANCELLED" && (
              <span className="h-1.5 w-1.5 rounded-full bg-current animate-ping" />
            )}
            {meta.label}
          </span>
          <span className="text-xs font-mono font-bold text-slate-300">{ride.bookingCode}</span>
        </div>

        <h2 className="text-lg font-black tracking-tight">{meta.subtitle}</h2>

        {typeof ride.driverEtaMin === "number" &&
          ride.status !== "COMPLETED" &&
          ride.status !== "CANCELLED" && (
            <div className="mt-2 flex items-center gap-2 text-xs text-amber-300 font-semibold">
              <Clock size={14} />
              {ride.status === "IN_PROGRESS"
                ? `Arriving in ~${ride.driverEtaMin} min (${ride.progressPercent}% complete)`
                : ride.driverEtaMin === 0
                ? "Captain is waiting at your pickup spot"
                : `Captain arriving in ~${ride.driverEtaMin} min`}
            </div>
          )}

        {/* Step progress */}
        <div className="mt-4 grid grid-cols-5 gap-1.5">
          {STEPS.map((step, i) => (
            <div key={step.key} className="space-y-1">
              <div
                className={`h-1.5 rounded-full transition-all ${
                  i <= currentIdx ? "bg-amber-400" : "bg-slate-700"
                }`}
              />
              <p
                className={`text-[10px] font-bold text-center ${
                  i <= currentIdx ? "text-amber-300" : "text-slate-500"
                }`}
              >
                {step.label}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 overflow-y-auto yara-scroll p-5 space-y-4 bg-[#FFFBF2]">
        {/* OTP Card */}
        {(ride.status === "DRIVER_ASSIGNED" ||
          ride.status === "ARRIVING" ||
          ride.status === "ARRIVED") && (
          <div className="rounded-2xl bg-amber-50 border border-amber-300 p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-amber-800">
                Start Ride OTP
              </p>
              <p className="text-[11px] text-slate-600 mt-0.5">
                Share this PIN only after boarding
              </p>
            </div>
            <div className="flex gap-1.5">
              {ride.otp.split("").map((digit, i) => (
                <span
                  key={i}
                  className="h-10 w-8 rounded-xl bg-slate-900 text-amber-400 font-black text-lg flex items-center justify-center shadow-sm"
                >
                  {digit}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Captain Card */}
        {ride.captain ? (
          <div className="rounded-2xl border border-slate-200 p-4 space-y-3">
            <div className="flex items-center gap-3">
              <div className="h-12 w-12 rounded-2xl bg-slate-900 text-amber-400 font-black text-base flex items-center justify-center shrink-0">
                {ride.captain.name
                  .split(" ")
                  .map((n) => n[0])
                  .slice(0, 2)
                  .join("")}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-black text-slate-900 truncate">{ride.captain.name}</p>
                <p className="text-xs text-slate-500 flex items-center gap-1.5">
                  <span className="inline-flex items-center gap-0.5 font-bold text-slate-800">
                    <Star size={12} className="fill-amber-400 text-amber-400" />
                    {ride.captain.rating.toFixed(1)}
                  </span>
                  <span>·</span>
                  <span>{ride.captain.tripsCount.toLocaleString()} trips</span>
                </p>
              </div>
              <div
                className={`h-10 w-10 rounded-xl border flex items-center justify-center ${vehicleBadgeTone(
                  ride.vehicleType
                )}`}
              >
                <VehicleIcon type={ride.vehicleType} size={18} />
              </div>
            </div>

            <div className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 text-xs">
              <span className="font-semibold text-slate-700">{ride.captain.vehicleModel}</span>
              <span className="font-mono font-black bg-white border border-slate-300 px-2 py-0.5 rounded-md text-slate-900">
                {ride.captain.vehicleNumber}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <a
                href={`tel:${ride.captain.phone.replace(/\s+/g, "")}`}
                className="flex items-center justify-center gap-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 py-2 text-xs font-bold text-slate-800 transition"
              >
                <Phone size={14} /> Call
              </a>
              <button
                type="button"
                onClick={handleShare}
                className="flex items-center justify-center gap-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 py-2 text-xs font-bold text-slate-800 transition"
              >
                <Share2 size={14} /> Share
              </button>
              <button
                type="button"
                onClick={() =>
                  onNotify("SOS alert preview triggered. Emergency contacts notified.", "error")
                }
                className="flex items-center justify-center gap-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-200 py-2 text-xs font-bold text-rose-700 transition"
              >
                <ShieldAlert size={14} /> SOS
              </button>
            </div>
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-amber-300 bg-amber-50/40 p-5 flex flex-col items-center text-center gap-2">
            <Loader2 size={26} className="animate-spin text-amber-500" />
            <p className="text-sm font-bold text-slate-900">Connecting with nearby captains...</p>
            <p className="text-xs text-slate-500">Usually takes under 15 seconds</p>
          </div>
        )}

        {/* Route summary */}
        <div className="rounded-2xl border border-slate-200 p-4 space-y-3">
          <div className="flex items-start gap-2.5">
            <span className="h-3 w-3 rounded-full bg-slate-950 ring-2 ring-amber-400 mt-1 shrink-0" />
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Pickup
              </p>
              <p className="text-xs font-semibold text-slate-900 truncate">
                {ride.pickup.name || ride.pickup.address}
              </p>
            </div>
          </div>
          <div className="flex items-start gap-2.5">
            <span className="h-3 w-3 rounded-[3px] bg-amber-400 ring-2 ring-slate-900 mt-1 shrink-0" />
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Drop-off
              </p>
              <p className="text-xs font-semibold text-slate-900 truncate">
                {ride.drop.name || ride.drop.address}
              </p>
            </div>
          </div>
          <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
            <span className="text-slate-500">
              {ride.distanceKm} km · {ride.paymentMethod.toUpperCase()}
            </span>
            <span className="text-base font-black text-slate-900">{formatINR(ride.fare)}</span>
          </div>
        </div>

        {/* Completed Rating View */}
        {ride.status === "COMPLETED" && (
          <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-4 space-y-3">
            <div className="flex items-center gap-2 text-emerald-800 font-bold text-sm">
              <CheckCircle2 size={18} />
              Trip Completed! Rate your captain
            </div>
            <div className="flex items-center justify-center gap-2">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRating(star)}
                  className="p-1 transition hover:scale-110"
                >
                  <Star
                    size={26}
                    className={
                      star <= rating
                        ? "fill-amber-400 text-amber-400"
                        : "text-slate-300"
                    }
                  />
                </button>
              ))}
            </div>
            <textarea
              value={feedback}
              onChange={(e) => setFeedback(e.target.value)}
              placeholder="Leave a compliment or note (optional)"
              rows={2}
              className="w-full rounded-xl border border-emerald-200 bg-white px-3 py-2 text-xs outline-none focus:border-emerald-500"
            />
            <button
              type="button"
              onClick={handleRate}
              disabled={ratingSubmitting}
              className="w-full rounded-xl bg-slate-900 hover:bg-slate-800 text-white py-2.5 text-xs font-bold transition"
            >
              {ratingSubmitting ? "Saving..." : "Submit Rating & Book Another"}
            </button>
          </div>
        )}

        {/* Cancel options */}
        {showCancel && (
          <div className="rounded-2xl bg-rose-50 border border-rose-200 p-3.5 space-y-2">
            <p className="text-xs font-bold text-rose-800 flex items-center gap-1.5">
              <AlertTriangle size={14} /> Select cancellation reason
            </p>
            {CANCEL_REASONS.map((reason) => (
              <button
                key={reason}
                type="button"
                disabled={cancelling}
                onClick={() => handleCancel(reason)}
                className="w-full text-left rounded-xl bg-white hover:bg-rose-100 border border-rose-100 px-3 py-2 text-xs font-medium text-slate-800 transition"
              >
                {reason}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setShowCancel(false)}
              className="w-full text-center text-xs font-semibold text-slate-500 pt-1"
            >
              Keep my ride
            </button>
          </div>
        )}

        {/* Live Timeline */}
        <div className="space-y-2">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Trip Timeline
          </p>
          <div className="space-y-2">
            {[...ride.events].reverse().map((ev, idx) => (
              <div key={`${ev.status}-${idx}`} className="flex items-start gap-2.5 text-xs">
                <span className="h-2 w-2 rounded-full bg-amber-400 mt-1.5 shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-slate-800">{ev.message}</p>
                </div>
                <span className="text-[10px] text-slate-400 shrink-0">
                  {formatShortTime(ev.timestamp)}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Footer Actions */}
      {ride.status !== "COMPLETED" && ride.status !== "CANCELLED" && (
        <div className="border-t border-slate-200 p-4 space-y-2 bg-white">
          <button
            type="button"
            disabled={advancing}
            onClick={handleAdvance}
            className="w-full rounded-2xl bg-slate-900 hover:bg-slate-800 text-white py-3 text-xs font-bold flex items-center justify-center gap-1.5 transition"
          >
            {advancing ? (
              <Loader2 size={14} className="animate-spin" />
            ) : (
              <>
                Simulate Next Step
                <ChevronRight size={15} />
              </>
            )}
          </button>

          {ride.status !== "IN_PROGRESS" && (
            <button
              type="button"
              onClick={() => setShowCancel((prev) => !prev)}
              className="w-full rounded-2xl border border-rose-200 hover:bg-rose-50 text-rose-600 py-2.5 text-xs font-bold flex items-center justify-center gap-1.5 transition"
            >
              <XCircle size={14} />
              Cancel Ride
            </button>
          )}
        </div>
      )}

      {ride.status === "CANCELLED" && (
        <div className="border-t border-slate-200 p-4 bg-white">
          <button
            type="button"
            onClick={onDone}
            className="w-full rounded-2xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black py-3 text-sm transition"
          >
            Book a New Ride
          </button>
        </div>
      )}
    </div>
  );
}
