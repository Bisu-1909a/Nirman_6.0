import React from "react";
import { clsx } from "clsx";
import { EscalationLevel } from "@/lib/engine/types";

export interface StatusIndicatorProps {
  level: EscalationLevel;
  showText?: boolean;
  size?: "sm" | "md" | "lg";
}

export const StatusIndicator: React.FC<StatusIndicatorProps> = ({
  level,
  showText = true,
  size = "md",
}) => {
  // PRD 8.3 Visual Indicators: Both colour and text (never colour alone)
  // Palette: Deep Blue #3B62AB, Dawn Green #DAE9C6, Soft Dawn #FFF6F2
  const config = {
    normal: {
      color: "bg-deep-blue",
      ring: "ring-deep-blue-300",
      text: "Normal Readiness",
      textColor: "text-deep-blue-900 font-semibold",
      badgeBg: "bg-dawn-green/60 border-dawn-green-400",
      pulse: false,
    },
    reminder: {
      color: "bg-amber-500",
      ring: "ring-amber-300",
      text: "Attention (40s+ Unclaimed)",
      textColor: "text-amber-950 font-bold",
      badgeBg: "bg-amber-100 border-amber-300",
      pulse: true,
    },
    amber: {
      color: "bg-amber-600",
      ring: "ring-amber-400",
      text: "Duty Lead Escalated (90s+)",
      textColor: "text-amber-950 font-black",
      badgeBg: "bg-amber-200 border-amber-500",
      pulse: true,
    },
    red: {
      color: "bg-red-700",
      ring: "ring-red-400",
      text: "URGENT ATTENTION REQUIRED (180s+)",
      textColor: "text-red-950 font-black tracking-wide",
      badgeBg: "bg-red-100 border-red-500 animate-pulse",
      pulse: true,
    },
  }[level];

  const dotSizes = {
    sm: "w-2 h-2",
    md: "w-2.5 h-2.5",
    lg: "w-3.5 h-3.5",
  };

  return (
    <div
      className={clsx(
        "inline-flex items-center gap-2 px-3 py-1 rounded-full border text-xs shadow-sm",
        config.badgeBg
      )}
    >
      <span className="relative flex">
        {config.pulse && (
          <span
            className={clsx(
              "animate-ping absolute inline-flex h-full w-full rounded-full opacity-75",
              config.color
            )}
          />
        )}
        <span
          className={clsx(
            "relative inline-flex rounded-full ring-2",
            dotSizes[size],
            config.color,
            config.ring
          )}
        />
      </span>
      {showText && <span className={config.textColor}>{config.text}</span>}
    </div>
  );
};
