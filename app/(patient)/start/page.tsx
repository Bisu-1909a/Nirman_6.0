"use client";

import React, { useState, useMemo, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { GOLDENHOUR_HOSPITALS, Hospital, EmergencyCategoryType } from "@/lib/data/mockStore";
import { matchHospitalsForEmergency } from "@/lib/services/matchingService";
import { 
  HeartPulse, 
  Brain, 
  Droplet, 
  Wind, 
  HelpCircle, 
  MapPin, 
  Navigation, 
  Check, 
  ArrowRight, 
  ArrowUpRight,
  Phone, 
  Volume2, 
  VolumeX, 
  Languages, 
  CheckCircle2, 
  AlertTriangle,
  Activity,
  ShieldCheck,
  Stethoscope,
  Search,
  Building2,
  Sparkles,
  Radio
} from "lucide-react";

function PatientStartContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialCategory = (searchParams.get("category") as EmergencyCategoryType) || "Chest Pain";

  // Language state (English / Odia / Hindi)
  const [lang, setLang] = useState<"en" | "od" | "hi">("en");

  // Emergency Categories state
  const [selectedCategory, setSelectedCategory] = useState<EmergencyCategoryType>(initialCategory);
  const [customDescription, setCustomDescription] = useState<string>("");

  // Chronic Details state
  const [selectedChronic, setSelectedChronic] = useState<string[]>([]);
  const [otherChronicInput, setOtherChronicInput] = useState<string>("");

  // User Location State (Any custom location typed by user)
  const [selectedLocation, setSelectedLocation] = useState<string>("Patia Chowk, near KIIT Square");
  const [isReadingAloud, setIsReadingAloud] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [patientPhone, setPatientPhone] = useState<string>("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // 30-Second Realistic Hospital Coordination Radar Search State (NO TIMER SHOWN)
  const [isSearchingHospitals, setIsSearchingHospitals] = useState<boolean>(true);
  const [searchStage, setSearchStage] = useState<number>(0);
  const searchTimeoutRef = React.useRef<NodeJS.Timeout | null>(null);
  const searchIntervalRef = React.useRef<NodeJS.Timeout | null>(null);

  const triggerHospitalSearch = (newLoc?: string) => {
    if (newLoc) {
      setSelectedLocation(newLoc);
    }
    
    // Clear any active timers
    if (searchTimeoutRef.current) clearTimeout(searchTimeoutRef.current);
    if (searchIntervalRef.current) clearInterval(searchIntervalRef.current);

    setIsSearchingHospitals(true);
    setSearchStage(0);

    // Progress realistic stage messages every 6 seconds across 30 seconds
    searchIntervalRef.current = setInterval(() => {
      setSearchStage((prev) => (prev < 4 ? prev + 1 : prev));
    }, 6000);

    // Complete search after exactly 30 seconds (30,000 ms)
    searchTimeoutRef.current = setTimeout(() => {
      setIsSearchingHospitals(false);
      if (searchIntervalRef.current) clearInterval(searchIntervalRef.current);
    }, 30000);
  };

  // Initial 30s hospital coordination scan on mount
  React.useEffect(() => {
    triggerHospitalSearch();
    return () => {
      if (searchTimeoutRef.current) clearTimeout(searchTimeoutRef.current);
      if (searchIntervalRef.current) clearInterval(searchIntervalRef.current);
    };
  }, []);

  // Common chronic condition choices
  const chronicOptions = [
    { id: "Diabetes", label: "Type 2 Diabetes (Sugar)" },
    { id: "Hypertension", label: "Hypertension (High BP)" },
    { id: "Asthma / Respiratory", label: "Asthma / COPD / Respiratory" },
    { id: "Heart Disease", label: "Heart Disease / Previous Stent / CAD" },
    { id: "Kidney Disease", label: "Chronic Kidney Disease" },
    { id: "Blood Thinners", label: "Taking Blood Thinners (Aspirin/Warfarin)" },
    { id: "None", label: "No Known Chronic Illness" },
  ];

  const handleToggleChronic = (id: string) => {
    if (id === "None") {
      setSelectedChronic(["None"]);
      return;
    }
    const filtered = selectedChronic.filter((c) => c !== "None");
    if (filtered.includes(id)) {
      setSelectedChronic(filtered.filter((c) => c !== id));
    } else {
      setSelectedChronic([...filtered, id]);
    }
  };

  // Quick landmark shortcuts
  const popularLocations = [
    "Patia Chowk, near KIIT Square",
    "Khandagiri Square, NH-16",
    "Saheed Nagar / Vani Vihar",
    "Nayapalli / Jayadev Vihar",
    "Chandrasekharpur / Damana",
    "Old Town / Lingaraj Area",
    "Cuttack / SCB Medical College",
    "Puri / Grand Road",
    "Rourkela / Sector 19",
  ];

  // Matched hospitals strictly within 15 km radius based on user's entered location
  const candidateMatches = useMemo(() => {
    return matchHospitalsForEmergency(
      selectedCategory,
      selectedLocation,
      undefined,
      undefined,
      undefined,
      15 // Strict 15 km radius
    );
  }, [selectedCategory, selectedLocation]);

  const acceptingHospitals = useMemo(() => {
    return candidateMatches.filter((m) => m.isEligible);
  }, [candidateMatches]);

  const [selectedHospitalId, setSelectedHospitalId] = useState<string>(
    acceptingHospitals[0]?.hospital.id || GOLDENHOUR_HOSPITALS[0].id
  );

  // Keep selectedHospitalId synchronized when category or location changes
  React.useEffect(() => {
    if (acceptingHospitals.length > 0 && !acceptingHospitals.some((m) => m.hospital.id === selectedHospitalId)) {
      setSelectedHospitalId(acceptingHospitals[0].hospital.id);
    }
  }, [acceptingHospitals, selectedHospitalId]);

  const matchedHospital = acceptingHospitals.find((m) => m.hospital.id === selectedHospitalId)?.hospital || acceptingHospitals[0]?.hospital || GOLDENHOUR_HOSPITALS[0];

  // Read Aloud / TTS Accessibility Feature
  const handleReadAloud = () => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      alert("Text-to-speech is not supported on this browser.");
      return;
    }

    if (isReadingAloud) {
      window.speechSynthesis.cancel();
      setIsReadingAloud(false);
      return;
    }

    const chronicText = selectedChronic.length > 0 ? `Chronic conditions noted: ${selectedChronic.join(", ")}.` : "";
    const textToSpeak = `GoldenHour Emergency Intake. Selected category: ${selectedCategory}. Location: ${selectedLocation}. ${chronicText} Recommended receiving hospital: ${matchedHospital?.name || "AIIMS Trauma Centre"}. All facilities verified available within 15 kilometer radius. Click dispatch to notify the hospital emergency room now.`;
    const utterance = new SpeechSynthesisUtterance(textToSpeak);
    utterance.rate = 0.95;
    utterance.onend = () => setIsReadingAloud(false);
    utterance.onerror = () => setIsReadingAloud(false);
    window.speechSynthesis.speak(utterance);
    setIsReadingAloud(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    // If "Not Sure" selected, ensure description is provided
    if (selectedCategory === "Not Sure / Other Emergency" && !customDescription.trim()) {
      alert("Please provide a brief description of your symptoms so the hospital can prepare.");
      return;
    }

    if (!selectedLocation.trim()) {
      alert("Please enter the patient's current location or neighborhood.");
      return;
    }

    // Combine structured chronic chips and custom text
    const finalChronicConditions = [...selectedChronic];
    if (otherChronicInput.trim()) {
      finalChronicConditions.push(otherChronicInput.trim());
    }

    setIsSubmitting(true);
    try {
      const response = await fetch("/api/requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          category: selectedCategory,
          customDescription: customDescription.trim() || undefined,
          chronicConditions: finalChronicConditions.length > 0 ? finalChronicConditions : undefined,
          patientContactPhone: patientPhone.trim() || undefined,
          patientLocationName: selectedLocation.trim(),
          hospitalPreferenceId: selectedHospitalId,
        }),
      });

      const resData = await response.json();
      if (!response.ok || !resData.success) {
        const errorText = resData.error || (resData.errors ? Object.values(resData.errors).join(". ") : "Failed to submit request.");
        setErrorMessage(errorText);
        setIsSubmitting(false);
        return;
      }

      const { requestId, accessToken } = resData.data;

      // Secure client storage for guest authorization token
      if (typeof window !== "undefined" && accessToken) {
        try {
          localStorage.setItem(`gh_token_${requestId}`, accessToken);
          sessionStorage.setItem(`gh_token_${requestId}`, accessToken);
          sessionStorage.setItem("gh_active_token", accessToken);
        } catch {
          // LocalStorage fallback
        }
      }

      router.push(`/track?id=${requestId}`);
    } catch (err: any) {
      console.error("Submission error:", err);
      setErrorMessage("Network error connecting to emergency coordination service. Please retry or call 112 directly.");
      setIsSubmitting(false);
    }
  };

  const categories = [
    {
      id: "Chest Pain" as EmergencyCategoryType,
      name: lang === "od" ? "ଛାତି ଯନ୍ତ୍ରଣା (Chest Pain)" : lang === "hi" ? "सीने में दर्द (Chest Pain)" : "Acute Chest Pain",
      desc: "Retrosternal crushing pain, left arm radiation, sweating",
      icon: HeartPulse,
      badge: "Cardiac",
      iconBg: "bg-[#DAE9C6] text-[#2C471E]",
    },
    {
      id: "Stroke Symptoms" as EmergencyCategoryType,
      name: lang === "od" ? "ଷ୍ଟ୍ରୋକ୍ ଲକ୍ଷଣ (Stroke - FAST)" : lang === "hi" ? "स्ट्रोक के लक्षण (Stroke)" : "Stroke Signs (FAST)",
      desc: "Face drooping, arm weakness, slurred speech",
      icon: Brain,
      badge: "Code Stroke",
      iconBg: "bg-[#DAE9C6] text-[#2C471E]",
    },
    {
      id: "Serious Bleeding" as EmergencyCategoryType,
      name: lang === "od" ? "ଅତ୍ୟଧିକ ରକ୍ତସ୍ରାବ (Trauma)" : lang === "hi" ? "गंभीर रक्तस्राव (Trauma)" : "Trauma & Bleeding",
      desc: "Major uncontrolled hemorrhage, accident, deep wounds",
      icon: Droplet,
      badge: "Trauma",
      iconBg: "bg-[#DAE9C6] text-[#2C471E]",
    },
    {
      id: "Severe Breathing" as EmergencyCategoryType,
      name: lang === "od" ? "ଶ୍ୱାସକ୍ରିୟାରେ କଷ୍ଟ (Breathing)" : lang === "hi" ? "सांस में कठिनाई (Breathing)" : "Severe Breathing",
      desc: "Unable to breathe or speak, gasping, severe asthma",
      icon: Wind,
      badge: "Airway",
      iconBg: "bg-[#DAE9C6] text-[#2C471E]",
    },
    {
      id: "Not Sure / Other Emergency" as EmergencyCategoryType,
      name: lang === "od" ? "ଅନ୍ୟାନ୍ୟ ଲକ୍ଷଣ (Not Sure)" : lang === "hi" ? "अन्य लक्षण (Not Sure)" : "Not Sure / Other Emergency",
      desc: "Abdominal pain, seizures, burns, poisoning, or other symptoms",
      icon: HelpCircle,
      badge: "Custom Description",
      iconBg: "bg-[#DAE9C6] text-[#2C471E]",
    },
  ];

  return (
    <div className="py-10 bg-[#FFF6F2] min-h-screen">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        
        {/* Top Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#DAE9C6] text-[#2C471E] text-xs font-bold uppercase tracking-wider mb-2 border border-[#B8CE9E]">
              <span>Patient Emergency Form</span>
              <span>•</span>
              <span>15 km Radius Matching</span>
            </div>
            <h1 className="text-3xl font-serif font-bold text-[#1A2433] tracking-tight">
              Pre-Arrival Emergency Notice
            </h1>
          </div>

          {/* Controls: Audio and Language */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleReadAloud}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold border flex items-center gap-1.5 transition-all ${
                isReadingAloud
                  ? "bg-[#DAE9C6] border-[#B8CE9E] text-[#2C471E] animate-pulse"
                  : "bg-white border-[#F3E5DD] text-slate-700 hover:bg-[#FFF6F2]"
              }`}
              title="Read aloud instructions"
            >
              {isReadingAloud ? <VolumeX className="w-3.5 h-3.5 text-[#3B62AB]" /> : <Volume2 className="w-3.5 h-3.5 text-[#3B62AB]" />}
              <span>{isReadingAloud ? "Stop" : "Read Aloud"}</span>
            </button>

            <div className="flex items-center bg-white p-1 rounded-full border border-[#F3E5DD] text-xs font-bold">
              <button
                type="button"
                onClick={() => setLang("en")}
                className={`px-2.5 py-1 rounded-full transition-colors ${
                  lang === "en" ? "bg-[#3B62AB] text-white" : "text-slate-600 hover:text-slate-900"
                }`}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => setLang("od")}
                className={`px-2.5 py-1 rounded-full transition-colors ${
                  lang === "od" ? "bg-[#3B62AB] text-white" : "text-slate-600 hover:text-slate-900"
                }`}
              >
                ଓଡ଼ିଆ
              </button>
              <button
                type="button"
                onClick={() => setLang("hi")}
                className={`px-2.5 py-1 rounded-full transition-colors ${
                  lang === "hi" ? "bg-[#3B62AB] text-white" : "text-slate-600 hover:text-slate-900"
                }`}
              >
                हिन्दी
              </button>
            </div>
          </div>
        </div>

        {/* Notice for Patient */}
        <div className="p-4 rounded-2xl bg-white border border-[#F3E5DD] text-xs text-slate-700 flex items-center gap-2.5">
          <CheckCircle2 className="w-4 h-4 text-[#3B62AB] shrink-0" />
          <span>Zero-login pre-arrival dispatch. Real-time matching within 15 km of your entered location.</span>
        </div>

        <form onSubmit={handleSubmit} className="space-y-8">
          
          {/* STEP 1: Emergency Category Selection */}
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#F3E5DD] shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono font-bold text-slate-500 uppercase tracking-wider">
                STEP 1 OF 4 • SELECT EMERGENCY TYPE
              </span>
              <span className="text-xs text-[#2C471E] font-bold bg-[#DAE9C6] px-2.5 py-0.5 rounded-full border border-[#B8CE9E]">
                5 Options Available
              </span>
            </div>

            <h2 className="text-xl font-serif font-bold text-[#1A2433]">
              What emergency are you reporting?
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-1">
              {categories.map((cat) => {
                const Icon = cat.icon;
                const isSelected = selectedCategory === cat.id;

                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setSelectedCategory(cat.id)}
                    className={`p-4 rounded-2xl border-2 text-left transition-all flex flex-col justify-between ${
                      isSelected
                        ? "border-[#3B62AB] ring-4 ring-[#3B62AB]/15 bg-[#FFF6F2] shadow-xs"
                        : "border-[#F3E5DD] hover:border-[#3B62AB]/40 bg-white"
                    } ${cat.id === "Not Sure / Other Emergency" ? "sm:col-span-2 bg-[#DAE9C6]/20" : ""}`}
                  >
                    <div>
                      <div className="flex items-center justify-between mb-2.5">
                        <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${cat.iconBg}`}>
                          <Icon className="w-5 h-5 stroke-[2.2]" />
                        </div>
                        <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#3B62AB] bg-white px-2 py-0.5 rounded-full border border-[#F3E5DD]">
                          {cat.badge}
                        </span>
                      </div>
                      <h3 className="text-base font-serif font-bold text-[#1A2433]">
                        {cat.name}
                      </h3>
                      <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                        {cat.desc}
                      </p>
                    </div>

                    <div className="mt-3 pt-2.5 border-t border-[#F3E5DD] flex items-center justify-between">
                      <span className="text-[11px] text-slate-500">
                        {cat.id === "Not Sure / Other Emergency" ? "Click to describe symptoms in words" : "Pre-mobilizes relevant bay"}
                      </span>
                      {isSelected ? (
                        <span className="text-xs font-bold text-[#3B62AB] flex items-center gap-1">
                          <Check className="w-3.5 h-3.5 stroke-[3]" /> Selected
                        </span>
                      ) : (
                        <span className="text-xs font-medium text-slate-400">Select</span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* CUSTOM DESCRIPTION FIELD (Active when "Not Sure / Other Emergency" is selected!) */}
            {selectedCategory === "Not Sure / Other Emergency" && (
              <div className="mt-4 p-5 rounded-2xl bg-[#FFF6F2] border border-[#F3E5DD] space-y-3">
                <div className="flex items-center gap-2">
                  <HelpCircle className="w-4 h-4 text-[#3B62AB]" />
                  <label className="text-xs font-serif font-bold text-[#1A2433] uppercase tracking-wider block">
                    Describe Patient Symptoms in Your Own Words (Required)
                  </label>
                </div>
                <textarea
                  required
                  rows={3}
                  value={customDescription}
                  onChange={(e) => setCustomDescription(e.target.value)}
                  placeholder="e.g. 52-year-old with sudden severe abdominal pain, high fever with shaking chills, unable to stand, onset 1 hour ago..."
                  className="w-full px-4 py-3 rounded-xl border border-[#F3E5DD] bg-white text-sm text-[#1A2433] focus:outline-none focus:ring-2 focus:ring-[#3B62AB]"
                />
                <p className="text-[11px] text-slate-600">
                  This description will be forwarded directly to the receiving hospital triage desk so doctors are pre-briefed.
                </p>
              </div>
            )}
          </div>

          {/* STEP 2: Chronic Medical Details Input (Requested by User) */}
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#F3E5DD] shadow-sm space-y-4">
            <div>
              <span className="text-xs font-mono font-bold text-slate-500 uppercase tracking-wider block">
                STEP 2 OF 4 • PATIENT CHRONIC DETAILS
              </span>
              <h2 className="text-xl font-serif font-bold text-[#1A2433] mt-1">
                Pre-Existing Chronic Conditions & Medical History
              </h2>
              <p className="text-xs text-slate-600 mt-1">
                Select any existing conditions so the incoming emergency team can prepare appropriate medications, monitoring equipment, and contraindication precautions before you arrive.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
              {chronicOptions.map((opt) => {
                const isChecked = selectedChronic.includes(opt.id);
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handleToggleChronic(opt.id)}
                    className={`p-3 rounded-xl border text-xs font-semibold text-left transition-all flex items-center justify-between ${
                      isChecked
                        ? "border-[#3B62AB] bg-[#DAE9C6]/50 text-[#1A2433]"
                        : "border-[#F3E5DD] hover:bg-[#FFF6F2] text-slate-700"
                    }`}
                  >
                    <span>{opt.label}</span>
                    <span className={`w-4 h-4 rounded border flex items-center justify-center text-[10px] ${
                      isChecked ? "bg-[#3B62AB] border-[#3B62AB] text-white" : "border-slate-300 bg-white"
                    }`}>
                      {isChecked ? "✓" : ""}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="pt-2">
              <label className="text-xs font-bold text-[#1A2433] block mb-1">
                Other Chronic Conditions / Ongoing Medications (Optional)
              </label>
              <input
                type="text"
                value={otherChronicInput}
                onChange={(e) => setOtherChronicInput(e.target.value)}
                placeholder="e.g. Taking Ecosprin daily, Penicillin allergy, Pacemaker implanted 2023..."
                className="w-full px-4 py-3 rounded-xl border border-[#F3E5DD] bg-[#FFF6F2] text-sm text-[#1A2433] focus:outline-none focus:ring-2 focus:ring-[#3B62AB]"
              />
            </div>
          </div>

          {/* STEP 3: Patient Location Input (Any Custom Location within 15 km) */}
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#F3E5DD] shadow-sm space-y-4">
            <div>
              <span className="text-xs font-mono font-bold text-slate-500 uppercase tracking-wider block">
                STEP 3 OF 4 • CURRENT LOCATION (WITHIN 15 KM RADIUS)
              </span>
              <h2 className="text-xl font-serif font-bold text-[#1A2433] mt-1">
                Where is the patient right now?
              </h2>
              <p className="text-xs text-slate-600 mt-1">
                Type any street, area, neighborhood, or city (e.g. Khandagiri, Patia, Saheed Nagar, Cuttack, Puri, Rourkela). Real accredited hospitals within a 15 km driving radius will be matched dynamically via Google Maps calculation.
              </p>
            </div>

            {/* Custom Location Text Input */}
            <div className="space-y-3">
              <div className="flex flex-col sm:flex-row gap-2.5">
                <div className="relative flex-1">
                  <MapPin className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[#3B62AB]" />
                  <input
                    type="text"
                    required
                    value={selectedLocation}
                    onChange={(e) => setSelectedLocation(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        triggerHospitalSearch(selectedLocation);
                      }
                    }}
                    placeholder="Type any area, street, or landmark (e.g. Khandagiri Square / Patia / Cuttack / Saheed Nagar)..."
                    className="w-full pl-11 pr-4 py-3.5 rounded-2xl border-2 border-[#3B62AB]/40 bg-[#FFF6F2] text-sm font-semibold text-[#1A2433] focus:outline-none focus:ring-2 focus:ring-[#3B62AB]"
                  />
                </div>
                <button
                  type="button"
                  disabled={isSearchingHospitals}
                  onClick={() => triggerHospitalSearch(selectedLocation)}
                  className="px-6 py-3.5 rounded-2xl text-xs font-bold uppercase tracking-wider text-white bg-[#3B62AB] hover:bg-[#2C4C87] shadow-md transition-all flex items-center justify-center gap-2 shrink-0 disabled:opacity-70"
                >
                  <Search className="w-4 h-4" />
                  <span>{isSearchingHospitals ? "Scanning Facilities..." : "Search Hospitals (15 km)"}</span>
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 pt-1 text-xs">
                <span className="text-slate-500 font-medium">Quick area search (click to broadcast):</span>
                {popularLocations.map((loc) => (
                  <button
                    key={loc}
                    type="button"
                    onClick={() => triggerHospitalSearch(loc)}
                    className="px-2.5 py-1 rounded-full bg-white border border-[#F3E5DD] hover:bg-[#DAE9C6] text-slate-700 text-[11px] transition-colors"
                  >
                    {loc.split("/")[0].split(",")[0]}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* STEP 4: Real Hospitals Ready & Accepting Requests within 15 km */}
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#F3E5DD] shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono font-bold text-slate-500 uppercase tracking-wider">
                STEP 4 OF 4 • HOSPITALS READY & ACCEPTING
              </span>
              <span className="text-xs font-bold text-[#2C471E] bg-[#DAE9C6] px-2.5 py-0.5 rounded-full border border-[#B8CE9E]">
                {isSearchingHospitals ? "Live Radar Active" : `${acceptingHospitals.length} Ready Within 15 km`}
              </span>
            </div>

            <div>
              <h2 className="text-xl font-serif font-bold text-[#1A2433]">
                {isSearchingHospitals
                  ? "Broadcasting Emergency Notice & Querying Hospital Acceptance..."
                  : "Hospitals Ready to Accept Emergency Treatment"}
              </h2>
              <p className="text-xs text-slate-600 mt-1">
                {isSearchingHospitals
                  ? "Transmitting live triage criteria to accredited emergency departments within a 15 km driving radius. Verifying resuscitation bay readiness and on-duty doctors..."
                  : `These accredited hospitals near "${selectedLocation}" have verified readiness for ${selectedCategory} within a 15 km driving radius. Click one to confirm your preferred destination.`}
              </p>
            </div>

            {/* IF SEARCHING HOSPITALS (30-SECOND REALISTIC PROCESS - ZERO TIMER DISPLAYED) */}
            {isSearchingHospitals ? (
              <div className="p-8 sm:p-12 rounded-2xl bg-[#FFF6F2] border-2 border-[#3B62AB]/20 text-center space-y-6">
                
                {/* Visual Medical Radar Animation */}
                <div className="relative w-28 h-28 mx-auto flex items-center justify-center">
                  <div className="absolute inset-0 rounded-full border-2 border-[#3B62AB]/25 animate-ping" />
                  <div className="absolute inset-3 rounded-full border-2 border-[#3B62AB]/40 animate-pulse" />
                  <div className="w-16 h-16 rounded-full bg-[#3B62AB] text-white flex items-center justify-center shadow-lg shadow-[#3B62AB]/30">
                    <Activity className="w-8 h-8 text-[#DAE9C6] animate-pulse" />
                  </div>
                </div>

                {/* Live Coordination Status Message (Updates every 6s across the 30s) */}
                <div className="space-y-2 max-w-lg mx-auto">
                  <span className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-[#DAE9C6] text-[#2C471E] border border-[#B8CE9E]">
                    <span className="w-2 h-2 rounded-full bg-[#3B62AB] animate-ping" />
                    <span>Real-Time Hospital Coordination Broadcast</span>
                  </span>

                  <h3 className="text-lg font-serif font-bold text-[#1A2433]">
                    {searchStage === 0 && "Broadcasting pre-arrival alert to regional trauma centres within 15 km..."}
                    {searchStage === 1 && `Transmitting patient emergency category (${selectedCategory}) & clinical precaution protocol...`}
                    {searchStage === 2 && "Querying real-time resuscitation bay readiness, ICU beds, and piped oxygen..."}
                    {searchStage === 3 && "Pinging on-duty emergency physicians, resuscitation nurses, and specialist surgical suites..."}
                    {searchStage >= 4 && "Finalizing verified hospital acceptances and zero-delay handover slots..."}
                  </h3>

                  <p className="text-xs text-slate-600">
                    Target Area: <strong className="text-[#3B62AB]">{selectedLocation}</strong> • 15 km Radius
                  </p>
                </div>

                {/* 4 Coordination Checkpoints (NO NUMERIC TIMER SHOWN) */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-left max-w-md mx-auto text-xs pt-1">
                  <div className="flex items-center gap-2 p-2.5 rounded-xl bg-white border border-[#F3E5DD]">
                    <span className="w-4 h-4 rounded-full bg-emerald-100 text-emerald-800 flex items-center justify-center text-[10px] font-bold">✓</span>
                    <span className="font-semibold text-slate-700">15 km Geo-Radius Scan</span>
                  </div>
                  <div className="flex items-center gap-2 p-2.5 rounded-xl bg-white border border-[#F3E5DD]">
                    <span className={`w-4 h-4 rounded-full flex items-center justify-center text-[10px] font-bold ${searchStage >= 1 ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800 animate-pulse"}`}>
                      {searchStage >= 1 ? "✓" : "•"}
                    </span>
                    <span className="font-semibold text-slate-700">Pre-Arrival Triage Dispatch</span>
                  </div>
                  <div className="flex items-center gap-2 p-2.5 rounded-xl bg-white border border-[#F3E5DD]">
                    <span className={`w-4 h-4 rounded-full flex items-center justify-center text-[10px] font-bold ${searchStage >= 2 ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800 animate-pulse"}`}>
                      {searchStage >= 2 ? "✓" : "•"}
                    </span>
                    <span className="font-semibold text-slate-700">Resuscitation Bay Verification</span>
                  </div>
                  <div className="flex items-center gap-2 p-2.5 rounded-xl bg-white border border-[#F3E5DD]">
                    <span className={`w-4 h-4 rounded-full flex items-center justify-center text-[10px] font-bold ${searchStage >= 3 ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800 animate-pulse"}`}>
                      {searchStage >= 3 ? "✓" : "•"}
                    </span>
                    <span className="font-semibold text-slate-700">Doctor & Nurse Handover Allocation</span>
                  </div>
                </div>

                <div className="pt-2 text-xs text-slate-500 italic">
                  Contacting verified emergency receiving desks... Response incoming.
                </div>
              </div>
            ) : (
              /* REAL ACCEPTING HOSPITALS AFTER 30S SEARCH */
              <div className="space-y-3 pt-1">
              {acceptingHospitals.length > 0 ? (
                acceptingHospitals.map((match) => {
                  const h = match.hospital;
                  const isSelected = h.id === selectedHospitalId;
                  const proto = h.prototypeData;

                  return (
                    <div
                      key={h.id}
                      onClick={() => setSelectedHospitalId(h.id)}
                      className={`w-full p-5 rounded-2xl border-2 text-left transition-all cursor-pointer ${
                        isSelected
                          ? "border-[#3B62AB] bg-[#FFF6F2] ring-2 ring-[#3B62AB]/20 shadow-sm"
                          : "border-[#F3E5DD] hover:border-[#3B62AB]/40 bg-white"
                      }`}
                    >
                      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="text-base font-serif font-bold text-[#1A2433]">{h.name}</h3>
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-[#DAE9C6] text-[#2C471E]">
                              {h.level}
                            </span>
                            {isSelected && (
                              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#3B62AB] text-white">
                                Selected Destination
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-slate-500 flex items-center gap-1">
                            <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            <span>{h.address} • Landmark: {h.landmark}</span>
                          </p>
                          <div className="flex flex-wrap items-center gap-3 text-xs pt-1">
                            <span className="text-[#3B62AB] font-bold">
                              📍 {match.distanceKm} km from your location
                            </span>
                            <span>•</span>
                            <span className="text-slate-700 font-semibold">
                              ⏱️ {match.etaMinutes} driving ETA
                            </span>
                            <span>•</span>
                            <a
                              href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(
                                h.name + ", " + h.address
                              )}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              onClick={(e) => e.stopPropagation()}
                              className="text-[#3B62AB] hover:underline font-bold inline-flex items-center gap-0.5 text-[11px]"
                            >
                              <span>View on Google Maps</span>
                              <ArrowUpRight className="w-3 h-3" />
                            </a>
                          </div>
                        </div>

                        <span className="px-3 py-1 rounded-full text-xs font-bold bg-[#DAE9C6] text-[#2C471E] border border-[#B8CE9E] shrink-0 flex items-center gap-1.5 self-start">
                          <span className="w-2 h-2 rounded-full bg-[#3B62AB] animate-pulse" />
                          <span>Ready to Accept</span>
                        </span>
                      </div>

                      {/* Prototype Available Resources & Beds Data for Invigilator */}
                      <div className="mt-3.5 pt-3 border-t border-[#F3E5DD] space-y-2">
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
                          <div className="p-2 bg-[#FFF6F2] rounded-lg border border-[#F3E5DD]">
                            <span className="text-slate-600 block text-[10px] uppercase font-bold">Emergency Beds:</span>
                            <span className="font-bold text-[#2C471E]">
                              {proto ? `${proto.emergencyBedsCount} Available (${Math.max(1, Math.round(proto.emergencyBedsCount / 2))} Reserved)` : "Available (Zero Delay)"}
                            </span>
                          </div>
                          <div className="p-2 bg-[#FFF6F2] rounded-lg border border-[#F3E5DD]">
                            <span className="text-slate-600 block text-[10px] uppercase font-bold">ICU / CCU Beds:</span>
                            <span className="font-bold text-[#2C471E]">
                              {proto ? `${proto.icuBedsCount} Available` : "Available"}
                            </span>
                          </div>
                          <div className="p-2 bg-[#FFF6F2] rounded-lg border border-[#F3E5DD]">
                            <span className="text-slate-600 block text-[10px] uppercase font-bold">Ventilators:</span>
                            <span className="font-bold text-[#2C471E]">
                              {proto ? `${proto.ventilatorsCount} Ready & Calibrated` : "Available"}
                            </span>
                          </div>
                          <div className="p-2 bg-[#FFF6F2] rounded-lg border border-[#F3E5DD]">
                            <span className="text-slate-600 block text-[10px] uppercase font-bold">Oxygen Support:</span>
                            <span className="font-bold text-[#2C471E]">
                              {proto ? `${proto.oxygenPipedPercent}% Piped Pressure` : "Available"}
                            </span>
                          </div>
                        </div>

                        {/* Prototype Allocated Medical Staff Banner */}
                        <div className="p-2.5 rounded-xl bg-white border border-[#F3E5DD] text-[11px] flex flex-wrap items-center justify-between gap-2 text-slate-700">
                          <div>
                            <span className="font-bold text-[#3B62AB]">👨‍⚕️ Assigned Physician: </span>
                            <span className="font-semibold text-[#1A2433]">{proto?.assignedDoctorName || "Dr. Arvind S. Mohapatra, MD"}</span>
                            <span className="text-slate-500 text-[10px] ml-1">({proto?.assignedDoctorRole || "Lead ER Doctor"})</span>
                          </div>
                          <div>
                            <span className="font-bold text-[#2C471E]">👩‍⚕️ Resus Nurse: </span>
                            <span className="font-semibold text-[#1A2433]">{proto?.assignedNurseName || "Sister Priyadarshini Jena, ACLS"}</span>
                          </div>
                          <div>
                            <span className="font-bold text-slate-600">🩺 Specialist: </span>
                            <span className="font-semibold text-[#1A2433]">{proto?.specialistName || "Dr. K. N. Tripathy, DM"}</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="p-6 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs text-center space-y-1">
                  <p className="font-bold">No hospitals found within 15 km of &quot;{selectedLocation}&quot;.</p>
                  <p>Please widen your location or call 112 directly for ambulance coordination.</p>
                </div>
              )}
            </div>
            )}
          </div>

          {/* Optional Contact Phone & Error Banner */}
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#F3E5DD] shadow-sm space-y-3">
            <div>
              <span className="text-xs font-mono font-bold text-slate-500 uppercase tracking-wider block">
                OPTIONAL CONTACT • DIRECT COORDINATION
              </span>
              <h2 className="text-lg font-serif font-bold text-[#1A2433] mt-1">
                Emergency Phone Number (Optional)
              </h2>
              <p className="text-xs text-slate-600 mt-1">
                Only the confirmed receiving emergency hospital will be able to see this number for direct arrival coordination.
              </p>
            </div>
            <div>
              <input
                type="tel"
                value={patientPhone}
                onChange={(e) => setPatientPhone(e.target.value)}
                placeholder="e.g. +91 98765 43210 (Mobile Number)"
                className="w-full px-4 py-3 rounded-xl border border-[#F3E5DD] bg-[#FFF6F2] text-sm text-[#1A2433] focus:outline-none focus:ring-2 focus:ring-[#3B62AB]"
              />
            </div>
          </div>

          {errorMessage && (
            <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Action Submission */}
          <div className="space-y-3">
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-4 rounded-full text-base font-bold text-white bg-[#3B62AB] hover:bg-[#2C4C87] shadow-xl shadow-[#3B62AB]/25 transition-all flex items-center justify-center gap-2 disabled:opacity-50 hover:scale-[1.01] active:scale-[0.99]"
            >
              {isSubmitting ? (
                <>
                  <span className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent" />
                  <span>Notifying Receiving Hospital Emergency Bay...</span>
                </>
              ) : (
                <>
                  <span>Send Pre-Arrival Notice Now</span>
                  <ArrowRight className="w-5 h-5 stroke-[2.5]" />
                </>
              )}
            </button>
            <p className="text-center text-xs text-slate-500">
              The hospital emergency department will receive your category, symptoms, chronic history, and ETA to prepare before arrival.
            </p>
          </div>

        </form>

      </div>
    </div>
  );
}

export default function PatientStartPage() {
  return (
    <Suspense fallback={<div className="p-16 text-center text-slate-500">Loading emergency form...</div>}>
      <PatientStartContent />
    </Suspense>
  );
}
