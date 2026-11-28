import React from "react";
import { clsx } from "clsx";
import { Clock, AlertTriangle, AlertOctagon } from "lucide-react";
import { EscalationLevel } from "@/lib/engine/types";
import { formatElapsedTime } from "@/lib/utils/format-time";

interface EscalationTimerProps {
  elapsedSeconds: number;
  level: EscalationLevel;
  size?: "sm" | "md" | "lg";
}

export const EscalationTimer: React.FC<EscalationTimerProps> = ({
  elapsedSeconds,
  level,
  size = "md",
}) => {
  const isUrgent = level === "red";
  const isAmber = level === "amber";

  const sizeStyles = {
    sm: "text-xs px-2.5 py-1 gap-1",
    md: "text-sm px-3.5 py-1.5 gap-1.5",
    lg: "text-base px-4 py-2 gap-2 font-mono font-black",
  };

  const colorStyles = {
    normal: "bg-deep-blue text-white border-deep-blue-700 shadow-sm",
    reminder: "bg-amber-100 text-amber-950 border-amber-400 font-bold",
    amber: "bg-amber-100 text-amber-950 border-2 border-amber-400 font-black",
    red: "bg-rose-100 text-rose-950 border-2 border-rose-400 shadow-sm font-black tracking-wide",
  };

  return (
    <div
      className={clsx(
        "inline-flex items-center rounded-full border font-mono font-bold tracking-tight select-none",
        sizeStyles[size],
        colorStyles[level]
      )}
      title={`Received ${formatElapsedTime(elapsedSeconds)} ago`}
    >
      {isUrgent ? (
        <AlertOctagon className="w-4 h-4 shrink-0 animate-bounce" />
      ) : isAmber ? (
        <AlertTriangle className="w-4 h-4 shrink-0" />
      ) : (
        <Clock className="w-4 h-4 shrink-0 text-dawn-green" />
      )}
      <span>{formatElapsedTime(elapsedSeconds)}</span>
    </div>
  );
};
