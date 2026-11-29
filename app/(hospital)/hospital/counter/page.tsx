"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { emergencyManager } from "@/lib/engine/emergency-store";
import { EmergencyRequest } from "@/lib/engine/types";
import { EscalationTimer } from "@/components/hospital/EscalationTimer";
import { TaskProgress } from "@/components/hospital/TaskProgress";
import { Button } from "@/components/ui/Button";
import { formatDistance, formatEta } from "@/lib/utils/format-distance";
import {
  Maximize2,
  Minimize2,
  Volume2,
  VolumeX,
  ArrowLeft,
  Radio,
  CheckCircle2,
  Navigation,
  User,
  FileText,
  AlertCircle,
  Stethoscope,
  HeartPulse,
  Building2,
} from "lucide-react";

export default function HospitalCounterWallBoardPage() {
  const [emergencies, setEmergencies] = useState<EmergencyRequest[]>(() =>
    emergencyManager.getActive()
  );
  const [currentTime, setCurrentTime] = useState<string>("");
  const [soundOn, setSoundOn] = useState<boolean>(true);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);

  useEffect(() => {
    const sync = () => {
      setEmergencies(emergencyManager.getActive());
    };
    sync();
    const unsub = emergencyManager.subscribe(sync);

    const clockInterval = setInterval(() => {
      setCurrentTime(
        new Date().toLocaleTimeString("en-IN", {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
          hour12: true,
        })
      );
    }, 1000);

    return () => {
      unsub();
      clearInterval(clockInterval);
    };
  }, []);

  const toggleSound = () => {
    const next = !soundOn;
    setSoundOn(next);
    emergencyManager.soundEnabled = next;
  };

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().then(() => setIsFullscreen(true)).catch(() => {});
    } else {
      document.exitFullscreen().then(() => setIsFullscreen(false)).catch(() => {});
    }
  };

  const handleAccept = (reqId: string) => {
    emergencyManager.acceptCase(reqId, "Dr. Arvind Rao");
  };

  const handleMarkArrived = (reqId: string) => {
    emergencyManager.markArrived(reqId, "ED Trauma Lead");
  };

  return (
    <div className="min-h-screen bg-[#F4FAFD] text-slate-900 flex flex-col select-none font-sans">
      {/* 3-Metre Top Telemetry Bar */}
      <header className="px-8 py-5 bg-white border-b-2 border-[#D8EBF2] flex flex-wrap items-center justify-between gap-4 shadow-sm">
        <div className="flex items-center gap-5">
          <Link href="/hospital/inbox">
            <Button
              variant="outline"
              size="md"
              icon={<ArrowLeft className="w-5 h-5 text-[#004856]" />}
              className="bg-white border-2 border-[#C2E5F0] font-black text-[#004856] hover:bg-[#E5F5FA] rounded-full px-4 py-2"
            >
              Back to Queue
            </Button>
          </Link>
          <div className="flex items-center gap-3">
            <Radio className="w-7 h-7 text-[#F7A81B] animate-pulse stroke-[2.5]" />
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight uppercase text-[#003846]">
              ED LIVE WALL BOARD &bull; 3-METRE DISPLAY
            </h1>
            <span className="px-3.5 py-1 text-xs font-black rounded-full bg-[#E5F5FA] text-[#004856] border border-[#C2E5F0] shadow-xs">
              LIGHT-TONED DISPLAY
            </span>
          </div>
        </div>

        <div className="flex items-center gap-6">
          <div className="text-right bg-[#E5F5FA] px-5 py-2 rounded-2xl border border-[#C2E5F0]">
            <span className="text-xs uppercase font-black text-[#004856] tracking-wider block">
              Station Time
            </span>
            <span className="font-mono text-3xl font-black text-[#003846] tracking-wide">
              {currentTime || "12:00:00 PM"}
            </span>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={toggleSound}
              className={`px-4 py-2.5 rounded-full text-sm font-black transition-all flex items-center gap-2 shadow-sm ${
                soundOn
                  ? "bg-[#F7A81B] hover:bg-[#E59508] text-[#002B36]"
                  : "bg-white border-2 border-[#C2E5F0] text-slate-700 hover:bg-[#E5F5FA]"
              }`}
            >
              {soundOn ? <Volume2 className="w-5 h-5 text-[#002B36]" /> : <VolumeX className="w-5 h-5 text-slate-600" />}
              <span>{soundOn ? "Audio On" : "Muted"}</span>
            </button>

            <button
              type="button"
              onClick={toggleFullscreen}
              className="px-4 py-2.5 rounded-full text-sm font-black bg-white border-2 border-[#C2E5F0] text-[#004856] hover:bg-[#E5F5FA] flex items-center gap-2"
            >
              {isFullscreen ? <Minimize2 className="w-5 h-5" /> : <Maximize2 className="w-5 h-5" />}
              <span>{isFullscreen ? "Exit Fullscreen" : "Fullscreen"}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main 3-Metre Big Cards (Light-toned, Well Spaced, Larger Text) */}
      <main className="flex-1 p-8 space-y-8">
        {emergencies.length === 0 ? (
          <div className="h-[65vh] flex flex-col items-center justify-center border-4 border-dashed border-[#C2E5F0] rounded-3xl p-12 text-center space-y-5 bg-white shadow-sm">
            <CheckCircle2 className="w-24 h-24 text-[#004856]" />
            <h2 className="text-4xl font-black tracking-tight text-[#003846]">
              ALL RESUSCITATION BAYS CLEAR
            </h2>
            <p className="text-xl text-slate-700 max-w-xl font-medium">
              No pending emergency arrivals. Medical team on standby for next incoming patient alert.
            </p>
            <button
              type="button"
              onClick={() => emergencyManager.simulateIncomingEmergency()}
              className="font-black text-[#002B36] text-lg px-8 py-3.5 rounded-full bg-[#F7A81B] hover:bg-[#E59508] shadow-md mt-2"
            >
              Trigger Test Emergency Alert
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
            {emergencies.map((req) => {
              const isRed = req.escalationLevel === "red";
              const isAmber = req.escalationLevel === "amber";
              const isAccepted = req.status === "ACCEPTED" || req.status === "ARRIVED";

              // Light-toned styling without harsh dark red
              return (
                <div
                  key={req.id}
                  className={`rounded-3xl p-8 transition-all border-2 ${
                    isRed
                      ? "bg-rose-50/70 border-rose-300 shadow-lg"
                      : isAmber
                      ? "bg-amber-50/70 border-amber-300 shadow-md"
                      : "bg-white border-[#D8EBF2] shadow-md"
                  } flex flex-col justify-between space-y-6 text-slate-900`}
                >
                  {/* Top Bar: Patient Details, Category & Escalation Timer */}
                  <div className="flex flex-wrap items-start justify-between border-b-2 border-[#D8EBF2] pb-6 gap-4">
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <span className="font-mono text-xl font-black text-[#004856] bg-[#E5F5FA] px-3.5 py-1 rounded-full border border-[#C2E5F0] shadow-xs">
                          #{req.requestId}
                        </span>
                        <span className="text-xs sm:text-sm uppercase font-black px-3.5 py-1 rounded-full bg-[#004856] text-white">
                          {req.category}
                        </span>
                        {isAccepted ? (
                          <span className="text-xs sm:text-sm font-black px-3.5 py-1 rounded-full bg-[#E5F5FA] text-[#004856] border border-[#C2E5F0] flex items-center gap-1.5 shadow-xs">
                            ✓ CASE ACCEPTED
                          </span>
                        ) : (
                          <span className="text-xs sm:text-sm font-black px-3.5 py-1 rounded-full bg-amber-100 text-amber-950 border border-amber-300">
                            PENDING ACCEPTANCE
                          </span>
                        )}
                      </div>

                      <h2 className="text-3xl sm:text-4xl font-black text-[#003846] tracking-tight mt-2 flex flex-wrap items-center gap-3">
                        <User className="w-8 h-8 text-[#004856] shrink-0" />
                        <span>{req.patient.name}</span>
                        <span className="text-xl font-bold text-slate-600">
                          ({req.patient.age} Yrs &bull; {req.patient.gender})
                        </span>
                      </h2>

                      <span className="text-base text-slate-700 font-bold block">
                        Attendant: {req.patient.attendantName} &bull; {req.patient.contactPhone}
                      </span>
                    </div>

                    <div className="text-right">
                      <span className="text-xs uppercase font-black text-slate-600 block tracking-wider mb-1.5">
                        Notice Elapsed
                      </span>
                      <EscalationTimer
                        elapsedSeconds={req.elapsedSeconds}
                        level={req.escalationLevel}
                        size="lg"
                      />
                    </div>
                  </div>

                  {/* Distance & ETA Box - Light Toned & Ultra-Clear */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 p-6 rounded-2xl bg-[#F4FAFD] border-2 border-[#D8EBF2]">
                    <div>
                      <span className="text-xs uppercase font-black text-slate-600 block tracking-wider">
                        Transit Origin
                      </span>
                      <p className="text-xl font-black text-slate-950 truncate mt-1.5 flex items-center gap-2">
                        <Navigation className="w-6 h-6 text-[#004856] shrink-0" />
                        {req.userLocation.address}
                      </p>
                      <span className="text-base font-bold text-slate-700 block mt-1">
                        Distance: {formatDistance(req.userLocation.distanceKm)}
                      </span>
                    </div>

                    <div className="text-left sm:text-right">
                      <span className="text-xs uppercase font-black text-slate-600 block tracking-wider">
                        Estimated Arrival
                      </span>
                      <p className="text-4xl sm:text-5xl font-black text-[#004856] font-mono tracking-tight mt-1">
                        {formatEta(req.userLocation.etaMinutes)}
                      </p>
                    </div>
                  </div>

                  {/* Pre-Arrival Reported Reason */}
                  <div className="p-5 rounded-2xl bg-white border-2 border-[#D8EBF2] text-base">
                    <span className="text-xs uppercase font-black text-slate-600 block mb-1.5 flex items-center gap-2">
                      <FileText className="w-4 h-4 text-[#004856]" />
                      Reported Issue by Family (Pre-Arrival):
                    </span>
                    <p className="text-slate-950 font-bold leading-relaxed text-lg">
                      &ldquo;{req.patient.chiefComplaint}&rdquo;
                    </p>
                  </div>

                  {/* 3 Allotted Pre-Arrival Duties (Doctor, Nurse, Reception) */}
                  {isAccepted ? (
                    <div className="space-y-3.5">
                      <span className="text-xs uppercase font-black text-[#004856] tracking-wider block">
                        Allotted Team &amp; Preparation Status ({req.tasks.length} Duties)
                      </span>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm">
                        {req.tasks.map((task) => (
                          <div
                            key={task.id}
                            className={`p-4 rounded-2xl border-2 ${
                              task.status === "COMPLETED" || task.status === "CLAIMED"
                                ? "bg-[#E5F5FA] text-[#004856] border-[#C2E5F0] font-bold"
                                : "bg-white text-slate-800 border-[#D8EBF2]"
                            }`}
                          >
                            <span className="font-black text-sm block truncate">
                              {task.assignedRole}
                            </span>
                            <span className="text-xs font-semibold mt-1 block truncate">
                              {task.status === "CLAIMED"
                                ? `✓ ${task.claimedBy}`
                                : task.status === "COMPLETED"
                                ? "✓ Ready & Complete"
                                : "• Unclaimed Duty"}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div className="p-4 rounded-2xl bg-amber-50 border border-amber-300 text-amber-950 text-sm flex items-center gap-2.5 font-bold">
                      <AlertCircle className="w-5 h-5 shrink-0 text-amber-700" />
                      <span>Case pending hospital acceptance before team duties can be unlocked.</span>
                    </div>
                  )}

                  {/* Action Controls */}
                  <div className="pt-5 flex flex-wrap items-center justify-between gap-4 border-t-2 border-[#D8EBF2]">
                    {!isAccepted ? (
                      <button
                        type="button"
                        onClick={() => handleAccept(req.requestId)}
                        className="text-base font-black px-6 py-3 rounded-full bg-[#F7A81B] hover:bg-[#E59508] text-[#002B36] shadow-sm transition-all"
                      >
                        Accept Emergency Case
                      </button>
                    ) : (
                      <span className="text-[#004856] font-black text-base flex items-center gap-2 bg-[#E5F5FA] px-4 py-2 rounded-full border border-[#C2E5F0]">
                        <CheckCircle2 className="w-5 h-5 text-[#004856]" />
                        Case Accepted &bull; Bed Reserved
                      </span>
                    )}

                    <div className="flex flex-wrap items-center gap-3">
                      {isAccepted && req.status !== "ARRIVED" ? (
                        <button
                          type="button"
                          onClick={() => handleMarkArrived(req.requestId)}
                          className="text-base font-black px-6 py-3 rounded-full bg-[#F7A81B] hover:bg-[#E59508] text-[#002B36] shadow-sm transition-all"
                        >
                          Mark Patient Arrived
                        </button>
                      ) : req.status === "ARRIVED" ? (
                        <span className="text-[#004856] font-black text-lg flex items-center gap-2 bg-[#E5F5FA] px-4 py-2 rounded-full border border-[#C2E5F0]">
                          <CheckCircle2 className="w-6 h-6 text-[#004856]" /> Arrived at Bay
                        </span>
                      ) : null}

                      <Link href={`/hospital/alert/${req.requestId}`}>
                        <button
                          type="button"
                          className="text-base font-black bg-[#004856] hover:bg-[#003846] text-white px-6 py-3 rounded-full shadow-sm transition-all"
                        >
                          {isAccepted ? "Tasks & Details" : "View Details"}
                        </button>
                      </Link>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
