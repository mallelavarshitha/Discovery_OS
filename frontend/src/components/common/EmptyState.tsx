'use client';

import React from 'react';
import { LucideIcon, FolderSearch, PlusCircle } from 'lucide-react';
import Link from 'next/link';

interface EmptyStateProps {
  icon?: LucideIcon;
  title: string;
  description: string;
  actionText?: string;
  actionHref?: string;
  onActionClick?: () => void;
  onAction?: () => void;
  className?: string;
}

export function EmptyState({
  icon: Icon = FolderSearch,
  title,
  description,
  actionText,
  actionHref,
  onActionClick,
  onAction,
  className = '',
}: EmptyStateProps) {
  const handleAction = onActionClick || onAction;
  return (
    <div
      className={`flex flex-col items-center justify-center p-12 text-center rounded-2xl border border-dashed border-[#E5DDD0] bg-[#F0EAE0]/70 backdrop-blur-sm ${className}`}
    >
      <div className="flex items-center justify-center w-16 h-16 rounded-2xl bg-[#FAF7F2] border border-[#E5DDD0] text-[#7C3F00] mb-4 shadow-sm">
        <Icon className="w-8 h-8 animate-pulse" />
      </div>

      <h3 className="text-lg font-bold text-[#3E2C1C] tracking-tight mb-2">
        {title}
      </h3>

      <p className="text-sm text-[#705742] max-w-md mb-6 leading-relaxed">
        {description}
      </p>

      {actionText && (
        <>
          {actionHref ? (
            <Link
              href={actionHref}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#7C3F00] hover:bg-[#633200] text-[#FAF7F2] font-semibold text-sm shadow-sm transition-all duration-200 cursor-pointer"
            >
              <PlusCircle className="w-4 h-4" />
              {actionText}
            </Link>
          ) : (
            <button
              onClick={handleAction}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#7C3F00] hover:bg-[#633200] text-[#FAF7F2] font-semibold text-sm shadow-sm transition-all duration-200 cursor-pointer"
            >
              <PlusCircle className="w-4 h-4" />
              {actionText}
            </button>
          )}
        </>
      )}
    </div>
  );
}
