"use client";

import { cn } from "@/lib/utils";

interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: "default" | "outline";
}

export const Badge = ({ className, variant = "default", ...props }: BadgeProps) => {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold uppercase tracking-wide",
        variant === "outline"
          ? "border-slate-300 bg-white text-slate-700"
          : "border-transparent bg-slate-900 text-white",
        className
      )}
      {...props}
    />
  );
};
