"use client";

import { useCallback, useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { useAuth } from "@/context/AuthContext";
import { api } from "@/lib/api";
import {
  FareEstimate,
  LatLng,
  LocationPoint,
  NearbyCaptain,
  PaymentMethod,
  PromoCode,
  SavedPlace,
  VehicleType,
} from "@/types";
import { BookingPanel } from "@/components/BookingPanel";
import { ActiveRidePanel } from "@/components/ActiveRidePanel";
import { ChevronDown, ChevronUp, Loader2 } from "lucide-react";

const RideMap = dynamic(() => import("@/components/RideMap").then((m) => m.RideMap), {
  ssr: false,
  loading: () => (
    <div className="h-full w-full bg-slate-200 flex items-center justify-center gap-2 text-slate-600 text-sm font-semibold">
      <Loader2 size={18} className="animate-spin text-amber-500" />
      Loading interactive map...
    </div>
  ),
});

export default function HomePage() {
  const { user, activeRide, setActiveRide, setAuthModalOpen, refreshUser, notify } = useAuth();

  const [popularLocations, setPopularLocations] = useState<LocationPoint[]>([]);
  const [savedPlaces, setSavedPlaces] = useState<SavedPlace[]>([]);
  const [promos, setPromos] = useState<PromoCode[]>([]);
  const [nearbyCaptains, setNearbyCaptains] = useState<NearbyCaptain[]>([]);

  const [pickup, setPickup] = useState<LocationPoint | null>(null);
  const [drop, setDrop] = useState<LocationPoint | null>(null);
  const [routePoints, setRoutePoints] = useState<LatLng[]>([]);
  const [estimates, setEstimates] = useState<FareEstimate[]>([]);
  const [distanceKm, setDistanceKm] = useState(0);
  const [surgeMultiplier, setSurgeMultiplier] = useState(1);

  const [selectedVehicle, setSelectedVehicle] = useState<VehicleType>("bike");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("upi");
  const [promoCode, setPromoCode] = useState("");
  const [appliedPromo, setAppliedPromo] = useState<{ code: string; title: string } | null>(null);
  const [promoError, setPromoError] = useState<string | null>(null);
  const [scheduledAt, setScheduledAt] = useState("");
  const [pickMode, setPickMode] = useState<"pickup" | "drop" | null>(null);

  const [estimating, setEstimating] = useState(false);
  const [booking, setBooking] = useState(false);
  const [mobileMapExpanded, setMobileMapExpanded] = useState(false);

  // Load initial catalog & locations
  useEffect(() => {
    api
      .getPopularLocations()
      .then((res) => setPopularLocations(res.locations))
      .catch(() => {});
    api
      .getPromos()
      .then((res) => setPromos(res.promos))
      .catch(() => {});
    api
      .getNearbyCaptains()
      .then((res) => setNearbyCaptains(res.captains))
      .catch(() => {});

    const interval = setInterval(() => {
      api
        .getNearbyCaptains()
        .then((res) => setNearbyCaptains(res.captains))
        .catch(() => {});
    }, 5000);
    return () => clearInterval(interval);
  }, []);

  // Load user's saved places
  useEffect(() => {
    if (!user) {
      setSavedPlaces([]);
      return;
    }
    api
      .getSavedPlaces()
      .then((res) => setSavedPlaces(res.places))
      .catch(() => {});
  }, [user]);

  // Estimate fares whenever pickup, drop, or promoCode change
  useEffect(() => {
    if (!pickup || !drop) {
      setEstimates([]);
      setRoutePoints([]);
      return;
    }
    let cancelled = false;
    setEstimating(true);
    api
      .estimateFares({ pickup, drop, promoCode: promoCode || undefined })
      .then((res) => {
        if (cancelled) return;
        setEstimates(res.estimates);
        setDistanceKm(res.distanceKm);
        setSurgeMultiplier(res.surgeMultiplier);
        setRoutePoints(res.routePoints);
        setAppliedPromo(res.appliedPromo);
        setPromoError(res.promoError);
      })
      .catch((err) => {
        if (!cancelled) notify(err.message, "error");
      })
      .finally(() => {
        if (!cancelled) setEstimating(false);
      });
    return () => {
      cancelled = true;
    };
  }, [pickup, drop, promoCode, notify]);

  // Poll active ride status & live driver position
  useEffect(() => {
    if (!activeRide || activeRide.status === "COMPLETED" || activeRide.status === "CANCELLED") {
      return;
    }
    const timer = setInterval(async () => {
      try {
        const { ride } = await api.getRide(activeRide.id);
        setActiveRide(ride);
      } catch {
        // ignore transient poll errors
      }
    }, 2500);
    return () => clearInterval(timer);
  }, [activeRide, setActiveRide]);

  const handleMapPick = useCallback(
    async (mode: "pickup" | "drop", lat: number, lng: number) => {
      setPickMode(null);
      try {
        const { location } = await api.reverseGeocode(lat, lng);
        if (mode === "pickup") {
          setPickup(location);
          notify(`Pickup set: ${location.name || "Pinned location"}`, "info");
        } else {
          setDrop(location);
          notify(`Drop set: ${location.name || "Pinned location"}`, "info");
        }
      } catch {
        const fallback: LocationPoint = {
          name: `Pinned (${lat.toFixed(4)}, ${lng.toFixed(4)})`,
          address: `${lat.toFixed(4)}, ${lng.toFixed(4)}`,
          lat,
          lng,
        };
        if (mode === "pickup") setPickup(fallback);
        else setDrop(fallback);
      }
    },
    [notify]
  );

  const handleLocateMe = useCallback(() => {
    if (!navigator.geolocation) {
      notify("Geolocation is not supported by your browser", "error");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        await handleMapPick("pickup", pos.coords.latitude, pos.coords.longitude);
      },
      () => {
        // Graceful fallback to Bengaluru central pickup
        if (popularLocations[0]) {
          setPickup(popularLocations[0]);
          notify(`Using ${popularLocations[0].name} as your pickup`, "info");
        } else {
          notify("Could not access GPS. Please search or pin pickup manually.", "error");
        }
      }
    );
  }, [handleMapPick, notify, popularLocations]);

  const handleSwap = () => {
    const prevPickup = pickup;
    setPickup(drop);
    setDrop(prevPickup);
  };

  const handleBook = async () => {
    if (!pickup || !drop) return;
    if (!user) {
      setAuthModalOpen(true);
      notify("Sign in (or tap Demo Rider) to confirm your booking", "info");
      return;
    }
    setBooking(true);
    try {
      const { ride } = await api.bookRide({
        pickup,
        drop,
        vehicleType: selectedVehicle,
        paymentMethod,
        promoCode: promoCode || undefined,
        scheduledAt: scheduledAt || undefined,
      });
      setActiveRide(ride);
      notify(`Ride booked! Code ${ride.bookingCode}`, "success");
    } catch (err) {
      notify(err instanceof Error ? err.message : "Could not book ride", "error");
    } finally {
      setBooking(false);
    }
  };

  const handleAdvanceRide = async () => {
    if (!activeRide) return;
    try {
      const { ride } = await api.advanceRide(activeRide.id);
      setActiveRide(ride);
      if (ride.status === "COMPLETED") {
        await refreshUser();
        notify("Trip completed! Hope you enjoyed riding with Yara.", "success");
      }
    } catch (err) {
      notify(err instanceof Error ? err.message : "Action failed", "error");
    }
  };

  const handleCancelRide = async (reason: string) => {
    if (!activeRide) return;
    try {
      const { ride } = await api.cancelRide(activeRide.id, reason);
      setActiveRide(ride);
      notify("Your ride has been cancelled", "info");
    } catch (err) {
      notify(err instanceof Error ? err.message : "Could not cancel ride", "error");
    }
  };

  const handleRateRide = async (rating: number, feedback: string) => {
    if (!activeRide) return;
    try {
      await api.rateRide(activeRide.id, rating, feedback);
      notify("Thanks for rating your captain!", "success");
    } catch (err) {
      notify(err instanceof Error ? err.message : "Could not submit rating", "error");
    }
  };

  const handleFinishRideView = () => {
    setActiveRide(null);
    setPickup(null);
    setDrop(null);
    setEstimates([]);
    setRoutePoints([]);
    setPromoCode("");
    setAppliedPromo(null);
  };

  const mapPickup = activeRide ? activeRide.pickup : pickup;
  const mapDrop = activeRide ? activeRide.drop : drop;
  const mapRoute = activeRide ? activeRide.routePoints : routePoints;
  const mapDriver = activeRide?.driverLocation || null;

  return (
    <div className="flex-1 flex flex-col-reverse lg:flex-row lg:h-[calc(100dvh-68px)] lg:overflow-hidden">
      {/* Left Booking / Tracking Panel (Bottom Sheet on Mobile) */}
      <aside className="relative w-full lg:w-[420px] xl:w-[440px] shrink-0 lg:h-full -mt-5 lg:mt-0 z-[520] rounded-t-3xl lg:rounded-none bg-white lg:bg-transparent shadow-[0_-10px_30px_-14px_rgba(6,24,56,0.22)] lg:shadow-none">
        {/* Mobile Sheet Grab Handle & Map Ratio Toggle */}
        <button
          type="button"
          onClick={() => setMobileMapExpanded((v) => !v)}
          className="lg:hidden w-full flex flex-col items-center justify-center pt-2.5 pb-1 gap-1 text-[10px] font-bold uppercase tracking-wider text-slate-400 active:bg-slate-50 rounded-t-3xl"
          aria-label="Toggle map size"
        >
          <span className="h-1 w-10 rounded-full bg-slate-300" />
          <span className="inline-flex items-center gap-1">
            {mobileMapExpanded ? (
              <>
                <ChevronUp size={12} /> Expand booking
              </>
            ) : (
              <>
                <ChevronDown size={12} /> Expand map
              </>
            )}
          </span>
        </button>

        {activeRide ? (
          <ActiveRidePanel
            ride={activeRide}
            onAdvance={handleAdvanceRide}
            onCancel={handleCancelRide}
            onRate={handleRateRide}
            onDone={handleFinishRideView}
            onNotify={notify}
          />
        ) : (
          <BookingPanel
            pickup={pickup}
            drop={drop}
            estimates={estimates}
            distanceKm={distanceKm}
            surgeMultiplier={surgeMultiplier}
            selectedVehicle={selectedVehicle}
            paymentMethod={paymentMethod}
            promoCode={promoCode}
            appliedPromo={appliedPromo}
            promoError={promoError}
            promos={promos}
            savedPlaces={savedPlaces}
            popularLocations={popularLocations}
            estimating={estimating}
            booking={booking}
            pickMode={pickMode}
            scheduledAt={scheduledAt}
            onSelectPickup={setPickup}
            onSelectDrop={setDrop}
            onSwap={handleSwap}
            onSelectVehicle={setSelectedVehicle}
            onSelectPayment={setPaymentMethod}
            onApplyPromo={setPromoCode}
            onSetPickMode={setPickMode}
            onLocateMe={handleLocateMe}
            onSetScheduledAt={setScheduledAt}
            onBook={handleBook}
            onNotify={notify}
            userName={user?.name}
            walletBalance={user?.walletBalance}
          />
        )}
      </aside>

      {/* Right Full-Bleed Map (Edge-to-edge top view on Mobile) */}
      <section
        className={`flex-1 w-full transition-all duration-300 lg:h-full ${
          mobileMapExpanded
            ? "h-[60dvh] min-h-[380px]"
            : activeRide
            ? "h-[44dvh] min-h-[300px]"
            : "h-[38dvh] min-h-[260px]"
        }`}
      >
        <RideMap
          pickup={mapPickup}
          drop={mapDrop}
          routePoints={mapRoute}
          nearbyCaptains={nearbyCaptains}
          driverLocation={mapDriver}
          pickMode={activeRide ? null : pickMode}
          onMapPick={handleMapPick}
          onDragLocation={activeRide ? undefined : handleMapPick}
          onLocateMe={handleLocateMe}
        />
      </section>
    </div>
  );
}
