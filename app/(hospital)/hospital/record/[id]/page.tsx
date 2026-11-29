"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { emergencyManager } from "@/lib/engine/emergency-store";
import { EmergencyRequest, EmergencyStats } from "@/lib/engine/types";
import { HospitalHeader } from "@/components/hospital/HospitalHeader";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { formatDateTime, formatTimestamp, formatElapsedTime } from "@/lib/utils/format-time";
import {
  ArrowLeft,
  CheckCircle2,
  XCircle,
  ShieldCheck,
  History,
  User,
  Phone,
  FileText,
  Activity,
  AlertTriangle,
} from "lucide-react";

export default function HospitalCaseRecordPage() {
  const params = useParams();
  const id = params?.id as string;

  const [request, setRequest] = useState<EmergencyRequest | undefined>(() =>
    id ? emergencyManager.getById(id) : undefined
  );
  const [stats, setStats] = useState<EmergencyStats>(() => emergencyManager.getStats());

  useEffect(() => {
    const sync = () => {
      if (id) {
        setRequest(emergencyManager.getById(id));
      }
      setStats(emergencyManager.getStats());
    };
    sync();
    const unsub = emergencyManager.subscribe(sync);
    return () => unsub();
  }, [id]);

  if (!request) {
    return (
      <div className="min-h-screen flex flex-col bg-slate-50 font-sans text-slate-900">
        <HospitalHeader stats={stats} />
        <div className="flex-1 max-w-xl mx-auto px-4 py-16 text-center space-y-4">
          <h2 className="text-2xl font-black text-slate-900">
            Case Record Not Found
          </h2>
          <p className="text-sm text-slate-600">
            No permanent case record found for ID #{id}.
          </p>
          <Link href="/hospital/inbox">
            <Button variant="primary">Return to Hospital Queue</Button>
          </Link>
        </div>
      </div>
    );
  }

  const isRejected = request.status === "REJECTED";
  const auditLogs = emergencyManager.getAuditLog(request.requestId);

  return (
    <div className="min-h-screen flex flex-col bg-[#F4FAFD] text-slate-900 font-sans">
      <HospitalHeader stats={stats} />

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        <div className="flex items-center justify-between">
          <Link href="/hospital/inbox">
            <Button
              variant="outline"
              size="sm"
              icon={<ArrowLeft className="w-4 h-4" />}
              className="bg-white border-2 border-[#C2E5F0] font-bold text-[#004856] hover:bg-[#E5F5FA] rounded-full px-4"
            >
              Back to Live Queue
            </Button>
          </Link>

          <span className="text-xs text-[#004856] font-mono font-bold bg-[#E5F5FA] px-3.5 py-1.5 rounded-full border border-[#C2E5F0]">
            Archived Case Record #{request.requestId}
          </span>
        </div>

        {/* Case Header Card */}
        <div className="p-8 rounded-3xl bg-white border-2 border-[#D8EBF2] shadow-sm space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div
                className={`p-4 rounded-2xl ${
                  isRejected
                    ? "bg-rose-50 text-rose-800 border-2 border-rose-200"
                    : "bg-[#E5F5FA] text-[#004856] border-2 border-[#C2E5F0]"
                }`}
              >
                {isRejected ? (
                  <XCircle className="w-7 h-7 stroke-[2.5]" />
                ) : (
                  <CheckCircle2 className="w-7 h-7 stroke-[2.5]" />
                )}
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-sm font-black text-[#004856] bg-[#E5F5FA] px-3 py-0.5 rounded-full border border-[#C2E5F0]">
                    #{request.requestId}
                  </span>
                  {isRejected ? (
                    <span className="text-xs font-black px-3 py-0.5 rounded-full bg-rose-50 text-rose-950 border border-rose-200">
                      CASE REJECTED
                    </span>
                  ) : (
                    <span className="text-xs font-black px-3 py-0.5 rounded-full bg-[#E5F5FA] text-[#004856] border border-[#C2E5F0]">
                      {request.status}
                    </span>
                  )}
                </div>
                <h1 className="text-2xl sm:text-3xl font-black text-[#003846] mt-1.5 flex items-center gap-2">
                  <User className="w-6 h-6 text-[#004856]" />
                  <span>{request.patient.name}</span>
                  <span className="text-base text-slate-600 font-bold">
                    ({request.patient.age} Yrs &bull; {request.category})
                  </span>
                </h1>
              </div>
            </div>

            <div className="text-right">
              <span className="text-xs text-slate-500 uppercase font-bold block">
                Total Incident Duration
              </span>
              <span className="font-mono text-3xl font-black text-[#002B36]">
                {formatElapsedTime(request.elapsedSeconds)}
              </span>
            </div>
          </div>

          {/* Details Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 pt-6 border-t border-[#D8EBF2] text-sm">
            <div className="p-4 rounded-2xl bg-[#F4FAFD] border border-[#D8EBF2]">
              <span className="text-[11px] text-slate-600 block font-black uppercase">
                Request Received
              </span>
              <span className="font-black text-slate-900">{formatDateTime(request.createdAt)}</span>
            </div>
            <div className="p-4 rounded-2xl bg-[#F4FAFD] border border-[#D8EBF2]">
              <span className="text-[11px] text-slate-600 block font-black uppercase">
                Patient Arrived
              </span>
              <span className="font-black text-slate-900">
                {request.arrivedAt ? formatDateTime(request.arrivedAt) : "N/A"}
              </span>
            </div>
            <div className="p-4 rounded-2xl bg-[#F4FAFD] border border-[#D8EBF2]">
              <span className="text-[11px] text-slate-600 block font-black uppercase">
                Case Closed / Finalized
              </span>
              <span className="font-black text-slate-900">
                {request.closedAt
                  ? formatDateTime(request.closedAt)
                  : request.rejectedAt
                  ? formatDateTime(request.rejectedAt)
                  : "N/A"}
              </span>
            </div>
          </div>

          {/* Pre-arrival Chief Complaint */}
          <div className="p-4 rounded-2xl bg-[#F4FAFD] border border-[#D8EBF2] text-sm">
            <span className="text-xs font-black uppercase text-[#004856] block mb-1 flex items-center gap-1.5">
              <FileText className="w-4 h-4 text-[#004856]" />
              Pre-Arrival Reported Emergency:
            </span>
            <p className="text-slate-900 font-bold">
              &ldquo;{request.patient.chiefComplaint}&rdquo;
            </p>
          </div>

          {/* Patient Condition Log */}
          {request.currentCondition && (
            <div className="p-4 rounded-2xl bg-[#F4FAFD] border border-[#D8EBF2] text-sm space-y-1">
              <span className="text-xs font-black uppercase text-[#004856] block mb-1 flex items-center gap-1.5">
                <Activity className="w-4 h-4 text-[#004856]" />
                Final Clinical Condition Recorded:
              </span>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-black px-3 py-0.5 rounded-full bg-[#004856] text-white">
                  {request.currentCondition.status}
                </span>
                <span className="text-xs text-slate-600 font-bold">
                  Reported by {request.currentCondition.reportedBy} ({request.currentCondition.reportedRole}) at {formatTimestamp(request.currentCondition.reportedAt)}
                </span>
              </div>
              <p className="text-slate-900 font-bold pt-1">
                &ldquo;{request.currentCondition.notes}&rdquo;
              </p>
            </div>
          )}

          {/* Case Rejection Official Record (Light-toned & Reason clearly listed) */}
          {isRejected && (
            <div className="p-6 rounded-3xl bg-rose-50 border-2 border-rose-200 space-y-3">
              <div className="flex items-center gap-2.5">
                <AlertTriangle className="w-5 h-5 text-rose-700 stroke-[2.5]" />
                <h3 className="text-base sm:text-lg font-black text-rose-950 uppercase tracking-wide">
                  Official Hospital Rejection &amp; Diversion Record
                </h3>
              </div>
              <div className="p-4 rounded-2xl bg-white border border-rose-200">
                <span className="text-xs font-black uppercase text-rose-900 block mb-1 tracking-wider">
                  Documented Reason for Rejection:
                </span>
                <p className="text-base sm:text-lg font-black text-rose-950 leading-relaxed">
                  {request.rejectReason || request.notes || "ED Capacity Diversion"}
                </p>
              </div>
              <div className="text-xs font-bold text-slate-700 flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-rose-200/70">
                <span>Action: Patient safely redirected to alternative trauma center</span>
                <span>Logged at: {request.rejectedAt ? formatDateTime(request.rejectedAt) : "N/A"}</span>
              </div>
            </div>
          )}

          {/* Intake / Handover Notes for admitted cases */}
          {!isRejected && request.notes && (
            <div className="p-4 rounded-2xl bg-[#F4FAFD] border border-[#D8EBF2] text-sm">
              <span className="text-xs font-black uppercase text-slate-700 block mb-1">
                Intake &amp; Clinical Handover Notes
              </span>
              <p className="text-slate-900 font-semibold">{request.notes}</p>
            </div>
          )}
        </div>

        {/* Pre-Arrival Preparation Checklist Audit with DISTINCT Staff Names */}
        <div className="p-7 rounded-3xl bg-white border-2 border-[#D8EBF2] shadow-sm space-y-5">
          <div className="flex items-center gap-3">
            <ShieldCheck className="w-6 h-6 text-[#004856]" />
            <h2 className="text-xl sm:text-2xl font-black text-[#003846]">
              Emergency Preparation Checklist Audit
            </h2>
          </div>

          <div className="space-y-4">
            {request.tasks.map((task) => (
              <div
                key={task.id}
                className="p-5 rounded-2xl border-2 border-[#D8EBF2] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-base hover:bg-[#F4FAFD]"
              >
                <div>
                  <span className="text-xs font-black text-[#004856] block uppercase tracking-wider">
                    {task.assignedRole}
                  </span>
                  <span className="font-black text-slate-950 text-base sm:text-lg">
                    {task.title}
                  </span>
                  <p className="text-sm text-slate-700 font-medium mt-1">{task.description}</p>
                </div>
                <div className="text-left sm:text-right text-xs sm:text-sm space-y-1 shrink-0">
                  <span className="inline-block px-3.5 py-1 rounded-full font-black text-xs bg-[#E5F5FA] text-[#004856] border border-[#C2E5F0]">
                    ✓ COMPLETED
                  </span>
                  {task.claimedBy && (
                    <span className="block text-slate-950 font-black text-sm">
                      Duty Handled by: <span className="text-[#004856] underline">{task.claimedBy}</span>
                    </span>
                  )}
                  {task.claimedRole && (
                    <span className="block text-slate-600 text-xs font-bold">
                      Designation: {task.claimedRole}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Audit Trail */}
        <div className="p-7 rounded-3xl bg-white border-2 border-[#D8EBF2] shadow-sm space-y-4">
          <div className="flex items-center gap-2.5">
            <History className="w-5 h-5 text-[#004856]" />
            <h2 className="text-lg font-black text-[#003846]">
              Immutable System Audit Log
            </h2>
          </div>

          <div className="divide-y divide-[#D8EBF2] text-xs">
            {auditLogs.map((log) => (
              <div key={log.id} className="py-3 flex items-center justify-between">
                <div>
                  <span className="font-mono font-bold text-[#004856] bg-[#E5F5FA] px-2 py-0.5 rounded-full border border-[#C2E5F0] mr-2.5">
                    {log.action}
                  </span>
                  <span className="text-slate-700">
                    by {log.actor} ({log.role}) {log.details && `&bull; ${log.details}`}
                  </span>
                </div>
                <span className="font-mono text-slate-400">
                  {formatTimestamp(log.timestamp)}
                </span>
              </div>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}
