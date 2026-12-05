import React from 'react';

export interface SurfaceCardProps {
  children: React.ReactNode;
  className?: string;
  padding?: 'none' | 'sm' | 'md' | 'lg';
  tone?: 'default' | 'subtle' | 'accent';
}

const PADDING_MAP: Record<NonNullable<SurfaceCardProps['padding']>, string> = {
  none: '',
  sm: 'p-4',
  md: 'p-5 sm:p-6',
  lg: 'p-6 sm:p-7',
};

const TONE_MAP: Record<NonNullable<SurfaceCardProps['tone']>, string> = {
  default:
    'bg-white dark:bg-[#131924] border border-slate-200/90 dark:border-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.03)]',
  subtle:
    'bg-slate-50/90 dark:bg-[#0f1520] border border-slate-200/80 dark:border-slate-800/80',
  accent:
    'bg-blue-50/50 dark:bg-blue-950/20 border border-blue-200/90 dark:border-blue-900/60',
};

export const SurfaceCard: React.FC<SurfaceCardProps> = ({
  children,
  className = '',
  padding = 'md',
  tone = 'default',
}) => (
  <section className={`rounded-2xl ${TONE_MAP[tone]} ${PADDING_MAP[padding]} ${className}`}>
    {children}
  </section>
);

export interface SectionHeaderProps {
  eyebrow?: string;
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}

export const SectionHeader: React.FC<SectionHeaderProps> = ({
  eyebrow,
  title,
  description,
  action,
  className = '',
}) => (
  <div className={`flex flex-wrap items-start justify-between gap-3 ${className}`}>
    <div className="min-w-0">
      {eyebrow && (
        <p className="text-[11px] font-bold uppercase tracking-wider text-blue-700 dark:text-blue-400">
          {eyebrow}
        </p>
      )}
      <h2 className="mt-0.5 font-display text-lg font-bold tracking-tight text-slate-900 dark:text-white">
        {title}
      </h2>
      {description && (
        <p className="mt-1 text-xs sm:text-sm text-slate-600 dark:text-slate-400 max-w-2xl">
          {description}
        </p>
      )}
    </div>
    {action && <div className="shrink-0">{action}</div>}
  </div>
);

export interface MetricTileProps {
  label: string;
  value: string | number;
  sublabel?: string;
  tone?: 'neutral' | 'blue' | 'emerald' | 'amber' | 'rose';
}

const METRIC_TONE: Record<NonNullable<MetricTileProps['tone']>, string> = {
  neutral: 'text-slate-900 dark:text-white',
  blue: 'text-blue-700 dark:text-blue-400',
  emerald: 'text-emerald-700 dark:text-emerald-400',
  amber: 'text-amber-700 dark:text-amber-400',
  rose: 'text-rose-700 dark:text-rose-400',
};

export const MetricTile: React.FC<MetricTileProps> = ({
  label,
  value,
  sublabel,
  tone = 'neutral',
}) => (
  <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0f1520] px-4 py-3">
    <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
      {label}
    </p>
    <p className={`mt-1 font-display text-xl sm:text-2xl font-bold tabular-nums ${METRIC_TONE[tone]}`}>
      {value}
    </p>
    {sublabel && (
      <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400 truncate">
        {sublabel}
      </p>
    )}
  </div>
);

export interface StatusBadgeProps {
  label: string;
  variant?: 'neutral' | 'info' | 'success' | 'warning' | 'danger';
}

const BADGE_MAP: Record<NonNullable<StatusBadgeProps['variant']>, string> = {
  neutral: 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:border-slate-700',
  info: 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/50 dark:text-blue-300 dark:border-blue-800/70',
  success: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800/70',
  warning: 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800/70',
  danger: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800/70',
};

export const StatusBadge: React.FC<StatusBadgeProps> = ({ label, variant = 'neutral' }) => (
  <span
    className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap ${BADGE_MAP[variant]}`}
  >
    {label}
  </span>
);

export interface EmptyStateProps {
  title: string;
  description: string;
  action?: React.ReactNode;
}

export const EmptyState: React.FC<EmptyStateProps> = ({ title, description, action }) => (
  <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50/60 dark:bg-[#0f1520]/70 px-6 py-10 text-center">
    <p className="font-display text-sm font-bold text-slate-900 dark:text-white">{title}</p>
    <p className="mx-auto mt-1 max-w-md text-xs text-slate-600 dark:text-slate-400">{description}</p>
    {action && <div className="mt-4 flex justify-center">{action}</div>}
  </div>
);
