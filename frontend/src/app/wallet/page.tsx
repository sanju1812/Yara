"use client";

import { useEffect, useState } from "react";
import {
  ArrowDownLeft,
  ArrowUpRight,
  Copy,
  Loader2,
  Plus,
  Tag,
  Wallet,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { api } from "@/lib/api";
import { PromoCode, WalletTransaction } from "@/types";
import { formatDateTime, formatINR } from "@/lib/utils";

const QUICK_AMOUNTS = [100, 250, 500, 1000];

export default function WalletPage() {
  const { user, refreshUser, setAuthModalOpen, notify } = useAuth();
  const [balance, setBalance] = useState(0);
  const [transactions, setTransactions] = useState<WalletTransaction[]>([]);
  const [promos, setPromos] = useState<PromoCode[]>([]);
  const [customAmount, setCustomAmount] = useState("250");
  const [adding, setAdding] = useState(false);

  const loadData = async () => {
    api
      .getPromos()
      .then((res) => setPromos(res.promos))
      .catch(() => {});
    if (!user) return;
    try {
      const data = await api.getWallet();
      setBalance(data.balance);
      setTransactions(data.transactions);
    } catch (err) {
      notify(err instanceof Error ? err.message : "Could not load wallet", "error");
    }
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  const handleTopup = async (amount: number) => {
    if (!user) {
      setAuthModalOpen(true);
      return;
    }
    setAdding(true);
    try {
      const res = await api.topupWallet(amount, "upi");
      setBalance(res.balance);
      setTransactions((prev) => [res.transaction, ...prev]);
      await refreshUser();
      notify(`Added ${formatINR(amount)} to your Yara Wallet`, "success");
    } catch (err) {
      notify(err instanceof Error ? err.message : "Top-up failed", "error");
    } finally {
      setAdding(false);
    }
  };

  return (
    <div className="max-w-5xl w-full mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div>
        <h1 className="text-3xl font-black tracking-tight text-slate-900">Yara Wallet</h1>
        <p className="text-sm text-slate-500 mt-1">
          Instant cashless payments, cashback, and exclusive ride offers
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Balance Card */}
        <div className="lg:col-span-2 rounded-3xl bg-[#1E3A8A] text-white p-7 shadow-float flex flex-col justify-between gap-6">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-amber-400">
                Available Balance
              </p>
              <p className="text-4xl sm:text-5xl font-black tracking-tight mt-2">
                {user ? formatINR(balance) : "₹0"}
              </p>
              <p className="text-xs text-slate-400 mt-2">
                Zero convenience fees when paying with Yara Wallet
              </p>
            </div>
            <div className="h-12 w-12 rounded-2xl bg-amber-400 text-slate-950 flex items-center justify-center">
              <Wallet size={24} />
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex flex-wrap gap-2">
              {QUICK_AMOUNTS.map((amt) => (
                <button
                  key={amt}
                  disabled={adding}
                  onClick={() => handleTopup(amt)}
                  className="rounded-xl bg-white/10 hover:bg-amber-400 hover:text-slate-950 border border-white/15 px-4 py-2 text-xs font-bold transition"
                >
                  + {formatINR(amt)}
                </button>
              ))}
            </div>
            <div className="flex gap-2">
              <input
                type="number"
                min={50}
                max={10000}
                value={customAmount}
                onChange={(e) => setCustomAmount(e.target.value)}
                className="flex-1 rounded-xl bg-white/10 border border-white/20 px-4 py-2.5 text-sm font-bold text-white outline-none focus:border-amber-400"
                placeholder="Enter amount"
              />
              <button
                disabled={adding}
                onClick={() => handleTopup(Number(customAmount) || 0)}
                className="rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black px-5 py-2.5 text-sm flex items-center gap-1.5 transition"
              >
                {adding ? <Loader2 size={16} className="animate-spin" /> : <Plus size={16} />}
                Add Money
              </button>
            </div>
          </div>
        </div>

        {/* Promo Codes */}
        <div className="rounded-3xl bg-white border border-slate-200 p-5 space-y-3 shadow-sm">
          <div className="flex items-center gap-2 text-slate-900 font-black text-base">
            <Tag size={18} className="text-amber-600" />
            Active Offers
          </div>
          <div className="space-y-2.5">
            {promos.map((promo) => (
              <div
                key={promo.code}
                className="rounded-2xl bg-amber-50/70 border border-dashed border-amber-300 p-3 space-y-1"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono font-black text-xs text-slate-900 bg-white border border-amber-300 px-2 py-0.5 rounded-md">
                    {promo.code}
                  </span>
                  <button
                    onClick={() => {
                      navigator.clipboard?.writeText(promo.code).catch(() => {});
                      notify(`Copied coupon code ${promo.code}`, "success");
                    }}
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-800 hover:text-slate-900"
                  >
                    <Copy size={12} /> Copy
                  </button>
                </div>
                <p className="text-xs font-bold text-slate-900">{promo.title}</p>
                <p className="text-[11px] text-slate-600">{promo.description}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Transactions */}
      <div className="rounded-3xl bg-white border border-slate-200 overflow-hidden shadow-sm">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <h2 className="text-base font-black text-slate-900">Recent Transactions</h2>
          <span className="text-xs text-slate-400 font-semibold">
            {transactions.length} entries
          </span>
        </div>

        {!user ? (
          <div className="p-10 text-center space-y-3">
            <p className="text-sm text-slate-500">Sign in to view your wallet ledger.</p>
            <button
              onClick={() => setAuthModalOpen(true)}
              className="rounded-xl bg-slate-900 text-white px-5 py-2.5 text-xs font-bold"
            >
              Sign In
            </button>
          </div>
        ) : transactions.length === 0 ? (
          <p className="p-10 text-center text-sm text-slate-500">No wallet transactions yet.</p>
        ) : (
          <div className="divide-y divide-slate-100">
            {transactions.map((txn) => (
              <div key={txn.id} className="px-6 py-4 flex items-center gap-3.5">
                <div
                  className={`h-10 w-10 rounded-xl flex items-center justify-center shrink-0 ${
                    txn.type === "credit"
                      ? "bg-emerald-100 text-emerald-700"
                      : "bg-slate-100 text-slate-700"
                  }`}
                >
                  {txn.type === "credit" ? (
                    <ArrowDownLeft size={18} />
                  ) : (
                    <ArrowUpRight size={18} />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold text-slate-900 truncate">{txn.title}</p>
                  <p className="text-xs text-slate-500 truncate">
                    {txn.subtitle} · {formatDateTime(txn.createdAt)}
                  </p>
                </div>
                <span
                  className={`text-sm font-black shrink-0 ${
                    txn.type === "credit" ? "text-emerald-700" : "text-slate-900"
                  }`}
                >
                  {txn.type === "credit" ? "+" : "-"}
                  {formatINR(txn.amount)}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
