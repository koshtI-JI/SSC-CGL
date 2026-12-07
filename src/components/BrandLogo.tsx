import React, { useState } from 'react';
import ashokaEmblemLogo from '../assets/images/ashoka_emblem_logo_1796634814866.jpg';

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
  const [imgFailed, setImgFailed] = useState(false);

  const iconDim =
    size === 'sm' ? 'h-8 w-8' : size === 'lg' ? 'h-12 w-12' : 'h-9 w-9';
  const textClass =
    size === 'sm'
      ? 'text-[15px] sm:text-[17px]'
      : size === 'lg'
        ? 'text-xl sm:text-2xl'
        : 'text-base sm:text-lg';

  return (
    <span className={`inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 group ${className}`}>
      <span
        className={`relative flex ${iconDim} shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#112554] shadow-[0_6px_18px_-6px_rgba(30,58,138,0.65)] ring-1 ring-amber-400/60 dark:ring-amber-300/50 transition-transform duration-200 group-hover:scale-[1.05]`}
      >
        {!imgFailed ? (
          <img
            src={ashokaEmblemLogo}
            alt="Ashoka Emblem — Path to CGL"
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="h-full w-full object-cover scale-[1.06]"
          />
        ) : (
          <svg
            viewBox="0 0 64 64"
            className="h-[82%] w-[82%]"
            fill="none"
            aria-hidden="true"
          >
            <circle cx="32" cy="32" r="29" stroke="#FBBF24" strokeWidth="2" />
            {/* Stylized Ashoka Stambh silhouette + Ashoka Chakra fallback */}
            <path
              d="M22 33 C22 25 25 21 28 21 L28 16 C28 13 30 11 32 11 C34 11 36 13 36 16 L36 21 C39 21 42 25 42 33 Z"
              fill="#FDE68A"
            />
            <rect x="20" y="34" width="24" height="8" rx="3" fill="#F59E0B" />
            <circle cx="32" cy="38" r="3" stroke="#112554" strokeWidth="1.4" />
            <path d="M23 44 C24 50 26 53 32 53 C38 53 40 50 41 44 Z" fill="#FDE68A" />
          </svg>
        )}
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
