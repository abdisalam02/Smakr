"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import {
  Plus,
  LogOut,
  ShieldCheck,
  Sparkles,
  ChevronDown,
  Palette,
  Radar,
} from "lucide-react";
import { useCityPulseStore } from "@/store/useCityPulseStore";
import type { UserProfile } from "@/types";
import SmakrLogo from "@/components/ui/SmakrLogo";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { OfficialSmakrMascot } from "@/lib/officialSmakrMascot";
import { isWinterThemeActive } from "@/lib/seasonalTheme";

export function Header({ initialUser }: { initialUser?: UserProfile | null }) {
  const router = useRouter();
  const pathname = usePathname();
  if (pathname === "/studio") return null;
  const openCreateDish = useCityPulseStore((state) => state.openCreateDish);
  const storeUser = useCityPulseStore((state) => state.currentUser);
  const storeResolved = useCityPulseStore((state) => state.isAuthResolved);
  // Before client auth resolves, show initialUser from SSR to avoid a logged-out flash.
  // Once auth has resolved on the client, storeUser is authoritative (null means logged out).
  const currentUser = storeResolved ? storeUser : (initialUser ?? storeUser ?? null);
  const isAuthResolved = storeResolved || initialUser !== undefined;
  const setIsAuthModalOpen = useCityPulseStore((state) => state.setIsAuthModalOpen);
  const openAvatarStudio = useCityPulseStore((state) => state.openAvatarStudio);
  const openBetaFeedback = useCityPulseStore((state) => state.openBetaFeedback);
  const logout = useCityPulseStore((state) => state.logout);
  const showToast = useCityPulseStore((state) => state.showToast);

  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [menuOpen]);

  const handleSignOut = async () => {
    setMenuOpen(false);
    logout();
    const supabase = getSupabaseBrowserClient();
    if (supabase) {
      try {
        await supabase.auth.signOut();
      } catch {
        // Ignore — local state is cleared regardless.
      }
    }
    router.refresh();
    showToast("Signed out of Smakr.");
  };

  // Authorization is a role, never an email/handle heuristic.
  const isAdmin = currentUser?.role === "admin";
  const isOfficial = Boolean(currentUser?.is_official || isAdmin);
  const winter = isWinterThemeActive();

  const initials = currentUser
    ? (currentUser.name || currentUser.handle || "?")
        .replace(/[@_.]/g, " ")
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((w) => w[0])
        .join("")
        .toUpperCase()
    : "";

  return (
    <header className="fixed top-0 left-0 right-0 z-50 bg-transparent pt-safe pt-3 px-3.5 sm:px-6 transition-colors pointer-events-none">
      {/* Warm-oat frosted bar, revealed once the feed is scrolled so swimlane
          titles can never bleed behind the logo or account pill. */}
      <div className="w-full max-w-7xl mx-auto flex items-center justify-between gap-3">
        {/* Top-Left Pill: Warm-oat translucent capsule */}
        <div className="flex items-center gap-3 pointer-events-auto shrink-0">
          <div className="relative bg-[#FAF7F2]/95 dark:bg-[#181615]/95 shadow-md border border-[#E4D9C8] dark:border-white/15 rounded-full px-3.5 py-1.5 hover:bg-[#FAF7F2] dark:hover:bg-[#181615] transition-colors">
            {winter && (
              <svg
                aria-hidden="true"
                viewBox="0 0 92 14"
                className="pointer-events-none absolute -top-[4.5px] left-2.5 w-[72px] h-[11px]"
              >
                <path
                  d="M 4 8 C 8 2, 18 1, 28 5 C 34 7, 38 3, 48 2.5 C 58 2, 66 6, 74 4.5 C 80 3.5, 86 5.5, 88 8.5 C 85 10.5, 79 9.5, 75 11.5 C 71 13, 66 9.5, 58 10.5 C 50 11.5, 44 8.5, 36 10.5 C 28 12.5, 22 9, 14 10 C 9 10.5, 5 9.5, 4 8 Z"
                  fill="#FFFFFF"
                  stroke="#D8E3EE"
                  strokeWidth="1.2"
                  strokeLinejoin="round"
                />
              </svg>
            )}
            <SmakrLogo variant="solid-orange" />
          </div>
        </div>

        {/* Top-Right Pill: Matching Warm-oat capsule */}
        <div className="flex items-center gap-2 pointer-events-auto shrink-0">
          {currentUser ? (
            <div className="relative" ref={menuRef}>
              <button
                onClick={() => setMenuOpen((v) => !v)}
                aria-haspopup="menu"
                aria-expanded={menuOpen}
                className="relative flex items-center gap-2 pl-1 pr-3 py-1 rounded-full bg-[#FAF7F2]/95 dark:bg-[#181615]/95 shadow-md border border-[#E4D9C8] dark:border-white/15 hover:bg-[#FAF7F2] dark:hover:bg-[#181615] transition-transform active:scale-95"
                title="Account menu"
              >
                {winter && (
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 64 12"
                    className="pointer-events-none absolute -top-[4.5px] right-3 w-[52px] h-[10px]"
                  >
                    <path
                      d="M 3 7 C 9 2, 19 1.5, 29 4.5 C 37 6.5, 45 2, 55 4 C 59 5, 62 6.5, 61 8.5 C 58 10, 52 8.5, 46 10 C 39 11.5, 34 8, 26 9.5 C 18 11, 12 8.5, 6 9 C 3 9, 1.5 8, 3 7 Z"
                      fill="#FFFFFF"
                      stroke="#D8E3EE"
                      strokeWidth="1.1"
                      strokeLinejoin="round"
                    />
                  </svg>
                )}
                <span className="w-7 h-7 rounded-full bg-zinc-100 flex items-center justify-center overflow-hidden ring-1 ring-black/5 shrink-0">
                  {isOfficial ? (
                    <OfficialSmakrMascot size={28} />
                  ) : currentUser.avatar_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={currentUser.avatar_url}
                      alt={currentUser.handle}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span className="w-full h-full bg-zinc-900 text-white flex items-center justify-center text-[10px] font-bold tracking-tight">
                      {initials}
                    </span>
                  )}
                </span>
                <span className="text-xs font-semibold text-zinc-800 dark:text-zinc-100 max-w-[100px] truncate">
                  {currentUser.handle}
                </span>
                <ChevronDown
                  className={`w-3.5 h-3.5 text-zinc-400 transition-transform duration-200 ${menuOpen ? "rotate-180" : ""}`}
                />
              </button>

              <AnimatePresence>
                {menuOpen && (
                  <motion.div
                    role="menu"
                    initial={{ opacity: 0, scale: 0.95, y: -6 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95, y: -6 }}
                    transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                    className="absolute right-0 top-full mt-2 w-64 rounded-2xl border border-[#E4D9C8] bg-[#FAF7F2]/95 shadow-2xl p-1.5 z-50 origin-top-right"
                  >
                    <div className="px-3 py-2.5 border-b border-black/[0.06]">
                      <p className="text-xs font-bold text-zinc-900 truncate">
                        {currentUser.name || currentUser.handle}
                      </p>
                      <p className="text-[10px] text-zinc-500 truncate">
                        {currentUser.email || currentUser.handle}
                      </p>
                      <div className="flex items-center gap-1.5 mt-1.5">
                        <span
                          className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full ${
                            isAdmin
                              ? "bg-[#e84a27]/15 text-[#e84a27]"
                              : "bg-zinc-200/70 text-zinc-600"
                          }`}
                        >
                          {isAdmin ? "✦ Admin" : "Foodie"}
                        </span>
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#e84a27]/10 text-[#e84a27] border border-[#e84a27]/20">
                          ✦ Beta Tester
                        </span>
                      </div>
                    </div>

                    <button
                      onClick={() => {
                        setMenuOpen(false);
                        openCreateDish();
                      }}
                      role="menuitem"
                      className="w-full flex items-center gap-2 px-3 py-2 mt-1 rounded-xl text-xs font-semibold text-zinc-700 hover:bg-black/5 hover:text-zinc-950 transition-colors text-left"
                    >
                      <Plus className="w-3.5 h-3.5 text-[#e84a27]" />
                      <span>Add Dish</span>
                    </button>

                    {isAdmin && (
                      <>
                        <Link
                          href="/admin"
                          role="menuitem"
                          onClick={() => setMenuOpen(false)}
                          className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-zinc-700 hover:bg-amber-50 hover:text-amber-900 transition-colors"
                        >
                          <ShieldCheck className="w-3.5 h-3.5 text-[#e84a27]" />
                          <span>Control Center</span>
                        </Link>

                        <Link
                          href="/admin/automations"
                          role="menuitem"
                          onClick={() => setMenuOpen(false)}
                          className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-zinc-700 hover:bg-amber-50 hover:text-amber-900 transition-colors"
                        >
                          <Radar className="w-3.5 h-3.5 text-[#e84a27]" />
                          <span>Automations Hub</span>
                        </Link>

                        <Link
                          href="/studio"
                          role="menuitem"
                          onClick={() => setMenuOpen(false)}
                          className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-zinc-700 hover:bg-amber-50 hover:text-amber-900 transition-colors"
                        >
                          <Sparkles className="w-3.5 h-3.5 text-[#e84a27]" />
                          <span>Social &amp; Mascot Studio</span>
                        </Link>

                        <button
                          onClick={() => {
                            setMenuOpen(false);
                            openAvatarStudio();
                          }}
                          role="menuitem"
                          className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-bold text-[#e84a27] bg-[#e84a27]/8 hover:bg-[#e84a27]/15 transition-colors text-left"
                        >
                          <Palette className="w-3.5 h-3.5 text-[#e84a27]" />
                          <span>✦ Customize Smakr Mascot</span>
                        </button>
                      </>
                    )}

                    {!isOfficial && (
                      <button
                        onClick={() => {
                          setMenuOpen(false);
                          openAvatarStudio();
                        }}
                        role="menuitem"
                        className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-zinc-700 hover:bg-black/5 hover:text-zinc-950 transition-colors text-left"
                      >
                        <Palette className="w-3.5 h-3.5 text-[#e84a27]" />
                        <span>Customize Profile Mascot</span>
                      </button>
                    )}

                    {isAdmin && (
                      <button
                        onClick={() => {
                          setMenuOpen(false);
                          (window as unknown as { openOnboardingPreview?: () => void }).openOnboardingPreview?.();
                        }}
                        role="menuitem"
                        className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-zinc-700 hover:bg-black/5 hover:text-zinc-950 transition-colors text-left"
                      >
                        <Sparkles className="w-3.5 h-3.5 text-[#e84a27]" />
                        <span>Preview Signup Onboarding</span>
                      </button>
                    )}

                    <button
                      onClick={() => {
                        setMenuOpen(false);
                        openBetaFeedback();
                      }}
                      role="menuitem"
                      className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-zinc-700 hover:bg-black/5 hover:text-zinc-950 transition-colors text-left"
                    >
                      <span className="text-[13px] leading-none">💬</span>
                      <span>Send Beta Feedback</span>
                    </button>

                    <button
                      onClick={handleSignOut}
                      role="menuitem"
                      className="w-full flex items-center gap-2 px-3 py-2 mt-1 rounded-xl text-xs font-semibold text-red-600 hover:bg-red-50 transition-colors text-left"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      <span>Sign Out</span>
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          ) : !isAuthResolved ? (
            <div
              className="flex items-center gap-2 pl-1 pr-3 py-1 rounded-full bg-[#FAF7F2]/95 dark:bg-[#181615]/95 shadow-md border border-[#E4D9C8] dark:border-white/15 animate-pulse"
              aria-label="Loading account"
            >
              <span className="w-7 h-7 rounded-full bg-zinc-200 dark:bg-zinc-700" />
              <span className="h-3 w-16 rounded-full bg-zinc-200 dark:bg-zinc-700" />
            </div>
          ) : (
            <button
              onClick={() => setIsAuthModalOpen(true)}
              className="relative flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#FAF7F2]/95 dark:bg-[#181615]/95 shadow-md border border-[#E4D9C8] dark:border-white/15 hover:bg-[#FAF7F2] dark:hover:bg-[#181615] text-xs font-semibold text-zinc-800 dark:text-zinc-200 transition-colors active:scale-95"
            >
              {winter && (
                <svg
                  aria-hidden="true"
                  viewBox="0 0 58 12"
                  className="pointer-events-none absolute -top-[4.5px] left-2.5 w-[46px] h-[10px]"
                >
                  <path
                    d="M 2 7 C 6 2, 16 1, 26 4 C 34 6, 44 2, 54 5.5 C 56 7, 52 9.5, 46 8.5 C 40 7.5, 36 10.5, 29 9.5 C 22 8.5, 16 10.5, 10 9 C 5 8, 2 8.5, 2 7 Z"
                    fill="#FFFFFF"
                    stroke="#D8E3EE"
                    strokeWidth="1.1"
                    strokeLinejoin="round"
                  />
                </svg>
              )}
              Sign In
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
