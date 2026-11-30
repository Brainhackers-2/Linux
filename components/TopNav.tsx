'use client';

import React from 'react';
import { Terminal, BookOpen, CheckSquare, Compass, Sliders, Award, Sun, Moon, Trophy } from 'lucide-react';
import type { ThemeMode } from '@/lib/theme';

export type AppTab = 'terminal' | 'cours' | 'exercices' | 'commandes' | 'simulateurs';

interface TopNavProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  onOpenExam: () => void;
  onOpenBadges: () => void;
  solvedCount: number;
  totalSteps: number;
  unlockedBadgesCount: number;
  totalBadgesCount: number;
  theme: ThemeMode;
  onToggleTheme: () => void;
}

const NAV_ITEMS: Array<{ id: AppTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'terminal', label: 'Terminal', icon: Terminal },
  { id: 'cours', label: 'Cours', icon: BookOpen },
  { id: 'exercices', label: 'Exercices', icon: CheckSquare },
  { id: 'commandes', label: 'Commandes', icon: Compass },
  { id: 'simulateurs', label: 'Simulateurs', icon: Sliders },
];

export default function TopNav({
  activeTab,
  onSelectTab,
  onOpenExam,
  onOpenBadges,
  solvedCount,
  totalSteps,
  unlockedBadgesCount,
  totalBadgesCount,
  theme,
  onToggleTheme,
}: TopNavProps) {
  const isDark = theme === 'dark';

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur transition-colors dark:border-slate-800 dark:bg-slate-900/95">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:gap-8 sm:px-6 lg:px-8">
        {/* Zone 1: Brand Wordmark */}
        <button
          type="button"
          onClick={() => onSelectTab('terminal')}
          className="flex shrink-0 items-center gap-2.5 text-left focus:outline-none"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-900 text-sky-400 dark:bg-sky-500/15 dark:text-sky-400">
            <Terminal className="h-4 w-4" />
          </span>
          <span className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap dark:text-slate-100">
            LinuxLab
          </span>
        </button>

        {/* Zone 2: Single-line Navigation */}
        <nav className="hidden md:flex items-center gap-1" aria-label="Navigation principale">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium whitespace-nowrap transition-colors ${
                  isActive
                    ? 'bg-sky-50 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white'
                }`}
              >
                <Icon
                  className={`h-4 w-4 ${
                    isActive ? 'text-sky-600 dark:text-sky-400' : 'text-slate-400 dark:text-slate-500'
                  }`}
                />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Badges, Theme Toggle & Primary Action */}
        <div className="flex shrink-0 items-center gap-2 sm:gap-2.5">
          <button
            type="button"
            onClick={onOpenBadges}
            title={`Voir vos badges de progression (${unlockedBadgesCount}/${totalBadgesCount}) et TP validés (${solvedCount}/${totalSteps})`}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700 tabular-nums whitespace-nowrap transition-colors hover:border-amber-300 hover:bg-amber-50/70 hover:text-amber-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-amber-700 dark:hover:bg-amber-950/40 dark:hover:text-amber-300"
          >
            <Trophy className="h-3.5 w-3.5 text-amber-500 dark:text-amber-400" />
            <span>
              {unlockedBadgesCount}/{totalBadgesCount}
            </span>
            <span className="hidden lg:inline text-slate-400 dark:text-slate-500">·</span>
            <span className="hidden lg:inline font-medium text-slate-500 dark:text-slate-400">
              TP {solvedCount}/{totalSteps}
            </span>
          </button>
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={isDark ? 'Passer en mode clair' : 'Passer en mode sombre'}
            title={isDark ? 'Passer en mode clair' : 'Passer en mode sombre'}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-700 transition-colors hover:bg-slate-100 hover:text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500 dark:border-slate-700 dark:bg-slate-800 dark:text-amber-300 dark:hover:bg-slate-700 dark:hover:text-amber-200"
          >
            {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
          <button
            type="button"
            onClick={onOpenExam}
            className="inline-flex items-center gap-2 rounded-lg bg-sky-600 px-3.5 py-2 text-sm font-semibold text-white whitespace-nowrap shadow-xs transition-colors hover:bg-sky-700 focus:outline-none focus:ring-2 focus:ring-sky-500 focus:ring-offset-2 dark:focus:ring-offset-slate-900"
          >
            <Award className="h-4 w-4" />
            <span>Examen Blanc</span>
          </button>
        </div>
      </div>

      {/* Mobile Nav Bar */}
      <div className="flex md:hidden overflow-x-auto border-t border-slate-100 px-3 py-2 gap-1 dark:border-slate-800">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              className={`flex shrink-0 items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap ${
                isActive
                  ? 'bg-sky-50 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300'
                  : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>
    </header>
  );
}
