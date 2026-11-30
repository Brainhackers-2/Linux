'use client';

import React, { useState, useCallback, useMemo, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ArrowRight, BookOpen, Terminal as TerminalIcon, CheckSquare, Sparkles } from 'lucide-react';
import TopNav, { AppTab } from '@/components/TopNav';
import LinuxTerminal, { TerminalEntry } from '@/components/LinuxTerminal';
import CourseReader from '@/components/CourseReader';
import ExercisesWorkbench from '@/components/ExercisesWorkbench';
import CommandAtlas from '@/components/CommandAtlas';
import SimulatorsView from '@/components/SimulatorsView';
import ExamModal from '@/components/ExamModal';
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
import { EXERCISE_SERIES } from '@/lib/data/exercises';
import { COURSE_MODULES } from '@/lib/data/courses';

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
  const [activeTab, setActiveTab] = useState<AppTab>('terminal');
  const [vfs, setVfs] = useState<VfsState>(() => createInitialVfs());
  const [entries, setEntries] = useState<TerminalEntry[]>([
    {
      id: 'welcome',
      prompt: '[etudiant@linuxlab ~]$',
      command: 'uname -s && ls',
      output: 'Linux\nDesktop/  Dossier1/  Dossier2/  Dossier3/  app.php  carnet-adresse  globbing/  notes.php  test.txt',
    },
  ]);
  const [solvedStepIds, setSolvedStepIds] = useState<string[]>([]);
  const [completedModules, setCompletedModules] = useState<string[]>([]);
  const [prefillCommand, setPrefillCommand] = useState<string | null>(null);
  const [examOpen, setExamOpen] = useState(false);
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
      if (e.key === 'Escape') {
        setSelectionAsk(null);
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

  const totalSteps = useMemo(
    () => EXERCISE_SERIES.reduce((acc, s) => acc + s.steps.length, 0),
    []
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
        setSolvedStepIds((prev) => Array.from(new Set([...prev, ...newlySolved])));
      }

      return res.nextState;
    },
    [vfs]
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

  const handleToggleStepSolved = useCallback((stepId: string) => {
    setSolvedStepIds((prev) =>
      prev.includes(stepId) ? prev.filter((id) => id !== stepId) : [...prev, stepId]
    );
  }, []);

  const handleToggleModuleComplete = useCallback((moduleId: string) => {
    setCompletedModules((prev) =>
      prev.includes(moduleId)
        ? prev.filter((id) => id !== moduleId)
        : [...prev, moduleId]
    );
  }, []);

  const handleRunFromReference = useCallback(
    (command: string) => {
      setActiveTab('terminal');
      setPrefillCommand(command);
      handleExecuteCommand(command);
      setPrefillCommand(null);
    },
    [handleExecuteCommand]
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
          setLiaError(data.error || 'Erreur lors de la réponse de Lia.');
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
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <TopNav
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onOpenExam={() => setExamOpen(true)}
        solvedCount={solvedStepIds.length}
        totalSteps={totalSteps}
      />

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 space-y-6">
        {/* Compact Hero Header */}
        <section className="rounded-xl border border-slate-200 bg-white px-6 py-5">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-3xl space-y-1.5">
              <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                Maîtrisez GNU/Linux de la ligne de commande au noyau
              </h1>
              <p className="text-sm leading-relaxed text-slate-600">
                Tout votre programme réuni dans un environnement pratique : terminal Bash simulé, {COURSE_MODULES.length} modules de cours détaillés, {EXERCISE_SERIES.length} séries de TP auto-corrigés et simulateurs visuels.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => setActiveTab('exercices')}
                className="inline-flex items-center gap-2 rounded-lg bg-sky-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-sky-700"
              >
                <CheckSquare className="h-4 w-4" />
                <span>Faire les TP notés</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('cours')}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50"
              >
                <BookOpen className="h-4 w-4 text-sky-600" />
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
                <div className="flex flex-wrap items-center justify-between gap-2 px-1">
                  <div className="flex items-center gap-2 text-sm font-medium text-slate-700">
                    <TerminalIcon className="h-4 w-4 text-sky-600" />
                    <span>Laboratoire Terminal Interactif</span>
                    <span className="text-slate-400">·</span>
                    <span className="text-xs text-slate-500">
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
                />
              </div>
            )}

            {activeTab === 'cours' && (
              <CourseReader
                completedModules={completedModules}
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
              />
            )}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Floating Lia Expert AI Launcher */}
      <button
        type="button"
        onClick={() => setAssistantOpen(true)}
        className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white shadow-lg transition-transform hover:-translate-y-0.5 hover:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500"
      >
        <Sparkles className="h-4 w-4 text-sky-400" />
        <span>Demander à Lia</span>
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
        onGoToCourses={() => setActiveTab('cours')}
        onAskLia={handleAskLia}
      />
    </div>
  );
}
