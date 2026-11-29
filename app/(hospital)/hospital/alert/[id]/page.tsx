"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { emergencyManager, STAFF_ROSTER } from "@/lib/engine/emergency-store";
import {
  EmergencyRequest,
  StaffRole,
  EmergencyStats,
  PatientConditionStatus,
} from "@/lib/engine/types";
import { HospitalHeader } from "@/components/hospital/HospitalHeader";
import { PreparationTask } from "@/components/hospital/PreparationTask";
import { EscalationTimer } from "@/components/hospital/EscalationTimer";
import { TaskProgress } from "@/components/hospital/TaskProgress";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Modal } from "@/components/ui/Modal";
import { formatDistance, formatEta } from "@/lib/utils/format-distance";
import { formatTimestamp, formatDateTime } from "@/lib/utils/format-time";
import {
  ArrowLeft,
  Navigation,
  UserCheck,
  CheckCircle2,
  XCircle,
  FileCheck,
  Shield,
  History,
  User,
  Phone,
  FileText,
  Stethoscope,
  Lock,
  BedDouble,
  ClipboardCheck,
  HeartPulse,
  Sparkles,
  Building2,
  AlertOctagon,
  Activity,
} from "lucide-react";

export default function HospitalAlertDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = params?.id as string;

  const [request, setRequest] = useState<EmergencyRequest | undefined>(() =>
    id ? emergencyManager.getById(id) : undefined
  );
  const [stats, setStats] = useState<EmergencyStats>(() => emergencyManager.getStats());
  const [currentUserRole, setCurrentUserRole] = useState<StaffRole>("Nursing Staff");
  const [currentUserName, setCurrentUserName] = useState<string>("Nurse Priya Sharma");

  // Modals
  const [isCloseModalOpen, setIsCloseModalOpen] = useState(false);
  const [closeNotes, setCloseNotes] = useState("");
  const [isRejectModalOpen, setIsRejectModalOpen] = useState(false);
  const [rejectReason, setRejectReason] = useState("");

  // Patient Condition reporting
  const [isConditionModalOpen, setIsConditionModalOpen] = useState(false);
  const [conditionStatus, setConditionStatus] = useState<PatientConditionStatus>("Guarded / Serious");
  const [conditionNotes, setConditionNotes] = useState("");

  const handleReportCondition = () => {
    if (!request) return;
    emergencyManager.reportCondition(
      request.requestId,
      conditionStatus,
      conditionNotes.trim() || `Condition evaluated as ${conditionStatus}.`,
      currentUserName,
      currentUserRole
    );
    setIsConditionModalOpen(false);
    setConditionNotes("");
  };

  const getConditionColor = (status: PatientConditionStatus) => {
    switch (status) {
      case "Critical":
        return "bg-rose-100 text-rose-950 border-rose-300";
      case "Guarded / Serious":
        return "bg-amber-100 text-amber-950 border-amber-300";
      case "Stable":
        return "bg-emerald-100 text-emerald-950 border-emerald-300";
      case "Deteriorating":
        return "bg-purple-100 text-purple-950 border-purple-300";
      case "Under Resuscitation":
        return "bg-sky-100 text-sky-950 border-sky-300";
    }
  };

  useEffect(() => {
    const sync = () => {
      if (id) {
        const item = emergencyManager.getById(id);
        setRequest(item);
      }
      setStats(emergencyManager.getStats());
    };

    sync();
    const unsub = emergencyManager.subscribe(sync);
    return () => unsub();
  }, [id]);

  if (!request) {
    return (
      <div className="min-h-screen flex flex-col bg-slate-50">
        <HospitalHeader stats={stats} />
        <div className="flex-1 max-w-4xl mx-auto px-4 py-16 text-center space-y-4">
          <h2 className="text-2xl font-black text-slate-900">
            Emergency Alert Not Found or Case Has Been Archived
          </h2>
          <p className="text-sm text-slate-600">
            Request ID {id} may have already been closed or relocated.
          </p>
          <Link href="/hospital/inbox">
            <Button variant="primary">Return to Incoming Queue</Button>
          </Link>
        </div>
      </div>
    );
  }

  const isAccepted = request.status === "ACCEPTED" || request.status === "ARRIVED";

  const handleAcceptCase = () => {
    emergencyManager.acceptCase(request.requestId, "Dr. Arvind Rao");
  };

  const handleClaim = (taskId: string, staffName: string, role: StaffRole) => {
    emergencyManager.claimTask(request.requestId, taskId, staffName, role);
  };

  const handleComplete = (taskId: string) => {
    emergencyManager.completeTask(request.requestId, taskId, currentUserName);
  };

  const handleMarkArrived = () => {
    emergencyManager.markArrived(request.requestId, currentUserName);
  };

  const handleConfirmClose = () => {
    emergencyManager.closeCase(request.requestId, currentUserName, closeNotes);
    setIsCloseModalOpen(false);
    router.push(`/hospital/record/${request.requestId}`);
  };

  const handleConfirmReject = () => {
    if (!rejectReason.trim()) return;
    const ok = emergencyManager.rejectCase(request.requestId, rejectReason, currentUserName);
    if (ok) {
      setIsRejectModalOpen(false);
      router.push("/hospital/inbox");
    }
  };

  const getRoleIcon = (role: StaffRole) => {
    switch (role) {
      case "Emergency Doctor":
        return <Stethoscope className="w-5 h-5 text-[#004856]" />;
      case "Nursing Staff":
        return <HeartPulse className="w-5 h-5 text-[#F7A81B]" />;
      case "Reception Coordinator":
        return <Building2 className="w-5 h-5 text-[#004856]" />;
    }
  };

  const auditLogs = emergencyManager.getAuditLog(request.requestId);

  return (
    <div className="min-h-screen flex flex-col bg-[#F4FAFD] text-slate-900 font-sans">
      <HospitalHeader stats={stats} />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {/* Navigation & Header */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link href="/hospital/inbox">
              <Button
                variant="outline"
                size="sm"
                icon={<ArrowLeft className="w-4 h-4" />}
                className="bg-white border-2 border-[#C2E5F0] text-[#004856] font-bold hover:bg-[#E5F5FA] rounded-full px-4"
              >
                Back to Live Queue
              </Button>
            </Link>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-mono text-sm font-black text-[#004856] bg-[#E5F5FA] px-3 py-1 rounded-full border border-[#C2E5F0]">
                  #{request.requestId}
                </span>
                <span className="text-xs font-black uppercase tracking-wider bg-[#004856] text-white px-3 py-1 rounded-full">
                  {request.category}
                </span>
                {isAccepted ? (
                  <span className="text-xs font-black text-[#004856] bg-[#E5F5FA] px-3.5 py-1 rounded-full border border-[#C2E5F0] flex items-center gap-1.5 shadow-xs">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#004856]" />
                    Case Accepted &amp; Bed Reserved
                  </span>
                ) : (
                  <span className="text-xs font-black text-amber-950 bg-amber-100 px-3.5 py-1 rounded-full border border-amber-300">
                    Pending Acceptance
                  </span>
                )}
              </div>
              <h1 className="text-2xl sm:text-3xl font-black text-[#003846] mt-2">
                {request.patient.name} &bull; {request.category}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* Acceptance Controls */}
            {!isAccepted ? (
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={handleAcceptCase}
                  className="px-5 py-2.5 rounded-full text-xs sm:text-sm font-black bg-[#F7A81B] hover:bg-[#E59508] text-[#002B36] transition-all flex items-center gap-2 shadow-sm"
                >
                  <CheckCircle2 className="w-4 h-4 text-[#002B36]" />
                  Accept Emergency (Auto-Allots Bed &amp; Doctor)
                </button>
                <button
                  type="button"
                  onClick={() => setIsRejectModalOpen(true)}
                  className="px-4 py-2.5 rounded-full text-xs sm:text-sm font-black bg-rose-50 hover:bg-rose-100 text-rose-950 border-2 border-rose-200 transition-all flex items-center gap-1.5 shadow-xs"
                >
                  <XCircle className="w-4 h-4 text-rose-700 stroke-[2.5]" />
                  Reject Case
                </button>
              </div>
            ) : (
              <div className="text-xs font-bold text-[#004856] bg-[#E5F5FA] px-4 py-2 rounded-full border border-[#C2E5F0] flex items-center gap-1.5">
                <Lock className="w-4 h-4 text-[#004856]" />
                <span>Accepted &bull; Rejection Locked Out</span>
              </div>
            )}

            <EscalationTimer
              elapsedSeconds={request.elapsedSeconds}
              level={request.escalationLevel}
              size="lg"
            />
          </div>
        </div>

        {/* Automatic Bed Allocation & Appointed Doctor Banner (Shown when accepted) */}
        {isAccepted && request.allottedBed && (
          <div className="p-6 rounded-3xl bg-[#E5F5FA] border-2 border-[#C2E5F0] shadow-sm grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-white text-[#004856] flex items-center justify-center shrink-0 shadow-sm border border-[#C2E5F0]">
                <BedDouble className="w-7 h-7 stroke-[2.5]" />
              </div>
              <div>
                <span className="text-xs font-black uppercase text-[#004856] tracking-wider block">
                  Automatically Allotted Bed
                </span>
                <strong className="text-xl font-black text-[#002B36] block">
                  {request.allottedBed}
                </strong>
                <span className="text-xs text-slate-600 font-semibold">
                  Pre-reserved in Apollo ED room management system
                </span>
              </div>
            </div>

            <div className="flex items-center gap-4 md:border-l md:border-[#C2E5F0] md:pl-6">
              <div className="w-14 h-14 rounded-2xl bg-[#004856] text-[#F7A81B] flex items-center justify-center shrink-0 shadow-sm">
                <Stethoscope className="w-7 h-7 stroke-[2.5]" />
              </div>
              <div>
                <span className="text-xs font-black uppercase text-[#004856] tracking-wider block">
                  Appointed Emergency Doctor
                </span>
                <strong className="text-xl font-black text-[#002B36] block">
                  {request.appointedDoctor || "Dr. Arvind Rao"}
                </strong>
                <span className="text-xs text-slate-600 font-semibold">
                  Designated Attending Emergency Physician
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Patient Pre-Arrival Data Card (Known before arrival) */}
        <div className="p-7 rounded-3xl bg-white border-2 border-[#D8EBF2] shadow-sm space-y-5">
          <div className="flex items-center justify-between border-b border-[#D8EBF2] pb-4">
            <div className="flex items-center gap-2.5">
              <User className="w-5 h-5 text-[#004856]" />
              <h2 className="text-xl font-black text-[#003846]">
                Patient Pre-Arrival Information
              </h2>
            </div>
            <span className="text-xs text-slate-500 font-mono">
              Alert ID #{request.requestId} &bull; Received at {formatTimestamp(request.createdAt)}
            </span>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
            <div className="p-4 rounded-2xl bg-[#F4FAFD] border border-[#D8EBF2]">
              <span className="text-[11px] font-bold text-slate-500 uppercase block">Patient Name</span>
              <strong className="text-base text-slate-900">{request.patient.name}</strong>
            </div>

            <div className="p-4 rounded-2xl bg-[#F4FAFD] border border-[#D8EBF2]">
              <span className="text-[11px] font-bold text-slate-500 uppercase block">Age / Gender</span>
              <strong className="text-base text-slate-900">{request.patient.age} Yrs &bull; {request.patient.gender}</strong>
            </div>

            <div className="p-4 rounded-2xl bg-[#F4FAFD] border border-[#D8EBF2]">
              <span className="text-[11px] font-bold text-slate-500 uppercase block">Blood Group (If Known)</span>
              <strong className="text-base text-[#004856] font-black">{request.patient.bloodGroup || "Pending At Bay"}</strong>
            </div>

            <div className="p-4 rounded-2xl bg-[#F4FAFD] border border-[#D8EBF2]">
              <span className="text-[11px] font-bold text-slate-500 uppercase block">Attendant &amp; Phone</span>
              <strong className="text-sm text-slate-900 block truncate">{request.patient.attendantName}</strong>
              <span className="text-xs text-slate-600 flex items-center gap-1 mt-0.5">
                <Phone className="w-3 h-3 text-slate-400" /> {request.patient.contactPhone}
              </span>
            </div>
          </div>

          {/* Location & ETA */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-2xl bg-[#F4FAFD] border border-[#D8EBF2] text-sm">
            <div className="flex items-center gap-2.5 text-slate-800">
              <Navigation className="w-5 h-5 text-[#004856] shrink-0" />
              <div>
                <span className="text-[11px] uppercase font-bold text-slate-500 block">
                  Transit Origin
                </span>
                <span className="font-semibold text-slate-900">{request.userLocation.address}</span>
              </div>
            </div>

            <div className="flex items-center justify-between sm:justify-end gap-6">
              <div>
                <span className="text-[11px] uppercase font-bold text-slate-500 block">
                  Distance
                </span>
                <span className="font-bold text-slate-900">
                  {formatDistance(request.userLocation.distanceKm)}
                </span>
              </div>
              <div className="text-right">
                <span className="text-[11px] uppercase font-bold text-slate-500 block">
                  Estimated Arrival
                </span>
                <span className="font-extrabold text-[#004856] text-lg font-mono">
                  {formatEta(request.userLocation.etaMinutes)}
                </span>
              </div>
            </div>
          </div>

          {/* Chief Complaint reported by patient/family */}
          <div className="p-4 rounded-2xl bg-[#F4FAFD] border border-[#D8EBF2] text-sm">
            <span className="text-xs font-bold uppercase text-slate-600 block mb-1 flex items-center gap-1.5">
              <FileText className="w-4 h-4 text-[#004856]" />
              Reason for Emergency Reported by Patient / Family:
            </span>
            <p className="text-slate-900 font-semibold leading-relaxed">
              &ldquo;{request.patient.chiefComplaint}&rdquo;
            </p>
          </div>
        </div>

        {/* Section: Patient Current Condition & Triage Updates */}
        {isAccepted && (
          <div className="p-7 rounded-3xl bg-white border-2 border-[#D8EBF2] shadow-sm space-y-5">
            <div className="flex flex-wrap items-center justify-between border-b-2 border-[#D8EBF2] pb-4 gap-3">
              <div className="flex items-center gap-2.5">
                <Activity className="w-6 h-6 text-[#004856]" />
                <div>
                  <h2 className="text-xl sm:text-2xl font-black text-[#003846]">
                    Current Patient Condition &amp; Clinical Triage Log
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-600 font-semibold mt-0.5">
                    Live clinical condition reported by attending emergency team during transit or bay arrival.
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                {request.currentCondition && (
                  <span
                    className={`text-xs sm:text-sm font-black px-4 py-1.5 rounded-full border shadow-xs ${getConditionColor(
                      request.currentCondition.status
                    )}`}
                  >
                    Current: {request.currentCondition.status}
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => setIsConditionModalOpen(true)}
                  className="px-5 py-2.5 rounded-full text-xs sm:text-sm font-black bg-[#F7A81B] hover:bg-[#E59508] text-[#002B36] transition-all flex items-center gap-2 shadow-sm"
                >
                  <Activity className="w-4 h-4 text-[#002B36]" />
                  {request.currentCondition ? "Update Patient Condition" : "Report Current Condition"}
                </button>
              </div>
            </div>

            {request.currentCondition ? (
              <div className="p-5 rounded-2xl bg-[#F4FAFD] border-2 border-[#D8EBF2] space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-black uppercase text-[#004856] tracking-wider">
                    Attending Clinical Observation:
                  </span>
                  <span className="text-xs font-bold text-slate-600">
                    Logged at {formatTimestamp(request.currentCondition.reportedAt)}
                  </span>
                </div>
                <p className="text-base sm:text-lg font-bold text-slate-950 leading-relaxed">
                  &ldquo;{request.currentCondition.notes}&rdquo;
                </p>
                <div className="pt-2 border-t border-[#D8EBF2] text-xs font-bold text-slate-700 flex items-center gap-2">
                  <span>Reported by:</span>
                  <strong className="text-[#004856] font-black">{request.currentCondition.reportedBy}</strong>
                  <span className="text-slate-500">({request.currentCondition.reportedRole})</span>
                </div>
              </div>
            ) : (
              <div className="p-5 rounded-2xl bg-[#F4FAFD] border border-[#D8EBF2] text-sm text-slate-700 flex items-center justify-between gap-4">
                <span>
                  No acute condition reported yet for this case. Click <strong>&ldquo;Report Current Condition&rdquo;</strong> to record the patient&apos;s condition.
                </span>
                <button
                  type="button"
                  onClick={() => setIsConditionModalOpen(true)}
                  className="px-4 py-2 rounded-full text-xs font-black bg-white border-2 border-[#C2E5F0] text-[#004856] hover:bg-[#E5F5FA] shrink-0"
                >
                  Log Observation
                </button>
              </div>
            )}
          </div>
        )}

        {/* Section: Clinical & Operational Instructions For Doctor, Nurse, & Reception */}
        {isAccepted && request.instructions && request.instructions.length > 0 && (
          <div className="p-7 rounded-3xl bg-white border-2 border-[#D8EBF2] shadow-sm space-y-6">
            <div className="flex flex-wrap items-center justify-between border-b-2 border-[#D8EBF2] pb-4 gap-2">
              <div className="flex items-center gap-2.5">
                <ClipboardCheck className="w-6 h-6 text-[#004856]" />
                <h2 className="text-xl sm:text-2xl font-black text-[#003846]">
                  Clinical &amp; Operational Instructions: What To Do Next
                </h2>
              </div>
              <span className="text-xs sm:text-sm font-black text-[#004856] bg-[#E5F5FA] px-3.5 py-1 rounded-full border border-[#C2E5F0] shadow-xs">
                T-Minus Pre-Arrival Readiness Active
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {request.instructions.map((item) => (
                <div
                  key={item.role}
                  className="p-6 rounded-3xl border-2 border-[#D8EBF2] bg-[#F4FAFD] hover:bg-white hover:border-[#004856]/40 transition-all space-y-4 shadow-xs"
                >
                  <div className="flex items-center justify-between gap-2 border-b border-[#D8EBF2] pb-3">
                    <span className="font-black text-[#003846] text-base flex items-center gap-2">
                      {getRoleIcon(item.role)}
                      <span>{item.role}</span>
                    </span>
                    <span className="text-xs font-black text-[#004856] bg-white px-3 py-1 rounded-full border border-[#C2E5F0] shadow-xs">
                      {item.appointedPersonnel}
                    </span>
                  </div>

                  <div className="p-4 rounded-2xl bg-white border border-[#D8EBF2] text-sm">
                    <strong className="text-[#004856] uppercase font-black text-xs block mb-1 tracking-wider">
                      Immediate Priority Action:
                    </strong>
                    <p className="text-slate-950 font-bold leading-relaxed text-sm sm:text-base">
                      {item.immediateAction}
                    </p>
                  </div>

                  <div className="space-y-2 text-sm text-slate-800">
                    <strong className="text-slate-700 uppercase text-xs font-black block tracking-wider">
                      Step-by-Step Clinical Protocol:
                    </strong>
                    {item.stepByStepProtocol.map((step, idx) => (
                      <p key={idx} className="font-medium pl-1 leading-relaxed text-sm sm:text-base">
                        {step}
                      </p>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Allotted Doctor, Nurse, Reception Details & Tasks (Shown when accepted) */}
        {isAccepted ? (
          <div className="space-y-6">
            {/* Allotted Staff Roster (3 Pre-Arrival Roles) */}
            <div className="p-7 rounded-3xl bg-white border-2 border-[#D8EBF2] shadow-sm space-y-5">
              <div className="flex flex-wrap items-center justify-between border-b-2 border-[#D8EBF2] pb-4 gap-2">
                <div className="flex items-center gap-2.5">
                  <Stethoscope className="w-6 h-6 text-[#004856]" />
                  <h2 className="text-xl sm:text-2xl font-black text-[#003846]">
                    Allotted Medical Staff &amp; Task Claim Status
                  </h2>
                </div>
                <span className="text-xs sm:text-sm text-[#004856] font-black bg-[#E5F5FA] px-3.5 py-1 rounded-full border border-[#C2E5F0]">
                  ✓ Bed {request.allottedBed?.split("(")[0]} Pre-Assigned
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-base">
                {request.tasks.map((task) => {
                  const claimed = task.status === "CLAIMED" || task.status === "COMPLETED";
                  return (
                    <div
                      key={task.id}
                      className={`p-5 rounded-2xl border-2 ${
                        claimed
                          ? "bg-[#E5F5FA] border-[#C2E5F0] text-[#004856] shadow-xs"
                          : "bg-[#F4FAFD] border-[#D8EBF2]"
                      }`}
                    >
                      <span className="text-xs font-black text-slate-700 uppercase tracking-wider block">
                        {task.assignedRole}
                      </span>
                      {claimed ? (
                        <div className="mt-2 space-y-1">
                          <strong className="text-slate-950 text-base font-black block">
                            ✓ {task.claimedBy}
                          </strong>
                          <span className="text-xs text-[#004856] font-black block">
                            {task.status === "COMPLETED" ? "Ready & Verified" : "Duty Claimed"}
                          </span>
                        </div>
                      ) : (
                        <div className="mt-2 space-y-1">
                          <span className="text-sm text-rose-900 font-black block">
                            • Duty Unclaimed
                          </span>
                          <span className="text-xs text-slate-600 font-semibold block">
                            Awaiting staff check-in
                          </span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Acting Staff Persona Switcher with DISTINCT names (3 Roles) */}
            <div className="flex flex-wrap items-center justify-between gap-3 p-6 rounded-3xl bg-white border-2 border-[#D8EBF2] shadow-sm">
              <div className="flex items-center gap-2">
                <Shield className="w-5 h-5 text-[#004856]" />
                <span className="text-sm font-black text-[#003846]">
                  Switch Active Persona:
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                {[
                  { role: "Emergency Doctor" as const, name: request.appointedDoctor || "Dr. Arvind Rao" },
                  { role: "Nursing Staff" as const, name: "Nurse Priya Sharma" },
                  { role: "Reception Coordinator" as const, name: "Coordinator Amit Deshmukh" },
                ].map((p) => (
                  <button
                    key={p.role}
                    onClick={() => {
                      setCurrentUserRole(p.role);
                      setCurrentUserName(p.name);
                    }}
                    className={`px-4 py-2 rounded-full text-xs sm:text-sm font-black transition-all ${
                      currentUserRole === p.role
                        ? "bg-[#004856] text-white shadow-sm"
                        : "bg-[#E5F5FA] text-[#004856] hover:bg-[#D8EEF8] border border-[#C2E5F0]"
                    }`}
                  >
                    {p.role} ({p.name})
                  </button>
                ))}
              </div>
            </div>

            {/* 3 Preparation Tasks to be Done */}
            <section className="space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="text-2xl font-black text-[#003846]">
                    Tasks To Be Done Before Patient Arrival
                  </h2>
                  <p className="text-sm text-slate-700 font-medium mt-0.5">
                    Individual duty claiming for Emergency Doctor, Nursing Staff, and Reception Coordinator.
                  </p>
                </div>
                <div className="w-full sm:w-96">
                  <TaskProgress tasks={request.tasks} />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4">
                {request.tasks.map((task) => (
                  <PreparationTask
                    key={task.id}
                    task={task}
                    onClaim={handleClaim}
                    onComplete={handleComplete}
                    appointedDoctor={request.appointedDoctor}
                  />
                ))}
              </div>
            </section>
          </div>
        ) : (
          <div className="p-8 rounded-3xl bg-amber-50 border-2 border-amber-200 text-center space-y-3">
            <AlertOctagon className="w-10 h-10 text-amber-600 mx-auto" />
            <h3 className="text-lg font-bold text-amber-950">
              Emergency Case Not Yet Accepted
            </h3>
            <p className="text-sm text-amber-800 max-w-md mx-auto">
              Click &ldquo;Accept Emergency Case&rdquo; to automatically allot an emergency bed, appoint the attending emergency doctor, and unlock instructions.
            </p>
            <button
              type="button"
              onClick={handleAcceptCase}
              className="mt-3 px-6 py-3 rounded-full text-sm font-black bg-[#F7A81B] hover:bg-[#E59508] text-[#002B36] transition-all inline-flex items-center gap-2 shadow-sm"
            >
              <CheckCircle2 className="w-5 h-5 text-[#002B36]" />
              Accept Emergency Case (Auto-Allots Bed &amp; Doctor)
            </button>
          </div>
        )}

        {/* Arrival & Closure Action Controls */}
        <div className="p-6 rounded-3xl bg-white border-2 border-[#D8EBF2] shadow-sm flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            {isAccepted && request.status !== "ARRIVED" ? (
              <button
                type="button"
                onClick={handleMarkArrived}
                className="px-6 py-3 rounded-full text-sm font-black bg-[#F7A81B] hover:bg-[#E59508] text-[#002B36] transition-all flex items-center gap-2 shadow-sm"
              >
                <UserCheck className="w-5 h-5 text-[#002B36]" />
                Mark Patient Arrived at Bay
              </button>
            ) : request.status === "ARRIVED" ? (
              <div className="flex items-center gap-2 text-[#004856] font-extrabold text-sm px-4 py-2 rounded-full bg-[#E5F5FA] border border-[#C2E5F0]">
                <CheckCircle2 className="w-5 h-5 text-[#004856]" />
                <span>Patient Arrived at {request.allottedBed || "Resuscitation Bay"}</span>
              </div>
            ) : null}

            {isAccepted && (
              <button
                type="button"
                onClick={() => setIsCloseModalOpen(true)}
                className="px-6 py-3 rounded-full text-sm font-black bg-[#004856] hover:bg-[#003846] text-white transition-all flex items-center gap-2 shadow-sm"
              >
                <FileCheck className="w-5 h-5" />
                Close Emergency Record
              </button>
            )}
          </div>

          {!isAccepted && (
            <button
              type="button"
              onClick={() => setIsRejectModalOpen(true)}
              className="px-5 py-2.5 rounded-full text-sm font-black bg-rose-50 hover:bg-rose-100 text-rose-950 border-2 border-rose-200 transition-all flex items-center gap-2 shadow-xs"
            >
              <XCircle className="w-4 h-4 text-rose-700 stroke-[2.5]" />
              Reject Request
            </button>
          )}
        </div>

        {/* Audit Log */}
        <section className="space-y-3 pt-4">
          <div className="flex items-center gap-2">
            <History className="w-4 h-4 text-[#004856]" />
            <h3 className="text-sm font-bold text-slate-700 uppercase tracking-wider">
              Emergency Request Audit Trail
            </h3>
          </div>

          <div className="rounded-3xl border-2 border-[#D8EBF2] bg-white shadow-sm divide-y divide-[#D8EBF2]">
            {auditLogs.length === 0 ? (
              <div className="p-4 text-xs text-slate-500">
                Audit record created at {formatDateTime(request.createdAt)}
              </div>
            ) : (
              auditLogs.map((log) => (
                <div
                  key={log.id}
                  className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                >
                  <div className="flex items-center gap-2.5">
                    <span className="font-mono font-bold px-2.5 py-1 rounded-full bg-[#E5F5FA] text-[#004856] border border-[#C2E5F0]">
                      {log.action}
                    </span>
                    <span className="font-bold text-slate-900">
                      {log.actor} ({log.role})
                    </span>
                    {log.details && (
                      <span className="text-slate-600">&bull; {log.details}</span>
                    )}
                  </div>
                  <div className="text-slate-400 font-mono">
                    {formatTimestamp(log.timestamp)}
                  </div>
                </div>
              ))
            )}
          </div>
        </section>
      </main>

      {/* Case Closure Modal */}
      <Modal
        isOpen={isCloseModalOpen}
        onClose={() => setIsCloseModalOpen(false)}
        title={`Close Emergency Record #${request.requestId}`}
        description="Mark this emergency case as resolved. Transition patient to admitted specialty care."
      >
        <div className="space-y-4">
          <div>
            <label className="text-xs font-bold text-slate-800 uppercase block mb-1.5">
              Intake &amp; Clinical Handover Notes:
            </label>
            <textarea
              rows={3}
              value={closeNotes}
              onChange={(e) => setCloseNotes(e.target.value)}
              placeholder="e.g. Patient received in Bay 1. Transferred to ICU under Dr. Arvind Rao."
              className="w-full p-3 text-sm rounded-2xl border-2 border-[#D8EBF2] bg-white text-slate-900 focus:border-[#004856] focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#D8EBF2]">
            <button
              type="button"
              onClick={() => setIsCloseModalOpen(false)}
              className="px-5 py-2.5 rounded-full text-sm font-bold border-2 border-[#C2E5F0] bg-white text-slate-800 hover:bg-[#E5F5FA]"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleConfirmClose}
              className="px-6 py-2.5 rounded-full text-sm font-black bg-[#004856] hover:bg-[#003846] text-white shadow-sm"
            >
              Confirm Closure &amp; Archive
            </button>
          </div>
        </div>
      </Modal>

      {/* Rejection Modal */}
      <Modal
        isOpen={isRejectModalOpen}
        onClose={() => setIsRejectModalOpen(false)}
        title={`Reject Emergency Request #${request.requestId}`}
        description="Provide a verified operational reason for redirecting this patient to an alternate facility."
      >
        <div className="space-y-4 font-sans text-slate-900">
          <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-xs text-rose-950 flex items-start gap-2.5 font-bold">
            <AlertOctagon className="w-5 h-5 shrink-0 text-rose-700 mt-0.5" />
            <span>
              Note: Once accepted, a case cannot be rejected. You are rejecting this incoming case before formal acceptance.
            </span>
          </div>

          <div className="space-y-2.5">
            <label className="text-xs font-black uppercase text-slate-800 tracking-wide block">
              Select or Enter Reason for Rejection:
            </label>
            <div className="grid grid-cols-1 gap-2.5">
              {[
                "ED Capacity Exhausted (No Resuscitation Bays Available)",
                "Cath Lab / Interventional Cardiac Team Offline",
                "CT / MRI Diagnostic Scanner Under Maintenance",
                "Mass Casualty Diversion in Effect",
              ].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setRejectReason(preset)}
                  className={`text-left p-3.5 rounded-2xl border-2 transition-all flex items-center justify-between gap-3 ${
                    rejectReason === preset
                      ? "border-rose-400 bg-rose-50 text-rose-950 font-black shadow-xs"
                      : "border-slate-300 bg-white hover:bg-slate-50 text-slate-950 font-bold"
                  }`}
                >
                  <span className="text-xs sm:text-sm">{preset}</span>
                  <span
                    className={`w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 ${
                      rejectReason === preset
                        ? "border-rose-600 bg-rose-600"
                        : "border-slate-400 bg-white"
                    }`}
                  >
                    {rejectReason === preset && (
                      <span className="w-1.5 h-1.5 rounded-full bg-white" />
                    )}
                  </span>
                </button>
              ))}
            </div>

            <textarea
              rows={3}
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="Or enter custom operational reason..."
              className="w-full mt-2 p-3 text-sm rounded-2xl border-2 border-slate-300 bg-white text-slate-950 focus:border-[#004856] focus:outline-none font-medium"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#D8EBF2]">
            <button
              type="button"
              onClick={() => setIsRejectModalOpen(false)}
              className="px-5 py-2.5 rounded-full font-bold border-2 border-[#C2E5F0] text-slate-800 hover:bg-[#E5F5FA]"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleConfirmReject}
              disabled={!rejectReason.trim()}
              className="px-6 py-2.5 rounded-full font-black text-sm bg-rose-100 hover:bg-rose-200 text-rose-950 border-2 border-rose-300 transition-all shadow-sm disabled:opacity-40 disabled:cursor-not-allowed"
            >
              Confirm Rejection
            </button>
          </div>
        </div>
      </Modal>

      {/* Report / Update Patient Condition Modal */}
      <Modal
        isOpen={isConditionModalOpen}
        onClose={() => setIsConditionModalOpen(false)}
        title={`Report Patient Condition: ${request.patient.name}`}
        description={`Record triage status and acute clinical observations as ${currentUserName} (${currentUserRole}).`}
      >
        <div className="space-y-4 font-sans text-slate-900">
          <div>
            <label className="text-xs font-black uppercase text-slate-800 block mb-2 tracking-wide">
              Select Current Condition Status:
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {(
                [
                  "Critical",
                  "Guarded / Serious",
                  "Stable",
                  "Deteriorating",
                  "Under Resuscitation",
                ] as PatientConditionStatus[]
              ).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setConditionStatus(st)}
                  className={`p-2.5 rounded-full border-2 text-xs font-black transition-all text-center ${
                    conditionStatus === st
                      ? "bg-[#004856] text-white border-[#004856] shadow-sm"
                      : "bg-[#E5F5FA] text-[#004856] border-[#C2E5F0] hover:bg-[#D8EEF8]"
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="text-xs font-black uppercase text-slate-800 block mb-1.5 tracking-wide">
              Clinical Observations / Vital Notes:
            </label>
            <textarea
              rows={3}
              value={conditionNotes}
              onChange={(e) => setConditionNotes(e.target.value)}
              placeholder="e.g. SpO2 93% on 4L O2, patient diaphoretic, chest discomfort localized retrosternally. ECG queued."
              className="w-full p-3 text-sm rounded-2xl border-2 border-slate-300 bg-white text-slate-950 focus:border-[#004856] focus:outline-none font-medium"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#D8EBF2]">
            <button
              type="button"
              onClick={() => setIsConditionModalOpen(false)}
              className="px-5 py-2.5 rounded-full font-bold border-2 border-[#C2E5F0] text-slate-800 hover:bg-[#E5F5FA]"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleReportCondition}
              className="px-6 py-2.5 rounded-full text-sm font-black bg-[#F7A81B] hover:bg-[#E59508] text-[#002B36] shadow-sm"
            >
              Submit Condition Report
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
