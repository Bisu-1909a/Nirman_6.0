"use client";

import React, { useState, useEffect, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Phone, Search, Clock, CheckCircle2, Building2, ArrowUpRight, ShieldCheck, MapPin, Activity, Check, HelpCircle, XCircle, AlertCircle } from "lucide-react";

interface StatusData {
  id: string;
  category: string;
  customDescription?: string;
  patientLocationName: string;
  status: string;
  statusText: string;
  createdAt: string;
  etaMinutes: string;
  confirmedHospital?: {
    id: string;
    name: string;
    shortName: string;
    address: string;
    landmark: string;
    emergencyPhone: string;
    distanceKm: number;
    etaMinutes: string;
  };
  preparationUpdates: {
    id: string;
    title: string;
    description: string;
    status: "Completed" | "In Progress" | "Pending";
    time: string;
  }[];
  canCancel: boolean;
}

function TrackEmergencyContent() {
  const searchParams = useSearchParams();
  const urlId = searchParams.get("id") || "GH-2026-X84";

  const [requestId, setRequestId] = useState(urlId);
  const [searchInput, setSearchInput] = useState(urlId);
  const [liveData, setLiveData] = useState<StatusData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isCancelling, setIsCancelling] = useState(false);

  // Helper to obtain client access token for request
  const getTokenForRequest = (id: string): string => {
    if (typeof window === "undefined") return "";
    const cleanId = id.trim().toUpperCase();
    if (cleanId === "GH-2026-X84") return "demo-token-x84";
    if (cleanId === "GH-2026-NS42") return "demo-token-ns42";
    return (
      localStorage.getItem(`gh_token_${cleanId}`) ||
      sessionStorage.getItem(`gh_token_${cleanId}`) ||
      sessionStorage.getItem("gh_active_token") ||
      ""
    );
  };

  const fetchStatus = async (id: string) => {
    try {
      const token = getTokenForRequest(id);
      const res = await fetch(`/api/requests/${encodeURIComponent(id)}?token=${encodeURIComponent(token)}`, {
        headers: {
          "x-request-token": token,
        },
      });

      const json = await res.json();
      if (!res.ok || !json.success) {
        setError(json.error || "Could not retrieve request status.");
        setLiveData(null);
      } else {
        setLiveData(json.data);
        setError(null);
      }
    } catch (err: any) {
      console.error("Fetch status error:", err);
      setError("Network error fetching live request status.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    setIsLoading(true);
    fetchStatus(requestId);

    // Live polling every 3.5 seconds
    const interval = setInterval(() => {
      fetchStatus(requestId);
    }, 3500);

    return () => clearInterval(interval);
  }, [requestId]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = searchInput.trim().toUpperCase();
    if (clean) {
      setRequestId(clean);
    }
  };

  const handleCancel = async () => {
    if (!confirm("Are you sure you want to cancel this emergency pre-arrival alert?")) {
      return;
    }

    setIsCancelling(true);
    try {
      const token = getTokenForRequest(requestId);
      const res = await fetch(`/api/requests/${encodeURIComponent(requestId)}/cancel`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-request-token": token,
        },
        body: JSON.stringify({ token, reason: "Patient cancelled via tracking interface" }),
      });

      const json = await res.json();
      if (res.ok && json.success) {
        alert("Emergency request has been cancelled.");
        fetchStatus(requestId);
      } else {
        alert(json.error || "Failed to cancel request.");
      }
    } catch (err) {
      alert("Network error cancelling request.");
    } finally {
      setIsCancelling(false);
    }
  };

  return (
    <div className="py-12 bg-[#FFF6F2] min-h-screen">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        
        {/* Top Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#3B62AB]">
              PATIENT LIVE TRACKING • PRE-ARRIVAL STATUS
            </span>
            <h1 className="text-3xl sm:text-4xl font-serif font-bold text-[#1A2433] mt-1 tracking-tight">
              Track Your Pre-Arrival Request
            </h1>
            <p className="text-slate-700 text-sm mt-1">
              Real-time hospital coordination updates while you are en route.
            </p>
          </div>

          <div>
            <a
              href="tel:112"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-full text-xs font-bold uppercase tracking-wider text-white bg-[#3B62AB] hover:bg-[#2C4C87] shadow-md shadow-[#3B62AB]/20 transition-all hover:scale-105"
            >
              <Phone className="w-4 h-4 fill-current" />
              <span>Call 112 Ambulance</span>
              <ArrowUpRight className="w-4 h-4" />
            </a>
          </div>
        </div>

        {/* Search Bar */}
        <div className="bg-white rounded-3xl p-6 sm:p-7 border border-[#F3E5DD] shadow-sm">
          <form onSubmit={handleSearch} className="space-y-3">
            <label className="text-xs font-bold text-[#1A2433] uppercase tracking-wider block">
              Enter Your Request ID
            </label>
            <div className="flex flex-col sm:flex-row gap-3">
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="e.g. GH-2026-X84"
                className="flex-1 px-4 py-3 rounded-2xl border border-[#F3E5DD] focus:outline-none focus:ring-2 focus:ring-[#3B62AB] font-mono text-sm uppercase text-[#1A2433] bg-[#FFF6F2]"
              />
              <button
                type="submit"
                className="px-7 py-3 rounded-2xl text-xs font-bold uppercase tracking-wider text-white bg-[#3B62AB] hover:bg-[#2C4C87] shadow-md transition-all"
              >
                Track Status
              </button>
            </div>
            <div className="flex items-center gap-2 text-xs text-slate-500 pt-1">
              <span>Quick demo cases:</span>
              <button
                type="button"
                onClick={() => { setSearchInput("GH-2026-X84"); setRequestId("GH-2026-X84"); }}
                className="font-mono text-[#3B62AB] hover:underline font-bold"
              >
                GH-2026-X84 (Chest Pain)
              </button>
              <span>•</span>
              <button
                type="button"
                onClick={() => { setSearchInput("GH-2026-NS42"); setRequestId("GH-2026-NS42"); }}
                className="font-mono text-[#3B62AB] hover:underline font-bold"
              >
                GH-2026-NS42 (Not Sure)
              </button>
            </div>
          </form>
        </div>

        {/* What Patient Sees: Live Tracking Card */}
        {isLoading ? (
          <div className="bg-white rounded-3xl p-12 text-center border border-[#F3E5DD] shadow-sm space-y-3">
            <div className="w-8 h-8 rounded-full border-2 border-[#3B62AB] border-t-transparent animate-spin mx-auto" />
            <p className="text-sm font-semibold text-slate-700">Connecting to emergency coordination network...</p>
          </div>
        ) : liveData ? (
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#F3E5DD] shadow-sm space-y-7">
            
            {/* Header Meta */}
            <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-[#F3E5DD]">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-bold text-slate-500 bg-[#FFF6F2] px-2 py-0.5 rounded border border-[#F3E5DD]">
                    ID: {liveData.id}
                  </span>
                  <span className="px-3 py-0.5 rounded-full text-xs font-bold bg-[#DAE9C6] text-[#2C471E] border border-[#B8CE9E]">
                    {liveData.category}
                  </span>
                </div>
                <h2 className="text-2xl font-serif font-bold text-[#1A2433] mt-2">
                  {liveData.confirmedHospital ? `Destination: ${liveData.confirmedHospital.name}` : "Matching Emergency Centre..."}
                </h2>
                {liveData.confirmedHospital && (
                  <p className="text-xs text-slate-500 mt-1 flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-slate-400" />
                    <span>{liveData.confirmedHospital.address}</span>
                  </p>
                )}
                <p className="text-xs text-slate-500 mt-0.5">
                  Origin: {liveData.patientLocationName}
                </p>
              </div>

              {/* Status Badge */}
              <div className="text-right">
                <span className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider ${
                  liveData.status === "confirmed"
                    ? "bg-[#DAE9C6] text-[#2C471E] border border-[#B8CE9E]"
                    : liveData.status === "cancelled"
                    ? "bg-rose-100 text-rose-800"
                    : "bg-amber-100 text-amber-800"
                }`}>
                  <span className="w-2 h-2 rounded-full bg-[#3B62AB] animate-pulse" />
                  {liveData.statusText}
                </span>
                <span className="block text-[11px] text-slate-500 mt-1 font-mono">
                  ETA: {liveData.etaMinutes} travel time
                </span>
              </div>
            </div>

            {/* Custom Description Callout if this was a "Not Sure" option */}
            {liveData.customDescription && (
              <div className="p-4 rounded-2xl bg-[#FFF6F2] border border-[#F3E5DD] text-xs text-[#1A2433] space-y-1">
                <div className="flex items-center gap-1.5 font-bold text-[#3B62AB]">
                  <HelpCircle className="w-4 h-4 text-[#3B62AB]" />
                  <span>Your Symptoms Description Sent to Hospital:</span>
                </div>
                <p className="text-slate-700 italic">
                  &ldquo;{liveData.customDescription}&rdquo;
                </p>
              </div>
            )}

            {/* Progress Stepper for Patient */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500 block">
                  Hospital Preparation Updates for Your Arrival
                </span>
                <span className="text-[10px] text-slate-400 font-mono">Live Sync Active</span>
              </div>

              <div className="space-y-2.5">
                {liveData.preparationUpdates.map((update) => (
                  <div
                    key={update.id}
                    className="p-4 rounded-2xl border border-[#F3E5DD] bg-[#FFF6F2] flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="flex items-center gap-3">
                      <span className={`w-2.5 h-2.5 rounded-full ${
                        update.status === "Completed"
                          ? "bg-[#3B62AB]"
                          : "bg-[#3B62AB] animate-ping"
                      }`} />
                      <span className="font-bold text-[#1A2433]">{update.title}</span>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-[10px] text-slate-500 font-mono">{update.time}</span>
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                        update.status === "Completed"
                          ? "bg-[#DAE9C6] text-[#2C471E]"
                          : "bg-[#3B62AB] text-white"
                      }`}>
                        {update.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Hospital Direct Contact */}
            {liveData.confirmedHospital && (
              <div className="p-5 rounded-2xl bg-[#FFF6F2] border border-[#F3E5DD] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-xs">
                <div className="flex items-center gap-3 text-[#1A2433]">
                  <div className="w-9 h-9 rounded-xl bg-[#3B62AB] text-white flex items-center justify-center font-bold">
                    <Phone className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="font-bold block">Hospital Emergency Desk:</span>
                    <span className="font-mono font-black text-base text-[#3B62AB]">{liveData.confirmedHospital.emergencyPhone}</span>
                  </div>
                </div>

                <a
                  href={`tel:${liveData.confirmedHospital.emergencyPhone}`}
                  className="px-5 py-2.5 rounded-xl text-xs font-bold text-white bg-[#3B62AB] hover:bg-[#2C4C87] text-center shadow-xs"
                >
                  Call Hospital Directly
                </a>
              </div>
            )}

            {/* Next Steps for Patient */}
            <div className="p-4 rounded-2xl bg-white border border-[#F3E5DD] text-xs text-slate-600 space-y-1">
              <span className="font-bold text-[#1A2433] block">What to do upon arrival:</span>
              <p>Proceed directly to the main Emergency Receiving Ramp at {liveData.confirmedHospital?.name || "the hospital"}. Give the staff your Case ID (<strong className="font-mono text-[#3B62AB]">{liveData.id}</strong>) for immediate handover.</p>
            </div>

            {/* Safe Cancellation Option */}
            {liveData.canCancel && (
              <div className="pt-2 border-t border-[#F3E5DD] flex items-center justify-between text-xs">
                <span className="text-slate-500">Need to cancel or redirect transport?</span>
                <button
                  type="button"
                  disabled={isCancelling}
                  onClick={handleCancel}
                  className="px-4 py-2 rounded-xl border border-rose-300 text-rose-700 hover:bg-rose-50 font-bold transition-colors disabled:opacity-50"
                >
                  {isCancelling ? "Cancelling..." : "Cancel Pre-Arrival Alert"}
                </button>
              </div>
            )}

          </div>
        ) : (
          <div className="bg-white rounded-3xl p-12 text-center border border-[#F3E5DD] shadow-sm space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-[#FFF6F2] text-slate-400 flex items-center justify-center mx-auto">
              <AlertCircle className="w-6 h-6 text-[#3B62AB]" />
            </div>
            <h3 className="text-xl font-serif font-bold text-[#1A2433]">
              {error || `No matching request found with ID "${requestId}"`}
            </h3>
            <p className="text-sm text-slate-600 max-w-md mx-auto">
              Please verify your request ID or raise a new emergency pre-arrival alert.
            </p>
            <div className="pt-2">
              <Link
                href="/start"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full text-xs font-bold uppercase tracking-wider text-white bg-[#3B62AB] hover:bg-[#2C4C87] shadow-sm"
              >
                <span>Send Pre-Arrival Notice</span>
                <ArrowUpRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}

export default function TrackEmergencyPage() {
  return (
    <Suspense fallback={<div className="p-16 text-center text-slate-500">Loading case tracking...</div>}>
      <TrackEmergencyContent />
    </Suspense>
  );
}
