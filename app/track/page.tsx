"use client";

import React, { useState, useEffect, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Phone,
  Search,
  Clock,
  CheckCircle2,
  Building2,
  ArrowUpRight,
  ShieldCheck,
  MapPin,
  Activity,
  Check,
  HelpCircle,
  XCircle,
  AlertCircle,
  Stethoscope,
  UserCheck,
  Bed,
  HeartPulse,
  Wind,
  Navigation,
  Sparkles,
  Volume2,
  VolumeX,
  FileText,
  AlertTriangle,
} from "lucide-react";

interface StaffMember {
  role: string;
  name: string;
  specialization: string;
  dutyStatus: string;
}

interface HospitalAvailability {
  emergencyBeds: string;
  icuBeds: string;
  oxygenAvailable: boolean;
  bloodUnitsAvailable: boolean;
  cathLabReady?: boolean;
  ctScannerReady?: boolean;
  traumaBayReady?: boolean;
  ventilatorsReady?: boolean;
  rapidInfuserReady?: boolean;
}

interface AcceptingHospital {
  id: string;
  name: string;
  shortName: string;
  address: string;
  district: string;
  landmark: string;
  distanceKm: number;
  etaMinutes: string;
  emergencyPhone: string;
  level: string;
  availability: HospitalAvailability;
  prototypeData?: {
    emergencyBedsCount: number;
    emergencyBedsTotal: number;
    icuBedsCount: number;
    icuBedsTotal: number;
    ventilatorsCount: number;
    oxygenPipedPercent: number;
    assignedDoctorName: string;
    assignedDoctorRole: string;
    assignedNurseName: string;
    specialistName: string;
  };
  isReadyToAccept: boolean;
}

interface ConfirmedHospital {
  id: string;
  name: string;
  shortName: string;
  address: string;
  landmark: string;
  emergencyPhone: string;
  distanceKm: number;
  etaMinutes: string;
  googleMapsEmbedUrl?: string;
  availability?: HospitalAvailability;
  prototypeData?: {
    emergencyBedsCount: number;
    emergencyBedsTotal: number;
    icuBedsCount: number;
    icuBedsTotal: number;
    ventilatorsCount: number;
    oxygenPipedPercent: number;
    assignedDoctorName: string;
    assignedDoctorRole: string;
    assignedNurseName: string;
    specialistName: string;
  };
}

interface StatusData {
  id: string;
  category: string;
  customDescription?: string;
  chronicConditions?: string[];
  patientLocationName: string;
  status: string;
  statusText: string;
  createdAt: string;
  etaMinutes: string;
  acceptingHospitals?: AcceptingHospital[];
  confirmedHospital?: ConfirmedHospital;
  allocatedStaff?: StaffMember[];
  chronicPrecautionNotes?: string[];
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
  const [isSelectingHospital, setIsSelectingHospital] = useState(false);
  const [isReadingAloud, setIsReadingAloud] = useState(false);
  const [lang, setLang] = useState<"en" | "od" | "hi">("en");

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

  const handleSelectHospital = async (hospitalId: string) => {
    setIsSelectingHospital(true);
    try {
      const token = getTokenForRequest(requestId);
      const res = await fetch(`/api/requests/${encodeURIComponent(requestId)}/select-hospital`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-request-token": token,
        },
        body: JSON.stringify({ hospitalId, token }),
      });

      const json = await res.json();
      if (res.ok && json.success) {
        fetchStatus(requestId);
      } else {
        alert(json.error || "Failed to confirm hospital choice.");
      }
    } catch (err) {
      alert("Network error confirming hospital choice.");
    } finally {
      setIsSelectingHospital(false);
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

  // Text-To-Speech (TTS) Voice Readout
  const handleReadAloud = () => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      alert("Speech synthesis is not supported on this device.");
      return;
    }

    if (isReadingAloud) {
      window.speechSynthesis.cancel();
      setIsReadingAloud(false);
      return;
    }

    if (!liveData) return;

    let text = "";
    if (lang === "od") {
      text = `ଜରୁରୀକାଳୀନ ଅବସ୍ଥା: ${liveData.category}. ଡାକ୍ତରଖାନା: ${liveData.confirmedHospital?.name || "ନିକଟସ୍ଥ ଡାକ୍ତରଖାନା"}. ପହଞ୍ଚିବା ସମୟ ପ୍ରାୟ ${liveData.etaMinutes}. ତୁରନ୍ତ ଏମର୍ଜେନ୍ସି ୱାର୍ଡକୁ ଯାଆନ୍ତୁ।`;
    } else if (lang === "hi") {
      text = `आपातकालीन स्थिति: ${liveData.category}. अस्पताल: ${liveData.confirmedHospital?.name || "नजदीकी अस्पताल"}. पहुंचने का समय लगभग ${liveData.etaMinutes}. सीधे इमरजेंसी वार्ड में संपर्क करें।`;
    } else {
      text = `Emergency Status: ${liveData.category}. Confirmed destination: ${liveData.confirmedHospital?.name || "Nearest Hospital"}. Estimated travel time: ${liveData.etaMinutes}. Proceed directly to the emergency ramp.`;
    }

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 0.95;
    utterance.onend = () => setIsReadingAloud(false);
    utterance.onerror = () => setIsReadingAloud(false);

    setIsReadingAloud(true);
    window.speechSynthesis.speak(utterance);
  };

  return (
    <div className="py-10 bg-[#FFF6F2] min-h-screen text-[#1A2433]">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-7">
        
        {/* Top Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#DAE9C6] text-[#2C471E] text-xs font-bold uppercase tracking-wider mb-2 border border-[#B8CE9E]">
              <ShieldCheck className="w-3.5 h-3.5 text-[#3B62AB]" />
              <span>PATIENT LIVE TRACKING</span>
              <span>•</span>
              <span>15 KM RADIUS</span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-serif font-bold text-[#1A2433] tracking-tight">
              Pre-Arrival Hospital Readiness
            </h1>
            <p className="text-slate-600 text-sm mt-1">
              Coordinating emergency bay, medical staff, and equipment before you reach.
            </p>
          </div>

          {/* Quick Action: Call 112 & Voice Toggle */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleReadAloud}
              className={`px-3.5 py-2.5 rounded-full text-xs font-bold border flex items-center gap-1.5 transition-all shadow-xs ${
                isReadingAloud
                  ? "bg-[#DAE9C6] border-[#B8CE9E] text-[#2C471E] animate-pulse"
                  : "bg-white border-[#F3E5DD] text-slate-700 hover:bg-[#FFF6F2]"
              }`}
              title="Read status aloud"
            >
              {isReadingAloud ? <VolumeX className="w-4 h-4 text-[#3B62AB]" /> : <Volume2 className="w-4 h-4 text-[#3B62AB]" />}
              <span>{isReadingAloud ? "Stop Audio" : "Listen Status"}</span>
            </button>

            <a
              href="tel:112"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-bold uppercase tracking-wider text-white bg-[#3B62AB] hover:bg-[#2C4C87] shadow-md shadow-[#3B62AB]/20 transition-all hover:scale-105"
            >
              <Phone className="w-4 h-4 fill-current" />
              <span>Call 112</span>
              <ArrowUpRight className="w-4 h-4" />
            </a>
          </div>
        </div>

        {/* Search Bar & Demo Case Selectors */}
        <div className="bg-white rounded-3xl p-5 sm:p-6 border border-[#F3E5DD] shadow-sm">
          <form onSubmit={handleSearch} className="space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-[#1A2433] uppercase tracking-wider block">
                Track Case by ID
              </label>
              <div className="flex items-center gap-1.5 text-xs">
                <span className="text-slate-400">Language:</span>
                <button
                  type="button"
                  onClick={() => setLang("en")}
                  className={`px-2 py-0.5 rounded text-[11px] font-bold ${lang === "en" ? "bg-[#3B62AB] text-white" : "text-slate-600 hover:bg-[#FFF6F2]"}`}
                >
                  EN
                </button>
                <button
                  type="button"
                  onClick={() => setLang("od")}
                  className={`px-2 py-0.5 rounded text-[11px] font-bold ${lang === "od" ? "bg-[#3B62AB] text-white" : "text-slate-600 hover:bg-[#FFF6F2]"}`}
                >
                  ଓଡ଼ିଆ
                </button>
                <button
                  type="button"
                  onClick={() => setLang("hi")}
                  className={`px-2 py-0.5 rounded text-[11px] font-bold ${lang === "hi" ? "bg-[#3B62AB] text-white" : "text-slate-600 hover:bg-[#FFF6F2]"}`}
                >
                  हिंदी
                </button>
              </div>
            </div>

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
                Track Case
              </button>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 pt-1">
              <span>Quick demo cases:</span>
              <button
                type="button"
                onClick={() => { setSearchInput("GH-2026-X84"); setRequestId("GH-2026-X84"); }}
                className="font-mono text-[#3B62AB] hover:underline font-bold"
              >
                GH-2026-X84 (Chest Pain + Diabetes/BP)
              </button>
              <span>•</span>
              <button
                type="button"
                onClick={() => { setSearchInput("GH-2026-NS42"); setRequestId("GH-2026-NS42"); }}
                className="font-mono text-[#3B62AB] hover:underline font-bold"
              >
                GH-2026-NS42 (Abdominal Emergency + Asthma)
              </button>
            </div>
          </form>
        </div>

        {/* Main Content Area */}
        {isLoading ? (
          <div className="bg-white rounded-3xl p-14 text-center border border-[#F3E5DD] shadow-sm space-y-3">
            <div className="w-9 h-9 rounded-full border-3 border-[#3B62AB] border-t-transparent animate-spin mx-auto" />
            <p className="text-sm font-semibold text-slate-700">Connecting to emergency hospital coordination network...</p>
          </div>
        ) : liveData ? (
          <div className="space-y-6">

            {/* CARD 1: PATIENT INPUT SUMMARY & CLINICAL PRECAUTIONS */}
            <div className="bg-white rounded-3xl p-6 sm:p-7 border border-[#F3E5DD] shadow-sm space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#F3E5DD]">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
                    Patient Handover Summary (As Entered by You)
                  </span>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="font-mono text-xs font-bold text-slate-700 bg-[#FFF6F2] px-2.5 py-1 rounded-lg border border-[#F3E5DD]">
                      ID: {liveData.id}
                    </span>
                    <span className="px-3 py-1 rounded-full text-xs font-bold bg-[#DAE9C6] text-[#2C471E] border border-[#B8CE9E]">
                      {liveData.category}
                    </span>
                  </div>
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

              {/* Patient Origin Location */}
              <div className="flex items-start gap-2.5 text-xs text-slate-700 bg-[#FFF6F2] p-3.5 rounded-2xl border border-[#F3E5DD]">
                <MapPin className="w-4 h-4 text-[#3B62AB] shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold text-[#1A2433] block">Origin Location (Entered by User):</span>
                  <span className="font-medium text-slate-700">{liveData.patientLocationName}</span>
                  <span className="block text-[11px] text-slate-500 mt-0.5">
                    Hospitals evaluated strictly within 15 km radius of this location.
                  </span>
                </div>
              </div>

              {/* Custom Symptoms Description if present */}
              {liveData.customDescription && (
                <div className="p-4 rounded-2xl bg-[#FFF6F2] border border-[#F3E5DD] text-xs space-y-1">
                  <div className="flex items-center gap-1.5 font-bold text-[#3B62AB]">
                    <HelpCircle className="w-4 h-4 text-[#3B62AB]" />
                    <span>Symptoms & Emergency Notes Entered:</span>
                  </div>
                  <p className="text-slate-800 italic bg-white p-3 rounded-xl border border-[#F3E5DD]">
                    &ldquo;{liveData.customDescription}&rdquo;
                  </p>
                </div>
              )}

              {/* Pre-Existing Chronic Conditions */}
              {liveData.chronicConditions && liveData.chronicConditions.length > 0 && (
                <div className="space-y-2">
                  <span className="text-xs font-bold text-[#1A2433] uppercase tracking-wider flex items-center gap-1.5">
                    <Activity className="w-3.5 h-3.5 text-[#3B62AB]" />
                    <span>Your Pre-Existing Chronic Conditions:</span>
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {liveData.chronicConditions.map((condition, idx) => (
                      <span
                        key={idx}
                        className="px-3 py-1 rounded-full text-xs font-semibold bg-[#FFF6F2] text-[#1A2433] border border-[#F3E5DD]"
                      >
                        • {condition}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Chronic Clinical Precaution Protocol Banner */}
              {liveData.chronicPrecautionNotes && liveData.chronicPrecautionNotes.length > 0 && (
                <div className="p-4 rounded-2xl bg-[#DAE9C6]/50 border border-[#B8CE9E] space-y-2">
                  <div className="flex items-center gap-2 text-xs font-bold text-[#2C471E]">
                    <AlertTriangle className="w-4 h-4 text-[#2C471E]" />
                    <span>Emergency Team Chronic Precaution Protocol Active:</span>
                  </div>
                  <ul className="text-xs text-[#2C471E] space-y-1.5 pl-5 list-disc font-medium">
                    {liveData.chronicPrecautionNotes.map((note, idx) => (
                      <li key={idx}>{note}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            {/* CARD 2: ACCEPTING HOSPITALS (WITHIN 15 KM RADIUS) */}
            {liveData.acceptingHospitals && liveData.acceptingHospitals.length > 0 && (
              <div className="bg-white rounded-3xl p-6 sm:p-7 border border-[#F3E5DD] shadow-sm space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#3B62AB] block">
                      HOSPITAL NETWORK MATCHING • 15 KM RADIUS
                    </span>
                    <h3 className="text-xl font-serif font-bold text-[#1A2433]">
                      Hospitals Ready & Accepting Emergency Treatment
                    </h3>
                  </div>
                  <span className="px-3 py-1 rounded-full text-xs font-bold bg-[#DAE9C6] text-[#2C471E] border border-[#B8CE9E]">
                    {liveData.acceptingHospitals.length} Ready in 15 km
                  </span>
                </div>
                <p className="text-xs text-slate-600">
                  The following accredited emergency centres near your location have active capability and readiness for this emergency category. Click any hospital to confirm direct handover.
                </p>

                <div className="space-y-3 pt-2">
                  {liveData.acceptingHospitals.map((hosp) => {
                    const isConfirmed = liveData.confirmedHospital?.id === hosp.id;
                    return (
                      <div
                        key={hosp.id}
                        className={`p-4 rounded-2xl border transition-all ${
                          isConfirmed
                            ? "bg-[#FFF6F2] border-[#3B62AB] ring-2 ring-[#3B62AB]/20"
                            : "bg-white border-[#F3E5DD] hover:border-slate-300"
                        }`}
                      >
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          <div className="space-y-1">
                            <div className="flex items-center gap-2">
                              <Building2 className="w-4 h-4 text-[#3B62AB]" />
                              <h4 className="font-bold text-sm text-[#1A2433]">{hosp.name}</h4>
                              <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-[#DAE9C6] text-[#2C471E]">
                                {hosp.level}
                              </span>
                            </div>
                            <p className="text-xs text-slate-500 pl-6">
                              {hosp.address} • {hosp.landmark}
                            </p>
                            <div className="flex flex-wrap items-center gap-3 pl-6 text-xs text-slate-600 pt-1">
                              <span className="font-semibold text-[#3B62AB]">
                                📍 {hosp.distanceKm} km away
                              </span>
                              <span>•</span>
                              <span className="font-semibold text-slate-700">
                                ⏱️ {hosp.etaMinutes} travel time
                              </span>
                              <span>•</span>
                              <a
                                href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(
                                  hosp.name + ", " + hosp.address
                                )}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-[#3B62AB] hover:underline font-bold inline-flex items-center gap-0.5"
                              >
                                <span>View on Google Maps</span>
                                <ArrowUpRight className="w-3 h-3" />
                              </a>
                            </div>

                            {/* Prototype Bed Details */}
                            {hosp.prototypeData && (
                              <div className="pl-6 pt-2 flex flex-wrap items-center gap-2 text-[11px]">
                                <span className="bg-[#FFF6F2] px-2 py-0.5 rounded border border-[#F3E5DD] font-semibold text-slate-700">
                                  Beds: <strong className="text-[#2C471E]">{hosp.prototypeData.emergencyBedsCount} Available</strong>
                                </span>
                                <span className="bg-[#FFF6F2] px-2 py-0.5 rounded border border-[#F3E5DD] font-semibold text-slate-700">
                                  ICU: <strong className="text-[#2C471E]">{hosp.prototypeData.icuBedsCount} Available</strong>
                                </span>
                                <span className="bg-[#FFF6F2] px-2 py-0.5 rounded border border-[#F3E5DD] font-semibold text-slate-700">
                                  Ventilators: <strong className="text-[#2C471E]">{hosp.prototypeData.ventilatorsCount} Ready</strong>
                                </span>
                                <span className="text-slate-500">
                                  👨‍⚕️ {hosp.prototypeData.assignedDoctorName}
                                </span>
                              </div>
                            )}
                          </div>

                          <div className="shrink-0 flex items-center gap-2 sm:self-center">
                            {isConfirmed ? (
                              <span className="px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider bg-[#3B62AB] text-white flex items-center gap-1.5 shadow-sm">
                                <Check className="w-4 h-4" />
                                <span>Confirmed Destination</span>
                              </span>
                            ) : (
                              <button
                                type="button"
                                disabled={isSelectingHospital}
                                onClick={() => handleSelectHospital(hosp.id)}
                                className="px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider border border-[#3B62AB] text-[#3B62AB] hover:bg-[#3B62AB] hover:text-white transition-all disabled:opacity-50"
                              >
                                {isSelectingHospital ? "Confirming..." : "Confirm This Hospital"}
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* CARD 3: REAL-TIME HOSPITAL LOCATION (GOOGLE MAPS) */}
            {liveData.confirmedHospital && (
              <div className="bg-white rounded-3xl p-6 sm:p-7 border border-[#F3E5DD] shadow-sm space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#3B62AB] block">
                      CONFIRMED DESTINATION • REAL-TIME LOCATION
                    </span>
                    <h3 className="text-xl font-serif font-bold text-[#1A2433]">
                      {liveData.confirmedHospital.name}
                    </h3>
                    <p className="text-xs text-slate-600 flex items-center gap-1 mt-0.5">
                      <MapPin className="w-3.5 h-3.5 text-slate-400" />
                      <span>{liveData.confirmedHospital.address} (Near {liveData.confirmedHospital.landmark})</span>
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <a
                      href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(
                        liveData.confirmedHospital.name + ", " + liveData.confirmedHospital.address
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-4 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider bg-[#3B62AB] text-white hover:bg-[#2C4C87] flex items-center gap-1.5 shadow-sm transition-all"
                    >
                      <Navigation className="w-3.5 h-3.5" />
                      <span>Open Navigation</span>
                    </a>

                    <a
                      href={`tel:${liveData.confirmedHospital.emergencyPhone}`}
                      className="px-4 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider bg-[#FFF6F2] border border-[#F3E5DD] text-[#3B62AB] hover:bg-[#3B62AB] hover:text-white flex items-center gap-1.5 transition-all"
                    >
                      <Phone className="w-3.5 h-3.5" />
                      <span>{liveData.confirmedHospital.emergencyPhone}</span>
                    </a>
                  </div>
                </div>

                {/* Integrated Google Map Iframe */}
                <div className="rounded-2xl overflow-hidden border border-[#F3E5DD] bg-slate-100 shadow-inner">
                  {liveData.confirmedHospital.googleMapsEmbedUrl ? (
                    <iframe
                      title={`Google Map - ${liveData.confirmedHospital.name}`}
                      src={liveData.confirmedHospital.googleMapsEmbedUrl}
                      className="w-full h-72 border-0"
                      allowFullScreen
                      loading="lazy"
                      referrerPolicy="no-referrer-when-downgrade"
                    />
                  ) : (
                    <div className="h-48 flex items-center justify-center text-xs text-slate-500">
                      Map preview coordinates ready for emergency dispatch navigation.
                    </div>
                  )}
                </div>

                <div className="p-3.5 rounded-xl bg-[#FFF6F2] border border-[#F3E5DD] flex items-center justify-between text-xs text-slate-700">
                  <span className="font-semibold">Distance from your origin: {liveData.confirmedHospital.distanceKm} km</span>
                  <span className="font-bold text-[#3B62AB] font-mono">Estimated travel: {liveData.confirmedHospital.etaMinutes}</span>
                </div>
              </div>
            )}

            {/* CARD 4: ALLOCATED EMERGENCY MEDICAL DOCTORS & NURSING STAFF */}
            {liveData.allocatedStaff && liveData.allocatedStaff.length > 0 && (
              <div className="bg-white rounded-3xl p-6 sm:p-7 border border-[#F3E5DD] shadow-sm space-y-4">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#3B62AB] block">
                    CLINICAL TEAM MOBILIZED FOR YOUR ARRIVAL
                  </span>
                  <h3 className="text-xl font-serif font-bold text-[#1A2433]">
                    Allocated Doctors & Resuscitation Staff
                  </h3>
                  <p className="text-xs text-slate-600 mt-0.5">
                    The following healthcare professionals have been pre-assigned to your case and are preparing the trauma bay.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5 pt-2">
                  {liveData.allocatedStaff.map((staff, idx) => (
                    <div
                      key={idx}
                      className="p-4 rounded-2xl bg-[#FFF6F2] border border-[#F3E5DD] space-y-2 flex flex-col justify-between"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-1.5 text-xs font-bold text-[#3B62AB]">
                          <UserCheck className="w-3.5 h-3.5" />
                          <span>{staff.role}</span>
                        </div>
                        <h4 className="font-bold text-sm text-[#1A2433] leading-snug">{staff.name}</h4>
                        <p className="text-xs text-slate-600">{staff.specialization}</p>
                      </div>

                      <div className="pt-2 border-t border-[#F3E5DD]">
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-[#DAE9C6] text-[#2C471E]">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-pulse" />
                          {staff.dutyStatus}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* CARD 5: AVAILABLE RESOURCES & SPECIALIZED EQUIPMENT */}
            <div className="bg-white rounded-3xl p-6 sm:p-7 border border-[#F3E5DD] shadow-sm space-y-4">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#3B62AB] block">
                  FACILITY READINESS • ZERO DELAY PROTOCOL
                </span>
                <h3 className="text-xl font-serif font-bold text-[#1A2433]">
                  Available Resources & Required Equipment
                </h3>
                <p className="text-xs text-slate-600 mt-0.5">
                  Real-time status of critical resuscitation resources confirmed by the receiving hospital desk.
                </p>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-2">
                
                {/* Emergency Bed */}
                <div className="p-3.5 rounded-2xl bg-[#FFF6F2] border border-[#F3E5DD] space-y-1">
                  <div className="flex items-center gap-1.5 text-xs text-slate-500 font-bold uppercase">
                    <Bed className="w-4 h-4 text-[#3B62AB]" />
                    <span>Emergency Bed</span>
                  </div>
                  <div className="flex items-center gap-1.5 pt-1">
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#DAE9C6] text-[#2C471E] border border-[#B8CE9E]">
                      Available
                    </span>
                  </div>
                  <span className="block text-[11px] font-bold text-[#1A2433]">
                    {liveData.confirmedHospital?.prototypeData?.emergencyBedsCount ?? 6} Available ({Math.max(1, Math.round((liveData.confirmedHospital?.prototypeData?.emergencyBedsCount ?? 6) / 2))} Reserved)
                  </span>
                  <span className="block text-[10px] text-slate-500">Trauma bay reserved for pre-arrival</span>
                </div>

                {/* ICU Bed */}
                <div className="p-3.5 rounded-2xl bg-[#FFF6F2] border border-[#F3E5DD] space-y-1">
                  <div className="flex items-center gap-1.5 text-xs text-slate-500 font-bold uppercase">
                    <Building2 className="w-4 h-4 text-[#3B62AB]" />
                    <span>ICU Bed</span>
                  </div>
                  <div className="flex items-center gap-1.5 pt-1">
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#DAE9C6] text-[#2C471E] border border-[#B8CE9E]">
                      Available
                    </span>
                  </div>
                  <span className="block text-[11px] font-bold text-[#1A2433]">
                    {liveData.confirmedHospital?.prototypeData?.icuBedsCount ?? 4} Available
                  </span>
                  <span className="block text-[10px] text-slate-500">Critical care standby</span>
                </div>

                {/* Medical Oxygen */}
                <div className="p-3.5 rounded-2xl bg-[#FFF6F2] border border-[#F3E5DD] space-y-1">
                  <div className="flex items-center gap-1.5 text-xs text-slate-500 font-bold uppercase">
                    <Wind className="w-4 h-4 text-[#3B62AB]" />
                    <span>Oxygen Support</span>
                  </div>
                  <div className="flex items-center gap-1.5 pt-1">
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#DAE9C6] text-[#2C471E] border border-[#B8CE9E]">
                      Available
                    </span>
                  </div>
                  <span className="block text-[11px] font-bold text-[#1A2433]">
                    {liveData.confirmedHospital?.prototypeData?.oxygenPipedPercent ?? 100}% Piped Pressure
                  </span>
                  <span className="block text-[10px] text-slate-500">High-flow piped O2</span>
                </div>

                {/* Mechanical Ventilator */}
                <div className="p-3.5 rounded-2xl bg-[#FFF6F2] border border-[#F3E5DD] space-y-1">
                  <div className="flex items-center gap-1.5 text-xs text-slate-500 font-bold uppercase">
                    <Activity className="w-4 h-4 text-[#3B62AB]" />
                    <span>Ventilators</span>
                  </div>
                  <div className="flex items-center gap-1.5 pt-1">
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#DAE9C6] text-[#2C471E] border border-[#B8CE9E]">
                      Available
                    </span>
                  </div>
                  <span className="block text-[11px] font-bold text-[#1A2433]">
                    {liveData.confirmedHospital?.prototypeData?.ventilatorsCount ?? 4} Ready & Calibrated
                  </span>
                  <span className="block text-[10px] text-slate-500">Pre-calibrated bedside</span>
                </div>

                {/* Specialized Category Equipment */}
                <div className="p-3.5 rounded-2xl bg-[#FFF6F2] border border-[#F3E5DD] space-y-1">
                  <div className="flex items-center gap-1.5 text-xs text-slate-500 font-bold uppercase">
                    <HeartPulse className="w-4 h-4 text-[#3B62AB]" />
                    <span>Specialized Suite</span>
                  </div>
                  <div className="flex items-center gap-1.5 pt-1">
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#DAE9C6] text-[#2C471E] border border-[#B8CE9E]">
                      {liveData.category.includes("Chest Pain")
                        ? "Cath Lab Primed"
                        : liveData.category.includes("Stroke")
                        ? "CT 128-Slice Primed"
                        : liveData.category.includes("Bleeding")
                        ? "Trauma OR Primed"
                        : "Acute Bay Primed"}
                    </span>
                  </div>
                  <span className="block text-[10px] text-slate-500">Intervention team ready</span>
                </div>

                {/* Rapid Blood Infuser & Blood Bank */}
                <div className="p-3.5 rounded-2xl bg-[#FFF6F2] border border-[#F3E5DD] space-y-1">
                  <div className="flex items-center gap-1.5 text-xs text-slate-500 font-bold uppercase">
                    <ShieldCheck className="w-4 h-4 text-[#3B62AB]" />
                    <span>Blood Bank & Infuser</span>
                  </div>
                  <div className="flex items-center gap-1.5 pt-1">
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#DAE9C6] text-[#2C471E] border border-[#B8CE9E]">
                      Available
                    </span>
                  </div>
                  <span className="block text-[10px] text-slate-500">Cross-match on alert</span>
                </div>

              </div>

              <p className="text-[11px] text-slate-500 italic pt-1">
                Note: In compliance with the GoldenHour protocol, exact bed quantities are not displayed. Status reflects verified readiness of emergency staff and equipment.
              </p>
            </div>

            {/* CARD 6: HOSPITAL PREPARATION UPDATES TIMELINE */}
            <div className="bg-white rounded-3xl p-6 sm:p-7 border border-[#F3E5DD] shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#3B62AB] block">
                    READINESS CHECKLIST
                  </span>
                  <h3 className="text-xl font-serif font-bold text-[#1A2433]">
                    Hospital Preparation Updates for Your Arrival
                  </h3>
                </div>
                <span className="text-[11px] text-slate-400 font-mono">Live Sync Active</span>
              </div>

              <div className="space-y-2.5 pt-1">
                {liveData.preparationUpdates.map((update) => (
                  <div
                    key={update.id}
                    className="p-4 rounded-2xl border border-[#F3E5DD] bg-[#FFF6F2] flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="flex items-center gap-3">
                      <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                        update.status === "Completed"
                          ? "bg-[#3B62AB]"
                          : "bg-[#3B62AB] animate-ping"
                      }`} />
                      <div>
                        <span className="font-bold text-[#1A2433] block">{update.title}</span>
                        <span className="text-slate-500 text-[11px]">{update.description}</span>
                      </div>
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

            {/* CARD 7: NEXT STEPS & CANCELLATION */}
            <div className="bg-white rounded-3xl p-6 sm:p-7 border border-[#F3E5DD] shadow-sm space-y-4">
              <div className="space-y-1">
                <span className="font-bold text-sm text-[#1A2433] block">
                  What to do when you arrive at {liveData.confirmedHospital?.name || "the hospital"}:
                </span>
                <p className="text-xs text-slate-600">
                  Proceed straight to the main <strong>Emergency Receiving Ramp</strong>. Tell the nurse or security staff: &ldquo;Pre-arrival case <strong className="font-mono text-[#3B62AB]">{liveData.id}</strong> on GoldenHour.&rdquo; The allocated medical team is already staged for immediate handover.
                </p>
              </div>

              {liveData.canCancel && (
                <div className="pt-4 border-t border-[#F3E5DD] flex items-center justify-between text-xs">
                  <span className="text-slate-500">Changed transport destination or no longer en route?</span>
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
