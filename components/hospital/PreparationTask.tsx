import React from "react";
import { PreparationTaskItem, StaffRole } from "@/lib/engine/types";
import { getDefaultStaffForRole } from "@/lib/engine/emergency-store";
import { Button } from "@/components/ui/Button";
import { formatTimestamp } from "@/lib/utils/format-time";
import {
  Check,
  UserCheck,
  ShieldAlert,
  Stethoscope,
  HeartPulse,
  Building2,
} from "lucide-react";

interface PreparationTaskProps {
  task: PreparationTaskItem;
  onClaim: (taskId: string, staffName: string, role: StaffRole) => void;
  onComplete?: (taskId: string) => void;
  appointedDoctor?: string;
  largeDisplay?: boolean;
}

export const PreparationTask: React.FC<PreparationTaskProps> = ({
  task,
  onClaim,
  onComplete,
  appointedDoctor,
  largeDisplay = false,
}) => {
  const isClaimed = task.status === "CLAIMED";
  const isCompleted = task.status === "COMPLETED";
  const isPending = task.status === "PENDING";

  // Dedicated staff designated for this specific role
  const defaultStaff = getDefaultStaffForRole(task.assignedRole, appointedDoctor);

  const getRoleIcon = (role: StaffRole) => {
    switch (role) {
      case "Emergency Doctor":
        return <Stethoscope className="w-5 h-5 text-[#004856]" />;
      case "Nursing Staff":
        return <HeartPulse className="w-5 h-5 text-[#F7A81B]" />;
      case "Reception Coordinator":
        return <Building2 className="w-5 h-5 text-emerald-700" />;
    }
  };

  return (
    <div
      className={`rounded-3xl border-2 transition-all duration-200 ${
        isCompleted
          ? "bg-emerald-50/60 border-emerald-300 shadow-sm"
          : isClaimed
          ? "bg-[#E5F5FA] border-[#C2E5F0] shadow-sm"
          : "bg-white border-[#D8EBF2] hover:border-[#004856]/40 shadow-sm"
      } p-6 sm:p-7`}
    >
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="space-y-3 flex-1">
          {/* Role badge & task status - Larger & High Contrast */}
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="p-2 rounded-xl bg-white border border-[#D8EBF2] shadow-xs">
              {getRoleIcon(task.assignedRole)}
            </span>
            <span className="text-xs sm:text-sm font-black px-3.5 py-1 rounded-full bg-[#004856] text-white shadow-xs">
              {task.assignedRole}
            </span>

            {isCompleted && (
              <span className="text-xs sm:text-sm font-black px-3.5 py-1 rounded-full bg-emerald-100 text-emerald-950 border border-emerald-300 flex items-center gap-1.5 shadow-xs">
                <Check className="w-4 h-4 text-emerald-800 stroke-[3]" />
                Ready &amp; Verified Complete
              </span>
            )}
            {isClaimed && (
              <span className="text-xs sm:text-sm font-black px-3.5 py-1 rounded-full bg-[#E5F5FA] text-[#004856] border border-[#C2E5F0]">
                ✓ Claimed by {task.claimedBy}
              </span>
            )}
            {isPending && (
              <span className="text-xs sm:text-sm text-amber-950 font-black flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-[#FFF6E5] border border-[#FCD88A]">
                <ShieldAlert className="w-4 h-4 text-[#F7A81B]" />
                Unclaimed &bull; Designated to: {defaultStaff.name}
              </span>
            )}
          </div>

          {/* Title - Larger, ultra-crisp solid dark teal text */}
          <h4
            className={`font-black text-[#003846] tracking-tight leading-snug ${
              largeDisplay ? "text-2xl" : "text-lg sm:text-xl"
            }`}
          >
            {task.title}
          </h4>

          {/* Description - Larger, highly readable well-spaced text */}
          <p
            className={`text-slate-700 font-medium leading-relaxed ${
              largeDisplay ? "text-lg" : "text-base"
            }`}
          >
            {task.description}
          </p>

          {/* Claimed Staff info with prominent name & role */}
          {isClaimed && task.claimedBy && (
            <div className="flex items-center gap-2.5 text-sm text-slate-900 pt-1.5 font-bold bg-white p-3 rounded-2xl border border-[#C2E5F0] w-fit shadow-xs">
              <UserCheck className="w-4 h-4 text-emerald-700 shrink-0 stroke-[2.5]" />
              <span>
                Task Claimed by: <strong className="text-[#004856] font-black">{task.claimedBy}</strong> ({task.claimedRole || task.assignedRole})
                {task.claimedAt && (
                  <span className="text-slate-600 font-medium"> at {formatTimestamp(task.claimedAt)}</span>
                )}
              </span>
            </div>
          )}

          {isCompleted && task.completedAt && (
            <div className="flex items-center gap-2.5 text-sm text-emerald-950 pt-1.5 font-black bg-emerald-50 px-3.5 py-2 rounded-2xl border border-emerald-300 w-fit">
              <Check className="w-4 h-4 text-emerald-800 stroke-[3]" />
              <span>
                Clinical action verified complete by <strong className="text-slate-950">{task.claimedBy || defaultStaff.name}</strong> at {formatTimestamp(task.completedAt)}
              </span>
            </div>
          )}
        </div>

        {/* Claim / Complete Action Buttons - Pill Shaped */}
        <div className="shrink-0 flex items-center gap-3">
          {isPending && (
            <button
              type="button"
              onClick={() => onClaim(task.id, defaultStaff.name, task.assignedRole)}
              className="w-full sm:w-auto shadow-sm font-black text-[#002B36] text-sm sm:text-base px-6 py-3 rounded-full bg-[#F7A81B] hover:bg-[#E59508] transition-all active:scale-95"
            >
              Claim Duty as {defaultStaff.name}
            </button>
          )}

          {isClaimed && onComplete && (
            <button
              type="button"
              onClick={() => onComplete(task.id)}
              className="font-black text-sm sm:text-base px-6 py-2.5 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white transition-all flex items-center gap-2 shadow-xs active:scale-95"
            >
              <Check className="w-4 h-4 stroke-[3]" />
              <span>Mark Done</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
