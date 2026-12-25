"use client";

import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  ArrowUpDown,
  BadgeCheck,
  BadgeIndianRupee,
  Banknote,
  Bell,
  Bike,
  Briefcase,
  Building2,
  Calendar,
  Car,
  Clock,
  CreditCard,
  Crosshair,
  Headphones,
  Home,
  Loader2,
  LocateFixed,
  MapPin,
  Plane,
  Plus,
  Route,
  Search,
  ShieldCheck,
  Smartphone,
  Tag,
  TrendingUp,
  Users,
  Wallet,
  X,
} from "lucide-react";
import {
  FareEstimate,
  LocationPoint,
  PaymentMethod,
  PromoCode,
  SavedPlace,
  VehicleType,
} from "@/types";
import { api } from "@/lib/api";
import { formatINR } from "@/lib/utils";
import { VehicleIcon, vehicleBadgeTone } from "./VehicleIcon";

interface BookingPanelProps {
  pickup: LocationPoint | null;
  drop: LocationPoint | null;
  estimates: FareEstimate[];
  distanceKm: number;
  surgeMultiplier: number;
  selectedVehicle: VehicleType;
  paymentMethod: PaymentMethod;
  promoCode: string;
  appliedPromo: { code: string; title: string } | null;
  promoError: string | null;
  promos: PromoCode[];
  savedPlaces: SavedPlace[];
  popularLocations: LocationPoint[];
  estimating: boolean;
  booking: boolean;
  pickMode: "pickup" | "drop" | null;
  scheduledAt: string;
  userName?: string;
  walletBalance?: number;
  onSelectPickup: (loc: LocationPoint | null) => void;
  onSelectDrop: (loc: LocationPoint | null) => void;
  onSwap: () => void;
  onSelectVehicle: (type: VehicleType) => void;
  onSelectPayment: (method: PaymentMethod) => void;
  onApplyPromo: (code: string) => void;
  onSetPickMode: (mode: "pickup" | "drop" | null) => void;
  onLocateMe: () => void;
  onSetScheduledAt: (val: string) => void;
  onBook: () => void;
  onNotify?: (msg: string, type?: "success" | "error" | "info") => void;
}

const PAYMENT_OPTIONS: { id: PaymentMethod; label: string; icon: typeof Wallet }[] = [
  { id: "upi", label: "UPI", icon: Smartphone },
  { id: "wallet", label: "Wallet", icon: Wallet },
  { id: "cash", label: "Cash", icon: Banknote },
  { id: "card", label: "Card", icon: CreditCard },
];

const TRUST_ITEMS = [
  { label: "Transparent Pricing", icon: BadgeIndianRupee },
  { label: "Live Ride Tracking", icon: MapPin },
  { label: "Multiple Payments", icon: CreditCard },
  { label: "24/7 Support", icon: Headphones },
  { label: "Verified Drivers", icon: ShieldCheck },
  { label: "No Hidden Charges", icon: BadgeCheck },
];

export function BookingPanel({
  pickup,
  drop,
  estimates,
  distanceKm,
  surgeMultiplier,
  selectedVehicle,
  paymentMethod,
  promoCode,
  appliedPromo,
  promoError,
  promos,
  savedPlaces,
  popularLocations,
  estimating,
  booking,
  pickMode,
  scheduledAt,
  userName,
  walletBalance,
  onSelectPickup,
  onSelectDrop,
  onSwap,
  onSelectVehicle,
  onSelectPayment,
  onApplyPromo,
  onSetPickMode,
  onLocateMe,
  onSetScheduledAt,
  onBook,
  onNotify,
}: BookingPanelProps) {
  const [pickupQuery, setPickupQuery] = useState(pickup?.name || pickup?.address || "");
  const [dropQuery, setDropQuery] = useState(drop?.name || drop?.address || "");
  const [activeField, setActiveField] = useState<"pickup" | "drop" | null>(null);
  const [suggestions, setSuggestions] = useState<LocationPoint[]>([]);
  const [searching, setSearching] = useState(false);
  const [showPromoBox, setShowPromoBox] = useState(false);
  const [promoInput, setPromoInput] = useState(promoCode);
  const [rideMode, setRideMode] = useState<"now" | "later">("now");
  const [showStop, setShowStop] = useState(false);
  const [stopQuery, setStopQuery] = useState("");
  const panelRef = useRef<HTMLDivElement | null>(null);
  const dropInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setPickupQuery(pickup?.name || pickup?.address || "");
  }, [pickup]);

  useEffect(() => {
    setDropQuery(drop?.name || drop?.address || "");
  }, [drop]);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) {
        setActiveField(null);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  useEffect(() => {
    if (!activeField) return;
    const q = activeField === "pickup" ? pickupQuery : dropQuery;
    const timer = setTimeout(async () => {
      setSearching(true);
      try {
        const res = await api.searchLocations(q);
        setSuggestions(res.locations);
      } catch {
        setSuggestions(popularLocations.slice(0, 6));
      } finally {
        setSearching(false);
      }
    }, 200);
    return () => clearTimeout(timer);
  }, [activeField, pickupQuery, dropQuery, popularLocations]);

  const activeEstimate = estimates.find((e) => e.type === selectedVehicle) || estimates[0];
  const firstName = userName ? userName.split(" ")[0] : "Traveler";

  const handleChooseSuggestion = (loc: LocationPoint) => {
    if (activeField === "pickup") {
      onSelectPickup(loc);
      setActiveField(drop ? null : "drop");
    } else if (activeField === "drop") {
      onSelectDrop(loc);
      setActiveField(null);
    }
    onSetPickMode(null);
  };

  const handleShortcut = (kind: "airport" | "hotel" | "intercity" | "hourly") => {
    const airport = popularLocations.find((l) => l.category === "Airport") || popularLocations[3];
    const cityHub = popularLocations.find((l) => l.name?.includes("MG Road")) || popularLocations[1];
    const hotelHub = popularLocations.find((l) => l.name?.includes("UB City")) || popularLocations[8] || popularLocations[2];

    if (kind === "airport" && airport) {
      onSelectPickup(airport);
      if (!drop && cityHub) onSelectDrop(cityHub);
      onSelectVehicle("sedan");
      onNotify?.("Airport Pickup selected — Sedan recommended", "info");
    } else if (kind === "hotel" && hotelHub) {
      if (!pickup && cityHub) onSelectPickup(cityHub);
      onSelectDrop(hotelHub);
      onSelectVehicle("mini");
      onNotify?.("Hotel Drop pre-filled", "info");
    } else if (kind === "intercity") {
      onSelectVehicle("xl");
      if (!pickup && cityHub) onSelectPickup(cityHub);
      dropInputRef.current?.focus();
      setActiveField("drop");
      onNotify?.("Intercity mode: Yara XL selected — enter your destination", "info");
    } else if (kind === "hourly") {
      setRideMode("later");
      onSelectVehicle("sedan");
      onNotify?.("Hourly Packages: schedule your pickup time below", "info");
    }
  };

  const handleQuickRideCard = (type: VehicleType) => {
    onSelectVehicle(type);
    if (!pickup && popularLocations[0]) {
      onSelectPickup(popularLocations[0]);
    }
    if (!drop) {
      dropInputRef.current?.focus();
      setActiveField("drop");
      onNotify?.(`Yara ${type.toUpperCase()} selected — enter your destination`, "info");
    }
  };

  return (
    <div
      ref={panelRef}
      className="flex flex-col h-full bg-[#FFF7E6] lg:rounded-none lg:border-r lg:border-[#F1E6CE] overflow-hidden"
    >
      {/* Scrollable Main Content */}
      <div className="flex-1 overflow-y-auto yara-scroll px-4 sm:px-5 pt-4 pb-4 space-y-4">
        {/* Greeting Header */}
        <div className="flex items-start justify-between gap-3">
          <div>
            <h1 className="text-[22px] font-black tracking-tight text-[#1E3A8A] leading-tight">
              Namaste, {firstName}!
            </h1>
            <p className="text-xs font-medium text-[#4B5563] mt-0.5">
              Where would you like to go today?
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              onNotify?.("Use code FIRSTFREE for 30% off your next Yara ride!", "info")
            }
            className="relative h-10 w-10 rounded-full bg-white border border-[#F1E6CE] shadow-sm flex items-center justify-center text-[#1E3A8A] hover:bg-[#F2C14E]/20 transition shrink-0"
            aria-label="Notifications"
          >
            <Bell size={18} />
            <span className="absolute top-2 right-2.5 h-2 w-2 rounded-full bg-[#F2C14E] ring-2 ring-white" />
          </button>
        </div>

        {/* Stacked Destination Card */}
        <div className="relative rounded-3xl bg-white border border-[#F1E6CE] shadow-sm p-3.5 space-y-2.5">
          {/* Dotted vertical connector */}
          <div className="pointer-events-none absolute left-[24px] top-[34px] h-[34px] border-l-2 border-dotted border-[#1E3A8A]/30" />

          {/* Destination Row (top, just like the mockup) */}
          <div
            className={`flex items-center gap-2.5 rounded-2xl px-2.5 py-2 transition ${
              activeField === "drop" || pickMode === "drop"
                ? "bg-[#FFF7E6] ring-2 ring-[#F2C14E]"
                : "bg-slate-50/70 hover:bg-[#FFF7E6]/60"
            }`}
          >
            <span className="h-4 w-4 rounded-full border-[2.5px] border-[#1E3A8A] bg-white shrink-0 z-10" />
            <input
              ref={dropInputRef}
              value={dropQuery}
              onFocus={() => setActiveField("drop")}
              onChange={(e) => {
                setDropQuery(e.target.value);
                setActiveField("drop");
              }}
              placeholder="Enter destination"
              className="w-full bg-transparent text-sm font-semibold text-[#1E3A8A] placeholder:text-[#4B5563]/65 outline-none"
            />
            {dropQuery ? (
              <button
                type="button"
                onClick={() => {
                  setDropQuery("");
                  onSelectDrop(null);
                }}
                className="text-slate-400 hover:text-[#1E3A8A]"
                aria-label="Clear destination"
              >
                <X size={15} />
              </button>
            ) : (
              <Search size={16} className="text-[#4B5563]/70 shrink-0" />
            )}
            <button
              type="button"
              onClick={() => onSetPickMode(pickMode === "drop" ? null : "drop")}
              title="Pin destination on map"
              className={`p-1 rounded-lg transition shrink-0 ${
                pickMode === "drop"
                  ? "bg-[#1E3A8A] text-[#F2C14E]"
                  : "text-[#4B5563] hover:bg-white"
              }`}
            >
              <Crosshair size={14} />
            </button>
          </div>

          {/* Optional extra stop */}
          {showStop && (
            <div className="flex items-center gap-2.5 rounded-2xl px-2.5 py-2 bg-[#FFF7E6]/80 border border-dashed border-[#F2C14E]">
              <span className="h-3 w-3 rounded-[3px] bg-[#F2C14E] shrink-0 ml-0.5" />
              <input
                value={stopQuery}
                onChange={(e) => setStopQuery(e.target.value)}
                placeholder="Add stop landmark (optional)"
                className="w-full bg-transparent text-xs font-semibold text-[#1E3A8A] placeholder:text-[#4B5563]/65 outline-none"
              />
              <button
                type="button"
                onClick={() => {
                  setShowStop(false);
                  setStopQuery("");
                }}
                className="text-slate-400 hover:text-rose-600"
                aria-label="Remove stop"
              >
                <X size={14} />
              </button>
            </div>
          )}

          {/* Current Location / Pickup Row */}
          <div
            className={`flex items-center gap-2 rounded-2xl px-2.5 py-2 transition ${
              activeField === "pickup" || pickMode === "pickup"
                ? "bg-[#FFF7E6] ring-2 ring-[#F2C14E]"
                : "bg-slate-50/70 hover:bg-[#FFF7E6]/60"
            }`}
          >
            <span className="h-4 w-4 rounded-full bg-[#1E3A8A] ring-4 ring-[#1E3A8A]/15 shrink-0 z-10 flex items-center justify-center">
              <span className="h-1.5 w-1.5 rounded-full bg-white" />
            </span>
            <input
              value={pickupQuery}
              onFocus={() => setActiveField("pickup")}
              onChange={(e) => {
                setPickupQuery(e.target.value);
                setActiveField("pickup");
              }}
              placeholder="Current location"
              className="w-full bg-transparent text-sm font-medium text-[#4B5563] placeholder:text-[#4B5563]/70 outline-none"
            />
            <button
              type="button"
              onClick={onLocateMe}
              title="Use GPS location"
              className="text-[#1E3A8A] hover:text-[#2EC4B6] shrink-0 p-1"
            >
              <LocateFixed size={15} />
            </button>
            <button
              type="button"
              onClick={onSwap}
              title="Swap pickup & destination"
              className="text-[#4B5563] hover:text-[#1E3A8A] shrink-0 p-1"
            >
              <ArrowUpDown size={14} />
            </button>
            <button
              type="button"
              onClick={() => setShowStop((v) => !v)}
              className="shrink-0 inline-flex items-center gap-1 rounded-full bg-white border border-[#E5D5B5] hover:border-[#1E3A8A] px-2.5 py-1 text-[11px] font-bold text-[#1E3A8A] transition"
            >
              <Plus size={11} />
              Stop
            </button>
          </div>

          {/* Autocomplete Dropdown */}
          {activeField && (
            <div className="absolute inset-x-0 top-full mt-2 z-[600] rounded-2xl bg-white border border-[#F1E6CE] shadow-float max-h-60 overflow-y-auto yara-scroll">
              <div className="px-3.5 py-2 border-b border-slate-100 flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-[#4B5563]/70">
                <span className="flex items-center gap-1.5">
                  <Search size={12} />
                  {activeField === "pickup" ? "Select Pickup" : "Select Destination"}
                </span>
                {searching && <Loader2 size={12} className="animate-spin text-[#1E3A8A]" />}
              </div>
              {suggestions.length === 0 ? (
                <p className="px-4 py-4 text-xs text-[#4B5563]">
                  No matching locations. Try tapping the crosshair icon to pin on the map.
                </p>
              ) : (
                suggestions.map((loc, idx) => (
                  <button
                    key={`${loc.lat}-${loc.lng}-${idx}`}
                    type="button"
                    onClick={() => handleChooseSuggestion(loc)}
                    className="w-full text-left px-3.5 py-2.5 hover:bg-[#FFF7E6] border-b border-slate-50 last:border-0 flex items-start gap-2.5 transition"
                  >
                    <MapPin size={15} className="text-[#1E3A8A] mt-0.5 shrink-0" />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#1E3A8A] truncate">
                        {loc.name || loc.address.split(",")[0]}
                      </p>
                      <p className="text-xs text-[#4B5563] truncate">{loc.address}</p>
                    </div>
                  </button>
                ))
              )}
            </div>
          )}

          {/* Now / Later compact strip */}
          <div className="flex items-center justify-between gap-2 pt-1">
            {savedPlaces.length > 0 ? (
              <div className="flex items-center gap-1.5 overflow-x-auto yara-scroll">
                {savedPlaces.map((place) => (
                  <button
                    key={place.id}
                    type="button"
                    onClick={() => {
                      if (!pickup) onSelectPickup(place);
                      else onSelectDrop(place);
                    }}
                    className="shrink-0 flex items-center gap-1 rounded-full bg-[#FFF7E6] hover:bg-[#F2C14E]/30 border border-[#F1E6CE] px-2.5 py-1 text-[11px] font-bold text-[#1E3A8A] transition"
                  >
                    {place.label.toLowerCase() === "home" ? (
                      <Home size={11} className="text-[#1E3A8A]" />
                    ) : (
                      <Briefcase size={11} className="text-[#1E3A8A]" />
                    )}
                    {place.label}
                  </button>
                ))}
              </div>
            ) : (
              <button
                type="button"
                onClick={() => onSetPickMode(pickMode === "pickup" ? null : "pickup")}
                className="text-[11px] font-bold text-[#1E3A8A] hover:underline flex items-center gap-1"
              >
                <Crosshair size={12} /> Pin pickup on map
              </button>
            )}

            <div className="inline-flex rounded-full bg-[#FFF7E6] border border-[#F1E6CE] p-0.5 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setRideMode("now");
                  onSetScheduledAt("");
                }}
                className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold transition ${
                  rideMode === "now" ? "bg-[#1E3A8A] text-white" : "text-[#4B5563]"
                }`}
              >
                Now
              </button>
              <button
                type="button"
                onClick={() => setRideMode("later")}
                className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold transition ${
                  rideMode === "later" ? "bg-[#1E3A8A] text-white" : "text-[#4B5563]"
                }`}
              >
                Later
              </button>
            </div>
          </div>

          {rideMode === "later" && (
            <div className="flex items-center gap-2 rounded-xl bg-[#FFF7E6] border border-[#F2C14E] px-3 py-2">
              <Calendar size={14} className="text-[#1E3A8A] shrink-0" />
              <input
                type="datetime-local"
                value={scheduledAt}
                onChange={(e) => onSetScheduledAt(e.target.value)}
                className="w-full bg-transparent text-xs font-semibold text-[#1E3A8A] outline-none"
              />
            </div>
          )}
        </div>

        {/* If pickup OR drop missing → show exact mockup Home Showcase */}
        {!pickup || !drop ? (
          <div className="space-y-4">
            {/* Hero Banner: Fair Rides. Friendly India. */}
            <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#1E3A8A] via-[#2555A8] to-[#F2C14E] p-5 text-white shadow-card">
              {/* Decorative golden sun & skyline arch */}
              <div className="pointer-events-none absolute -right-4 -top-6 h-28 w-28 rounded-full bg-[#F2C14E]/45 blur-md" />
              <div className="pointer-events-none absolute right-5 bottom-0 h-16 w-24 rounded-t-full border-t-4 border-x-4 border-white/20 bg-white/10" />
              <div className="relative z-10 flex items-center justify-between gap-3">
                <div className="space-y-1 max-w-[68%]">
                  <p className="text-[17px] font-black tracking-tight leading-snug">
                    Fair Rides. Friendly India.
                  </p>
                  <p className="text-[11px] text-white/85 leading-relaxed">
                    Transparent pricing, trusted drivers, happy journeys.
                  </p>
                </div>
                <div className="h-14 w-14 rounded-2xl bg-white/95 text-[#1E3A8A] shadow-md flex items-center justify-center shrink-0">
                  <Car size={28} />
                </div>
              </div>
            </div>

            {/* Choose Your Ride — 2 Big Feature Cards */}
            <div className="space-y-2.5">
              <h2 className="text-sm font-black text-[#1E3A8A]">Choose Your Ride</h2>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => handleQuickRideCard("sedan")}
                  className="group relative rounded-3xl bg-white border border-[#F1E6CE] hover:border-[#1E3A8A] p-4 text-left shadow-sm transition flex flex-col justify-between min-h-[146px]"
                >
                  <div className="h-14 w-14 rounded-2xl bg-[#1E3A8A]/8 text-[#1E3A8A] flex items-center justify-center mb-3 group-hover:scale-105 transition-transform">
                    <Car size={32} />
                  </div>
                  <div className="flex items-end justify-between gap-2">
                    <div>
                      <p className="text-sm font-black text-[#1E3A8A]">Cab</p>
                      <p className="text-[10px] font-medium text-[#4B5563]">
                        Comfortable &amp; Safe
                      </p>
                    </div>
                    <span className="h-8 w-8 rounded-full bg-[#1E3A8A] text-white group-hover:bg-[#F2C14E] group-hover:text-[#1E3A8A] flex items-center justify-center shrink-0 transition-colors">
                      <ArrowRight size={15} />
                    </span>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => handleQuickRideCard("bike")}
                  className="group relative rounded-3xl bg-white border border-[#F1E6CE] hover:border-[#1E3A8A] p-4 text-left shadow-sm transition flex flex-col justify-between min-h-[146px]"
                >
                  <div className="h-14 w-14 rounded-2xl bg-[#2EC4B6]/15 text-[#1E3A8A] flex items-center justify-center mb-3 group-hover:scale-105 transition-transform">
                    <Bike size={32} />
                  </div>
                  <div className="flex items-end justify-between gap-2">
                    <div>
                      <p className="text-sm font-black text-[#1E3A8A]">Bike</p>
                      <p className="text-[10px] font-medium text-[#4B5563]">
                        Quick &amp; Affordable
                      </p>
                    </div>
                    <span className="h-8 w-8 rounded-full bg-[#1E3A8A] text-white group-hover:bg-[#F2C14E] group-hover:text-[#1E3A8A] flex items-center justify-center shrink-0 transition-colors">
                      <ArrowRight size={15} />
                    </span>
                  </div>
                </button>
              </div>
            </div>

            {/* 4 Quick Service Shortcuts */}
            <div className="grid grid-cols-4 gap-2">
              {[
                { key: "airport" as const, label: "Airport Pickup", icon: Plane, bg: "bg-[#1E3A8A]/10 text-[#1E3A8A]" },
                { key: "hotel" as const, label: "Hotel Drop", icon: Building2, bg: "bg-rose-100/80 text-rose-700" },
                { key: "intercity" as const, label: "Intercity Ride", icon: Route, bg: "bg-[#2EC4B6]/20 text-teal-800" },
                { key: "hourly" as const, label: "Hourly Packages", icon: Clock, bg: "bg-[#F2C14E]/30 text-[#1E3A8A]" },
              ].map((item) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => handleShortcut(item.key)}
                  className="rounded-2xl bg-white border border-[#F1E6CE] hover:border-[#1E3A8A] p-2.5 flex flex-col items-center text-center gap-1.5 shadow-sm transition"
                >
                  <span className={`h-9 w-9 rounded-xl flex items-center justify-center ${item.bg}`}>
                    <item.icon size={18} />
                  </span>
                  <span className="text-[10px] font-bold text-[#1E3A8A] leading-tight">
                    {item.label}
                  </span>
                </button>
              ))}
            </div>

            {/* Popular Destinations Quick List */}
            <div className="space-y-2">
              <div className="flex items-center justify-between px-0.5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#4B5563]/75">
                  Popular Destinations
                </p>
                <span className="text-[10px] font-semibold text-[#4B5563]/60">Tap to fill</span>
              </div>
              <div className="space-y-1.5">
                {popularLocations.slice(0, 4).map((loc) => (
                  <button
                    key={`${loc.name}-${loc.lat}`}
                    type="button"
                    onClick={() => {
                      if (!pickup) onSelectPickup(loc);
                      else onSelectDrop(loc);
                    }}
                    className="group w-full text-left flex items-center gap-3 rounded-2xl bg-white border border-[#F1E6CE] hover:border-[#1E3A8A] px-3 py-2.5 transition"
                  >
                    <div className="h-8 w-8 rounded-xl bg-[#FFF7E6] text-[#1E3A8A] flex items-center justify-center shrink-0">
                      <MapPin size={15} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold text-[#1E3A8A] truncate">{loc.name}</p>
                      <p className="text-[11px] text-[#4B5563] truncate">{loc.address}</p>
                    </div>
                    <span className="text-[10px] font-bold uppercase text-[#2EC4B6]">
                      {!pickup ? "Pickup" : "Drop"}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* You Can Trust Yara Strip */}
            <div className="rounded-3xl bg-white border border-[#F1E6CE] p-4 space-y-3 shadow-sm">
              <div className="flex items-center justify-center">
                <span className="rounded-full bg-[#1E3A8A] text-white px-4 py-1 text-[10px] font-black uppercase tracking-widest">
                  You Can Trust Yara
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {TRUST_ITEMS.map(({ label, icon: Icon }) => (
                  <div
                    key={label}
                    className="flex items-center gap-2 rounded-xl bg-[#FFF7E6]/70 px-2.5 py-2"
                  >
                    <Icon size={15} className="text-[#1E3A8A] shrink-0" />
                    <span className="text-[11px] font-semibold text-[#4B5563] leading-tight">
                      {label}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : estimating ? (
          <div className="h-44 flex flex-col items-center justify-center gap-2 text-[#4B5563]">
            <Loader2 size={24} className="animate-spin text-[#1E3A8A]" />
            <p className="text-xs font-semibold">Calculating best routes &amp; fares...</p>
          </div>
        ) : (
          <div className="space-y-3">
            {/* Trip summary strip */}
            <div className="flex items-center justify-between rounded-2xl bg-[#1E3A8A] text-white px-4 py-2.5 text-xs shadow-sm">
              <div className="flex items-center gap-3 font-semibold">
                <span>{distanceKm.toFixed(1)} km</span>
                <span className="h-1 w-1 rounded-full bg-[#F2C14E]" />
                <span className="flex items-center gap-1">
                  <Clock size={12} className="text-[#F2C14E]" />
                  {activeEstimate?.durationMin ?? "--"} mins
                </span>
              </div>
              {surgeMultiplier > 1 ? (
                <span className="flex items-center gap-1 text-[#F2C14E] font-bold">
                  <TrendingUp size={12} />
                  {surgeMultiplier.toFixed(2)}x Peak
                </span>
              ) : (
                <span className="text-[#2EC4B6] font-bold">Fair Fares</span>
              )}
            </div>

            {/* Vehicle list */}
            <div className="space-y-2">
              {estimates.map((est) => {
                const isSelected = est.type === selectedVehicle;
                return (
                  <button
                    key={est.type}
                    type="button"
                    onClick={() => onSelectVehicle(est.type)}
                    className={`w-full text-left flex items-center gap-3 rounded-2xl border-2 p-3 transition-all ${
                      isSelected
                        ? "border-[#1E3A8A] bg-white shadow-card"
                        : "border-[#F1E6CE] bg-white/80 hover:border-[#1E3A8A]/40"
                    }`}
                  >
                    <div
                      className={`h-11 w-11 rounded-xl border flex items-center justify-center shrink-0 ${vehicleBadgeTone(
                        est.type
                      )}`}
                    >
                      <VehicleIcon type={est.type} size={21} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-[#1E3A8A]">{est.name}</span>
                        <span className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-[#4B5563]">
                          <Users size={11} />
                          {est.capacity}
                        </span>
                      </div>
                      <p className="text-[11px] text-[#4B5563] truncate">
                        {est.tagline} · {est.etaMin} min away
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-base font-black text-[#1E3A8A]">
                        {formatINR(est.totalFare)}
                      </p>
                      {est.discount > 0 && (
                        <p className="text-[11px] text-[#2EC4B6] font-bold">
                          <span className="line-through text-slate-400 mr-1">
                            {formatINR(est.originalFare)}
                          </span>
                          -{formatINR(est.discount)}
                        </p>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Promo section */}
            <div className="pt-1">
              <button
                type="button"
                onClick={() => setShowPromoBox((p) => !p)}
                className="w-full flex items-center justify-between rounded-2xl border border-dashed border-[#F2C14E] bg-white px-3.5 py-2.5 text-xs font-semibold text-[#1E3A8A] hover:bg-[#FFF7E6] transition"
              >
                <span className="flex items-center gap-2">
                  <Tag size={14} className="text-[#F2C14E]" />
                  {appliedPromo
                    ? `Applied: ${appliedPromo.code} (${appliedPromo.title})`
                    : "Have a promo code? Apply coupon"}
                </span>
                <span className="font-bold text-[#1E3A8A]">
                  {showPromoBox ? "Hide" : appliedPromo ? "Change" : "Apply"}
                </span>
              </button>

              {showPromoBox && (
                <div className="mt-2 rounded-2xl border border-[#F1E6CE] bg-white p-3 space-y-2.5 shadow-sm">
                  <div className="flex gap-2">
                    <input
                      value={promoInput}
                      onChange={(e) => setPromoInput(e.target.value.toUpperCase())}
                      placeholder="Enter code (e.g. FIRSTFREE)"
                      className="flex-1 rounded-xl border border-slate-300 bg-[#FFFBF2] px-3 py-1.5 text-xs font-bold uppercase tracking-wide outline-none focus:border-[#1E3A8A]"
                    />
                    <button
                      type="button"
                      onClick={() => onApplyPromo(promoInput)}
                      className="rounded-xl bg-[#1E3A8A] text-white px-3.5 py-1.5 text-xs font-bold hover:bg-[#152C6B]"
                    >
                      Apply
                    </button>
                  </div>
                  {promoError && (
                    <p className="text-[11px] text-rose-600 font-semibold">{promoError}</p>
                  )}
                  <div className="flex flex-wrap gap-1.5">
                    {promos.map((p) => (
                      <button
                        key={p.code}
                        type="button"
                        onClick={() => {
                          setPromoInput(p.code);
                          onApplyPromo(p.code);
                        }}
                        className={`rounded-lg border px-2.5 py-1 text-[11px] font-bold transition ${
                          promoCode === p.code
                            ? "bg-[#F2C14E] border-[#F2C14E] text-[#1E3A8A]"
                            : "bg-[#FFF7E6] border-[#F1E6CE] text-[#1E3A8A] hover:border-[#1E3A8A]"
                        }`}
                      >
                        {p.code}
                      </button>
                    ))}
                    {appliedPromo && (
                      <button
                        type="button"
                        onClick={() => {
                          setPromoInput("");
                          onApplyPromo("");
                        }}
                        className="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-[11px] font-bold text-rose-600"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Footer: Payment & Book Button */}
      <div className="border-t border-[#F1E6CE] bg-white px-4 sm:px-5 py-3.5 space-y-2.5">
        <div className="grid grid-cols-4 gap-1.5">
          {PAYMENT_OPTIONS.map(({ id, label, icon: Icon }) => {
            const active = paymentMethod === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onSelectPayment(id)}
                className={`flex flex-col items-center justify-center gap-1 rounded-xl border py-2 text-[11px] font-bold transition ${
                  active
                    ? "bg-[#1E3A8A] border-[#1E3A8A] text-[#F2C14E]"
                    : "bg-[#FFFBF2] border-[#F1E6CE] text-[#4B5563] hover:border-[#1E3A8A]/50"
                }`}
              >
                <Icon size={14} />
                <span>{label}</span>
              </button>
            );
          })}
        </div>

        {paymentMethod === "wallet" && typeof walletBalance === "number" && (
          <p className="text-[11px] text-[#4B5563] font-medium text-center">
            Available Yara Wallet balance:{" "}
            <span className="font-bold text-[#1E3A8A]">{formatINR(walletBalance)}</span>
          </p>
        )}

        <button
          type="button"
          disabled={!pickup || !drop || !activeEstimate || booking}
          onClick={onBook}
          className="w-full rounded-2xl bg-[#1E3A8A] hover:bg-[#152C6B] disabled:bg-[#FFF7E6] disabled:text-[#4B5563]/60 disabled:border disabled:border-[#F1E6CE] text-white font-black py-3.5 text-sm shadow-sm flex items-center justify-center gap-2 transition active:scale-[0.99]"
        >
          {booking ? (
            <>
              <Loader2 size={17} className="animate-spin text-[#F2C14E]" />
              Confirming your ride...
            </>
          ) : activeEstimate && pickup && drop ? (
            <>
              Book {activeEstimate.name} · {formatINR(activeEstimate.totalFare)}
              <ArrowRight size={16} className="text-[#F2C14E]" />
            </>
          ) : (
            "Select pickup & destination"
          )}
        </button>
      </div>
    </div>
  );
}
