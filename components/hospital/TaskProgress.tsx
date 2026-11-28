import React from "react";
import { PreparationTaskItem } from "@/lib/engine/types";
import { CheckCircle2, CircleDashed } from "lucide-react";

interface TaskProgressProps {
  tasks: PreparationTaskItem[];
  showText?: boolean;
}

export const TaskProgress: React.FC<TaskProgressProps> = ({
  tasks,
  showText = true,
}) => {
  const total = tasks.length || 3;
  const claimedCount = tasks.filter(
    (t) => t.status === "CLAIMED" || t.status === "COMPLETED"
  ).length;
  const progressPercent = Math.round((claimedCount / total) * 100);
  const isAllClaimed = claimedCount === total;

  return (
    <div className="w-full space-y-2">
      <div className="flex items-center justify-between text-xs font-sans">
        <span className="font-bold text-slate-800 flex items-center gap-1.5">
          {isAllClaimed ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-700" />
          ) : (
            <CircleDashed className="w-4 h-4 text-skyBlue-deep" />
          )}
          {isAllClaimed ? (
            <span className="text-emerald-900 font-black tracking-wide">
              Team Ready ({claimedCount}/{total} Duties Claimed)
            </span>
          ) : (
            <span>
              Preparedness: <strong className="text-slate-950 font-black">{claimedCount} of {total}</strong> duties claimed
            </span>
          )}
        </span>
        {showText && (
          <span className="font-mono text-xs text-navy-950 font-black px-2.5 py-0.5 rounded-full bg-dawnGreen border border-dawnGreen-border">
            {progressPercent}%
          </span>
        )}
      </div>

      {/* Dynamic segments representing the 3 pre-arrival preparation duties */}
      <div
        className="grid gap-2 h-3"
        style={{ gridTemplateColumns: `repeat(${total}, minmax(0, 1fr))` }}
      >
        {tasks.map((task, idx) => {
          let bg = "bg-slate-200 border border-slate-300";
          if (task.status === "COMPLETED") {
            bg = "bg-dawnGreen border-2 border-dawnGreen-border";
          } else if (task.status === "CLAIMED") {
            bg = "bg-skyBlue border-2 border-skyBlue-border";
          }
          return (
            <div
              key={task.id || idx}
              className={`rounded-full transition-all duration-300 ${bg}`}
              title={`${task.assignedRole}: ${task.title} (${task.status})`}
            />
          );
        })}
      </div>
    </div>
  );
};
