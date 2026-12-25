export type VehicleType = "bike" | "auto" | "mini" | "sedan" | "xl" | "parcel";
export type PaymentMethod = "cash" | "wallet" | "upi" | "card";
export type RideStatus =
  | "SEARCHING"
  | "DRIVER_ASSIGNED"
  | "ARRIVING"
  | "ARRIVED"
  | "IN_PROGRESS"
  | "COMPLETED"
  | "CANCELLED";

export interface LatLng {
  lat: number;
  lng: number;
}

export interface LocationPoint extends LatLng {
  address: string;
  name?: string;
  city?: string;
  category?: string;
}

export interface SavedPlace extends LocationPoint {
  id: string;
  userId: string;
  label: string;
}

export interface EmergencyContact {
  id: string;
  name: string;
  phone: string;
}

export type UserRole = "rider" | "captain" | "admin";

export interface User {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  rating: number;
  walletBalance: number;
  isSuspended?: boolean;
  emergencyContacts: EmergencyContact[];
  createdAt: string;
}

export interface AdminUserRow extends User {
  ridesCount: number;
  totalSpent: number;
}

export interface VehicleConfig {
  type: VehicleType;
  name: string;
  tagline: string;
  capacity: number;
  baseFare: number;
  perKm: number;
  perMin: number;
  minFare: number;
  avgSpeedKmh: number;
  etaBaseMin: number;
}

export interface AdminOverview {
  stats: {
    totalUsers: number;
    ridersCount: number;
    adminsCount: number;
    suspendedCount: number;
    totalCaptains: number;
    onlineCaptains: number;
    totalRides: number;
    activeRides: number;
    completedRides: number;
    cancelledRides: number;
    totalRevenue: number;
    platformCommission: number;
    totalWalletFloat: number;
    avgRating: number;
    activePromos: number;
  };
  revenueByVehicle: Array<{ type: string; rides: number; revenue: number }>;
  recentRides: Ride[];
  recentUsers: User[];
}

export interface AdminTransactionRow extends WalletTransaction {
  userName: string;
  userEmail: string;
}

export interface FareEstimate {
  type: VehicleType;
  name: string;
  tagline: string;
  capacity: number;
  distanceKm: number;
  durationMin: number;
  etaMin: number;
  baseFare: number;
  distanceFare: number;
  timeFare: number;
  surgeMultiplier: number;
  discount: number;
  originalFare: number;
  totalFare: number;
}

export interface CaptainProfile {
  id: string;
  name: string;
  phone: string;
  vehicleType: VehicleType;
  vehicleModel: string;
  vehicleNumber: string;
  rating: number;
  tripsCount: number;
  currentLocation: LatLng;
  isOnline: boolean;
}

export interface NearbyCaptain {
  id: string;
  vehicleType: VehicleType;
  rating: number;
  lat: number;
  lng: number;
}

export interface RideEvent {
  status: RideStatus;
  timestamp: string;
  message: string;
}

export interface Ride {
  id: string;
  bookingCode: string;
  riderId: string;
  riderName: string;
  pickup: LocationPoint;
  drop: LocationPoint;
  vehicleType: VehicleType;
  vehicleName: string;
  paymentMethod: PaymentMethod;
  status: RideStatus;
  otp: string;
  distanceKm: number;
  durationMin: number;
  baseFare: number;
  distanceFare: number;
  timeFare: number;
  surgeMultiplier: number;
  discount: number;
  promoCode?: string;
  fare: number;
  scheduledAt?: string;
  captain?: CaptainProfile;
  driverLocation?: LatLng;
  driverEtaMin?: number;
  routePoints: LatLng[];
  progressPercent: number;
  rating?: number;
  feedback?: string;
  cancellationReason?: string;
  events: RideEvent[];
  createdAt: string;
  updatedAt: string;
}

export interface PromoCode {
  code: string;
  title: string;
  description: string;
  discountType: "flat" | "percent";
  value: number;
  maxDiscount: number;
  minFare: number;
  applicableVehicles?: VehicleType[];
}

export interface WalletTransaction {
  id: string;
  userId: string;
  type: "credit" | "debit";
  amount: number;
  title: string;
  subtitle: string;
  createdAt: string;
}
