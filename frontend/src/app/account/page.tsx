"use client";

import { useEffect, useState } from "react";
import {
  Briefcase,
  Home,
  LogOut,
  MapPin,
  Plus,
  ShieldAlert,
  Star,
  Trash2,
  User,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { api } from "@/lib/api";
import { SavedPlace } from "@/types";

export default function AccountPage() {
  const { user, refreshUser, logout, setAuthModalOpen, notify } = useAuth();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [saving, setSaving] = useState(false);

  const [places, setPlaces] = useState<SavedPlace[]>([]);
  const [newPlaceLabel, setNewPlaceLabel] = useState("Gym");
  const [newPlaceAddress, setNewPlaceAddress] = useState("");

  const [contactName, setContactName] = useState("");
  const [contactPhone, setContactPhone] = useState("");

  useEffect(() => {
    if (!user) return;
    setName(user.name);
    setPhone(user.phone);
    api
      .getSavedPlaces()
      .then((res) => setPlaces(res.places))
      .catch(() => {});
  }, [user]);

  if (!user) {
    return (
      <div className="max-w-lg mx-auto px-4 py-20 text-center space-y-4">
        <div className="h-14 w-14 rounded-2xl bg-slate-900 text-amber-400 flex items-center justify-center mx-auto">
          <User size={26} />
        </div>
        <h1 className="text-2xl font-black text-slate-900">Your Yara Account</h1>
        <p className="text-sm text-slate-500">
          Sign in to manage your profile, saved places, and emergency contacts.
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

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.updateProfile({ name, phone });
      await refreshUser();
      notify("Profile updated successfully", "success");
    } catch (err) {
      notify(err instanceof Error ? err.message : "Could not update profile", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleAddPlace = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPlaceAddress.trim()) return;
    try {
      const { place } = await api.addSavedPlace({
        label: newPlaceLabel,
        name: newPlaceLabel,
        address: newPlaceAddress.trim(),
        city: "Bengaluru",
        lat: 12.9716 + (Math.random() - 0.5) * 0.04,
        lng: 77.6186 + (Math.random() - 0.5) * 0.04,
      });
      setPlaces((prev) => [...prev, place]);
      setNewPlaceAddress("");
      notify("Saved place added", "success");
    } catch (err) {
      notify(err instanceof Error ? err.message : "Could not add place", "error");
    }
  };

  const handleDeletePlace = async (id: string) => {
    try {
      await api.deleteSavedPlace(id);
      setPlaces((prev) => prev.filter((p) => p.id !== id));
      notify("Removed saved place", "info");
    } catch (err) {
      notify(err instanceof Error ? err.message : "Could not remove place", "error");
    }
  };

  const handleAddContact = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.addEmergencyContact({ name: contactName, phone: contactPhone });
      setContactName("");
      setContactPhone("");
      await refreshUser();
      notify("Emergency contact added", "success");
    } catch (err) {
      notify(err instanceof Error ? err.message : "Could not add contact", "error");
    }
  };

  const handleRemoveContact = async (id: string) => {
    try {
      await api.deleteEmergencyContact(id);
      await refreshUser();
      notify("Emergency contact removed", "info");
    } catch (err) {
      notify(err instanceof Error ? err.message : "Could not remove contact", "error");
    }
  };

  return (
    <div className="max-w-5xl w-full mx-auto px-4 sm:px-6 py-8 space-y-6">
      {/* Header */}
      <div className="rounded-3xl bg-white border border-slate-200 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm">
        <div className="flex items-center gap-4">
          <div className="h-14 w-14 rounded-2xl bg-[#1E3A8A] text-[#F2C14E] text-xl font-black flex items-center justify-center">
            {user.name
              .split(" ")
              .map((n) => n[0])
              .slice(0, 2)
              .join("")
              .toUpperCase()}
          </div>
          <div>
            <h1 className="text-2xl font-black text-slate-900">{user.name}</h1>
            <p className="text-xs text-slate-500 flex items-center gap-2 mt-0.5">
              <span>{user.email}</span>
              <span>·</span>
              <span className="inline-flex items-center gap-0.5 font-bold text-slate-800">
                <Star size={12} className="fill-amber-400 text-amber-400" />
                {user.rating.toFixed(1)} Rider Rating
              </span>
            </p>
          </div>
        </div>

        <button
          onClick={logout}
          className="inline-flex items-center gap-2 rounded-2xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 px-4 py-2.5 text-xs font-bold transition"
        >
          <LogOut size={15} /> Sign Out
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Profile Form */}
        <form
          onSubmit={handleSaveProfile}
          className="rounded-3xl bg-white border border-slate-200 p-6 space-y-4 shadow-sm"
        >
          <h2 className="text-base font-black text-slate-900 flex items-center gap-2">
            <User size={18} className="text-amber-600" /> Profile Details
          </h2>
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">Full Name</label>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-slate-900"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">Phone Number</label>
            <input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-slate-900"
            />
          </div>
          <button
            disabled={saving}
            type="submit"
            className="w-full rounded-2xl bg-slate-900 hover:bg-slate-800 text-white py-3 text-xs font-bold transition"
          >
            {saving ? "Saving..." : "Save Profile Changes"}
          </button>
        </form>

        {/* Emergency Contacts */}
        <div className="rounded-3xl bg-white border border-slate-200 p-6 space-y-4 shadow-sm">
          <h2 className="text-base font-black text-slate-900 flex items-center gap-2">
            <ShieldAlert size={18} className="text-rose-600" /> Safety & Emergency Contacts
          </h2>

          <div className="space-y-2">
            {user.emergencyContacts.length === 0 ? (
              <p className="text-xs text-slate-500">Add trusted contacts for one-tap SOS alerts.</p>
            ) : (
              user.emergencyContacts.map((c) => (
                <div
                  key={c.id}
                  className="flex items-center justify-between rounded-xl bg-slate-50 border border-slate-200 px-3.5 py-2.5"
                >
                  <div>
                    <p className="text-sm font-bold text-slate-900">{c.name}</p>
                    <p className="text-xs text-slate-500">{c.phone}</p>
                  </div>
                  <button
                    onClick={() => handleRemoveContact(c.id)}
                    className="text-slate-400 hover:text-rose-600"
                    aria-label="Remove contact"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              ))
            )}
          </div>

          <form onSubmit={handleAddContact} className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2">
            <input
              required
              value={contactName}
              onChange={(e) => setContactName(e.target.value)}
              placeholder="Contact name"
              className="rounded-xl border border-slate-300 px-3 py-2 text-xs outline-none focus:border-slate-900"
            />
            <input
              required
              value={contactPhone}
              onChange={(e) => setContactPhone(e.target.value)}
              placeholder="Phone number"
              className="rounded-xl border border-slate-300 px-3 py-2 text-xs outline-none focus:border-slate-900"
            />
            <button
              type="submit"
              className="sm:col-span-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white py-2.5 text-xs font-bold flex items-center justify-center gap-1.5"
            >
              <Plus size={14} /> Add Emergency Contact
            </button>
          </form>
        </div>
      </div>

      {/* Saved Places */}
      <div className="rounded-3xl bg-white border border-slate-200 p-6 space-y-4 shadow-sm">
        <h2 className="text-base font-black text-slate-900 flex items-center gap-2">
          <MapPin size={18} className="text-amber-600" /> Saved Places
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {places.map((p) => (
            <div
              key={p.id}
              className="flex items-start justify-between gap-3 rounded-2xl border border-slate-200 p-3.5"
            >
              <div className="flex items-start gap-2.5 min-w-0">
                <div className="h-9 w-9 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center shrink-0">
                  {p.label.toLowerCase() === "home" ? (
                    <Home size={16} />
                  ) : p.label.toLowerCase() === "work" ? (
                    <Briefcase size={16} />
                  ) : (
                    <MapPin size={16} />
                  )}
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-slate-900">{p.label}</p>
                  <p className="text-xs text-slate-500 truncate">{p.address}</p>
                </div>
              </div>
              <button
                onClick={() => handleDeletePlace(p.id)}
                className="text-slate-400 hover:text-rose-600 shrink-0"
                aria-label="Delete saved place"
              >
                <Trash2 size={15} />
              </button>
            </div>
          ))}
        </div>

        <form onSubmit={handleAddPlace} className="flex flex-col sm:flex-row gap-2 pt-2">
          <input
            value={newPlaceLabel}
            onChange={(e) => setNewPlaceLabel(e.target.value)}
            placeholder="Label (Home, Work, Gym)"
            className="sm:w-40 rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold outline-none focus:border-slate-900"
          />
          <input
            required
            value={newPlaceAddress}
            onChange={(e) => setNewPlaceAddress(e.target.value)}
            placeholder="Full street address"
            className="flex-1 rounded-xl border border-slate-300 px-3 py-2 text-xs outline-none focus:border-slate-900"
          />
          <button
            type="submit"
            className="rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black px-5 py-2 text-xs flex items-center justify-center gap-1"
          >
            <Plus size={14} /> Save Place
          </button>
        </form>
      </div>
    </div>
  );
}
