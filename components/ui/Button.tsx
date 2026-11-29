import React from "react";
import { clsx } from "clsx";

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "coral" | "amber" | "deepBlue" | "success" | "danger" | "outline" | "ghost" | "dark";
  size?: "sm" | "md" | "lg" | "xl";
  loading?: boolean;
  icon?: React.ReactNode;
}

export const Button: React.FC<ButtonProps> = ({
  children,
  variant = "primary",
  size = "md",
  loading = false,
  icon,
  className,
  disabled,
  ...props
}) => {
  const baseClasses =
    "inline-flex items-center justify-center font-black rounded-full transition-all duration-150 focus:outline-none focus:ring-2 focus:ring-offset-2 disabled:opacity-40 disabled:cursor-not-allowed select-none active:scale-[0.98]";

  const variantClasses = {
    primary:
      "bg-[#004856] text-white hover:bg-[#003846] focus:ring-[#004856] shadow-sm",
    amber:
      "bg-[#F7A81B] text-[#002B36] hover:bg-[#E59508] focus:ring-[#F7A81B] shadow-sm font-black",
    deepBlue:
      "bg-[#003846] text-white hover:bg-[#002B36] focus:ring-[#003846] shadow-sm font-black",
    coral:
      "bg-[#F7A81B] text-[#002B36] hover:bg-[#E59508] focus:ring-[#F7A81B] shadow-sm font-black",
    success:
      "bg-emerald-600 text-white hover:bg-emerald-700 focus:ring-emerald-500 shadow-sm",
    danger:
      "bg-rose-100 text-rose-950 hover:bg-rose-200 border-2 border-rose-300 focus:ring-rose-400 shadow-sm font-black",
    outline:
      "border-2 border-[#C2E5F0] bg-white text-[#004856] hover:bg-[#E5F5FA] hover:border-[#004856] focus:ring-[#C2E5F0]",
    ghost:
      "bg-transparent hover:bg-slate-100 text-slate-700",
    dark:
      "bg-[#002B36] text-white hover:bg-[#001D24]",
  };

  const sizeClasses = {
    sm: "px-3 py-1.5 text-xs gap-1.5",
    md: "px-4 py-2 text-sm gap-2",
    lg: "px-5 py-2.5 text-base gap-2.5",
    xl: "px-6 py-3.5 text-lg gap-3",
  };

  return (
    <button
      className={clsx(
        baseClasses,
        variantClasses[variant],
        sizeClasses[size],
        className
      )}
      disabled={disabled || loading}
      {...props}
    >
      {loading ? (
        <svg
          className="animate-spin -ml-1 mr-2 h-4 w-4 text-current"
          fill="none"
          viewBox="0 0 24 24"
        >
          <circle
            className="opacity-25"
            cx="12"
            cy="12"
            r="10"
            stroke="currentColor"
            strokeWidth="4"
          />
          <path
            className="opacity-75"
            fill="currentColor"
            d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
          />
        </svg>
      ) : (
        icon && <span className="inline-flex shrink-0">{icon}</span>
      )}
      {children}
    </button>
  );
};
