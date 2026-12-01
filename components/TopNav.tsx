'use client';

import React, { useState } from 'react';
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
  Menu,
  X,
  Monitor,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import PWAInstallButton from '@/components/PWAInstallButton';
import LearningSpotlight from '@/components/LearningSpotlight';
import type { ThemeMode } from '@/lib/theme';

export type AppTab = 'terminal' | 'cours' | 'exercices' | 'commandes' | 'simulateurs' | 'desktop';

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
  primaryMobile?: boolean;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'terminal', label: 'Terminal', mobileLabel: 'Terminal', primaryMobile: true, icon: Terminal },
  { id: 'cours', label: 'Cours', mobileLabel: 'Cours', icon: BookOpen },
  { id: 'exercices', label: 'Exercices', mobileLabel: 'Exercices', primaryMobile: true, icon: CheckSquare },
  { id: 'commandes', label: 'Commandes', mobileLabel: 'Atlas', icon: Compass },
  { id: 'simulateurs', label: 'Simulateurs', mobileLabel: 'Simus', icon: Sliders },
  { id: 'desktop', label: 'Bureau Ubuntu', mobileLabel: 'Ubuntu', icon: Monitor },
];

const PRIMARY_MOBILE_ITEMS = NAV_ITEMS.filter((item) => item.primaryMobile);
const SECONDARY_MOBILE_ITEMS = NAV_ITEMS.filter((item) => !item.primaryMobile);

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
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const isDark = theme === 'dark';

  const handleSelectAndClose = (tab: AppTab) => {
    onSelectTab(tab);
    setMobileMenuOpen(false);
  };

  return (
    <>
      <header className="sticky top-0 z-40 w-full overflow-x-clip border-b border-slate-200 bg-white/95 pt-safe backdrop-blur transition-colors dark:border-slate-800 dark:bg-slate-900/95">
        <div className="app-main-container flex flex-wrap items-center justify-between gap-2 py-2 sm:py-3 lg:flex-nowrap lg:gap-4">
          {/* Zone 1: Brand Logo + Mobile Primary Quick Tabs (Terminal & Exercices) */}
          <div className="flex min-w-0 items-center gap-1.5 sm:gap-2.5">
            <button
              type="button"
              onClick={() => handleSelectAndClose('terminal')}
              aria-label="LinuxLab — Retour au terminal"
              className="flex h-8 shrink-0 items-center rounded-lg border border-slate-200/90 bg-white px-1.5 py-1 shadow-2xs transition-opacity hover:opacity-90 focus:outline-none focus:ring-2 focus:ring-sky-500 sm:h-10 sm:px-2 dark:border-slate-700"
            >
              <Image
                src="/assets/aistudio/image_b62cf283.png"
                alt="LinuxLab"
                width={72}
                height={36}
                priority
                referrerPolicy="no-referrer"
                className="h-5 w-auto object-contain sm:h-7"
              />
            </button>

            {/* Primary Mobile Tabs always visible on < md */}
            <nav
              aria-label="Actions principales mobile"
              className="terminal-scroll flex min-w-0 flex-wrap items-center gap-1 overflow-x-auto md:hidden"
            >
              {PRIMARY_MOBILE_ITEMS.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectAndClose(item.id)}
                    className={`inline-flex h-8 shrink-0 items-center gap-1 rounded-lg border px-2 text-xs font-semibold whitespace-nowrap transition-colors ${
                      isActive
                        ? 'border-sky-200 bg-sky-50 text-sky-700 dark:border-sky-800/80 dark:bg-sky-500/15 dark:text-sky-300'
                        : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
                    }`}
                  >
                    <Icon
                      className={`h-3.5 w-3.5 shrink-0 ${
                        isActive ? 'text-sky-600 dark:text-sky-400' : 'text-slate-400 dark:text-slate-500'
                      }`}
                    />
                    <span>{item.mobileLabel}</span>
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Zone 2: Tablet & Desktop Flex-Wrap / Scrollable Tabs */}
          <LearningSpotlight
            enabled={learningMode}
            title="Navigation principale"
            badgeLabel="Navigation"
            description="Basculez à tout moment entre le Terminal Bash interactif, les modules de cours, les séries de TP corrigés, l'Atlas des commandes et les simulateurs visuels."
            tip="Sur mobile, Terminal et Exercices restent visibles en haut et les autres onglets dans le menu."
            placement="bottom"
            align="center"
            className="hidden md:flex min-w-0 flex-1 items-center"
          >
            <nav
              className="terminal-scroll flex min-w-0 flex-wrap items-center gap-1 overflow-x-auto"
              aria-label="Navigation principale"
            >
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectAndClose(item.id)}
                    className={`flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium whitespace-nowrap transition-colors lg:gap-2 lg:px-3 lg:py-2 lg:text-sm ${
                      isActive
                        ? 'bg-sky-50 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white'
                    }`}
                  >
                    <Icon
                      className={`h-3.5 w-3.5 lg:h-4 lg:w-4 ${
                        isActive ? 'text-sky-600 dark:text-sky-400' : 'text-slate-400 dark:text-slate-500'
                      }`}
                    />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </LearningSpotlight>

          {/* Zone 3: Primary CTA (Examen), Compact Desktop Controls & Mobile Hamburger */}
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            {/* Desktop/Tablet full utility controls (collapsed into hamburger on < md) */}
            <div className="hidden md:flex items-center gap-1.5 lg:gap-2">
              <button
                type="button"
                onClick={onOpenBadges}
                title={`Voir vos badges de progression (${unlockedBadgesCount}/${totalBadgesCount}) et TP validés (${solvedCount}/${totalSteps})`}
                className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs font-semibold text-slate-700 tabular-nums whitespace-nowrap transition-colors hover:border-amber-300 hover:bg-amber-50/70 hover:text-amber-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-amber-700 dark:hover:bg-amber-950/40 dark:hover:text-amber-300"
              >
                <Trophy className="h-3.5 w-3.5 shrink-0 text-amber-500 dark:text-amber-400" />
                <span>
                  {unlockedBadgesCount}/{totalBadgesCount}
                </span>
                <span className="hidden xl:inline text-slate-400 dark:text-slate-500">·</span>
                <span className="hidden xl:inline font-medium text-slate-500 dark:text-slate-400">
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
                className={`hidden lg:inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border px-2.5 text-xs font-semibold whitespace-nowrap transition-colors focus:outline-none focus:ring-2 focus:ring-amber-500 ${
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
                className={`hidden lg:inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border px-2.5 text-xs font-semibold whitespace-nowrap transition-colors focus:outline-none focus:ring-2 focus:ring-emerald-500 ${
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
              </button>
              <button
                type="button"
                onClick={onOpenSettings}
                aria-label="Ouvrir les paramètres"
                title="Paramètres (émulation VIM, modes Apprentissage & Entraînement, sons)"
                className="relative inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-700 transition-colors hover:bg-slate-100 hover:text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 dark:hover:text-white"
              >
                <Settings className="h-4 w-4" />
                {(learningMode || trainingMode) && (
                  <span
                    aria-hidden="true"
                    className="absolute right-1 top-1 h-1.5 w-1.5 rounded-full bg-emerald-500 lg:hidden"
                  />
                )}
              </button>
              <button
                type="button"
                onClick={onToggleTheme}
                aria-label={isDark ? 'Passer en mode clair' : 'Passer en mode sombre'}
                title={isDark ? 'Passer en mode clair' : 'Passer en mode sombre'}
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-700 transition-colors hover:bg-slate-100 hover:text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500 dark:border-slate-700 dark:bg-slate-800 dark:text-amber-300 dark:hover:bg-slate-700 dark:hover:text-amber-200"
              >
                {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </button>
            </div>

            {/* Always-Visible Primary CTA: Examen */}
            <LearningSpotlight
              enabled={learningMode}
              title="Examen Blanc chronométré"
              badgeLabel="Examen"
              description="Lancez un QCM complet chronométré pour tester vos acquis GNU/Linux sur l'ensemble du programme et obtenir une note détaillée."
              tip="Consultez aussi vos badges débloqués dans le menu ou avec l'icône trophée."
              placement="bottom"
              align="right"
            >
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenExam();
                }}
                className="inline-flex h-8 shrink-0 items-center gap-1 rounded-lg bg-sky-600 px-2.5 text-xs font-semibold text-white whitespace-nowrap shadow-xs transition-colors hover:bg-sky-700 focus:outline-none focus:ring-2 focus:ring-sky-500 focus:ring-offset-2 sm:h-9 sm:gap-2 sm:px-3.5 sm:text-sm dark:focus:ring-offset-slate-900"
              >
                <Award className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" />
                <span className="lg:hidden">Examen</span>
                <span className="hidden lg:inline">Examen Blanc</span>
              </button>
            </LearningSpotlight>

            {/* Mobile Collapsible Hamburger Menu Trigger */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-nav-drawer"
              aria-label={mobileMenuOpen ? 'Fermer le menu' : 'Ouvrir le menu'}
              className={`relative inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border transition-colors focus:outline-none focus:ring-2 focus:ring-sky-500 md:hidden ${
                mobileMenuOpen
                  ? 'border-sky-500 bg-sky-50 text-sky-700 dark:border-sky-600 dark:bg-sky-950/60 dark:text-sky-300'
                  : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
              {!mobileMenuOpen && (learningMode || trainingMode) && (
                <span
                  aria-hidden="true"
                  className="absolute right-1 top-1 h-1.5 w-1.5 rounded-full bg-emerald-500"
                />
              )}
            </button>
          </div>
        </div>

        {/* Mobile Collapsible Drawer for Secondary Tabs & Quick Preferences */}
        <AnimatePresence initial={false}>
          {mobileMenuOpen && (
            <motion.div
              id="mobile-nav-drawer"
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.16 }}
              className="overflow-hidden border-t border-slate-200 bg-slate-50/95 md:hidden dark:border-slate-800 dark:bg-slate-900/95"
            >
              <div className="app-main-container space-y-3 py-3">
                {/* Scrollable & flex-wrap secondary navigation tabs */}
                <div className="space-y-1.5">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400 dark:text-slate-500">
                    Sections complémentaires
                  </p>
                  <nav
                    aria-label="Navigation secondaire mobile"
                    className="terminal-scroll flex flex-wrap items-center gap-1.5 overflow-x-auto pb-0.5"
                  >
                    {SECONDARY_MOBILE_ITEMS.map((item) => {
                      const Icon = item.icon;
                      const isActive = activeTab === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => handleSelectAndClose(item.id)}
                          className={`inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                            isActive
                              ? 'border-sky-300 bg-sky-50 text-sky-700 dark:border-sky-700 dark:bg-sky-500/15 dark:text-sky-300'
                              : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
                          }`}
                        >
                          <Icon
                            className={`h-3.5 w-3.5 ${
                              isActive ? 'text-sky-600 dark:text-sky-400' : 'text-slate-400 dark:text-slate-500'
                            }`}
                          />
                          <span>{item.label}</span>
                        </button>
                      );
                    })}
                  </nav>
                </div>

                {/* Quick Actions & Preferences Grid */}
                <div className="grid grid-cols-2 gap-2 border-t border-slate-200/80 pt-2.5 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      onOpenBadges();
                    }}
                    className="inline-flex min-h-[38px] items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <Trophy className="h-3.5 w-3.5 text-amber-500 dark:text-amber-400" />
                      <span>Badges</span>
                    </span>
                    <span className="font-mono text-[11px] text-slate-500 tabular-nums dark:text-slate-400">
                      {unlockedBadgesCount}/{totalBadgesCount}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      onOpenSettings();
                    }}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                  >
                    <Settings className="h-3.5 w-3.5 text-slate-500 dark:text-slate-400" />
                    <span>Paramètres & VIM</span>
                  </button>

                  <button
                    type="button"
                    onClick={onToggleTrainingMode}
                    aria-pressed={trainingMode}
                    className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                      trainingMode
                        ? 'border-emerald-400 bg-emerald-50 text-emerald-800 dark:border-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-200'
                        : 'border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                    }`}
                  >
                    <Target
                      className={`h-3.5 w-3.5 shrink-0 ${
                        trainingMode ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400'
                      }`}
                    />
                    <span className="truncate">Mode Entraînement</span>
                  </button>

                  <button
                    type="button"
                    onClick={onToggleLearningMode}
                    aria-pressed={learningMode}
                    className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                      learningMode
                        ? 'border-amber-400 bg-amber-50 text-amber-800 dark:border-amber-600 dark:bg-amber-950/60 dark:text-amber-200'
                        : 'border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                    }`}
                  >
                    <GraduationCap
                      className={`h-3.5 w-3.5 shrink-0 ${
                        learningMode ? 'text-amber-600 dark:text-amber-400' : 'text-sky-600 dark:text-sky-400'
                      }`}
                    />
                    <span className="truncate">Apprentissage</span>
                  </button>

                  <button
                    type="button"
                    onClick={onToggleTheme}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                  >
                    {isDark ? (
                      <>
                        <Sun className="h-3.5 w-3.5 text-amber-300" />
                        <span>Mode clair</span>
                      </>
                    ) : (
                      <>
                        <Moon className="h-3.5 w-3.5 text-slate-600" />
                        <span>Mode sombre</span>
                      </>
                    )}
                  </button>

                  <div className="flex items-center justify-end">
                    <PWAInstallButton />
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* Mobile Fixed Bottom Thumb-Zone Navigation */}
      <nav
        aria-label="Navigation mobile"
        className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-6 border-t border-slate-200 bg-white/95 backdrop-blur pb-safe md:hidden dark:border-slate-800 dark:bg-slate-900/95"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelectAndClose(item.id)}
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
