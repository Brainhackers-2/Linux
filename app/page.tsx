'use client';

import React, {
  useState,
  useCallback,
  useMemo,
  useEffect,
  useRef,
  useSyncExternalStore,
} from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ArrowRight, BookOpen, Terminal as TerminalIcon, CheckSquare, Sparkles, Trophy, X } from 'lucide-react';
import TopNav, { AppTab } from '@/components/TopNav';
import LinuxTerminal, { TerminalEntry } from '@/components/LinuxTerminal';
import DailyChallengeCard from '@/components/DailyChallengeCard';
import UserStatsBar from '@/components/UserStatsBar';
import CourseReader from '@/components/CourseReader';
import ExercisesWorkbench from '@/components/ExercisesWorkbench';
import CommandAtlas from '@/components/CommandAtlas';
import SimulatorsView from '@/components/SimulatorsView';
import ExamModal from '@/components/ExamModal';
import BadgesModal from '@/components/BadgesModal';
import DuelModal from '@/components/DuelModal';
import AssistantPanel, {
  AssistantContext,
  AssistantMessage,
} from '@/components/AssistantPanel';
import {
  createInitialVfs,
  executeCommandLine,
  cancelPendingAuth,
  VfsState,
} from '@/lib/linux/vfs';
import { useThemeMode, applyThemeToDom } from '@/lib/theme';
import { EXERCISE_SERIES } from '@/lib/data/exercises';
import { COURSE_MODULES } from '@/lib/data/courses';
import {
  BADGE_DEFINITIONS,
  BadgeDefinition,
  evaluateBadges,
} from '@/lib/data/badges';
import {
  getDailyChallengeForDate,
  getMsUntilNextDay,
  formatCountdown,
} from '@/lib/data/dailyChallenge';
import {
  subscribeUserStats,
  getUserStatsSnapshot,
  getServerUserStatsSnapshot,
  recordSuccessfulCommand,
  addTerminalSeconds,
  flushUserStats,
} from '@/lib/stats';

function subscribeClock(callback: () => void) {
  const id = setInterval(callback, 1000);
  return () => clearInterval(id);
}

function getClientSecondSnapshot(): number {
  return Math.floor(Date.now() / 1000) * 1000;
}

function getServerSecondSnapshot(): number {
  return 0;
}

let solvedDailyCache: string | null = null;
const solvedDailyListeners = new Set<() => void>();

function subscribeDailySolved(cb: () => void) {
  solvedDailyListeners.add(cb);
  return () => {
    solvedDailyListeners.delete(cb);
  };
}

function getDailySolvedSnapshot(): string | null {
  if (typeof window === 'undefined') return null;
  if (solvedDailyCache === null) {
    try {
      solvedDailyCache = window.localStorage.getItem('linuxlab-daily-solved-date') || '';
    } catch {
      solvedDailyCache = '';
    }
  }
  return solvedDailyCache || null;
}

function getServerDailySolvedSnapshot(): string | null {
  return null;
}

function markDailySolvedInStore(dateKey: string) {
  solvedDailyCache = dateKey;
  try {
    window.localStorage.setItem('linuxlab-daily-solved-date', dateKey);
  } catch {
    // ignore storage errors
  }
  solvedDailyListeners.forEach((cb) => cb());
}

const INITIAL_LIA_WELCOME: AssistantMessage = {
  id: 'lia-welcome',
  role: 'assistant',
  content:
    "Bonjour ! Je suis **Lia**, votre expert GNU/Linux.\n\nJe connais tout votre programme (cours de M. Sow, système/inodes/processus, TP0, TP PROJET, recherche `find`/`grep`, permissions & comptes) et je vois votre terminal en direct.\n\nPosez-moi une question sur une notion, demandez-moi de débloquer un exercice ou de vous générer un nouveau défi sur mesure !",
};

function getPromptForHistory(state: VfsState): string {
  const home = state.env.HOME || `/home/${state.currentUser}`;
  const shortDir =
    state.cwd === home
      ? '~'
      : state.cwd === '/'
        ? '/'
        : state.cwd.split('/').filter(Boolean).pop() || state.cwd;
  const symbol = state.currentUser === 'root' ? '#' : '$';
  return `[${state.currentUser}@linuxlab ${shortDir}]${symbol}`;
}

export default function HomePage() {
  const [theme, toggleTheme] = useThemeMode();
  const [activeTab, setActiveTab] = useState<AppTab>('terminal');
  const [vfs, setVfs] = useState<VfsState>(() => ({
    ...createInitialVfs(),
    history: ['uname -s && ls'],
  }));
  const [entries, setEntries] = useState<TerminalEntry[]>([
    {
      id: 'welcome',
      prompt: '[etudiant@linuxlab ~]$',
      command: 'uname -s && ls',
      output: 'Linux\nDesktop/  Dossier1/  Dossier2/  Dossier3/  app.php  carnet-adresse  globbing/  notes.php  test.txt',
    },
  ]);
  const [solvedStepIds, setSolvedStepIds] = useState<string[]>([]);
  const [exploredModuleIds, setExploredModuleIds] = useState<string[]>([]);
  const [completedModules, setCompletedModules] = useState<string[]>([]);
  const [hasUsedRoot, setHasUsedRoot] = useState(false);
  const [prefillCommand, setPrefillCommand] = useState<string | null>(null);
  const [examOpen, setExamOpen] = useState(false);
  const [badgesOpen, setBadgesOpen] = useState(false);
  const [duelOpen, setDuelOpen] = useState(false);
  const [badgeToast, setBadgeToast] = useState<BadgeDefinition | null>(null);
  const [terminalFocusSignal, setTerminalFocusSignal] = useState(0);
  const [assistantOpen, setAssistantOpen] = useState(false);
  const [liaMessages, setLiaMessages] = useState<AssistantMessage[]>([INITIAL_LIA_WELCOME]);
  const [liaLoading, setLiaLoading] = useState(false);
  const [liaError, setLiaError] = useState<string | null>(null);
  const [liaExerciseMeta, setLiaExerciseMeta] = useState<{ title?: string; prompt?: string }>({});
  const [selectionAsk, setSelectionAsk] = useState<{
    text: string;
    top: number;
    left: number;
  } | null>(null);
  const selectionBtnRef = useRef<HTMLButtonElement>(null);
  const prevUnlockedRef = useRef<Set<string>>(new Set());
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const userStats = useSyncExternalStore(
    subscribeUserStats,
    getUserStatsSnapshot,
    getServerUserStatsSnapshot
  );

  const clockMs = useSyncExternalStore(
    subscribeClock,
    getClientSecondSnapshot,
    getServerSecondSnapshot
  );
  const solvedDailyKey = useSyncExternalStore(
    subscribeDailySolved,
    getDailySolvedSnapshot,
    getServerDailySolvedSnapshot
  );

  const dailyChallenge = useMemo(() => {
    if (clockMs === 0) return null;
    return getDailyChallengeForDate(new Date(clockMs));
  }, [clockMs]);

  const dailyCountdown = useMemo(() => {
    if (clockMs === 0) return '--h --m --s';
    return formatCountdown(getMsUntilNextDay(new Date(clockMs)));
  }, [clockMs]);

  const isDailySolved = Boolean(
    dailyChallenge && solvedDailyKey === dailyChallenge.dateKey
  );

  useEffect(() => {
    applyThemeToDom(theme);
  }, [theme]);

  useEffect(() => {
    const handleMouseUp = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          selectionBtnRef.current?.contains(target))
      ) {
        return;
      }

      const sel = window.getSelection();
      if (!sel || sel.isCollapsed) {
        setSelectionAsk(null);
        return;
      }

      const selectedText = sel.toString().replace(/\s+/g, ' ').trim();
      if (selectedText.length < 2 || selectedText.length > 140) {
        setSelectionAsk(null);
        return;
      }

      if (sel.rangeCount === 0) return;
      const rect = sel.getRangeAt(0).getBoundingClientRect();
      if (rect.width === 0 && rect.height === 0) {
        setSelectionAsk(null);
        return;
      }

      const top = rect.top > 56 ? rect.top - 44 : rect.bottom + 8;
      const left = Math.min(
        window.innerWidth - 260,
        Math.max(12, rect.left + rect.width / 2 - 110)
      );

      setSelectionAsk({ text: selectedText, top, left });
    };

    const handleMouseDown = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (selectionBtnRef.current && target && selectionBtnRef.current.contains(target)) {
        return;
      }
      setSelectionAsk(null);
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSelectionAsk(null);
        setAssistantOpen((prev) => !prev);
        return;
      }
      if (e.key === 'Escape') {
        setSelectionAsk(null);
        setBadgesOpen(false);
        setExamOpen(false);
        setDuelOpen(false);
        setAssistantOpen(false);
      }
    };

    document.addEventListener('mouseup', handleMouseUp);
    document.addEventListener('mousedown', handleMouseDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mouseup', handleMouseUp);
      document.removeEventListener('mousedown', handleMouseDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  useEffect(() => {
    const isTerminalContext = activeTab === 'terminal' || activeTab === 'exercices' || duelOpen;
    if (!isTerminalContext) return;

    const timer = setInterval(() => {
      if (document.visibilityState === 'visible') {
        addTerminalSeconds(1);
      }
    }, 1000);

    const handleVisibilityOrUnload = () => {
      flushUserStats();
    };
    window.addEventListener('pagehide', handleVisibilityOrUnload);
    document.addEventListener('visibilitychange', handleVisibilityOrUnload);

    return () => {
      clearInterval(timer);
      flushUserStats();
      window.removeEventListener('pagehide', handleVisibilityOrUnload);
      document.removeEventListener('visibilitychange', handleVisibilityOrUnload);
    };
  }, [activeTab, duelOpen]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const totalSteps = useMemo(
    () => EXERCISE_SERIES.reduce((acc, s) => acc + s.steps.length, 0),
    []
  );

  const seriesStepsMap = useMemo(() => {
    const map: Record<string, string[]> = {};
    for (const s of EXERCISE_SERIES) {
      map[s.id] = s.steps.map((st) => st.id);
    }
    return map;
  }, []);

  const evaluatedBadges = useMemo(
    () =>
      evaluateBadges(
        {
          solvedStepIds,
          exploredModuleIds,
          completedModuleIds: completedModules,
          hasUsedRoot,
          totalSteps,
          totalModules: COURSE_MODULES.length,
        },
        seriesStepsMap
      ),
    [solvedStepIds, exploredModuleIds, completedModules, hasUsedRoot, totalSteps, seriesStepsMap]
  );

  const unlockedBadgesCount = useMemo(
    () => evaluatedBadges.filter((b) => b.unlocked).length,
    [evaluatedBadges]
  );

  const triggerBadgeCheck = useCallback(
    (
      nextSolved: string[],
      nextExplored: string[],
      nextCompleted: string[],
      nextRoot: boolean
    ) => {
      const nextEval = evaluateBadges(
        {
          solvedStepIds: nextSolved,
          exploredModuleIds: nextExplored,
          completedModuleIds: nextCompleted,
          hasUsedRoot: nextRoot,
          totalSteps,
          totalModules: COURSE_MODULES.length,
        },
        seriesStepsMap
      );
      const newlyUnlocked = nextEval.filter(
        (item) => item.unlocked && !prevUnlockedRef.current.has(item.badge.id)
      );
      prevUnlockedRef.current = new Set(
        nextEval.filter((item) => item.unlocked).map((item) => item.badge.id)
      );
      if (newlyUnlocked.length > 0) {
        setBadgeToast(newlyUnlocked[0].badge);
        if (toastTimerRef.current) {
          clearTimeout(toastTimerRef.current);
        }
        toastTimerRef.current = setTimeout(() => {
          setBadgeToast(null);
        }, 4500);
      }
    },
    [seriesStepsMap, totalSteps]
  );

  const handleSelectTab = useCallback(
    (tab: AppTab) => {
      setActiveTab(tab);
      if (tab === 'cours' && COURSE_MODULES.length > 0) {
        const firstId = COURSE_MODULES[0].id;
        if (!exploredModuleIds.includes(firstId)) {
          const nextExplored = [...exploredModuleIds, firstId];
          setExploredModuleIds(nextExplored);
          triggerBadgeCheck(solvedStepIds, nextExplored, completedModules, hasUsedRoot);
        }
      }
    },
    [exploredModuleIds, solvedStepIds, completedModules, hasUsedRoot, triggerBadgeCheck]
  );

  const handleExploreModule = useCallback(
    (moduleId: string) => {
      if (exploredModuleIds.includes(moduleId)) return;
      const nextExplored = [...exploredModuleIds, moduleId];
      setExploredModuleIds(nextExplored);
      triggerBadgeCheck(solvedStepIds, nextExplored, completedModules, hasUsedRoot);
    },
    [exploredModuleIds, solvedStepIds, completedModules, hasUsedRoot, triggerBadgeCheck]
  );

  const handleExecuteCommand = useCallback(
    (rawCommand: string) => {
      const activeAuth = vfs.pendingAuth;
      const promptUsed = activeAuth ? activeAuth.prompt : getPromptForHistory(vfs);
      const res = executeCommandLine(rawCommand, vfs);

      if (res.clear) {
        setEntries([]);
      } else {
        setEntries((prev) => [
          ...prev,
          {
            id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            prompt: promptUsed,
            command: activeAuth ? (rawCommand.length > 0 ? '••••••••' : '') : rawCommand,
            output: res.output,
            error: res.error,
          },
        ]);
      }

      setVfs(res.nextState);

      if (!activeAuth && !res.error && rawCommand.trim().length > 0) {
        recordSuccessfulCommand(1);
      }

      const nextRoot = hasUsedRoot || res.nextState.currentUser === 'root';
      if (nextRoot && !hasUsedRoot) {
        setHasUsedRoot(true);
      }

      // Evaluate live exercise validations
      const cmdForValidation = activeAuth ? activeAuth.pendingCommand || '' : rawCommand;
      const newlySolved: string[] = [];
      for (const series of EXERCISE_SERIES) {
        for (const step of series.steps) {
          if (step.validate && step.validate(res.nextState, cmdForValidation)) {
            newlySolved.push(step.id);
          }
        }
      }
      if (newlySolved.length > 0) {
        const nextSolved = Array.from(new Set([...solvedStepIds, ...newlySolved]));
        setSolvedStepIds(nextSolved);
        triggerBadgeCheck(nextSolved, exploredModuleIds, completedModules, nextRoot);
      } else if (nextRoot !== hasUsedRoot) {
        triggerBadgeCheck(solvedStepIds, exploredModuleIds, completedModules, nextRoot);
      }

      if (
        dailyChallenge &&
        solvedDailyKey !== dailyChallenge.dateKey &&
        dailyChallenge.challenge.validate(res.nextState, cmdForValidation)
      ) {
        markDailySolvedInStore(dailyChallenge.dateKey);
      }

      return res.nextState;
    },
    [
      vfs,
      hasUsedRoot,
      solvedStepIds,
      exploredModuleIds,
      completedModules,
      triggerBadgeCheck,
      dailyChallenge,
      solvedDailyKey,
    ]
  );

  const handleCancelAuth = useCallback(() => {
    if (!vfs.pendingAuth) return;
    const promptUsed = vfs.pendingAuth.prompt;
    const res = cancelPendingAuth(vfs);
    setEntries((prev) => [
      ...prev,
      {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        prompt: promptUsed,
        command: '^C',
        output: '',
      },
    ]);
    setVfs(res.nextState);
  }, [vfs]);

  const handleClearTerminal = useCallback(() => {
    setEntries([]);
  }, []);

  const handleResetVfs = useCallback(() => {
    setVfs(createInitialVfs());
    setEntries([
      {
        id: `reset-${Date.now()}`,
        prompt: '[etudiant@linuxlab ~]$',
        command: 'echo "Système de fichiers réinitialisé"',
        output: 'Système de fichiers réinitialisé',
      },
    ]);
  }, []);

  const handleToggleStepSolved = useCallback(
    (stepId: string) => {
      const nextSolved = solvedStepIds.includes(stepId)
        ? solvedStepIds.filter((id) => id !== stepId)
        : [...solvedStepIds, stepId];
      setSolvedStepIds(nextSolved);
      triggerBadgeCheck(nextSolved, exploredModuleIds, completedModules, hasUsedRoot);
    },
    [solvedStepIds, exploredModuleIds, completedModules, hasUsedRoot, triggerBadgeCheck]
  );

  const handleToggleModuleComplete = useCallback(
    (moduleId: string) => {
      const nextCompleted = completedModules.includes(moduleId)
        ? completedModules.filter((id) => id !== moduleId)
        : [...completedModules, moduleId];
      setCompletedModules(nextCompleted);

      let nextExplored = exploredModuleIds;
      if (!exploredModuleIds.includes(moduleId)) {
        nextExplored = [...exploredModuleIds, moduleId];
        setExploredModuleIds(nextExplored);
      }
      triggerBadgeCheck(solvedStepIds, nextExplored, nextCompleted, hasUsedRoot);
    },
    [completedModules, exploredModuleIds, solvedStepIds, hasUsedRoot, triggerBadgeCheck]
  );

  const handleRunFromReference = useCallback(
    (command: string) => {
      handleSelectTab('terminal');
      setPrefillCommand(command);
      handleExecuteCommand(command);
      setPrefillCommand(null);
    },
    [handleSelectTab, handleExecuteCommand]
  );

  const handleConsumePrefill = useCallback(() => {
    setPrefillCommand(null);
  }, []);

  const lastEntry = entries[entries.length - 1];
  const assistantContext: AssistantContext = useMemo(
    () => ({
      activeTab,
      currentCwd: vfs.cwd,
      currentUser: vfs.currentUser,
      activeExerciseTitle: liaExerciseMeta.title,
      activeExercisePrompt: liaExerciseMeta.prompt,
      lastCommand: lastEntry?.command,
      lastError: lastEntry?.error,
    }),
    [activeTab, vfs.cwd, vfs.currentUser, liaExerciseMeta, lastEntry]
  );

  const sendLiaMessage = useCallback(
    async (text: string, overrideMeta?: { title?: string; prompt?: string }) => {
      const clean = text.trim();
      if (!clean || liaLoading) return;

      setLiaError(null);
      const userMsg: AssistantMessage = {
        id: `u-${Date.now()}`,
        role: 'user',
        content: clean,
      };
      const nextHistory = [...liaMessages, userMsg];
      setLiaMessages(nextHistory);
      setLiaLoading(true);

      const ctxToSend: AssistantContext = {
        ...assistantContext,
        activeExerciseTitle: overrideMeta?.title ?? assistantContext.activeExerciseTitle,
        activeExercisePrompt: overrideMeta?.prompt ?? assistantContext.activeExercisePrompt,
      };

      try {
        const apiMessages = nextHistory
          .filter((m) => m.id !== 'lia-welcome')
          .map((m) => ({ role: m.role, content: m.content }));

        const res = await fetch('/api/assistant', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            messages: apiMessages,
            context: ctxToSend,
          }),
        });

        const data = (await res.json().catch(() => ({}))) as {
          reply?: string;
          error?: string;
        };

        if (!res.ok || !data.reply) {
          setLiaError(
            data.error || `Erreur serveur lors de la réponse de Lia (HTTP ${res.status}).`
          );
        } else {
          setLiaMessages((prev) => [
            ...prev,
            {
              id: `a-${Date.now()}`,
              role: 'assistant',
              content: data.reply!,
            },
          ]);
        }
      } catch {
        setLiaError('Impossible de contacter le serveur LinuxLab.');
      } finally {
        setLiaLoading(false);
      }
    },
    [assistantContext, liaLoading, liaMessages]
  );

  const handleAskLia = useCallback(
    (question: string, meta?: { title: string; prompt: string }) => {
      setLiaExerciseMeta(meta || {});
      setAssistantOpen(true);
      void sendLiaMessage(question, meta);
    },
    [sendLiaMessage]
  );

  const handleRunFromLia = useCallback(
    (command: string) => {
      if (activeTab !== 'terminal' && activeTab !== 'exercices') {
        setActiveTab('terminal');
      }
      handleExecuteCommand(command);
      setAssistantOpen(false);
    },
    [activeTab, handleExecuteCommand]
  );

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 transition-colors dark:bg-slate-950 dark:text-slate-100">
      <TopNav
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        onOpenExam={() => setExamOpen(true)}
        onOpenBadges={() => setBadgesOpen(true)}
        solvedCount={solvedStepIds.length}
        totalSteps={totalSteps}
        unlockedBadgesCount={unlockedBadgesCount}
        totalBadgesCount={BADGE_DEFINITIONS.length}
        theme={theme}
        onToggleTheme={toggleTheme}
      />

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 space-y-6">
        {/* Compact Hero Header */}
        <section className="rounded-xl border border-slate-200 bg-white px-6 py-5 transition-colors dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-3xl space-y-1.5">
              <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-slate-100">
                Maîtrisez GNU/Linux de la ligne de commande au noyau
              </h1>
              <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                Tout votre programme réuni dans un environnement pratique : terminal Bash simulé, {COURSE_MODULES.length} modules de cours détaillés, {EXERCISE_SERIES.length} séries de TP auto-corrigés et simulateurs visuels.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => handleSelectTab('exercices')}
                className="inline-flex items-center gap-2 rounded-lg bg-sky-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-sky-700"
              >
                <CheckSquare className="h-4 w-4" />
                <span>Faire les TP notés</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => handleSelectTab('cours')}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                <BookOpen className="h-4 w-4 text-sky-600 dark:text-sky-400" />
                <span>Lire les cours</span>
              </button>
            </div>
          </div>
        </section>

        {/* Active Workspace View */}
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.16 }}
          >
            {activeTab === 'terminal' && (
              <div className="space-y-4">
                <UserStatsBar
                  stats={userStats}
                  onOpenDuel={() => setDuelOpen(true)}
                />

                <DailyChallengeCard
                  daily={dailyChallenge}
                  countdown={dailyCountdown}
                  isSolved={isDailySolved}
                  currentUser={vfs.currentUser}
                  isAuthPending={Boolean(vfs.pendingAuth)}
                  onExecuteQuick={(cmd) => {
                    handleExecuteCommand(cmd);
                    setTerminalFocusSignal((n) => n + 1);
                  }}
                  onFocusTerminal={() => setTerminalFocusSignal((n) => n + 1)}
                  onPassRoot={() => {
                    handleExecuteCommand('su -');
                    setTerminalFocusSignal((n) => n + 1);
                  }}
                  onAskLia={handleAskLia}
                />

                <div className="flex flex-wrap items-center justify-between gap-2 px-1">
                  <div className="flex items-center gap-2 text-sm font-medium text-slate-700 dark:text-slate-200">
                    <TerminalIcon className="h-4 w-4 text-sky-600 dark:text-sky-400" />
                    <span>Laboratoire Terminal Interactif</span>
                    <span className="text-slate-400 dark:text-slate-600">·</span>
                    <span className="text-xs text-slate-500 dark:text-slate-400">
                      Pré-chargé avec ~/Desktop/tuto.txt, ~/carnet-adresse, ~/globbing/, /etc/passwd, /dev/*.C
                    </span>
                  </div>
                </div>
                <LinuxTerminal
                  vfs={vfs}
                  entries={entries}
                  onExecute={handleExecuteCommand}
                  onCancelAuth={handleCancelAuth}
                  onClear={handleClearTerminal}
                  onReset={handleResetVfs}
                  prefillCommand={prefillCommand}
                  onConsumePrefill={handleConsumePrefill}
                  onAskLia={handleAskLia}
                  disableGlobalShortcuts={assistantOpen || examOpen || badgesOpen || duelOpen}
                  focusSignal={terminalFocusSignal}
                  activePromptBanner={
                    dailyChallenge
                      ? `Défi du jour (${dailyChallenge.challenge.categoryLabel}) : ${dailyChallenge.challenge.prompt}`
                      : undefined
                  }
                />
              </div>
            )}

            {activeTab === 'cours' && (
              <CourseReader
                completedModules={completedModules}
                exploredModuleIds={exploredModuleIds}
                onExploreModule={handleExploreModule}
                onToggleComplete={handleToggleModuleComplete}
                onRunInTerminal={handleRunFromReference}
                onAskLia={handleAskLia}
              />
            )}

            {activeTab === 'exercices' && (
              <ExercisesWorkbench
                vfs={vfs}
                entries={entries}
                solvedStepIds={solvedStepIds}
                onExecute={handleExecuteCommand}
                onCancelAuth={handleCancelAuth}
                onClear={handleClearTerminal}
                onReset={handleResetVfs}
                onToggleStepSolved={handleToggleStepSolved}
                onAskLia={handleAskLia}
                disableGlobalShortcuts={assistantOpen || examOpen || badgesOpen || duelOpen}
              />
            )}

            {activeTab === 'commandes' && (
              <CommandAtlas
                onRunInTerminal={handleRunFromReference}
                onAskLia={handleAskLia}
              />
            )}

            {activeTab === 'simulateurs' && (
              <SimulatorsView
                onRunInTerminal={handleRunFromReference}
                onAskLia={handleAskLia}
                disableGlobalShortcuts={assistantOpen || examOpen || badgesOpen || duelOpen}
              />
            )}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Badge Unlock Toast */}
      <AnimatePresence>
        {badgeToast && (
          <motion.div
            initial={{ opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.96 }}
            transition={{ duration: 0.2 }}
            className="fixed bottom-5 left-5 z-50 flex max-w-sm items-center gap-3 rounded-xl border border-emerald-300 bg-white p-3.5 shadow-xl dark:border-emerald-700/80 dark:bg-slate-900"
          >
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-amber-100 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400">
              <Trophy className="h-5 w-5" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-emerald-700 dark:text-emerald-400">
                Nouveau badge débloqué
              </p>
              <p className="truncate font-display text-sm font-bold text-slate-900 dark:text-slate-100">
                {badgeToast.title}
              </p>
              <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                {badgeToast.subtitle}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setBadgeToast(null);
                setBadgesOpen(true);
              }}
              className="shrink-0 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
            >
              Voir
            </button>
            <button
              type="button"
              onClick={() => setBadgeToast(null)}
              aria-label="Fermer la notification"
              className="shrink-0 rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
            >
              <X className="h-4 w-4" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Floating Lia Expert AI Launcher */}
      <button
        type="button"
        onClick={() => setAssistantOpen(true)}
        className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white shadow-lg transition-transform hover:-translate-y-0.5 hover:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500 dark:border-slate-700 dark:bg-slate-800 dark:hover:bg-slate-700"
      >
        <Sparkles className="h-4 w-4 text-sky-400" />
        <span>Demander à Lia</span>
        <kbd className="rounded border border-slate-700 bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] text-sky-300 dark:border-slate-600 dark:bg-slate-900">
          Ctrl+K
        </kbd>
      </button>

      <AssistantPanel
        isOpen={assistantOpen}
        onClose={() => setAssistantOpen(false)}
        context={assistantContext}
        messages={liaMessages}
        loading={liaLoading}
        errorMsg={liaError}
        onSendMessage={(txt) => void sendLiaMessage(txt)}
        onResetChat={() => {
          setLiaMessages([INITIAL_LIA_WELCOME]);
          setLiaError(null);
        }}
        onRunInTerminal={handleRunFromLia}
      />

      {/* Global Selection-to-Lia Floating Trigger */}
      {selectionAsk && (
        <button
          ref={selectionBtnRef}
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => {
            const snippet = selectionAsk.text;
            setSelectionAsk(null);
            window.getSelection()?.removeAllRanges();
            handleAskLia(
              `Explique-moi clairement ce que fait ou signifie « ${snippet} » sous GNU/Linux : rôle, syntaxe, exemples concrets et piège d'examen éventuel.`,
              { title: 'Sélection directe', prompt: snippet }
            );
          }}
          style={{ top: selectionAsk.top, left: selectionAsk.left }}
          className="fixed z-[70] inline-flex max-w-[250px] items-center gap-1.5 rounded-lg border border-sky-500/40 bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white shadow-xl transition-transform hover:scale-[1.02] hover:bg-slate-800"
        >
          <Sparkles className="h-3.5 w-3.5 shrink-0 text-sky-400" />
          <span className="truncate">Expliquer « {selectionAsk.text} »</span>
        </button>
      )}

      <ExamModal
        isOpen={examOpen}
        onClose={() => setExamOpen(false)}
        onGoToCourses={() => handleSelectTab('cours')}
        onAskLia={handleAskLia}
      />

      <BadgesModal
        isOpen={badgesOpen}
        onClose={() => setBadgesOpen(false)}
        evaluatedBadges={evaluatedBadges}
        solvedCount={solvedStepIds.length}
        totalSteps={totalSteps}
        exploredCount={exploredModuleIds.length}
        totalModules={COURSE_MODULES.length}
        onNavigateTab={(tab) => handleSelectTab(tab)}
      />

      <DuelModal
        isOpen={duelOpen}
        onClose={() => setDuelOpen(false)}
        onCommandSuccess={() => recordSuccessfulCommand(1)}
        onAskLia={handleAskLia}
      />
    </div>
  );
}
