"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Clock,
  Compass,
  LayoutDashboard,
  Menu,
  ShieldCheck,
  User,
  Wallet,
  X,
} from "lucide-react";
import { useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { formatINR } from "@/lib/utils";
import { YaraLogo } from "./YaraLogo";

const NAV_ITEMS = [
  { href: "/", label: "Book Ride", icon: Compass },
  { href: "/rides", label: "My Rides", icon: Clock },
  { href: "/wallet", label: "Wallet", icon: Wallet },
  { href: "/captain", label: "Captain", icon: ShieldCheck },
  { href: "/admin", label: "Admin", icon: LayoutDashboard },
  { href: "/account", label: "Account", icon: User },
];

export function Navbar() {
  const pathname = usePathname();
  const { user, activeRide, setAuthModalOpen } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-[900] h-[68px] bg-[#FFFBF2]/95 backdrop-blur-md border-b border-[#F1E6CE] shadow-sm">
      <div className="max-w-[1440px] mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-4">
        {/* Brand */}
        <Link href="/" className="group flex items-center shrink-0">
          <YaraLogo size="md" />
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden md:flex items-center gap-1 bg-white p-1 rounded-2xl border border-[#F1E6CE] shadow-sm">
          {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
            const active = pathname === href;
            return (
              <Link
                key={href}
                href={href}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-sm font-semibold transition-all ${
                  active
                    ? "bg-[#1E3A8A] text-white shadow-sm"
                    : "text-[#4B5563] hover:text-[#1E3A8A] hover:bg-[#FFF7E6]"
                }`}
              >
                <Icon size={16} className={active ? "text-[#F2C14E]" : ""} />
                {label}
              </Link>
            );
          })}
        </nav>

        {/* Right Actions */}
        <div className="flex items-center gap-2.5">
          {activeRide && (
            <Link
              href="/"
              className="hidden sm:flex items-center gap-2 rounded-full bg-[#2EC4B6]/15 border border-[#2EC4B6]/50 px-3 py-1.5 text-xs font-bold text-[#1E3A8A] hover:bg-[#2EC4B6]/25 transition"
            >
              <span className="h-2 w-2 rounded-full bg-[#2EC4B6] animate-ping" />
              Live Ride · {activeRide.bookingCode}
            </Link>
          )}

          {user ? (
            <>
              <Link
                href="/wallet"
                className="hidden sm:flex items-center gap-1.5 rounded-full bg-white hover:bg-[#FFF7E6] border border-[#F1E6CE] px-3 py-1.5 text-xs font-bold text-[#1E3A8A] transition"
              >
                <Wallet size={14} className="text-[#F2C14E]" />
                {formatINR(user.walletBalance)}
              </Link>
              <Link
                href="/account"
                className="flex items-center gap-2 rounded-full bg-[#1E3A8A] hover:bg-[#152C6B] text-white pl-1.5 pr-3.5 py-1 text-sm font-semibold transition shadow-sm"
              >
                <span className="h-7 w-7 rounded-full bg-[#F2C14E] text-[#1E3A8A] text-xs font-black flex items-center justify-center">
                  {user.name
                    .split(" ")
                    .map((n) => n[0])
                    .slice(0, 2)
                    .join("")
                    .toUpperCase()}
                </span>
                <span className="hidden sm:inline max-w-[110px] truncate">
                  {user.name.split(" ")[0]}
                </span>
              </Link>
            </>
          ) : (
            <button
              onClick={() => setAuthModalOpen(true)}
              className="rounded-full bg-[#1E3A8A] hover:bg-[#152C6B] text-white px-5 py-2 text-sm font-bold transition shadow-sm flex items-center gap-1.5"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-[#F2C14E]" />
              Sign In
            </button>
          )}

          <button
            onClick={() => setMobileOpen((prev) => !prev)}
            className="md:hidden h-9 w-9 rounded-xl bg-white border border-[#F1E6CE] flex items-center justify-center text-[#1E3A8A] hover:bg-[#FFF7E6]"
            aria-label="Toggle menu"
          >
            {mobileOpen ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
      </div>

      {/* Mobile Dropdown */}
      {mobileOpen && (
        <div className="md:hidden absolute inset-x-0 top-[68px] bg-[#FFFBF2] border-b border-[#F1E6CE] shadow-float p-3 space-y-1 z-[950]">
          {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
            const active = pathname === href;
            return (
              <Link
                key={href}
                href={href}
                onClick={() => setMobileOpen(false)}
                className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold ${
                  active ? "bg-[#1E3A8A] text-white" : "text-[#4B5563] hover:bg-[#FFF7E6]"
                }`}
              >
                <Icon size={18} className={active ? "text-[#F2C14E]" : ""} />
                {label}
              </Link>
            );
          })}
        </div>
      )}

      {/* Mobile Bottom App Navigation Bar */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed inset-x-0 bottom-0 z-[920] bg-[#FFFBF2]/98 backdrop-blur-md border-t border-[#F1E6CE] shadow-[0_-6px_24px_-12px_rgba(30,58,138,0.16)] pb-[env(safe-area-inset-bottom)]"
      >
        <div className="grid grid-cols-5 h-[62px] px-1">
          {[
            { href: "/", label: "Ride", icon: Compass },
            { href: "/rides", label: "Rides", icon: Clock },
            { href: "/wallet", label: "Wallet", icon: Wallet },
            { href: "/captain", label: "Captain", icon: ShieldCheck },
            { href: "/admin", label: "Admin", icon: LayoutDashboard },
          ].map(({ href, label, icon: Icon }) => {
            const active = pathname === href;
            return (
              <Link
                key={href}
                href={href}
                className={`flex flex-col items-center justify-center gap-1 rounded-xl mx-0.5 my-1 text-[10px] font-bold transition-colors ${
                  active
                    ? "text-[#1E3A8A]"
                    : "text-[#4B5563]/70 hover:text-[#1E3A8A]"
                }`}
              >
                <span
                  className={`flex items-center justify-center h-7 w-11 rounded-full transition-colors ${
                    active ? "bg-[#1E3A8A] text-[#F2C14E]" : ""
                  }`}
                >
                  <Icon size={17} />
                </span>
                <span>{label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </header>
  );
}
