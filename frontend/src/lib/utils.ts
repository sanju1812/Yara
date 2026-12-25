import { RideStatus } from "@/types";

export function formatINR(amount: number): string {
  return `₹${Math.round(amount).toLocaleString("en-IN")}`;
}

export function formatDateTime(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatShortTime(iso: string): string {
  return new Date(iso).toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

export const RIDE_STATUS_META: Record<
  RideStatus,
  { label: string; badgeClass: string; subtitle: string }
> = {
  SEARCHING: {
    label: "Finding Captain",
    badgeClass: "bg-amber-100 text-amber-800 border-amber-200",
    subtitle: "Matching you with the nearest available captain",
  },
  DRIVER_ASSIGNED: {
    label: "Captain Assigned",
    badgeClass: "bg-sky-100 text-sky-800 border-sky-200",
    subtitle: "Your captain accepted and is preparing to start",
  },
  ARRIVING: {
    label: "Arriving",
    badgeClass: "bg-indigo-100 text-indigo-800 border-indigo-200",
    subtitle: "Your captain is heading toward your pickup point",
  },
  ARRIVED: {
    label: "Captain Arrived",
    badgeClass: "bg-emerald-100 text-emerald-800 border-emerald-200",
    subtitle: "Meet your captain and share the 4-digit OTP",
  },
  IN_PROGRESS: {
    label: "On the Way",
    badgeClass: "bg-amber-400/25 text-slate-900 border-amber-400",
    subtitle: "Sit back and enjoy your Yara ride",
  },
  COMPLETED: {
    label: "Completed",
    badgeClass: "bg-emerald-100 text-emerald-800 border-emerald-200",
    subtitle: "You have arrived safely at your destination",
  },
  CANCELLED: {
    label: "Cancelled",
    badgeClass: "bg-rose-100 text-rose-700 border-rose-200",
    subtitle: "This ride was cancelled",
  },
};
