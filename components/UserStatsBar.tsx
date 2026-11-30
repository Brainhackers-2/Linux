'use client';

import React from 'react';
import { Clock, CheckCircle2, Swords, ArrowRight } from 'lucide-react';
import { UserStats, formatDurationFr } from '@/lib/stats';

interface UserStatsBarProps {
  stats: UserStats;
  onOpenDuel: () => void;
}

export default function UserStatsBar({ stats, onOpenDuel }: UserStatsBarProps) {
  const formattedTime = formatDurationFr(stats.totalTerminalSeconds);

  return (
    <section
      aria-label="Statistiques utilisateur"
      className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3"
    >
      {/* Stat 1: Total Time in Terminal */}
      <div className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-white px-3 py-3 transition-colors sm:gap-3.5 sm:px-4 sm:py-3.5 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-sky-50 text-sky-600 sm:h-10 sm:w-10 dark:bg-sky-950/60 dark:text-sky-400">
          <Clock className="h-4 w-4 sm:h-5 sm:w-5" />
        </div>
        <div className="min-w-0">
          <p className="truncate text-[11px] font-medium text-slate-500 sm:text-xs dark:text-slate-400">
            Temps terminal
          </p>
          <p className="font-mono text-base font-bold text-slate-900 tabular-nums sm:text-lg dark:text-slate-100">
            {formattedTime}
          </p>
        </div>
      </div>

      {/* Stat 2: Successful Commands Count */}
      <div className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-white px-3 py-3 transition-colors sm:gap-3.5 sm:px-4 sm:py-3.5 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600 sm:h-10 sm:w-10 dark:bg-emerald-950/60 dark:text-emerald-400">
          <CheckCircle2 className="h-4 w-4 sm:h-5 sm:w-5" />
        </div>
        <div className="min-w-0">
          <p className="truncate text-[11px] font-medium text-slate-500 sm:text-xs dark:text-slate-400">
            Commandes OK
          </p>
          <p className="font-mono text-base font-bold text-slate-900 tabular-nums sm:text-lg dark:text-slate-100">
            {stats.successfulCommandsCount.toLocaleString('fr-FR')}
          </p>
        </div>
      </div>

      {/* Action 3: Duel Mode Launcher */}
      <button
        type="button"
        onClick={onOpenDuel}
        className="group col-span-2 flex min-h-[54px] items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-left transition-colors hover:border-sky-300 hover:bg-sky-50/40 focus:outline-none focus:ring-2 focus:ring-sky-500 sm:col-span-1 sm:px-4 sm:py-3.5 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-sky-700 dark:hover:bg-sky-950/30"
      >
        <div className="flex items-center gap-3 min-w-0 sm:gap-3.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-amber-50 text-amber-600 sm:h-10 sm:w-10 dark:bg-amber-950/60 dark:text-amber-400">
            <Swords className="h-4 w-4 sm:h-5 sm:w-5" />
          </div>
          <div className="min-w-0">
            <p className="font-display text-sm font-bold text-slate-900 dark:text-slate-100">
              Défi en duel (5 commandes)
            </p>
            <p className="truncate text-xs text-slate-500 dark:text-slate-400">
              Affronter l’IA ou un ami en direct
            </p>
          </div>
        </div>
        <ArrowRight className="h-4 w-4 shrink-0 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-sky-600 dark:group-hover:text-sky-400" />
      </button>
    </section>
  );
}
