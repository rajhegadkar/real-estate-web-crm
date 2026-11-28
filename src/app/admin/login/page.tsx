"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { ArrowLeft, Building2, Lock, Mail, ShieldCheck } from "lucide-react";

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/admin/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Invalid credentials.");
        return;
      }
      router.push("/admin");
      router.refresh();
    } catch {
      setError("Network error while signing in.");
    } finally {
      setLoading(false);
    }
  };

  const fillDemo = (demoEmail: string, demoPass: string) => {
    setEmail(demoEmail);
    setPassword(demoPass);
    setError(null);
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#0D0D0F] px-4 py-12 text-white">
      <div className="w-full max-w-md">
        <Link
          href="/"
          className="mb-6 inline-flex items-center gap-2 text-xs font-medium text-white/65 transition hover:text-[#E2CB98]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Return to Public Website
        </Link>

        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
          className="rounded-3xl border border-[#C5A059]/30 bg-[#141416] p-8 shadow-2xl"
        >
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#C5A059]/50 bg-[#0D0D0F] text-[#C5A059]">
              <Building2 className="h-5 w-5" />
            </div>
            <div>
              <h1 className="font-serif text-2xl font-semibold text-white">
                CRM Login
              </h1>
              <p className="text-xs text-[#C5A059]">
                Royal Tech Properties Pvt. Ltd. • Role-Protected Console
              </p>
            </div>
          </div>

          {error && (
            <div className="mt-5 rounded-xl border border-red-500/40 bg-red-950/50 px-4 py-3 text-xs text-red-200">
              {error}
            </div>
          )}

          <form onSubmit={handleLogin} className="mt-6 space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-white/80">
                Admin Email
              </label>
              <div className="relative">
                <Mail className="absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#C5A059]" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@royaltechproperties.in"
                  className="w-full rounded-xl border border-white/15 bg-[#0D0D0F] py-2.5 pr-4 pl-10 text-sm text-white outline-none focus:border-[#C5A059]"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-white/80">
                Password
              </label>
              <div className="relative">
                <Lock className="absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#C5A059]" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-xl border border-white/15 bg-[#0D0D0F] py-2.5 pr-4 pl-10 text-sm text-white outline-none focus:border-[#C5A059]"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full cursor-pointer rounded-xl bg-[#C5A059] px-5 py-3 text-sm font-semibold text-[#0D0D0F] transition hover:bg-[#D6B87A] disabled:opacity-60"
            >
              {loading ? "Authenticating..." : "Sign In to Dashboard"}
            </button>
          </form>

          {/* Seeded Evaluation Access Info */}
          <div className="mt-6 rounded-2xl border border-white/10 bg-[#0D0D0F] p-4">
            <div className="flex items-center gap-2 text-[11px] font-semibold tracking-wider text-[#E2CB98] uppercase">
              <ShieldCheck className="h-3.5 w-3.5 text-[#C5A059]" />
              Seeded RBAC Accounts
            </div>
            <div className="mt-3 grid gap-2 text-xs">
              <button
                type="button"
                onClick={() => fillDemo("admin@royaltechproperties.in", "RoyalTech@2026")}
                className="flex cursor-pointer items-center justify-between rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-left transition hover:border-[#C5A059]/50"
              >
                <div>
                  <span className="block font-semibold text-white">Super Admin (Director)</span>
                  <span className="font-mono text-[11px] text-white/60">
                    admin@royaltechproperties.in
                  </span>
                </div>
                <span className="rounded bg-[#C5A059]/20 px-2 py-0.5 text-[10px] font-semibold text-[#E2CB98]">
                  Autofill
                </span>
              </button>
              <button
                type="button"
                onClick={() => fillDemo("danish@royaltechproperties.in", "Broker@2026")}
                className="flex cursor-pointer items-center justify-between rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-left transition hover:border-[#C5A059]/50"
              >
                <div>
                  <span className="block font-semibold text-white">Director / Senior Broker</span>
                  <span className="font-mono text-[11px] text-white/60">
                    danish@royaltechproperties.in
                  </span>
                </div>
                <span className="rounded bg-white/10 px-2 py-0.5 text-[10px] font-semibold text-white/75">
                  Autofill
                </span>
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
