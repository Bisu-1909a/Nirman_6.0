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
        return <Stethoscope className="w-5 h-5 text-deepBlue" />;
      case "Nursing Staff":
        return <HeartPulse className="w-5 h-5 text-coral" />;
      case "Reception Coordinator":
        return <Building2 className="w-5 h-5 text-emerald-700" />;
    }
  };

  return (
    <div
      className={`rounded-2xl border-2 transition-all duration-200 ${
        isCompleted
          ? "bg-dawnGreen/25 border-dawnGreen-border shadow-sm"
          : isClaimed
          ? "bg-skyBlue-light border-skyBlue-border shadow-sm"
          : "bg-white border-slate-300 hover:border-skyBlue shadow-sm"
      } p-6 sm:p-7`}
    >
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="space-y-3 flex-1">
          {/* Role badge & task status - Larger & High Contrast */}
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="p-2 rounded-lg bg-slate-100 border border-slate-300">
              {getRoleIcon(task.assignedRole)}
            </span>
            <span className="text-xs sm:text-sm font-black px-3 py-1 rounded-md bg-[#01224F] text-white shadow-xs">
              {task.assignedRole}
            </span>

            {isCompleted && (
              <span className="text-xs sm:text-sm font-black px-3 py-1 rounded-md bg-dawnGreen text-dawnGreen-dark border border-dawnGreen-border flex items-center gap-1.5 shadow-xs">
                <Check className="w-4 h-4 text-dawnGreen-dark stroke-[3]" />
                Ready &amp; Verified Complete
              </span>
            )}
            {isClaimed && (
              <span className="text-xs sm:text-sm font-black px-3 py-1 rounded-md bg-skyBlue-light text-[#01224F] border border-skyBlue-border">
                ✓ Claimed by {task.claimedBy}
              </span>
            )}
            {isPending && (
              <span className="text-xs sm:text-sm text-red-900 font-black flex items-center gap-1.5 px-3 py-1 rounded-md bg-red-100 border border-red-300">
                <ShieldAlert className="w-4 h-4 text-red-600" />
                Unclaimed &bull; Designated to: {defaultStaff.name}
              </span>
            )}
          </div>

          {/* Title - Larger, ultra-crisp solid black/navy text */}
          <h4
            className={`font-black text-slate-950 tracking-tight leading-snug ${
              largeDisplay ? "text-2xl" : "text-lg sm:text-xl"
            }`}
          >
            {task.title}
          </h4>

          {/* Description - Larger, highly readable well-spaced text */}
          <p
            className={`text-slate-800 font-medium leading-relaxed ${
              largeDisplay ? "text-lg" : "text-base"
            }`}
          >
            {task.description}
          </p>

          {/* Claimed Staff info with prominent name & role */}
          {isClaimed && task.claimedBy && (
            <div className="flex items-center gap-2.5 text-sm text-slate-900 pt-1.5 font-bold bg-white p-3 rounded-xl border border-skyBlue-border w-fit shadow-xs">
              <UserCheck className="w-4 h-4 text-emerald-600 shrink-0 stroke-[2.5]" />
              <span>
                Task Claimed by: <strong className="text-[#01224F] font-black">{task.claimedBy}</strong> ({task.claimedRole || task.assignedRole})
                {task.claimedAt && (
                  <span className="text-slate-600 font-medium"> at {formatTimestamp(task.claimedAt)}</span>
                )}
              </span>
            </div>
          )}

          {isCompleted && task.completedAt && (
            <div className="flex items-center gap-2.5 text-sm text-emerald-950 pt-1.5 font-black bg-dawnGreen/30 px-3.5 py-2 rounded-xl border border-dawnGreen-border w-fit">
              <Check className="w-4 h-4 text-emerald-800 stroke-[3]" />
              <span>
                Clinical action verified complete by <strong className="text-slate-950">{task.claimedBy || defaultStaff.name}</strong> at {formatTimestamp(task.completedAt)}
              </span>
            </div>
          )}
        </div>

        {/* Claim / Complete Action Buttons - Generous sizing */}
        <div className="shrink-0 flex items-center gap-3">
          {isPending && (
            <Button
              variant="coral"
              size={largeDisplay ? "xl" : "lg"}
              onClick={() => onClaim(task.id, defaultStaff.name, task.assignedRole)}
              className="w-full sm:w-auto shadow-sm font-black text-white text-sm sm:text-base px-5 py-3"
            >
              Claim Duty as {defaultStaff.name}
            </Button>
          )}

          {isClaimed && onComplete && (
            <Button
              variant="success"
              size={largeDisplay ? "lg" : "md"}
              onClick={() => onComplete(task.id)}
              icon={<Check className="w-4 h-4 stroke-[3]" />}
              className="font-black text-sm sm:text-base px-5 py-2.5"
            >
              Mark Done
            </Button>
          )}
        </div>
      </div>
    </div>
  );
};
