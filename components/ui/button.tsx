"use client";

import type { ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "ghost";
};

export function Button({
  className,
  variant = "primary",
  ...props
}: ButtonProps) {
  return (
    <button
      className={cn(
        "inline-flex items-center justify-center rounded-full px-5 py-3 text-sm font-medium transition duration-200 disabled:cursor-not-allowed disabled:opacity-40",
        variant === "primary" &&
          "bg-[var(--accent)] text-[var(--ink-strong)] hover:-translate-y-0.5",
        variant === "secondary" &&
          "border border-[color:var(--border-strong)] bg-white/70 text-[var(--ink-strong)] hover:bg-white",
        variant === "ghost" &&
          "text-[var(--ink)] underline decoration-[color:var(--border-strong)] underline-offset-4 hover:text-[var(--ink-strong)]",
        className
      )}
      {...props}
    />
  );
}
