import React, { useState } from "react";
import Link from "next/link";
import { EmergencyRequest, PatientConditionStatus } from "@/lib/engine/types";
import { getDefaultStaffForRole, emergencyManager } from "@/lib/engine/emergency-store";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { EscalationTimer } from "./EscalationTimer";
import { TaskProgress } from "./TaskProgress";
import { formatDistance, formatEta } from "@/lib/utils/format-distance";
import { formatTimestamp } from "@/lib/utils/format-time";
import {
  Navigation,
  ArrowRight,
  UserCheck,
  XCircle,
  User,
  CheckCircle,
  Phone,
  AlertCircle,
  Stethoscope,
  HeartPulse,
  Building2,
  FileText,
  Lock,
  BedDouble,
  ClipboardList,
  Activity,
} from "lucide-react";

interface EmergencyCardProps {
  request: EmergencyRequest;
  onAcceptCase: (requestId: string) => void;
  onMarkArrived: (requestId: string) => void;
  onOpenRejectModal: (request: EmergencyRequest) => void;
  largeDisplay?: boolean;
}

export const EmergencyCard: React.FC<EmergencyCardProps> = ({
  request,
  onAcceptCase,
  onMarkArrived,
  onOpenRejectModal,
  largeDisplay = false,
}) => {
  const isUrgent = request.escalationLevel === "red";
  const isAmber = request.escalationLevel === "amber";

  // Case is accepted ONLY if status is ACCEPTED or ARRIVED
  const isAccepted = request.status === "ACCEPTED" || request.status === "ARRIVED";

  // Condition reporting state
  const [isConditionModalOpen, setIsConditionModalOpen] = useState(false);
  const [conditionStatus, setConditionStatus] = useState<PatientConditionStatus>(
    request.currentCondition?.status || "Guarded / Serious"
  );
  const [conditionNotes, setConditionNotes] = useState(
    request.currentCondition?.notes || ""
  );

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

  const getRoleIcon = (role: string) => {
    switch (role) {
      case "Emergency Doctor":
        return <Stethoscope className="w-4 h-4 text-deepBlue" />;
      case "Nursing Staff":
        return <HeartPulse className="w-4 h-4 text-coral" />;
      default:
        return <Building2 className="w-4 h-4 text-emerald-700" />;
    }
  };

  return (
    <Card
      urgent={isUrgent}
      amber={isAmber}
      elevation="md"
      className="overflow-hidden border-2 border-slate-300 bg-white shadow-sm hover:shadow-md transition-all duration-200 rounded-2xl"
    >
      {/* Top Banner for Escalation - Softened Light-Toned Accents */}
      {isUrgent && (
        <div className="bg-rose-100 border-b border-rose-300 text-rose-950 text-xs sm:text-sm font-black uppercase px-5 py-2.5 flex items-center justify-between tracking-wide">
          <span>PRIORITY EMERGENCY NOTICE - 180s EXCEEDED</span>
          <span>DUTY LEAD NOTIFIED</span>
        </div>
      )}
      {isAmber && !isUrgent && (
        <div className="bg-amber-100 border-b border-amber-300 text-amber-950 text-xs sm:text-sm font-black uppercase px-5 py-2 flex items-center justify-between tracking-wide">
          <span>ATTENTION REQUIRED - 90s NOTICE</span>
          <span>STAGE ED TEAM</span>
        </div>
      )}

      <div className="p-6 sm:p-7 space-y-5 font-sans text-slate-900">
        {/* Header: Request ID, Category & Acceptance State */}
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="font-mono text-xs sm:text-sm font-black text-[#01224F] bg-skyBlue-light px-2.5 py-1 rounded-md border border-skyBlue-border">
                #{request.requestId}
              </span>
              <Badge variant="deepBlue" size="sm" className="px-3 py-1 text-xs">
                {request.category}
              </Badge>

              {/* Show Case Accepted ONLY after it is actually accepted */}
              {isAccepted ? (
                <span className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-black text-dawnGreen-dark bg-dawnGreen px-3 py-1 rounded-full border border-dawnGreen-border shadow-xs">
                  <CheckCircle className="w-4 h-4 text-dawnGreen-dark stroke-[2.5]" />
                  Case Accepted
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-black text-amber-900 bg-amber-100 px-3 py-1 rounded-full border border-amber-300">
                  <AlertCircle className="w-4 h-4 text-amber-700" />
                  Pending Acceptance
                </span>
              )}
            </div>

            {/* Patient Name & Details - Larger & Clear */}
            <h3 className="text-2xl sm:text-3xl font-black text-slate-950 mt-1 flex flex-wrap items-center gap-2.5">
              <User className="w-6 h-6 text-coral shrink-0" />
              <span>{request.patient.name}</span>
              <span className="text-base sm:text-lg font-bold text-slate-600">
                ({request.patient.age} Yrs &bull; {request.patient.gender} {request.patient.bloodGroup ? `&bull; Blood: ${request.patient.bloodGroup}` : ""})
              </span>
            </h3>

            {/* Emergency Attendant Contact */}
            <div className="flex items-center gap-2 text-sm text-slate-700 font-medium">
              <Phone className="w-4 h-4 text-slate-500" />
              <span>
                Attendant: <strong className="text-slate-950 font-bold">{request.patient.attendantName}</strong> &bull; {request.patient.contactPhone}
              </span>
            </div>
          </div>

          <div className="flex flex-col items-end gap-1.5">
            <EscalationTimer
              elapsedSeconds={request.elapsedSeconds}
              level={request.escalationLevel}
              size={largeDisplay ? "lg" : "md"}
            />
            <span className="text-xs text-slate-600 font-bold">
              Received: {formatTimestamp(request.createdAt)}
            </span>
          </div>
        </div>

        {/* Automatic Bed Allocation & Appointed Doctor Banner (Shown once accepted!) */}
        {isAccepted && request.allottedBed && (
          <div className="p-4 rounded-2xl bg-white border-2 border-dawnGreen-border shadow-xs space-y-3">
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="p-2.5 rounded-xl bg-dawnGreen text-dawnGreen-dark border border-dawnGreen-border shrink-0">
                <BedDouble className="w-6 h-6 stroke-[2.5]" />
              </div>
              <div className="min-w-0 flex-1">
                <span className="text-xs font-black uppercase tracking-wider text-dawnGreen-dark block">
                  Automatically Allotted Bed
                </span>
                <strong className="text-base font-black text-slate-950 block leading-snug break-words">
                  {request.allottedBed}
                </strong>
              </div>
            </div>

            <div className="pt-3 border-t-2 border-slate-100 flex items-center gap-3.5 min-w-0">
              <div className="p-2.5 rounded-xl bg-skyBlue text-[#01224F] shrink-0 border border-skyBlue-border">
                <Stethoscope className="w-6 h-6 stroke-[2.5]" />
              </div>
              <div className="min-w-0 flex-1">
                <span className="text-xs font-black uppercase tracking-wider text-[#01224F] block">
                  Appointed Emergency Doctor
                </span>
                <strong className="text-base font-black text-slate-950 block leading-snug">
                  {request.appointedDoctor || "Dr. Arvind Rao"}
                </strong>
              </div>
            </div>
          </div>
        )}

        {/* Location & ETA box (Known before arrival) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-xl bg-skyBlue-light/70 border border-skyBlue-border text-base">
          <div className="flex items-center gap-2.5 text-slate-900 min-w-0">
            <Navigation className="w-5 h-5 text-deepBlue shrink-0" />
            <div className="min-w-0 flex-1">
              <span className="text-xs uppercase font-black text-slate-600 block">
                Incoming From Transit Point
              </span>
              <span className="font-bold text-slate-950 text-sm sm:text-base block truncate">{request.userLocation.address}</span>
            </div>
          </div>

          <div className="flex items-center justify-between sm:justify-end gap-6 shrink-0">
            <div>
              <span className="text-xs uppercase font-black text-slate-600 block">
                Distance
              </span>
              <span className="font-black text-slate-950 text-base">
                {formatDistance(request.userLocation.distanceKm)}
              </span>
            </div>
            <div className="text-right">
              <span className="text-xs uppercase font-black text-slate-600 block">
                Estimated Arrival
              </span>
              <span className="font-black text-[#01224F] text-lg sm:text-xl">
                {formatEta(request.userLocation.etaMinutes)}
              </span>
            </div>
          </div>
        </div>

        {/* Reported Chief Complaint / Reason from patient/family (Known before arrival) */}
        <div className="p-4 rounded-xl bg-slate-50 border border-slate-300 text-sm">
          <span className="font-black uppercase text-slate-700 block mb-1 flex items-center gap-2 text-xs">
            <FileText className="w-4 h-4 text-deepBlue" />
            Reported Issue by Patient / Family (Pre-Arrival):
          </span>
          <p className="text-slate-950 font-semibold leading-relaxed text-base">
            &ldquo;{request.patient.chiefComplaint}&rdquo;
          </p>
        </div>

        {/* Patient Current Condition Section (Added as requested: Hospital Staff can report & track patient condition) */}
        {isAccepted && (
          <div className="p-4 rounded-xl bg-slate-50 border-2 border-slate-300 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-black uppercase text-slate-800 flex items-center gap-1.5 tracking-wider">
                <Activity className="w-4 h-4 text-coral" />
                Reported Patient Condition:
              </span>
              <div className="flex items-center gap-2">
                {request.currentCondition ? (
                  <span
                    className={`text-xs font-black px-3 py-1 rounded-full border shadow-xs ${getConditionColor(
                      request.currentCondition.status
                    )}`}
                  >
                    {request.currentCondition.status}
                  </span>
                ) : (
                  <span className="text-xs font-bold text-slate-600 bg-slate-200/80 px-2.5 py-1 rounded-full">
                    Awaiting Clinical Observation
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => setIsConditionModalOpen(true)}
                  className="text-xs font-black text-[#01224F] bg-white hover:bg-skyBlue-light border border-slate-300 px-3 py-1 rounded-lg transition-colors shadow-xs"
                >
                  {request.currentCondition ? "Update Condition" : "+ Report Condition"}
                </button>
              </div>
            </div>

            {request.currentCondition ? (
              <div className="text-sm space-y-1.5 pt-1 border-t border-slate-200">
                <p className="font-bold text-slate-950 text-sm leading-relaxed">
                  &ldquo;{request.currentCondition.notes}&rdquo;
                </p>
                <div className="text-[11px] text-slate-600 font-bold flex flex-wrap items-center justify-between gap-1 pt-1">
                  <span>
                    Reported by: <strong className="text-deepBlue">{request.currentCondition.reportedBy}</strong> ({request.currentCondition.reportedRole})
                  </span>
                  <span>{formatTimestamp(request.currentCondition.reportedAt)}</span>
                </div>
              </div>
            ) : (
              <p className="text-xs text-slate-600 font-medium italic">
                No acute condition update logged yet. Attending physician or nurse can report patient condition above.
              </p>
            )}
          </div>
        )}

        {/* Allotted Team & Duties Section (Equipment removed - 3 tasks: Doctor, Nurse, Reception) */}
        {isAccepted ? (
          <div className="p-5 rounded-xl bg-white border-2 border-slate-300 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm font-black text-[#01224F] uppercase tracking-wider flex items-center gap-2">
                <ClipboardList className="w-4 h-4 text-coral" />
                Allotted Team Roster &amp; Preparation Duties:
              </span>
              <span className="text-xs text-dawnGreen-dark font-black bg-dawnGreen px-2.5 py-1 rounded-full border border-dawnGreen-border">
                ✓ Team Pre-Activated
              </span>
            </div>

            {/* List of 3 Pre-Arrival Roles & Tasks (Spacious Stacked Rows - Zero Cramping) */}
            <div className="space-y-2.5">
              {request.tasks.map((task) => {
                const claimed = task.status === "CLAIMED" || task.status === "COMPLETED";
                const defaultStaff = getDefaultStaffForRole(task.assignedRole, request.appointedDoctor);
                return (
                  <div
                    key={task.id}
                    className={`p-3.5 rounded-xl border-2 ${
                      claimed
                        ? "bg-white border-dawnGreen-border shadow-xs"
                        : "bg-white border-slate-300"
                    } flex flex-col sm:flex-row sm:items-center justify-between gap-3`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-900 flex items-center gap-1.5 text-xs sm:text-sm">
                          {getRoleIcon(task.assignedRole)}
                          {task.assignedRole}
                        </span>
                        {claimed ? (
                          <span className="text-[11px] font-black text-dawnGreen-dark bg-dawnGreen px-2.5 py-0.5 rounded">
                            ✓ Ready
                          </span>
                        ) : (
                          <span className="text-[11px] font-black text-red-900 bg-red-100 px-2.5 py-0.5 rounded">
                            Pending Duty
                          </span>
                        )}
                      </div>

                      <p className="font-bold text-slate-950 mt-1 text-sm leading-snug">
                        {task.title}
                      </p>
                    </div>

                    <div className="shrink-0 text-left sm:text-right">
                      {claimed && task.claimedBy ? (
                        <span className="text-xs text-slate-950 font-bold inline-block bg-slate-50 px-2.5 py-1 rounded-lg border border-slate-200">
                          Staff: <strong className="text-deepBlue">{task.claimedBy}</strong>
                        </span>
                      ) : (
                        <span className="text-xs text-slate-700 font-bold inline-block bg-slate-50 px-2.5 py-1 rounded-lg border border-slate-200">
                          Designated: {defaultStaff.name}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            <TaskProgress tasks={request.tasks} />
          </div>
        ) : (
          <div className="p-4 rounded-xl bg-amber-50 border-2 border-amber-300 text-sm flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-amber-950">
            <span className="font-black flex items-center gap-2">
              <AlertCircle className="w-5 h-5 text-amber-700 shrink-0" />
              Awaiting Hospital Acceptance to Allot Bed &amp; Appoint Emergency Doctor
            </span>
            <span className="text-xs font-bold text-amber-800 bg-amber-100 px-3 py-1 rounded-md border border-amber-200 w-fit">
              Accept below to initialize team
            </span>
          </div>
        )}

        {/* Action Controls: Accept / Reject / Arrived / Details */}
        <div className="pt-4 flex flex-wrap items-center justify-between gap-4 border-t-2 border-slate-200">
          <div className="flex flex-wrap items-center gap-3">
            {!isAccepted ? (
              <>
                <Button
                  variant="success"
                  size="lg"
                  onClick={() => onAcceptCase(request.requestId)}
                  icon={<CheckCircle className="w-5 h-5" />}
                  className="font-black text-white text-sm sm:text-base px-5 py-2.5"
                >
                  Accept Emergency (Auto-Allots Bed &amp; Doctor)
                </Button>

                <button
                  type="button"
                  onClick={() => onOpenRejectModal(request)}
                  className="font-black text-sm sm:text-base px-5 py-2.5 rounded-xl bg-rose-100 hover:bg-rose-200 text-rose-950 border-2 border-rose-300 transition-all flex items-center gap-2 shadow-xs"
                >
                  <XCircle className="w-5 h-5 text-rose-700 stroke-[2.5]" />
                  Reject
                </button>
              </>
            ) : (
              <div className="flex flex-wrap items-center gap-3">
                <span className="text-xs sm:text-sm font-black text-slate-700 flex items-center gap-1.5 bg-slate-100 px-3 py-1.5 rounded-lg border border-slate-300">
                  <Lock className="w-4 h-4 text-slate-500" /> Accepted (Rejection locked out)
                </span>

                {request.status !== "ARRIVED" ? (
                  <Button
                    variant="outline"
                    size="md"
                    onClick={() => onMarkArrived(request.id)}
                    icon={<UserCheck className="w-4 h-4 text-slate-800 stroke-[2.5]" />}
                    className="font-black text-slate-900 border-2 border-slate-400 hover:bg-slate-50"
                  >
                    Mark Patient Arrived
                  </Button>
                ) : (
                  <Badge variant="green" size="lg" className="font-black text-sm">
                    Patient Arrived at Bay
                  </Badge>
                )}
              </div>
            )}
          </div>

          <Link href={`/hospital/alert/${request.requestId}`}>
            <Button
              variant="coral"
              size="lg"
              icon={<ArrowRight className="w-5 h-5" />}
              className="font-black text-white text-sm sm:text-base px-6 py-2.5 shadow-sm"
            >
              {isAccepted ? "View Next Steps & Instructions" : "View Emergency Details"}
            </Button>
          </Link>
        </div>
      </div>

      {/* Report / Update Patient Condition Modal */}
      <Modal
        isOpen={isConditionModalOpen}
        onClose={() => setIsConditionModalOpen(false)}
        title={`Report Patient Condition: ${request.patient.name}`}
        description="Update the patient's triage status and clinical observations for the ED medical team."
      >
        <div className="space-y-4 font-sans text-slate-900">
          <div>
            <label className="text-xs font-black uppercase text-slate-800 block mb-2 tracking-wide">
              Select Clinical Condition:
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
                  className={`p-2.5 rounded-xl border text-xs font-black transition-all text-center ${
                    conditionStatus === st
                      ? "bg-[#01224F] text-white border-[#01224F] shadow-sm"
                      : "bg-white text-slate-800 border-slate-300 hover:bg-slate-50"
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="text-xs font-black uppercase text-slate-800 block mb-1.5 tracking-wide">
              Clinical Observations / Vitals Report:
            </label>
            <textarea
              rows={3}
              value={conditionNotes}
              onChange={(e) => setConditionNotes(e.target.value)}
              placeholder="e.g. SpO2 91% on room air, responsive to verbal stimuli. Peripheral pulses present. No acute airway compromise."
              className="w-full p-3 text-sm rounded-xl border-2 border-slate-300 bg-white text-slate-950 focus:border-[#01224F] focus:outline-none font-medium"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-200">
            <Button
              variant="outline"
              size="md"
              onClick={() => setIsConditionModalOpen(false)}
            >
              Cancel
            </Button>
            <Button
              variant="success"
              size="md"
              onClick={() => {
                emergencyManager.reportCondition(
                  request.requestId,
                  conditionStatus,
                  conditionNotes.trim() || `Condition evaluated as ${conditionStatus}.`,
                  request.appointedDoctor || "Dr. Arvind Rao",
                  "Emergency Doctor"
                );
                setIsConditionModalOpen(false);
              }}
            >
              Save Condition Report
            </Button>
          </div>
        </div>
      </Modal>
    </Card>
  );
};
