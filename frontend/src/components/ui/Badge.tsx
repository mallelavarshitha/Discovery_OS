"use client";

import React from "react";
import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";

function cn(...inputs: (string | undefined | null | false)[]) {
  return twMerge(clsx(inputs));
}

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: "default" | "primary" | "success" | "warning" | "danger" | "outline" | "secondary";
  size?: "sm" | "md";
  dot?: boolean;
}

export function Badge({
  className,
  variant = "default",
  size = "md",
  dot = false,
  children,
  ...props
}: BadgeProps) {
  const variantStyles = {
    default: "bg-[#F1F5F9] text-[#334155] border-[#CBD5E1]",
    secondary: "bg-[#F1F5F9] text-[#475569] border-[#CBD5E1]",
    primary: "bg-[#F5F3FF] text-[#3B0764] border-[#DDD6FE] font-bold",
    success: "bg-[#ECFDF5] text-[#047857] border-[#A7F3D0] font-semibold",
    warning: "bg-[#FFFBEB] text-[#B45309] border-[#FDE68A] font-semibold",
    danger: "bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA] font-semibold",
    outline: "bg-transparent text-[#334155] border-[#CBD5E1]",
  };

  const dotStyles = {
    default: "bg-[#64748B]",
    secondary: "bg-[#64748B]",
    primary: "bg-[#4C1D95]",
    success: "bg-[#10B981]",
    warning: "bg-[#F59E0B]",
    danger: "bg-[#EF4444]",
    outline: "bg-[#64748B]",
  };

  const sizeStyles = {
    sm: "text-[10px] px-2 py-0.5 gap-1",
    md: "text-xs px-2.5 py-1 gap-1.5",
  };

  return (
    <span
      className={cn(
        "inline-flex items-center font-medium rounded-full border transition-colors",
        variantStyles[variant],
        sizeStyles[size],
        className
      )}
      {...props}
    >
      {dot && (
        <span
          className={cn("w-1.5 h-1.5 rounded-full", dotStyles[variant])}
        />
      )}
      {children}
    </span>
  );
}
