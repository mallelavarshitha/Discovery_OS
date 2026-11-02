"use client";

import React from "react";
import { Loader2 } from "lucide-react";
import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";

function cn(...inputs: (string | undefined | null | false)[]) {
  return twMerge(clsx(inputs));
}

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "outline" | "ghost" | "danger" | "glow" | "destructive";
  size?: "sm" | "md" | "lg" | "icon";
  isLoading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant = "primary",
      size = "md",
      isLoading = false,
      leftIcon,
      rightIcon,
      children,
      disabled,
      ...props
    },
    ref
  ) => {
    const baseStyles =
      "inline-flex items-center justify-center font-semibold rounded-lg transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-[#4C1D95]/40 disabled:opacity-50 disabled:cursor-not-allowed select-none cursor-pointer";

    const variantStyles = {
      primary:
        "bg-[#4C1D95] hover:bg-[#3B0764] text-white shadow-xs active:bg-[#2E1065]",
      glow:
        "bg-gradient-to-r from-[#4C1D95] to-[#3B0764] hover:from-[#3B0764] hover:to-[#2E1065] text-white shadow-xs active:opacity-95 font-bold",
      secondary:
        "bg-[#F1F5F9] hover:bg-[#E2E8F0] text-[#1E1B4B] border border-[#CBD5E1] active:bg-[#CBD5E1]",
      outline:
        "bg-transparent border border-[#4C1D95] text-[#4C1D95] hover:bg-[#F5F3FF] active:bg-[#EDE9FE]",
      ghost:
        "bg-transparent hover:bg-[#F1F5F9] text-[#334155] hover:text-[#0F172A] active:bg-[#E2E8F0]",
      danger:
        "bg-rose-600 hover:bg-rose-700 text-white shadow-xs active:bg-rose-800",
      destructive:
        "bg-rose-600 hover:bg-rose-700 text-white shadow-xs active:bg-rose-800",
    };

    const sizeStyles = {
      sm: "text-xs px-3 py-1.5 gap-1.5",
      md: "text-sm px-4 py-2 gap-2",
      lg: "text-base px-6 py-2.5 gap-2.5",
      icon: "p-2 w-9 h-9",
    };

    return (
      <button
        ref={ref}
        disabled={disabled || isLoading}
        className={cn(baseStyles, variantStyles[variant], sizeStyles[size], className)}
        {...props}
      >
        {isLoading ? (
          <>
            <Loader2 className="w-4 h-4 mr-2 animate-spin text-current" />
            <span>Processing...</span>
          </>
        ) : (
          <>
            {leftIcon && <span className="flex-shrink-0">{leftIcon}</span>}
            {children}
            {rightIcon && <span className="flex-shrink-0">{rightIcon}</span>}
          </>
        )}
      </button>
    );
  }
);

Button.displayName = "Button";
