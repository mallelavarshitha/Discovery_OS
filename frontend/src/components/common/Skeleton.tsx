'use client';

import React from 'react';

interface SkeletonProps {
  className?: string;
}

export function Skeleton({ className = '' }: SkeletonProps) {
  return (
    <div
      className={`animate-pulse rounded-md bg-[#E5DDD0] border border-[#D5CABD] ${className}`}
    />
  );
}

export function SkeletonCard({ className = '' }: SkeletonProps) {
  return (
    <div
      className={`p-5 rounded-xl border border-[#E5DDD0] bg-[#F0EAE0] backdrop-blur-sm space-y-4 animate-pulse ${className}`}
    >
      <div className="flex items-center justify-between">
        <div className="h-5 w-1/3 bg-[#E5DDD0] rounded"></div>
        <div className="h-5 w-16 bg-[#E5DDD0] rounded-full"></div>
      </div>
      <div className="space-y-2">
        <div className="h-4 w-full bg-[#E5DDD0] rounded"></div>
        <div className="h-4 w-5/6 bg-[#E5DDD0] rounded"></div>
        <div className="h-4 w-4/6 bg-[#E5DDD0] rounded"></div>
      </div>
      <div className="flex items-center justify-between pt-2 border-t border-[#E5DDD0]">
        <div className="h-4 w-24 bg-[#E5DDD0] rounded"></div>
        <div className="h-8 w-24 bg-[#E5DDD0] rounded-lg"></div>
      </div>
    </div>
  );
}

export function SkeletonTable({ rows = 4 }: { rows?: number }) {
  return (
    <div className="w-full space-y-3 animate-pulse">
      <div className="h-10 w-full bg-[#E5DDD0] rounded-lg"></div>
      {Array.from({ length: rows }).map((_, i) => (
        <div
          key={i}
          className="h-14 w-full bg-[#F0EAE0] border border-[#E5DDD0] rounded-lg flex items-center px-4 space-x-4"
        >
          <div className="h-4 w-1/4 bg-[#E5DDD0] rounded"></div>
          <div className="h-4 w-1/3 bg-[#E5DDD0] rounded"></div>
          <div className="h-4 w-1/6 bg-[#E5DDD0] rounded"></div>
          <div className="h-6 w-16 bg-[#E5DDD0] rounded-full ml-auto"></div>
        </div>
      ))}
    </div>
  );
}

export function SkeletonStepper() {
  return (
    <div className="w-full p-4 rounded-xl bg-[#F0EAE0] border border-[#E5DDD0] animate-pulse">
      <div className="flex items-center justify-between">
        {Array.from({ length: 7 }).map((_, i) => (
          <React.Fragment key={i}>
            <div className="flex flex-col items-center space-y-2">
              <div className="w-8 h-8 rounded-full bg-[#E5DDD0] border border-[#D5CABD]"></div>
              <div className="w-14 h-3 bg-[#E5DDD0] rounded"></div>
            </div>
            {i < 6 && <div className="flex-1 h-0.5 mx-2 bg-[#E5DDD0]"></div>}
          </React.Fragment>
        ))}
      </div>
    </div>
  );
}
