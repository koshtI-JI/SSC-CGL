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
    'studio-surface',
  subtle:
    'bg-slate-50/90 dark:bg-[#0d131f] border border-slate-200/80 dark:border-white/[0.07]',
  accent:
    'bg-blue-50/55 dark:bg-blue-950/25 border border-blue-200/80 dark:border-blue-500/25',
};

export const SurfaceCard: React.FC<SurfaceCardProps> = ({
  children,
  className = '',
  padding = 'md',
  tone = 'default',
}) => (
  <section className={`rounded-2xl transition-colors ${TONE_MAP[tone]} ${PADDING_MAP[padding]} ${className}`}>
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
        <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-blue-700 dark:text-blue-400">
          {eyebrow}
        </p>
      )}
      <h2 className="mt-0.5 font-display text-lg sm:text-xl font-bold tracking-tight text-slate-950 dark:text-white">
        {title}
      </h2>
      {description && (
        <p className="mt-1 text-xs sm:text-sm text-slate-600 dark:text-slate-400 max-w-2xl leading-relaxed">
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
  neutral: 'text-slate-950 dark:text-white',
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
  <div className="rounded-xl border border-slate-200/80 dark:border-white/[0.08] bg-slate-50/75 dark:bg-[#0c111c] px-4 py-3.5 transition-colors hover:border-slate-300/90 dark:hover:border-white/[0.14]">
    <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500 dark:text-slate-400">
      {label}
    </p>
    <p className={`mt-1.5 font-mono text-xl sm:text-2xl font-bold tracking-tight tabular-nums ${METRIC_TONE[tone]}`}>
      {value}
    </p>
    {sublabel && (
      <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400 truncate">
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
  neutral: 'bg-slate-100/90 text-slate-700 border-slate-200/90 dark:bg-white/[0.06] dark:text-slate-200 dark:border-white/[0.1]',
  info: 'bg-blue-50/90 text-blue-700 border-blue-200/80 dark:bg-blue-500/15 dark:text-blue-300 dark:border-blue-500/25',
  success: 'bg-emerald-50/90 text-emerald-700 border-emerald-200/80 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/25',
  warning: 'bg-amber-50/90 text-amber-800 border-amber-200/80 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/25',
  danger: 'bg-rose-50/90 text-rose-700 border-rose-200/80 dark:bg-rose-500/15 dark:text-rose-300 dark:border-rose-500/25',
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
  <div className="rounded-xl border border-dashed border-slate-300/90 dark:border-white/[0.12] bg-slate-50/60 dark:bg-[#0c111c]/80 px-6 py-10 text-center">
    <p className="font-display text-sm font-bold text-slate-950 dark:text-white">{title}</p>
    <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-slate-600 dark:text-slate-400">{description}</p>
    {action && <div className="mt-4 flex justify-center">{action}</div>}
  </div>
);
