import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, BookOpenText, LogOut, Search, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { BrandLogo } from './BrandLogo';
import { PWAInstallButton } from './PWAInstallButton';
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
  onOpenGlobalSearch?: (initialQuery?: string) => void;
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
  const [searchExpanded, setSearchExpanded] = useState(false);
  const [inlineQuery, setInlineQuery] = useState('');
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (searchExpanded) {
      const timer = setTimeout(() => {
        searchInputRef.current?.focus();
      }, 80);
      return () => clearTimeout(timer);
    }
    return undefined;
  }, [searchExpanded]);

  const handleCloseSearch = () => {
    setInlineQuery('');
    setSearchExpanded(false);
  };

  const handleSubmitInlineSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!onOpenGlobalSearch) return;
    onOpenGlobalSearch(inlineQuery.trim());
  };

  return (
    <header className="no-print sticky top-0 z-30 border-b border-slate-200/80 dark:border-white/[0.08] bg-white/85 dark:bg-[#080b12]/85 backdrop-blur-xl shadow-[0_1px_0_rgba(15,23,42,0.03)] dark:shadow-[0_1px_0_rgba(255,255,255,0.04)] transition-colors">
      <div className="mx-auto flex max-w-7xl items-center justify-between lg:grid lg:grid-cols-[240px_1fr_240px] gap-2 sm:gap-4 px-3 py-2.5 sm:px-6 sm:py-3">
        {/* Zone 1: Fixed-Width Brand Wordmark (+ optional contextual back action) */}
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
            className="flex items-center whitespace-nowrap shrink-0"
          >
            <BrandLogo size="sm" subtitle={brandSubtitle} />
          </a>
        </div>

        {/* Zone 2: Locked-Position Single-Row Segmented Navigation (Never shifts) */}
        {!hidePrimaryTabs ? (
          <nav
            aria-label="Primary navigation"
            className="hidden lg:flex items-center justify-center min-w-0"
          >
            <div className="flex items-center gap-0.5 rounded-xl border border-slate-200/80 dark:border-white/[0.08] bg-slate-100/80 dark:bg-white/[0.035] p-1">
              {tabs.map((tab) => {
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => onSelectTab(tab.id)}
                    aria-current={active ? 'page' : undefined}
                    className={`relative rounded-lg px-2.5 xl:px-3 py-1.5 text-xs whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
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
          <div className="hidden lg:block" />
        )}

        {/* Zone 3: Utility Controls & Expandable Animated Search Bar (Anchored Right without shifting tabs) */}
        <div className="relative flex items-center justify-end gap-1.5 sm:gap-2 shrink-0">
          {onOpenGlobalSearch && (
            <div className="relative flex items-center justify-end">
              <AnimatePresence initial={false} mode="wait">
                {searchExpanded ? (
                  <motion.form
                    key="nav-search-expanded"
                    initial={{ width: 38, opacity: 0.6 }}
                    animate={{ width: 224, opacity: 1 }}
                    exit={{ width: 38, opacity: 0.4 }}
                    transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                    onSubmit={handleSubmitInlineSearch}
                    className="lg:absolute lg:right-0 lg:top-1/2 lg:-translate-y-1/2 z-40 flex items-center rounded-lg border border-blue-400/70 dark:border-blue-500/60 bg-white dark:bg-[#141c2c] shadow-lg overflow-hidden"
                  >
                    <button
                      type="submit"
                      aria-label="Run search"
                      className="flex h-8 w-8 shrink-0 items-center justify-center text-blue-600 dark:text-blue-400 cursor-pointer"
                    >
                      <Search className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <input
                      ref={searchInputRef}
                      type="text"
                      value={inlineQuery}
                      onChange={(e) => setInlineQuery(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Escape') {
                          e.preventDefault();
                          handleCloseSearch();
                        }
                      }}
                      placeholder="Search topics, mocks..."
                      className="min-w-0 flex-1 bg-transparent py-1 pr-1 text-xs text-slate-950 dark:text-white placeholder:text-slate-400 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={handleCloseSearch}
                      aria-label="Close search"
                      className="flex h-8 w-7 shrink-0 items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </motion.form>
                ) : (
                  <motion.button
                    key="nav-search-compact"
                    type="button"
                    initial={{ opacity: 0.85, scale: 0.96 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0.7, scale: 0.95 }}
                    transition={{ duration: 0.16 }}
                    onClick={() => setSearchExpanded(true)}
                    aria-label="Open Search"
                    title="Search Mocks, Syllabus & Vault"
                    className="inline-flex min-h-[34px] sm:min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-200/90 dark:border-white/[0.1] bg-white dark:bg-[#141c2c] px-2 sm:px-2.5 py-1 sm:py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/[0.08] active:scale-[0.97] transition-all whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Search className="h-3.5 w-3.5 text-slate-500 dark:text-slate-400 shrink-0" aria-hidden="true" />
                  </motion.button>
                )}
              </AnimatePresence>
            </div>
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
            </button>
          )}
          <PWAInstallButton />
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
