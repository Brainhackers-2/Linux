'use client';

import React from 'react';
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
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { EvaluatedBadge, BadgeDefinition } from '@/lib/data/badges';

interface BadgesModalProps {
  isOpen: boolean;
  onClose: () => void;
  evaluatedBadges: EvaluatedBadge[];
  solvedCount: number;
  totalSteps: number;
  exploredCount: number;
  totalModules: number;
  onNavigateTab: (tab: 'exercices' | 'cours' | 'terminal') => void;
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
  onNavigateTab,
}: BadgesModalProps) {
  const unlockedCount = evaluatedBadges.filter((b) => b.unlocked).length;

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs dark:bg-black/70">
          <div className="fixed inset-0" onClick={onClose} />
          <motion.div
            initial={{ opacity: 0, scale: 0.98, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.98, y: 8 }}
            transition={{ duration: 0.18 }}
            className="relative z-10 flex max-h-[88vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl dark:border-slate-800 dark:bg-slate-900"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 dark:border-slate-800">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-400">
                  <Trophy className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="font-display text-lg font-bold text-slate-900 dark:text-slate-100">
                    Badges de Progression LinuxLab
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {unlockedCount}/{evaluatedBadges.length} badges débloqués · TP : {solvedCount}/{totalSteps} · Cours explorés : {exploredCount}/{totalModules}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                aria-label="Fermer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Badges Grid */}
            <div className="terminal-scroll flex-1 overflow-y-auto p-6">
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
            <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50 px-6 py-3.5 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
              <span>
                Astuce : validez les TP dans le terminal ou explorez chaque module du programme pour tout débloquer.
              </span>
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-sky-600 dark:hover:bg-sky-500"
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
