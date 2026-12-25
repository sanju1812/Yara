import {
  AdminOverview,
  AdminTransactionRow,
  AdminUserRow,
  CaptainProfile,
  EmergencyContact,
  FareEstimate,
  LatLng,
  LocationPoint,
  NearbyCaptain,
  PaymentMethod,
  PromoCode,
  Ride,
  RideStatus,
  SavedPlace,
  User,
  UserRole,
  VehicleConfig,
  VehicleType,
  WalletTransaction,
} from "@/types";

function getApiBase(): string {
  if (process.env.NEXT_PUBLIC_API_URL) {
    return process.env.NEXT_PUBLIC_API_URL;
  }
  if (typeof window !== "undefined") {
    const { protocol, hostname } = window.location;
    return `${protocol}//${hostname}:5000/api`;
  }
  return "http://localhost:5000/api";
}

function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("yara_token");
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string>),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  let res: Response;
  try {
    res = await fetch(`${getApiBase()}${path}`, {
      ...options,
      headers,
      cache: "no-store",
    });
  } catch {
    throw new Error("Cannot reach Yara backend server. Make sure it is running on port 5000.");
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data as T;
}

export const api = {
  // Auth
  register: (payload: {
    name: string;
    email: string;
    phone: string;
    password: string;
    role?: "rider" | "captain";
  }) => request<{ token: string; user: User }>("/auth/register", { method: "POST", body: JSON.stringify(payload) }),

  login: (payload: { email: string; password: string }) =>
    request<{ token: string; user: User }>("/auth/login", { method: "POST", body: JSON.stringify(payload) }),

  demoLogin: () => request<{ token: string; user: User }>("/auth/demo", { method: "POST" }),

  getMe: () => request<{ user: User }>("/auth/me"),

  updateProfile: (payload: { name?: string; phone?: string }) =>
    request<{ user: User }>("/auth/me", { method: "PATCH", body: JSON.stringify(payload) }),

  addEmergencyContact: (payload: { name: string; phone: string }) =>
    request<{ contact: EmergencyContact; contacts: EmergencyContact[] }>("/auth/emergency-contacts", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  deleteEmergencyContact: (id: string) =>
    request<{ contacts: EmergencyContact[] }>(`/auth/emergency-contacts/${id}`, { method: "DELETE" }),

  // Locations
  getPopularLocations: () => request<{ locations: LocationPoint[] }>("/locations/popular"),

  searchLocations: (q: string) =>
    request<{ locations: LocationPoint[] }>(`/locations/search?q=${encodeURIComponent(q)}`),

  reverseGeocode: (lat: number, lng: number) =>
    request<{ location: LocationPoint }>(`/locations/reverse?lat=${lat}&lng=${lng}`),

  getNearbyCaptains: () => request<{ captains: NearbyCaptain[] }>("/locations/nearby-captains"),

  getSavedPlaces: () => request<{ places: SavedPlace[] }>("/locations/saved"),

  addSavedPlace: (payload: Omit<SavedPlace, "id" | "userId">) =>
    request<{ place: SavedPlace }>("/locations/saved", { method: "POST", body: JSON.stringify(payload) }),

  deleteSavedPlace: (id: string) =>
    request<{ ok: boolean }>(`/locations/saved/${id}`, { method: "DELETE" }),

  // Rides
  estimateFares: (payload: { pickup: LocationPoint; drop: LocationPoint; promoCode?: string }) =>
    request<{
      distanceKm: number;
      surgeMultiplier: number;
      estimates: FareEstimate[];
      routePoints: LatLng[];
      appliedPromo: { code: string; title: string; description: string } | null;
      promoError: string | null;
    }>("/rides/estimate", { method: "POST", body: JSON.stringify(payload) }),

  bookRide: (payload: {
    pickup: LocationPoint;
    drop: LocationPoint;
    vehicleType: VehicleType;
    paymentMethod: PaymentMethod;
    promoCode?: string;
    scheduledAt?: string;
  }) => request<{ ride: Ride }>("/rides/book", { method: "POST", body: JSON.stringify(payload) }),

  getActiveRide: () => request<{ ride: Ride | null }>("/rides/active"),

  getRides: (status = "ALL") => request<{ rides: Ride[] }>(`/rides?status=${encodeURIComponent(status)}`),

  getRide: (id: string) => request<{ ride: Ride }>(`/rides/${id}`),

  advanceRide: (id: string) => request<{ ride: Ride }>(`/rides/${id}/advance`, { method: "POST" }),

  cancelRide: (id: string, reason: string) =>
    request<{ ride: Ride }>(`/rides/${id}/cancel`, { method: "POST", body: JSON.stringify({ reason }) }),

  rateRide: (id: string, rating: number, feedback?: string) =>
    request<{ ride: Ride }>(`/rides/${id}/rate`, { method: "POST", body: JSON.stringify({ rating, feedback }) }),

  // Wallet & Promos
  getPromos: () => request<{ promos: PromoCode[] }>("/promos"),

  validatePromo: (payload: { code: string; fare: number; vehicleType?: VehicleType }) =>
    request<{ promo: PromoCode; discount: number }>("/promos/validate", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  getWallet: () => request<{ balance: number; transactions: WalletTransaction[] }>("/wallet"),

  topupWallet: (amount: number, method: "upi" | "card" | "netbanking" = "upi") =>
    request<{ balance: number; transaction: WalletTransaction }>("/wallet/topup", {
      method: "POST",
      body: JSON.stringify({ amount, method }),
    }),

  // Captain Portal
  getCaptainDashboard: () =>
    request<{
      captain: CaptainProfile;
      pendingRequests: Ride[];
      stats: {
        todayEarnings: number;
        completedTrips: number;
        rating: number;
        acceptanceRate: number;
      };
    }>("/captain/dashboard"),

  setCaptainOnline: (isOnline: boolean) =>
    request<{ captain: CaptainProfile }>("/captain/status", {
      method: "POST",
      body: JSON.stringify({ isOnline }),
    }),

  captainAcceptRide: (id: string) =>
    request<{ ride: Ride }>(`/captain/rides/${id}/accept`, { method: "POST" }),

  captainCompleteRide: (id: string) =>
    request<{ ride: Ride }>(`/captain/rides/${id}/complete`, { method: "POST" }),

  // Admin Portal
  getAdminOverview: () => request<AdminOverview>("/admin/overview"),

  getAdminUsers: (q = "", role = "ALL") =>
    request<{ users: AdminUserRow[] }>(
      `/admin/users?q=${encodeURIComponent(q)}&role=${encodeURIComponent(role)}`
    ),

  createAdminUser: (payload: {
    name: string;
    email: string;
    phone: string;
    password: string;
    role: UserRole;
    walletBalance?: number;
  }) => request<{ user: User }>("/admin/users", { method: "POST", body: JSON.stringify(payload) }),

  updateAdminUser: (
    id: string,
    payload: {
      name?: string;
      phone?: string;
      role?: UserRole;
      isSuspended?: boolean;
      walletAdjustment?: number;
    }
  ) =>
    request<{ user: User }>(`/admin/users/${id}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),

  deleteAdminUser: (id: string) =>
    request<{ ok: boolean }>(`/admin/users/${id}`, { method: "DELETE" }),

  getAdminCaptains: () => request<{ captains: CaptainProfile[] }>("/admin/captains"),

  createAdminCaptain: (payload: {
    name: string;
    phone: string;
    vehicleType: VehicleType;
    vehicleModel: string;
    vehicleNumber: string;
  }) =>
    request<{ captain: CaptainProfile }>("/admin/captains", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  updateAdminCaptain: (
    id: string,
    payload: { isOnline?: boolean; vehicleModel?: string; vehicleNumber?: string }
  ) =>
    request<{ captain: CaptainProfile }>(`/admin/captains/${id}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),

  deleteAdminCaptain: (id: string) =>
    request<{ ok: boolean }>(`/admin/captains/${id}`, { method: "DELETE" }),

  getAdminRides: (q = "", status = "ALL") =>
    request<{ rides: Ride[] }>(
      `/admin/rides?q=${encodeURIComponent(q)}&status=${encodeURIComponent(status)}`
    ),

  updateAdminRideStatus: (id: string, status: RideStatus, captainId?: string) =>
    request<{ ride: Ride }>(`/admin/rides/${id}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status, captainId }),
    }),

  getAdminPromos: () => request<{ promos: PromoCode[] }>("/admin/promos"),

  createAdminPromo: (payload: PromoCode) =>
    request<{ promo: PromoCode }>("/admin/promos", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  deleteAdminPromo: (code: string) =>
    request<{ ok: boolean }>(`/admin/promos/${encodeURIComponent(code)}`, {
      method: "DELETE",
    }),

  getAdminVehicles: () => request<{ vehicles: VehicleConfig[] }>("/admin/vehicles"),

  updateAdminVehicle: (
    type: VehicleType,
    payload: Partial<Omit<VehicleConfig, "type" | "name" | "tagline" | "capacity">>
  ) =>
    request<{ vehicle: VehicleConfig }>(`/admin/vehicles/${type}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),

  getAdminTransactions: () =>
    request<{ transactions: AdminTransactionRow[] }>("/admin/transactions"),
};
