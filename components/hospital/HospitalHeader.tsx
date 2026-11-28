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
    <header className="sticky top-0 z-40 bg-skyBlue text-navy-800 shadow-md border-b-2 border-skyBlue-border">
      {/* Top Utility Bar (Refined in Light/Sky Blue Palette) */}
      <div className="bg-[#7BC4EE] text-navy-900 text-xs px-4 sm:px-8 py-2 flex flex-wrap items-center justify-between border-b border-[#6EBAE5] font-sans">
        <div className="flex items-center gap-4">
          <span className="font-black text-[#01224F] flex items-center gap-1.5 text-sm">
            <Building2 className="w-4 h-4 text-coral" />
            GoldenHour Emergency Network
          </span>
          <span className="hidden md:inline text-navy-600 font-bold">|</span>
          <span className="hidden md:inline text-navy-800 font-bold">
            Emergency Department Operations Command
          </span>
        </div>

        <div className="flex items-center gap-5">
          <span className="text-[#01224F] font-mono font-black text-sm bg-white/70 px-2.5 py-0.5 rounded-md border border-white/60">
            Station Time: {currentTime || "12:00:00 PM"}
          </span>
          <button
            onClick={toggleSound}
            className="flex items-center gap-1.5 text-[#01224F] hover:text-navy-950 transition-colors text-xs font-black bg-white/60 px-2.5 py-0.5 rounded-md border border-white/50"
          >
            {soundOn ? (
              <>
                <Volume2 className="w-3.5 h-3.5 text-emerald-800 stroke-[2.5]" /> Audio Chimes Active
              </>
            ) : (
              <>
                <VolumeX className="w-3.5 h-3.5 text-slate-600" /> Muted
              </>
            )}
          </button>
        </div>
      </div>

      {/* Main Hospital Navigation Header (Light / Sky Blue Theme) */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
          {/* Logo & Identity */}
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-coral flex items-center justify-center text-white shadow-md">
              <Activity className="w-7 h-7 stroke-[2.5]" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-2xl sm:text-3xl font-black text-[#01224F] tracking-tight">
                  Apollo Emergency &amp; Trauma Centre
                </h1>
                <span className="inline-flex items-center gap-1.5 text-xs font-black px-2.5 py-1 rounded-full bg-white text-emerald-900 border border-emerald-300 shadow-xs">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-700 stroke-[2.5]" /> Live Triage Desk
                </span>
              </div>
              <p className="text-sm text-navy-800 font-bold mt-0.5">
                Advance Patient Emergency Reception &amp; Duty Claim System
              </p>
            </div>
          </div>

          {/* Nav Links & Simulate Trigger */}
          <div className="flex flex-wrap items-center gap-3">
            <nav className="flex items-center gap-1.5 p-1.5 rounded-xl bg-white/80 border border-skyBlue-border shadow-xs">
              {navLinks.map((link) => {
                const isActive = pathname === link.href;
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-black transition-all ${
                      isActive
                        ? "bg-coral text-white shadow-sm"
                        : "text-[#01224F] hover:bg-white hover:text-navy-950"
                    }`}
                  >
                    {link.icon}
                    <span>{link.label}</span>
                    {typeof link.count === "number" && (
                      <span
                        className={`ml-1 px-2 py-0.5 rounded-full text-[11px] font-black ${
                          isActive
                            ? "bg-white text-coral"
                            : "bg-[#7BC4EE] text-[#01224F]"
                        }`}
                      >
                        {link.count}
                      </span>
                    )}
                  </Link>
                );
              })}
            </nav>

            <Button
              variant="coral"
              size="md"
              onClick={() => emergencyManager.simulateIncomingEmergency()}
              icon={<BellPlus className="w-4 h-4 text-white" />}
              className="font-black text-white shadow-sm"
            >
              Simulate Alert
            </Button>
          </div>
        </div>

        {/* 4 Clean Metric Cards (Light / Sky Blue Theme, High Contrast) */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-5 pt-4 border-t border-[#78C8F0]">
          <div className="p-4 rounded-xl bg-white border-2 border-skyBlue-border shadow-sm flex flex-col justify-between">
            <span className="text-xs uppercase font-black text-coral tracking-wider">
              Active Inflow Alerts
            </span>
            <div className="flex items-baseline justify-between mt-2">
              <span className="text-3xl font-black font-mono text-[#01224F]">
                {stats.activeCount}
              </span>
              <span className="text-xs text-slate-700 font-bold">Incoming Patients</span>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-white border-2 border-skyBlue-border shadow-sm flex flex-col justify-between">
            <span className="text-xs uppercase font-black text-emerald-800 tracking-wider">
              Accepted &amp; Preparing
            </span>
            <div className="flex items-baseline justify-between mt-2">
              <span className="text-3xl font-black font-mono text-[#01224F]">
                {stats.acceptedCount}
              </span>
              <span className="text-xs text-slate-700 font-bold">Bays Pre-assigned</span>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-white border-2 border-skyBlue-border shadow-sm flex flex-col justify-between">
            <span className="text-xs uppercase font-black text-[#01224F] tracking-wider">
              Patients Handled Today
            </span>
            <div className="flex items-baseline justify-between mt-2">
              <span className="text-3xl font-black font-mono text-[#01224F]">
                {stats.arrivedToday}
              </span>
              <span className="text-xs text-slate-700 font-bold">Arrived &amp; Admitted</span>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-white border-2 border-skyBlue-border shadow-sm flex flex-col justify-between">
            <span className="text-xs uppercase font-black text-amber-900 tracking-wider">
              Escalated Alerts (&gt;90s)
            </span>
            <div className="flex items-baseline justify-between mt-2">
              <span className="text-3xl font-black font-mono text-amber-900">
                {stats.escalatedCount}
              </span>
              <span className="text-xs text-slate-700 font-bold">Urgent Attention</span>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
};
