"use client";

import { Bike, Car, CarFront, Package, Truck } from "lucide-react";
import { VehicleType } from "@/types";

interface VehicleIconProps {
  type: VehicleType;
  className?: string;
  size?: number;
}

export function VehicleIcon({ type, className = "", size = 22 }: VehicleIconProps) {
  switch (type) {
    case "bike":
      return <Bike size={size} className={className} />;
    case "auto":
      return <CarFront size={size} className={className} />;
    case "mini":
      return <Car size={size} className={className} />;
    case "sedan":
      return <Car size={size} className={className} />;
    case "xl":
      return <Truck size={size} className={className} />;
    case "parcel":
      return <Package size={size} className={className} />;
    default:
      return <Car size={size} className={className} />;
  }
}

export function vehicleBadgeTone(type: VehicleType): string {
  switch (type) {
    case "bike":
      return "bg-[#2EC4B6]/15 text-[#1E3A8A] border-[#2EC4B6]/40";
    case "auto":
      return "bg-[#F2C14E]/25 text-[#1E3A8A] border-[#F2C14E]/60";
    case "mini":
      return "bg-[#1E3A8A]/10 text-[#1E3A8A] border-[#1E3A8A]/20";
    case "sedan":
      return "bg-[#1E3A8A] text-[#F2C14E] border-[#1E3A8A]";
    case "xl":
      return "bg-indigo-100 text-[#1E3A8A] border-indigo-200";
    case "parcel":
      return "bg-[#FFF7E6] text-[#1E3A8A] border-[#F2C14E]/60";
    default:
      return "bg-[#FFF7E6] text-[#1E3A8A] border-[#F1E6CE]";
  }
}
