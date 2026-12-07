import React from 'react';

interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg';
  showText?: boolean;
  subtitle?: string;
  className?: string;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({
  size = 'md',
  showText = true,
  subtitle,
  className = '',
}) => {
  const iconDim =
    size === 'sm' ? 'h-7 w-7' : size === 'lg' ? 'h-10 w-10' : 'h-8 w-8';
  const textClass =
    size === 'sm'
      ? 'text-[15px] sm:text-[17px]'
      : size === 'lg'
        ? 'text-xl sm:text-2xl'
        : 'text-base sm:text-lg';

  return (
    <span className={`inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 group ${className}`}>
      <span
        aria-hidden="true"
        className={`relative flex ${iconDim} shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#0f172a] via-[#1e3a8a] to-[#2563eb] text-white shadow-[0_6px_18px_-6px_rgba(37,99,235,0.55)] ring-1 ring-slate-900/15 dark:ring-blue-400/35 transition-transform duration-200 group-hover:scale-[1.04]`}
      >
        <svg viewBox="0 0 32 32" className="h-[68%] w-[68%]" fill="none">
          {/* Outer tactical chevron / apex path */}
          <path
            d="M6 22.5L16 6.5L26 22.5"
            stroke="url(#ptc_path_grad)"
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Inner precision tier step */}
          <path
            d="M11.5 22.5L16 14.5L20.5 22.5"
            stroke="#ffffff"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Target summit beacon */}
          <circle cx="16" cy="6.5" r="2.6" fill="#fbbf24" />
          <defs>
            <linearGradient id="ptc_path_grad" x1="6" y1="22.5" x2="26" y2="6.5" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#93c5fd" />
              <stop offset="100%" stopColor="#ffffff" />
            </linearGradient>
          </defs>
        </svg>
      </span>
      {showText && (
        <span className="inline-flex items-baseline gap-2">
          <span
            className={`font-display ${textClass} font-extrabold tracking-tight text-slate-950 dark:text-white group-hover:text-blue-700 dark:group-hover:text-blue-400 transition-colors`}
          >
            Path to CGL
          </span>
          {subtitle && (
            <span className="hidden sm:inline-flex items-center gap-2 text-xs font-medium text-slate-500 dark:text-slate-400">
              <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">
                /
              </span>
              <span>{subtitle}</span>
            </span>
          )}
        </span>
      )}
    </span>
  );
};
