'use client';

import React from 'react';
import Image from 'next/image';
import {
  Terminal,
  BookOpen,
  CheckSquare,
  Compass,
  Sliders,
  Award,
  Sun,
  Moon,
  Trophy,
  GraduationCap,
  Target,
  Settings,
} from 'lucide-react';
import PWAInstallButton from '@/components/PWAInstallButton';
import LearningSpotlight from '@/components/LearningSpotlight';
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
  learningMode: boolean;
  onToggleLearningMode: () => void;
  trainingMode: boolean;
  onToggleTrainingMode: () => void;
  onOpenSettings: () => void;
}

const NAV_ITEMS: Array<{
  id: AppTab;
  label: string;
  mobileLabel: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'terminal', label: 'Terminal', mobileLabel: 'Terminal', icon: Terminal },
  { id: 'cours', label: 'Cours', mobileLabel: 'Cours', icon: BookOpen },
  { id: 'exercices', label: 'Exercices', mobileLabel: 'TP', icon: CheckSquare },
  { id: 'commandes', label: 'Commandes', mobileLabel: 'Atlas', icon: Compass },
  { id: 'simulateurs', label: 'Simulateurs', mobileLabel: 'Simus', icon: Sliders },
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
  learningMode,
  onToggleLearningMode,
  trainingMode,
  onToggleTrainingMode,
  onOpenSettings,
}: TopNavProps) {
  const isDark = theme === 'dark';

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 pt-safe backdrop-blur transition-colors dark:border-slate-800 dark:bg-slate-900/95">
        <div className="app-main-container flex items-center justify-between gap-2 py-2 sm:gap-6 sm:py-3">
          {/* Zone 1: Brand Logo */}
          <button
            type="button"
            onClick={() => onSelectTab('terminal')}
            aria-label="LinuxLab — Retour au terminal"
            className="flex min-h-[40px] shrink-0 items-center rounded-lg border border-slate-200/90 bg-white px-2 py-1 shadow-2xs transition-opacity hover:opacity-90 focus:outline-none focus:ring-2 focus:ring-sky-500 dark:border-slate-700"
          >
            <Image
              src="/assets/aistudio/image_b62cf283.png"
              alt="LinuxLab"
              width={72}
              height={36}
              priority
              referrerPolicy="no-referrer"
              className="h-7 w-auto object-contain sm:h-8"
            />
          </button>

          {/* Zone 2: Desktop Single-line Navigation */}
          <LearningSpotlight
            enabled={learningMode}
            title="Navigation principale"
            badgeLabel="Navigation"
            description="Basculez à tout moment entre le Terminal Bash interactif, les modules de cours, les séries de TP corrigés, l'Atlas des commandes et les simulateurs visuels."
            tip="Sur mobile, retrouvez ces 5 onglets dans la barre fixe en bas d'écran."
            placement="bottom"
            align="center"
            className="hidden md:flex items-center gap-1"
          >
            <nav className="flex items-center gap-1" aria-label="Navigation principale">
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
          </LearningSpotlight>

          {/* Zone 3: Badges, Theme Toggle & Primary Action */}
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
            <button
              type="button"
              onClick={onOpenBadges}
              title={`Voir vos badges de progression (${unlockedBadgesCount}/${totalBadgesCount}) et TP validés (${solvedCount}/${totalSteps})`}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700 tabular-nums whitespace-nowrap transition-colors hover:border-amber-300 hover:bg-amber-50/70 hover:text-amber-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-amber-700 dark:hover:bg-amber-950/40 dark:hover:text-amber-300"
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
            <PWAInstallButton />
            <button
              type="button"
              onClick={onToggleLearningMode}
              aria-pressed={learningMode}
              aria-label={
                learningMode
                  ? 'Désactiver le Mode Apprentissage'
                  : 'Activer le Mode Apprentissage'
              }
              title={
                learningMode
                  ? 'Désactiver le Mode Apprentissage'
                  : 'Mode Apprentissage : surligne les zones clés et explique chaque composant au survol'
              }
              className={`inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-lg border px-2 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors focus:outline-none focus:ring-2 focus:ring-amber-500 sm:px-2.5 ${
                learningMode
                  ? 'border-amber-400 bg-amber-50 text-amber-800 ring-2 ring-amber-400/30 dark:border-amber-500/80 dark:bg-amber-950/60 dark:text-amber-200'
                  : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 dark:hover:text-white'
              }`}
            >
              <GraduationCap
                className={`h-4 w-4 shrink-0 ${
                  learningMode
                    ? 'text-amber-600 dark:text-amber-400'
                    : 'text-sky-600 dark:text-sky-400'
                }`}
              />
              <span className="hidden xl:inline">Mode Apprentissage</span>
              <span className="hidden sm:inline md:hidden">Apprentissage</span>
            </button>
            <button
              type="button"
              onClick={onToggleTrainingMode}
              aria-pressed={trainingMode}
              aria-label={
                trainingMode
                  ? 'Désactiver le Mode Entraînement'
                  : 'Activer le Mode Entraînement'
              }
              title={
                trainingMode
                  ? 'Désactiver le Mode Entraînement (solution après 3 échecs)'
                  : 'Mode Entraînement : affiche automatiquement la solution attendue après 3 tentatives infructueuses'
              }
              className={`inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-lg border px-2 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors focus:outline-none focus:ring-2 focus:ring-emerald-500 sm:px-2.5 ${
                trainingMode
                  ? 'border-emerald-400 bg-emerald-50 text-emerald-800 ring-2 ring-emerald-400/30 dark:border-emerald-500/80 dark:bg-emerald-950/60 dark:text-emerald-200'
                  : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 dark:hover:text-white'
              }`}
            >
              <Target
                className={`h-4 w-4 shrink-0 ${
                  trainingMode
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              />
              <span className="hidden xl:inline">Mode Entraînement</span>
              <span className="hidden sm:inline md:hidden">Entraînement</span>
            </button>
            <button
              type="button"
              onClick={onOpenSettings}
              aria-label="Ouvrir les paramètres"
              title="Paramètres (émulation VIM, sons, modes d'entraînement)"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-700 transition-colors hover:bg-slate-100 hover:text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 dark:hover:text-white"
            >
              <Settings className="h-4 w-4" />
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
            <LearningSpotlight
              enabled={learningMode}
              title="Examen Blanc chronométré"
              badgeLabel="Examen"
              description="Lancez un QCM complet chronométré pour tester vos acquis GNU/Linux sur l'ensemble du programme et obtenir une note détaillée."
              tip="Consultez aussi vos badges débloqués juste à gauche avec l'icône trophée."
              placement="bottom"
              align="right"
            >
              <button
                type="button"
                onClick={onOpenExam}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-sky-600 px-2.5 py-1.5 text-xs font-semibold text-white whitespace-nowrap shadow-xs transition-colors hover:bg-sky-700 focus:outline-none focus:ring-2 focus:ring-sky-500 focus:ring-offset-2 sm:gap-2 sm:px-3.5 sm:py-2 sm:text-sm dark:focus:ring-offset-slate-900"
              >
                <Award className="h-4 w-4 shrink-0" />
                <span className="sm:hidden">Examen</span>
                <span className="hidden sm:inline">Examen Blanc</span>
              </button>
            </LearningSpotlight>
          </div>
        </div>
      </header>

      {/* Mobile Fixed Bottom Thumb-Zone Navigation */}
      <nav
        aria-label="Navigation mobile"
        className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-slate-200 bg-white/95 backdrop-blur pb-safe md:hidden dark:border-slate-800 dark:bg-slate-900/95"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              className={`flex min-h-[56px] flex-col items-center justify-center gap-1 px-1 py-1.5 text-[11px] font-semibold transition-colors ${
                isActive
                  ? 'text-sky-600 dark:text-sky-400'
                  : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
              }`}
            >
              <span
                className={`flex h-7 w-11 items-center justify-center rounded-lg transition-colors ${
                  isActive ? 'bg-sky-50 dark:bg-sky-500/15' : ''
                }`}
              >
                <Icon className="h-4 w-4" />
              </span>
              <span className="truncate max-w-full leading-none">{item.mobileLabel}</span>
            </button>
          );
        })}
      </nav>
    </>
  );
}
