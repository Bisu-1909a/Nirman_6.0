import React from "react";
import { clsx } from "clsx";

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?:
    | "default"
    | "navy"
    | "deepBlue"
    | "dawnGreen"
    | "coral"
    | "green"
    | "red"
    | "amber"
    | "blue"
    | "outline";
  size?: "sm" | "md" | "lg";
}

export const Badge: React.FC<BadgeProps> = ({
  children,
  variant = "default",
  size = "md",
  className,
  ...props
}) => {
  const variantClasses = {
    default: "bg-slate-100 text-slate-800 border border-slate-300 font-semibold",
    navy: "bg-navy-700 text-white font-bold",
    deepBlue: "bg-deepBlue text-white font-black shadow-xs",
    dawnGreen: "bg-dawnGreen text-dawnGreen-dark font-black border border-dawnGreen-border shadow-xs",
    coral: "bg-coral-light text-coral font-extrabold border border-coral/30",
    green: "bg-emerald-50 text-emerald-800 border border-emerald-300 font-bold",
    red: "bg-rose-100 text-rose-950 border border-rose-300 font-black shadow-xs",
    amber: "bg-amber-50 text-amber-900 border border-amber-300 font-bold",
    blue: "bg-blue-50 text-blue-800 border border-blue-300 font-bold",
    outline: "border-2 border-slate-400 text-slate-800 bg-white font-semibold",
  };

  const sizeClasses = {
    sm: "px-2.5 py-0.5 text-xs rounded-md",
    md: "px-3 py-1 text-xs rounded-md uppercase tracking-wider",
    lg: "px-3.5 py-1.5 text-sm rounded-lg uppercase tracking-wide",
  };

  return (
    <span
      className={clsx(
        "inline-flex items-center select-none font-sans",
        variantClasses[variant],
        sizeClasses[size],
        className
      )}
      {...props}
    >
      {children}
    </span>
  );
};
