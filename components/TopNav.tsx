'use client';

import React from 'react';
import { Terminal, BookOpen, CheckSquare, Compass, Sliders, Award } from 'lucide-react';

export type AppTab = 'terminal' | 'cours' | 'exercices' | 'commandes' | 'simulateurs';

interface TopNavProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  onOpenExam: () => void;
  solvedCount: number;
  totalSteps: number;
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
  solvedCount,
  totalSteps,
}: TopNavProps) {
  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-8 px-4 py-3 sm:px-6 lg:px-8">
        {/* Zone 1: Brand Wordmark */}
        <button
          type="button"
          onClick={() => onSelectTab('terminal')}
          className="flex shrink-0 items-center gap-2.5 text-left focus:outline-none"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-900 text-sky-400">
            <Terminal className="h-4 w-4" />
          </span>
          <span className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap">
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
                    ? 'bg-sky-50 text-sky-700'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <Icon className={`h-4 w-4 ${isActive ? 'text-sky-600' : 'text-slate-400'}`} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single Primary Action */}
        <div className="flex shrink-0 items-center gap-4">
          <span className="hidden lg:inline text-xs font-medium text-slate-500 tabular-nums whitespace-nowrap">
            TP validés : {solvedCount}/{totalSteps}
          </span>
          <button
            type="button"
            onClick={onOpenExam}
            className="inline-flex items-center gap-2 rounded-lg bg-sky-600 px-4 py-2 text-sm font-semibold text-white whitespace-nowrap shadow-xs transition-colors hover:bg-sky-700 focus:outline-none focus:ring-2 focus:ring-sky-500 focus:ring-offset-2"
          >
            <Award className="h-4 w-4" />
            <span>Examen Blanc</span>
          </button>
        </div>
      </div>

      {/* Mobile Nav Bar */}
      <div className="flex md:hidden overflow-x-auto border-t border-slate-100 px-3 py-2 gap-1">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              className={`flex shrink-0 items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap ${
                isActive ? 'bg-sky-50 text-sky-700' : 'text-slate-600 hover:bg-slate-100'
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
