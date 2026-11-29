"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { EmergencyStats } from "@/lib/engine/types";
import { emergencyManager } from "@/lib/engine/emergency-store";
import { Button } from "@/components/ui/Button";
import {
  Activity,
  Tv,
  ListOrdered,
  History,
  Volume2,
  VolumeX,
  BellPlus,
  ShieldCheck,
  Building2,
} from "lucide-react";

interface HospitalHeaderProps {
  stats: EmergencyStats;
}

export const HospitalHeader: React.FC<HospitalHeaderProps> = ({ stats }) => {
  const pathname = usePathname();
  const [currentTime, setCurrentTime] = useState<string>("");
  const [soundOn, setSoundOn] = useState<boolean>(true);

  useEffect(() => {
    const updateClock = () => {
      const now = new Date();
      setCurrentTime(
        now.toLocaleTimeString("en-IN", {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
          hour12: true,
        })
      );
    };
    updateClock();
    const interval = setInterval(updateClock, 1000);
    return () => clearInterval(interval);
  }, []);

  const toggleSound = () => {
    const next = !soundOn;
    setSoundOn(next);
    emergencyManager.soundEnabled = next;
  };

  const navLinks = [
    {
      href: "/hospital/inbox",
      label: "Live Emergency Inflow",
      icon: <ListOrdered className="w-4 h-4" />,
      count: stats.activeCount,
    },
    {
      href: "/hospital/counter",
      label: "3-Metre ED Wall Board",
      icon: <Tv className="w-4 h-4" />,
    },
    {
      href: "/hospital/record/GH-7731",
      label: "Archived Records & Audit",
      icon: <History className="w-4 h-4" />,
    },
  ];

  return (
    <header className="sticky top-0 z-40 bg-white text-slate-900 shadow-xs border-b border-[#D8EBF2]">
      {/* Top Utility Bar (Signature Deep Dark Teal bar from reference ss) */}
      <div className="bg-[#002B36] text-white/90 text-xs px-4 sm:px-8 py-2 flex flex-wrap items-center justify-between border-b border-[#001D24] font-sans">
        <div className="flex items-center gap-3">
          <span className="flex items-center gap-2 font-black text-xs text-white">
            <span className="w-2 h-2 rounded-full bg-[#F7A81B] animate-pulse" />
            GoldenHour Pre-Arrival Emergency Network &bull; Hospital Command
          </span>
          <span className="hidden md:inline text-white/40 font-bold">|</span>
          <span className="hidden md:inline text-white/80 font-bold">
            Emergency Department Operations Layer
          </span>
        </div>

        <div className="flex items-center gap-4">
          <span className="text-[#F7A81B] font-mono font-black text-xs bg-white/10 px-2.5 py-0.5 rounded-full border border-white/10">
            Station Clock: {currentTime || "12:00:00 PM"}
          </span>
          <button
            onClick={toggleSound}
            className="flex items-center gap-1.5 text-white/90 hover:text-white transition-colors text-xs font-black bg-white/10 hover:bg-white/20 px-2.5 py-0.5 rounded-full border border-white/10"
          >
            {soundOn ? (
              <>
                <Volume2 className="w-3.5 h-3.5 text-[#F7A81B] stroke-[2.5]" /> Audio Chimes Active
              </>
            ) : (
              <>
                <VolumeX className="w-3.5 h-3.5 text-white/60" /> Muted
              </>
            )}
          </button>
        </div>
      </div>

      {/* Main Hospital Navigation Header (Pure White Background from reference ss) */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          {/* Logo & Identity (Matching patient screenshot logo style) */}
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-[#004856] flex items-center justify-center text-white shadow-sm shrink-0">
              <Activity className="w-6 h-6 stroke-[2.5] text-[#F7A81B]" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl sm:text-3xl font-black text-[#003846] tracking-tight">
                  Golden<span className="text-[#004856]">Hour</span>
                </h1>
                <span className="inline-flex items-center gap-1 text-[11px] font-black px-2.5 py-0.5 rounded-full bg-[#E5F5FA] text-[#004856] border border-[#C2E5F0]">
                  <ShieldCheck className="w-3 h-3 text-[#004856]" /> ED Active
                </span>
              </div>
              <p className="text-[11px] uppercase tracking-wider text-slate-500 font-extrabold mt-0.5">
                Hospital Pre-Arrival Emergency Operations
              </p>
            </div>
          </div>

          {/* Nav Links & Simulate Trigger (Pill Navigation & Amber CTA) */}
          <div className="flex flex-wrap items-center gap-3">
            <nav className="flex items-center gap-1 p-1 rounded-full bg-[#F4FAFD] border border-[#D8EBF2]">
              {navLinks.map((link) => {
                const isActive = pathname === link.href;
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    className={`flex items-center gap-2 px-4 py-2 rounded-full text-xs font-black transition-all ${
                      isActive
                        ? "bg-[#E5F5FA] text-[#004856] shadow-xs border border-[#C2E5F0]"
                        : "text-[#004856]/80 hover:text-[#003846] hover:bg-white"
                    }`}
                  >
                    {link.icon}
                    <span>{link.label}</span>
                    {typeof link.count === "number" && (
                      <span
                        className={`ml-1 px-2 py-0.5 rounded-full text-[10px] font-black ${
                          isActive
                            ? "bg-[#004856] text-white"
                            : "bg-[#D8EEF8] text-[#004856]"
                        }`}
                      >
                        {link.count}
                      </span>
                    )}
                  </Link>
                );
              })}
            </nav>

            <button
              onClick={() => emergencyManager.simulateIncomingEmergency()}
              className="flex items-center gap-2 px-5 py-2.5 rounded-full font-black text-xs text-[#002B36] bg-[#F7A81B] hover:bg-[#E59508] transition-all shadow-sm active:scale-95"
            >
              <BellPlus className="w-4 h-4 stroke-[2.5]" />
              <span>Simulate Alert</span>
            </button>
          </div>
        </div>

        {/* 4 Signature Dark Teal Metric Cards (Directly matching Screenshot 1 dark card design) */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-5 pt-4 border-t border-[#E8F3F7]">
          <div className="p-4 rounded-2xl bg-[#004856] text-white shadow-sm border border-[#005768] flex flex-col justify-between hover:border-[#F7A81B]/60 transition-all">
            <span className="text-[10px] uppercase font-black tracking-wider px-2.5 py-0.5 rounded-full bg-white/10 text-white/90 w-fit">
              Active Inflow
            </span>
            <div className="mt-3">
              <span className="text-3xl font-black font-mono text-white block">
                {stats.activeCount}
              </span>
              <span className="text-xs text-[#F7A81B] font-bold mt-1 inline-flex items-center gap-1">
                Incoming alerts &rarr;
              </span>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-[#004856] text-white shadow-sm border border-[#005768] flex flex-col justify-between hover:border-[#F7A81B]/60 transition-all">
            <span className="text-[10px] uppercase font-black tracking-wider px-2.5 py-0.5 rounded-full bg-white/10 text-white/90 w-fit">
              Real-Time Readiness
            </span>
            <div className="mt-3">
              <span className="text-3xl font-black font-mono text-white block">
                {stats.acceptedCount}
              </span>
              <span className="text-xs text-[#F7A81B] font-bold mt-1 inline-flex items-center gap-1">
                Bays pre-assigned &rarr;
              </span>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-[#004856] text-white shadow-sm border border-[#005768] flex flex-col justify-between hover:border-[#F7A81B]/60 transition-all">
            <span className="text-[10px] uppercase font-black tracking-wider px-2.5 py-0.5 rounded-full bg-white/10 text-white/90 w-fit">
              Handled Today
            </span>
            <div className="mt-3">
              <span className="text-3xl font-black font-mono text-white block">
                {stats.arrivedToday}
              </span>
              <span className="text-xs text-[#F7A81B] font-bold mt-1 inline-flex items-center gap-1">
                Arrived &amp; Admitted &rarr;
              </span>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-[#004856] text-white shadow-sm border border-[#005768] flex flex-col justify-between hover:border-[#F7A81B]/60 transition-all">
            <span className="text-[10px] uppercase font-black tracking-wider px-2.5 py-0.5 rounded-full bg-white/10 text-white/90 w-fit">
              Escalated Alerts
            </span>
            <div className="mt-3">
              <span className="text-3xl font-black font-mono text-[#F7A81B] block">
                {stats.escalatedCount}
              </span>
              <span className="text-xs text-[#F7A81B] font-bold mt-1 inline-flex items-center gap-1">
                Urgent Attention &rarr;
              </span>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
};
