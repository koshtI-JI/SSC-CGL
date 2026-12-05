import React from 'react';
import { ArrowLeft, BookOpenText, LogOut, Search } from 'lucide-react';
import { motion } from 'motion/react';
import { ThemeToggleButton } from './ThemeToggleButton';

export interface NavTabItem {
  id: string;
  label: string;
}

interface TopNavProps {
  tabs: NavTabItem[];
  activeTab: string;
  onSelectTab: (id: string) => void;
  hidePrimaryTabs?: boolean;
  brandSubtitle?: string;
  backButton?: { label: string; onClick: () => void } | null;
  notificationSlot?: React.ReactNode;
  onOpenGlobalSearch?: () => void;
  onOpenRules?: () => void;
  onSignOut: () => void;
}

export const TopNav: React.FC<TopNavProps> = ({
  tabs,
  activeTab,
  onSelectTab,
  hidePrimaryTabs = false,
  brandSubtitle,
  backButton,
  notificationSlot,
  onOpenGlobalSearch,
  onOpenRules,
  onSignOut,
}) => {
  return (
    <header className="no-print sticky top-0 z-30 border-b border-slate-200/80 dark:border-white/[0.08] bg-white/80 dark:bg-[#080b12]/80 backdrop-blur-xl shadow-[0_1px_0_rgba(15,23,42,0.03)] dark:shadow-[0_1px_0_rgba(255,255,255,0.04)] transition-colors">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 sm:gap-4 px-3 py-2.5 sm:px-6 sm:py-3">
        {/* Zone 1: Brand Wordmark (+ optional contextual back action) */}
        <div className="flex items-center gap-2 sm:gap-2.5 min-w-0 shrink-0">
          {backButton && (
            <button
              type="button"
              onClick={backButton.onClick}
              className="inline-flex min-h-[34px] sm:min-h-[36px] items-center gap-1 sm:gap-1.5 rounded-lg border border-slate-200/90 dark:border-white/[0.1] bg-white dark:bg-[#141c2c] px-2 sm:px-2.5 py-1 sm:py-1.5 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-white/[0.08] active:scale-[0.97] whitespace-nowrap shrink-0 cursor-pointer transition-all"
            >
              <ArrowLeft className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="max-w-[54px] truncate sm:max-w-none">{backButton.label}</span>
            </button>
          )}
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              onSelectTab(tabs[0]?.id ?? 'overview');
            }}
            className="flex items-center gap-2.5 whitespace-nowrap shrink-0 group"
          >
            <span
              aria-hidden="true"
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-slate-950 dark:bg-blue-600 text-white shadow-xs ring-1 ring-slate-900/10 dark:ring-blue-400/30 transition-transform duration-200 group-hover:scale-[1.06] group-hover:-rotate-3"
            >
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.2">
                <path d="M12 3l7 4v5c0 4.5-3 8-7 9-4-1-7-4.5-7-9V7l7-4z" />
                <path d="M9.5 12.2l1.8 1.8 3.5-3.8" stroke="#fbbf24" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </span>
            <span className="font-display text-[15px] sm:text-lg font-extrabold tracking-tight text-slate-950 dark:text-white group-hover:text-blue-700 dark:group-hover:text-blue-400 transition-colors">
              Path to CGL
            </span>
            {brandSubtitle && (
              <span className="hidden sm:inline-flex items-center gap-2 text-xs font-medium text-slate-500 dark:text-slate-400">
                <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">/</span>
                <span>{brandSubtitle}</span>
              </span>
            )}
          </a>
        </div>

        {/* Zone 2: Smooth Spring-Animated Single-Row Segmented Navigation */}
        {!hidePrimaryTabs ? (
          <nav
            aria-label="Primary navigation"
            className="hidden lg:flex items-center min-w-0 flex-1 px-2"
          >
            <div className="mx-auto flex max-w-full items-center gap-0.5 overflow-x-auto no-scrollbar rounded-xl border border-slate-200/80 dark:border-white/[0.08] bg-slate-100/80 dark:bg-white/[0.035] p-1">
              {tabs.map((tab) => {
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => onSelectTab(tab.id)}
                    aria-current={active ? 'page' : undefined}
                    className={`relative rounded-lg px-3 py-1.5 text-xs whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                      active
                        ? 'font-semibold text-slate-950 dark:text-white'
                        : 'font-medium text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="top-nav-active-pill"
                        transition={{ type: 'spring', stiffness: 460, damping: 36 }}
                        aria-hidden="true"
                        className="absolute inset-0 rounded-lg bg-white dark:bg-[#172135] shadow-[0_1px_3px_rgba(15,23,42,0.1)] ring-1 ring-slate-200/90 dark:ring-white/[0.12]"
                      />
                    )}
                    <span className="relative z-10">{tab.label}</span>
                  </button>
                );
              })}
            </div>
          </nav>
        ) : (
          <div className="hidden lg:block flex-1" />
        )}

        {/* Zone 3: Utility & Primary Session Action */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {onOpenGlobalSearch && (
            <button
              type="button"
              onClick={onOpenGlobalSearch}
              aria-label="Global Search"
              title="Search Mocks, Syllabus & Vault"
              className="inline-flex min-h-[34px] sm:min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-200/90 dark:border-white/[0.1] bg-white dark:bg-[#141c2c] px-2 sm:px-2.5 py-1 sm:py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/[0.08] active:scale-[0.97] transition-all whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Search className="h-3.5 w-3.5 text-slate-500 dark:text-slate-400 shrink-0" aria-hidden="true" />
              <span className="hidden xl:inline">Search</span>
            </button>
          )}
          {onOpenRules && (
            <button
              type="button"
              onClick={onOpenRules}
              aria-label="Rules and XP Guidelines"
              title="Rules & XP Guidelines"
              className="inline-flex min-h-[34px] sm:min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-200/90 dark:border-white/[0.1] bg-white dark:bg-[#141c2c] px-2 sm:px-2.5 py-1 sm:py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/[0.08] active:scale-[0.97] transition-all whitespace-nowrap shrink-0 cursor-pointer"
            >
              <BookOpenText className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400 shrink-0" aria-hidden="true" />
              <span className="hidden xl:inline">Rules</span>
            </button>
          )}
          <ThemeToggleButton compact />
          {notificationSlot}
          <button
            type="button"
            onClick={onSignOut}
            aria-label="Sign Out"
            className="inline-flex min-h-[34px] sm:min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-200/90 dark:border-white/[0.1] bg-white dark:bg-[#141c2c] px-2.5 sm:px-3 py-1 sm:py-1.5 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-white/[0.08] active:scale-[0.97] transition-all whitespace-nowrap shrink-0 cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="hidden sm:inline">Sign Out</span>
          </button>
        </div>
      </div>

      {/* Compact Mobile / Tablet Horizontal Tab Strip */}
      <nav
        aria-label="Mobile navigation"
        className="flex lg:hidden items-center gap-1 overflow-x-auto no-scrollbar border-t border-slate-200/70 dark:border-white/[0.06] px-3 py-1.5 sm:px-6"
      >
        {tabs.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onSelectTab(tab.id)}
              className={`relative min-h-[34px] text-xs font-semibold whitespace-nowrap shrink-0 px-3 py-1 rounded-lg transition-colors cursor-pointer ${
                active
                  ? 'text-white'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white'
              }`}
            >
              {active && (
                <motion.span
                  layoutId="mobile-nav-active-pill"
                  transition={{ type: 'spring', stiffness: 460, damping: 36 }}
                  aria-hidden="true"
                  className="absolute inset-0 rounded-lg bg-slate-950 dark:bg-blue-600"
                />
              )}
              <span className="relative z-10">{tab.label}</span>
            </button>
          );
        })}
      </nav>
    </header>
  );
};
