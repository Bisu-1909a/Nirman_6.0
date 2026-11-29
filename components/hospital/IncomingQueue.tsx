import React, { useState } from "react";
import Link from "next/link";
import { EmergencyRequest } from "@/lib/engine/types";
import { EmergencyCard } from "./EmergencyCard";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { emergencyManager } from "@/lib/engine/emergency-store";
import {
  BellRing,
  AlertTriangle,
  Radio,
  PlusCircle,
  CheckCircle2,
  XCircle,
  ArrowRight,
} from "lucide-react";

interface IncomingQueueProps {
  emergencies: EmergencyRequest[];
  onMarkArrived: (id: string) => void;
  onAcceptCase: (id: string) => void;
  largeDisplay?: boolean;
}

export const IncomingQueue: React.FC<IncomingQueueProps> = ({
  emergencies,
  onMarkArrived,
  onAcceptCase,
  largeDisplay = false,
}) => {
  const [rejectingRequest, setRejectingRequest] = useState<EmergencyRequest | null>(null);
  const [rejectReason, setRejectReason] = useState<string>("");
  const [recentlyRejected, setRecentlyRejected] = useState<{ id: string; reason: string } | null>(null);

  const handleConfirmReject = () => {
    if (!rejectingRequest || !rejectReason.trim()) return;
    const ok = emergencyManager.rejectCase(
      rejectingRequest.id,
      rejectReason.trim(),
      "ED Triage Lead"
    );
    if (ok) {
      setRecentlyRejected({
        id: rejectingRequest.requestId,
        reason: rejectReason.trim(),
      });
      setRejectingRequest(null);
      setRejectReason("");
    }
  };

  return (
    <div className="space-y-8">
      {/* Banner shown after rejection so the result is immediately visible and listed */}
      {recentlyRejected && (
        <div className="p-5 rounded-2xl bg-rose-50 border-2 border-rose-300 text-rose-950 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm animate-in fade-in">
          <div className="flex items-center gap-3.5">
            <div className="p-2.5 rounded-xl bg-white text-rose-700 border border-rose-300 shrink-0">
              <XCircle className="w-6 h-6 stroke-[2.5]" />
            </div>
            <div>
              <span className="text-xs font-black uppercase tracking-wider block text-rose-900">
                ✓ Emergency Case Rejected &bull; #{recentlyRejected.id}
              </span>
              <p className="text-base font-black text-rose-950 mt-0.5">
                Rejection Reason Listed: &ldquo;{recentlyRejected.reason}&rdquo;
              </p>
              <span className="text-xs font-semibold text-slate-700">
                Case has been redirected and archived to the permanent audit log below.
              </span>
            </div>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <Link href={`/hospital/record/${recentlyRejected.id}`}>
              <button className="text-xs font-black text-rose-950 bg-white hover:bg-rose-100 border-2 border-rose-300 px-4 py-2 rounded-xl transition-colors shadow-xs">
                View Archived Record &rarr;
              </button>
            </Link>
            <button
              onClick={() => setRecentlyRejected(null)}
              className="text-sm font-bold text-slate-500 hover:text-slate-800 p-1"
            >
              ✕
            </button>
          </div>
        </div>
      )}

      {/* Editorial Header (Styled in signature GoldenHour Teal & Ice Blue theme) */}
      <div className="p-7 rounded-3xl bg-[#E5F5FA] border-2 border-[#C2E5F0] shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-5">
        <div>
          <span className="inline-block text-xs font-black uppercase tracking-wider text-[#004856] bg-white px-3.5 py-1 rounded-full border border-[#C2E5F0] mb-2 shadow-xs">
            ● Hospital Emergency Inflow Queue
          </span>
          <h2 className="text-2xl sm:text-3xl font-black text-[#003846] tracking-tight">
            Active Emergency Patient Requests ({emergencies.length})
          </h2>
          <p className="text-sm sm:text-base text-slate-700 font-semibold mt-1">
            Real-time advance notice for clinical readiness, bed reservation, and multi-disciplinary team dispatch.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <button
            onClick={() => emergencyManager.simulateIncomingEmergency()}
            className="flex items-center gap-2 px-6 py-3 rounded-full font-black text-sm text-[#002B36] bg-[#F7A81B] hover:bg-[#E59508] transition-all shadow-sm active:scale-95"
          >
            <PlusCircle className="w-5 h-5 stroke-[2.5]" />
            <span>Simulate Incoming Case</span>
          </button>
        </div>
      </div>

      {/* Cards List / Grid */}
      {emergencies.length === 0 ? (
        <div className="p-16 text-center rounded-3xl bg-white border-2 border-[#D8EBF2] shadow-sm space-y-4">
          <div className="w-16 h-16 mx-auto rounded-full bg-[#E5F5FA] flex items-center justify-center text-[#004856] border-2 border-[#C2E5F0]">
            <CheckCircle2 className="w-10 h-10" />
          </div>
          <h3 className="text-3xl font-black text-[#003846]">
            All Resuscitation Bays Clear
          </h3>
          <p className="text-base text-slate-700 max-w-lg mx-auto font-medium leading-relaxed">
            Emergency department readiness standby. Any incoming emergency request will trigger a real-time notification here.
          </p>
          <button
            onClick={() => emergencyManager.simulateIncomingEmergency()}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-full font-black text-sm text-[#002B36] bg-[#F7A81B] hover:bg-[#E59508] transition-all shadow-sm mt-2"
          >
            <BellRing className="w-5 h-5 stroke-[2.5]" />
            <span>Trigger Demo Emergency</span>
          </button>
        </div>
      ) : (
        <div
          className={`grid gap-7 ${
            largeDisplay
              ? "grid-cols-1"
              : "grid-cols-1 lg:grid-cols-2"
          }`}
        >
          {emergencies.map((req) => (
            <EmergencyCard
              key={req.id}
              request={req}
              onAcceptCase={onAcceptCase}
              onMarkArrived={onMarkArrived}
              onOpenRejectModal={(r) => setRejectingRequest(r)}
              largeDisplay={largeDisplay}
            />
          ))}
        </div>
      )}

      {/* Rejection Modal (Only accessible if NOT yet accepted) */}
      <Modal
        isOpen={!!rejectingRequest}
        onClose={() => setRejectingRequest(null)}
        title={`Reject Emergency Request #${rejectingRequest?.requestId}`}
        description="Requirement: Provide a verified operational reason for redirecting this patient to an alternate facility."
      >
        <div className="space-y-4 font-sans text-slate-900">
          <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-950 flex items-start gap-2.5 font-bold">
            <AlertTriangle className="w-5 h-5 shrink-0 text-rose-700 mt-0.5" />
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
                  className={`text-left p-3.5 rounded-xl border-2 transition-all flex items-center justify-between gap-3 ${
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
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="Or enter custom operational reason..."
              rows={3}
              className="w-full mt-2 p-3 text-sm rounded-xl border-2 border-slate-300 bg-white text-slate-950 focus:border-[#01224F] focus:outline-none font-medium"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-200">
            <Button
              variant="outline"
              size="md"
              onClick={() => setRejectingRequest(null)}
              className="font-bold border-2 border-slate-300 text-slate-800 hover:bg-slate-100"
            >
              Cancel
            </Button>
            <button
              type="button"
              onClick={handleConfirmReject}
              disabled={!rejectReason.trim()}
              className="px-5 py-2.5 rounded-xl font-black text-sm bg-rose-100 hover:bg-rose-200 text-rose-950 border-2 border-rose-300 transition-all shadow-sm disabled:opacity-40 disabled:cursor-not-allowed"
            >
              Confirm Rejection
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
