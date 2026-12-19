import React from 'react';

interface SheetBannerProps {
  title: string;
  subtitle: string;
  meta?: string;
  actions?: React.ReactNode;
}

export function SheetBanner({ title, subtitle, meta, actions }: SheetBannerProps) {
  return (
    <div className="pb-5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
      <div className="space-y-1 min-w-0">
        {meta ? (
          <p className="text-xs font-medium text-slate-500">{meta}</p>
        ) : null}
        <h1
          className="font-display text-2xl sm:text-[28px] font-bold text-slate-900 leading-tight"
          style={{ textWrap: 'balance' }}
        >
          {title}
        </h1>
        <p className="text-sm text-slate-600 max-w-3xl leading-relaxed">
          {subtitle}
        </p>
      </div>
      {actions ? (
        <div className="flex flex-wrap items-center gap-2 shrink-0 no-print">
          {actions}
        </div>
      ) : null}
    </div>
  );
}
