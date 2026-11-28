import React from "react";
import { clsx } from "clsx";

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  urgent?: boolean;
  amber?: boolean;
  elevation?: "sm" | "md" | "lg" | "none";
}

export const Card: React.FC<CardProps> = ({
  children,
  className,
  urgent = false,
  amber = false,
  elevation = "md",
  ...props
}) => {
  const elevationClasses = {
    none: "border border-slate-200",
    sm: "border border-slate-200 shadow-sm",
    md: "border border-slate-200 shadow-sm hover:shadow-md transition-shadow duration-200",
    lg: "border border-slate-200 shadow-lg",
  };

  return (
    <div
      className={clsx(
        "rounded-xl bg-white text-slate-900",
        elevationClasses[elevation],
        urgent && "ring-2 ring-red-500 border-red-500 bg-red-50/20",
        amber && "ring-2 ring-amber-500 border-amber-500 bg-amber-50/20",
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
};
