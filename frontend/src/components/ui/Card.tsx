"use client";

import React from "react";
import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";

function cn(...inputs: (string | undefined | null | false)[]) {
  return twMerge(clsx(inputs));
}

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  accentBorder?: boolean | "blue" | "glow" | "none" | "purple" | "emerald" | "amber" | "rose" | "walnut" | string;
  hoverEffect?: boolean;
}

export const Card = React.forwardRef<HTMLDivElement, CardProps>(
  (
    {
      className,
      accentBorder = false,
      hoverEffect = false,
      children,
      ...props
    },
    ref
  ) => {
    const accentClass =
      accentBorder === true || accentBorder === "purple" || accentBorder === "blue"
        ? "border-l-[3.5px] border-l-[#4C1D95]"
        : accentBorder === "glow"
        ? "border-l-[3.5px] border-l-[#4C1D95] shadow-glow-sm"
        : accentBorder === "emerald"
        ? "border-l-[3.5px] border-l-[#10B981]"
        : accentBorder === "amber"
        ? "border-l-[3.5px] border-l-[#F59E0B]"
        : accentBorder === "rose"
        ? "border-l-[3.5px] border-l-[#EF4444]"
        : accentBorder === "walnut"
        ? "border-l-[3.5px] border-l-[#92400E]"
        : typeof accentBorder === "string" && accentBorder !== "none"
        ? `border-l-[3.5px] border-l-${accentBorder}-500`
        : "";

    return (
      <div
        ref={ref}
        className={cn(
          "rounded-xl bg-[#FFFFFF] border border-[#EDE9FE] text-[#0F172A] shadow-xs transition-all duration-200",
          accentClass,
          hoverEffect
            ? "hover:border-[#DDD6FE] hover:shadow-sm hover:translate-y-[-1px]"
            : "",
          className
        )}
        {...props}
      >
        {children}
      </div>
    );
  }
);

Card.displayName = "Card";

export interface CardHeaderProps extends React.HTMLAttributes<HTMLDivElement> {
  title?: string;
  subtitle?: string;
}

export const CardHeader = React.forwardRef<
  HTMLDivElement,
  CardHeaderProps
>(({ className, title, subtitle, children, ...props }, ref) => (
  <div
    ref={ref}
    className={cn("flex flex-col space-y-1.5 p-6 pb-3", className)}
    {...props}
  >
    {title && <CardTitle>{title}</CardTitle>}
    {subtitle && <CardDescription>{subtitle}</CardDescription>}
    {children}
  </div>
));
CardHeader.displayName = "CardHeader";

export const CardTitle = React.forwardRef<
  HTMLParagraphElement,
  React.HTMLAttributes<HTMLHeadingElement>
>(({ className, ...props }, ref) => (
  <h3
    ref={ref}
    className={cn(
      "text-lg font-bold leading-none tracking-tight text-[#0F172A]",
      className
    )}
    {...props}
  />
));
CardTitle.displayName = "CardTitle";

export const CardDescription = React.forwardRef<
  HTMLParagraphElement,
  React.HTMLAttributes<HTMLParagraphElement>
>(({ className, ...props }, ref) => (
  <p
    ref={ref}
    className={cn("text-xs text-[#475569] leading-relaxed", className)}
    {...props}
  />
));
CardDescription.displayName = "CardDescription";

export const CardContent = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => (
  <div ref={ref} className={cn("p-6 pt-3 text-[#334155]", className)} {...props} />
));
CardContent.displayName = "CardContent";

export const CardFooter = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => (
  <div
    ref={ref}
    className={cn(
      "flex items-center p-6 pt-0 border-t border-[#EDE9FE] mt-4",
      className
    )}
    {...props}
  />
));
CardFooter.displayName = "CardFooter";
