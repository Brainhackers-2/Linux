'use client';

import React, { useMemo } from 'react';
import {
  X,
  Trophy,
  Terminal,
  FileText,
  ShieldAlert,
  ShieldCheck,
  Search,
  Layers,
  BookOpen,
  Crown,
  CheckCircle2,
  Lock,
  ArrowRight,
  Activity,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { motion, AnimatePresence } from 'motion/react';
import { EvaluatedBadge, BadgeDefinition } from '@/lib/data/badges';
import {
  UserStats,
  DailyCommandPoint,
  getLast7DaysCommandSeries,
} from '@/lib/stats';

interface BadgesModalProps {
  isOpen: boolean;
  onClose: () => void;
  evaluatedBadges: EvaluatedBadge[];
  solvedCount: number;
  totalSteps: number;
  exploredCount: number;
  totalModules: number;
  userStats: UserStats;
  onNavigateTab: (tab: 'exercices' | 'cours' | 'terminal') => void;
}

function ChartTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: Array<{ value?: number; payload?: DailyCommandPoint }>;
}) {
  if (!active || !payload || payload.length === 0) return null;
  const item = payload[0]?.payload;
  const count = payload[0]?.value ?? 0;
  if (!item) return null;

  return (
    <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs shadow-lg dark:border-slate-700 dark:bg-slate-900">
      <p className="font-semibold capitalize text-slate-900 dark:text-slate-100">
        {item.fullDate}
      </p>
      <p className="mt-0.5 font-mono text-sky-700 tabular-nums dark:text-sky-400">
        {count} {count > 1 ? 'commandes réussies' : 'commande réussie'}
      </p>
    </div>
  );
}

function BadgeIcon({
  name,
  className,
}: {
  name: BadgeDefinition['iconName'];
  className?: string;
}) {
  switch (name) {
    case 'terminal':
      return <Terminal className={className} />;
    case 'file-text':
      return <FileText className={className} />;
    case 'shield-alert':
      return <ShieldAlert className={className} />;
    case 'shield-check':
      return <ShieldCheck className={className} />;
    case 'search':
      return <Search className={className} />;
    case 'layers':
      return <Layers className={className} />;
    case 'book-open':
      return <BookOpen className={className} />;
    case 'crown':
      return <Crown className={className} />;
  }
}

export default function BadgesModal({
  isOpen,
  onClose,
  evaluatedBadges,
  solvedCount,
  totalSteps,
  exploredCount,
  totalModules,
  userStats,
  onNavigateTab,
}: BadgesModalProps) {
  const unlockedCount = evaluatedBadges.filter((b) => b.unlocked).length;

  const chartData = useMemo(
    () => (isOpen ? getLast7DaysCommandSeries(userStats) : []),
    [isOpen, userStats]
  );

  const weeklyCommandsTotal = useMemo(
    () => chartData.reduce((sum, pt) => sum + pt.commands, 0),
    [chartData]
  );

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-0 backdrop-blur-xs sm:p-4 dark:bg-black/70">
          <div className="fixed inset-0" onClick={onClose} />
          <motion.div
            initial={{ opacity: 0, scale: 0.98, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.98, y: 8 }}
            transition={{ duration: 0.18 }}
            className="relative z-10 flex h-[100dvh] w-full flex-col overflow-hidden bg-white shadow-xl sm:h-auto sm:max-h-[88vh] sm:max-w-3xl sm:rounded-2xl sm:border sm:border-slate-200 dark:bg-slate-900 sm:dark:border-slate-800"
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-3 border-b border-slate-200 px-4 py-3 sm:items-center sm:px-6 sm:py-4 dark:border-slate-800">
              <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-400">
                  <Trophy className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <h2 className="truncate font-display text-base font-bold text-slate-900 sm:text-lg dark:text-slate-100">
                    Badges de Progression LinuxLab
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {unlockedCount}/{evaluatedBadges.length} badges · TP : {solvedCount}/{totalSteps} · Cours : {exploredCount}/{totalModules}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                aria-label="Fermer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Scrollable Body: 7-Day Activity AreaChart + Badges Grid */}
            <div className="terminal-scroll flex-1 space-y-5 overflow-y-auto p-4 sm:p-6">
              {/* 7-Day Successful Commands Area Chart */}
              <section className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-800/40">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-sky-100 text-sky-700 dark:bg-sky-950/70 dark:text-sky-400">
                      <Activity className="h-4 w-4" />
                    </span>
                    <div>
                      <h3 className="font-display text-sm font-bold text-slate-900 dark:text-slate-100">
                        Progression journalière (7 derniers jours)
                      </h3>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        Commandes valides exécutées dans le terminal et en duel
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 text-xs font-mono tabular-nums">
                    <span className="rounded-md border border-sky-200 bg-sky-50 px-2.5 py-1 font-semibold text-sky-700 dark:border-sky-800/70 dark:bg-sky-950/60 dark:text-sky-300">
                      {weeklyCommandsTotal} sur 7j
                    </span>
                    <span className="rounded-md border border-slate-200 bg-white px-2.5 py-1 font-medium text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300">
                      Total : {userStats.successfulCommandsCount}
                    </span>
                  </div>
                </div>

                <div className="h-[180px] w-full min-w-0">
                  <ResponsiveContainer width="100%" height={180}>
                    <AreaChart
                      data={chartData}
                      margin={{ top: 8, right: 10, left: -18, bottom: 0 }}
                    >
                      <defs>
                        <linearGradient id="linuxlabCmdArea" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#0ea5e9" stopOpacity={0.38} />
                          <stop offset="95%" stopColor="#0ea5e9" stopOpacity={0.02} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" strokeOpacity={0.22} />
                      <XAxis
                        dataKey="label"
                        tick={{ fontSize: 11, fill: '#94a3b8' }}
                        tickLine={false}
                        axisLine={false}
                      />
                      <YAxis
                        allowDecimals={false}
                        tick={{ fontSize: 11, fill: '#94a3b8' }}
                        tickLine={false}
                        axisLine={false}
                        width={36}
                      />
                      <Tooltip content={<ChartTooltip />} />
                      <Area
                        type="monotone"
                        dataKey="commands"
                        name="Commandes réussies"
                        stroke="#0284c7"
                        strokeWidth={2.25}
                        fillOpacity={1}
                        fill="url(#linuxlabCmdArea)"
                        activeDot={{ r: 5, strokeWidth: 0, fill: '#0ea5e9' }}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </section>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {evaluatedBadges.map(({ badge, unlocked, current, target, percent }) => (
                  <div
                    key={badge.id}
                    className={`flex flex-col justify-between rounded-xl border p-4 transition-colors ${
                      unlocked
                        ? 'border-emerald-300 bg-emerald-50/50 dark:border-emerald-800/70 dark:bg-emerald-950/25'
                        : 'border-slate-200 bg-slate-50/60 dark:border-slate-800 dark:bg-slate-800/40'
                    }`}
                  >
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-start gap-3">
                          <div
                            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border ${
                              unlocked
                                ? 'border-emerald-300 bg-emerald-100 text-emerald-700 dark:border-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300'
                                : 'border-slate-200 bg-white text-slate-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-500'
                            }`}
                          >
                            <BadgeIcon name={badge.iconName} className="h-5 w-5" />
                          </div>
                          <div>
                            <h3
                              className={`font-display text-sm font-bold ${
                                unlocked
                                  ? 'text-slate-900 dark:text-slate-100'
                                  : 'text-slate-700 dark:text-slate-300'
                              }`}
                            >
                              {badge.title}
                            </h3>
                            <p className="text-xs font-medium text-sky-700 dark:text-sky-400">
                              {badge.subtitle}
                            </p>
                          </div>
                        </div>

                        {unlocked ? (
                          <span className="inline-flex shrink-0 items-center gap-1 rounded-md border border-emerald-300 bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-800 dark:border-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300">
                            <CheckCircle2 className="h-3 w-3" />
                            <span>Débloqué</span>
                          </span>
                        ) : (
                          <span className="inline-flex shrink-0 items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-medium text-slate-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400">
                            <Lock className="h-3 w-3" />
                            <span>Verrouillé</span>
                          </span>
                        )}
                      </div>

                      <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                        {badge.description}
                      </p>
                    </div>

                    <div className="mt-4 space-y-2">
                      <div className="flex items-center justify-between text-[11px] font-medium">
                        <span className="font-mono text-slate-500 tabular-nums dark:text-slate-400">
                          Progression : {current}/{target}
                        </span>
                        <span
                          className={`font-mono font-bold tabular-nums ${
                            unlocked
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : 'text-slate-600 dark:text-slate-300'
                          }`}
                        >
                          {percent}%
                        </span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                        <div
                          className={`h-full transition-all duration-300 ${
                            unlocked ? 'bg-emerald-500' : 'bg-sky-500'
                          }`}
                          style={{ width: `${percent}%` }}
                        />
                      </div>
                      {!unlocked && (
                        <div className="pt-1 flex justify-end">
                          <button
                            type="button"
                            onClick={() => {
                              onClose();
                              onNavigateTab(badge.targetTab);
                            }}
                            className="inline-flex items-center gap-1 text-[11px] font-semibold text-sky-700 hover:text-sky-800 dark:text-sky-400 dark:hover:text-sky-300"
                          >
                            <span>
                              {badge.targetTab === 'cours' ? 'Aller aux cours' : 'Aller aux exercices'}
                            </span>
                            <ArrowRight className="h-3 w-3" />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Footer */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-slate-50 px-4 py-3 pb-safe text-xs text-slate-600 sm:px-6 sm:py-3.5 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
              <span className="min-w-0 flex-1">
                Astuce : validez les TP dans le terminal ou explorez chaque module du programme pour tout débloquer.
              </span>
              <button
                type="button"
                onClick={onClose}
                className="shrink-0 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-sky-600 dark:hover:bg-sky-500"
              >
                Fermer
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
