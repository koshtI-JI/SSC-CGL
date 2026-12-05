import React from 'react';
import { ArrowLeft, BookOpenText, LogOut, Search } from 'lucide-react';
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
    <header className="no-print sticky top-0 z-30 border-b border-slate-200/90 dark:border-slate-800/80 bg-white/95 dark:bg-[#0f141d]/95 backdrop-blur-xs transition-colors">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 sm:gap-4 px-2.5 py-2.5 sm:px-6 sm:py-3">
        {/* Zone 1: Brand Wordmark (+ optional contextual back action) */}
        <div className="flex items-center gap-1.5 sm:gap-2.5 min-w-0 shrink-0">
          {backButton && (
            <button
              type="button"
              onClick={backButton.onClick}
              className="inline-flex min-h-[34px] sm:min-h-[36px] items-center gap-1 sm:gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#18202c] px-2 sm:px-2.5 py-1 sm:py-1.5 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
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
            className="flex items-center gap-2 whitespace-nowrap shrink-0 group"
          >
            <span
              aria-hidden="true"
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-blue-700 to-indigo-800 text-white shadow-xs ring-1 ring-blue-500/30"
            >
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.2">
                <path d="M12 3l7 4v5c0 4.5-3 8-7 9-4-1-7-4.5-7-9V7l7-4z" />
                <path d="M9.5 12.2l1.8 1.8 3.5-3.8" stroke="#fbbf24" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </span>
            <span className="font-display text-[15px] sm:text-lg font-extrabold tracking-tight text-slate-900 dark:text-white group-hover:text-blue-700 dark:group-hover:text-blue-400 transition-colors">
              Path to CGL
            </span>
            {brandSubtitle ? (
              <span className="hidden sm:inline rounded-md border border-slate-200 dark:border-slate-700 bg-slate-100/80 dark:bg-[#18202c] px-2 py-0.5 text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                {brandSubtitle}
              </span>
            ) : (
              <span className="hidden xl:inline rounded-md border border-blue-200/80 dark:border-blue-800/70 bg-blue-50/80 dark:bg-blue-950/50 px-1.5 py-0.5 font-mono text-[10px] font-bold text-blue-700 dark:text-blue-300">
                2026
              </span>
            )}
          </a>
        </div>

        {/* Zone 2: Clean Single-Row Pill Navigation (hidden when Admin grouped sidebar handles desktop navigation) */}
        {!hidePrimaryTabs ? (
          <nav
            aria-label="Primary navigation"
            className="hidden lg:flex items-center min-w-0 flex-1 px-2"
          >
            <div className="mx-auto flex max-w-full items-center gap-1 overflow-x-auto no-scrollbar rounded-xl border border-slate-200/90 dark:border-slate-800 bg-slate-100/80 dark:bg-[#131924] p-1">
              {tabs.map((tab) => {
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => onSelectTab(tab.id)}
                    aria-current={active ? 'page' : undefined}
                    className={`rounded-lg px-2.5 py-1.5 text-xs whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                      active
                        ? 'bg-white dark:bg-[#1d2738] font-bold text-blue-700 dark:text-blue-300 shadow-xs ring-1 ring-slate-200/80 dark:ring-blue-500/30'
                        : 'font-medium text-slate-600 dark:text-slate-400 hover:bg-white/60 dark:hover:bg-slate-800/70 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>
          </nav>
        ) : (
          <div className="hidden lg:block flex-1" />
        )}

        {/* Zone 3: Utility & Primary Session Action */}
        <div className="flex items-center gap-1 sm:gap-2 shrink-0">
          {onOpenGlobalSearch && (
            <button
              type="button"
              onClick={onOpenGlobalSearch}
              aria-label="Global Search"
              title="Search Mocks, Syllabus & Vault"
              className="inline-flex min-h-[34px] sm:min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#131924] px-2 sm:px-2.5 py-1 sm:py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Search className="h-3.5 w-3.5 text-slate-600 dark:text-slate-300 shrink-0" aria-hidden="true" />
              <span className="hidden xl:inline">Search</span>
            </button>
          )}
          {onOpenRules && (
            <button
              type="button"
              onClick={onOpenRules}
              aria-label="Rules and XP Guidelines"
              title="Rules & XP Guidelines"
              className="inline-flex min-h-[34px] sm:min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#131924] px-2 sm:px-2.5 py-1 sm:py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <BookOpenText className="h-3.5 w-3.5 text-blue-700 dark:text-blue-400 shrink-0" aria-hidden="true" />
              <span className="hidden xl:inline">Rules</span>
            </button>
          )}
          <ThemeToggleButton compact />
          {notificationSlot}
          <button
            type="button"
            onClick={onSignOut}
            aria-label="Sign Out"
            className="inline-flex min-h-[34px] sm:min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#131924] px-2 sm:px-3 py-1 sm:py-1.5 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="hidden sm:inline">Sign Out</span>
          </button>
        </div>
      </div>

      {/* Compact Mobile / Tablet Horizontal Tab Strip */}
      <nav
        aria-label="Mobile navigation"
        className="flex lg:hidden items-center gap-1.5 overflow-x-auto no-scrollbar border-t border-slate-100 dark:border-slate-800/80 px-3 py-1.5 sm:px-6"
      >
        {tabs.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onSelectTab(tab.id)}
              className={`min-h-[34px] text-xs font-semibold whitespace-nowrap shrink-0 px-3 py-1 rounded-md transition-colors cursor-pointer ${
                active
                  ? 'bg-blue-700 text-white'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </nav>
    </header>
  );
};
