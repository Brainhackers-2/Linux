'use client';

import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import {
  X,
  Swords,
  Bot,
  Users,
  Monitor,
  Play,
  RotateCcw,
  Copy,
  Check,
  Trophy,
  AlertCircle,
  CheckCircle2,
  Sparkles,
  Loader2,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import {
  DuelCommandItem,
  pickDuelCommands,
  normalizeDuelInput,
} from '@/lib/data/duelChallenges';
import type { DuelRoom } from '@/app/api/duel/route';

interface DuelModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCommandSuccess: () => void;
  onAskLia: (question: string, meta?: { title: string; prompt: string }) => void;
}

type DuelMode = 'ai' | 'online' | 'local';
type AiDifficulty = 'apprenti' | 'confirme' | 'sysadmin';

const AI_SPEED_CONFIG: Record<
  AiDifficulty,
  { label: string; desc: string; msPerChar: number; pauseMs: number }
> = {
  apprenti: {
    label: 'Bot Apprenti',
    desc: '~6s par commande',
    msPerChar: 195,
    pauseMs: 900,
  },
  confirme: {
    label: 'Bot Confirmé',
    desc: '~3,5s par commande',
    msPerChar: 110,
    pauseMs: 550,
  },
  sysadmin: {
    label: 'Bot SysAdmin',
    desc: '~2s par commande',
    msPerChar: 62,
    pauseMs: 320,
  },
};

function formatRaceTime(ms: number): string {
  const safe = Math.max(0, ms);
  return `${(safe / 1000).toFixed(2)}s`;
}

function computeAiState(
  commands: DuelCommandItem[],
  elapsedMs: number,
  difficulty: AiDifficulty
) {
  const cfg = AI_SPEED_CONFIG[difficulty];
  let cursor = 0;
  let completedCount = 0;
  let currentTyped = '';

  for (let i = 0; i < commands.length; i++) {
    const cmd = commands[i].command;
    const jitter = ((cmd.length * 19 + i * 47) % 180) - 90;
    const typingDuration = cmd.length * cfg.msPerChar + jitter;
    const cmdStart = cursor;
    const cmdTypeEnd = cmdStart + typingDuration;
    const cmdFinish = cmdTypeEnd + cfg.pauseMs;

    if (elapsedMs >= cmdFinish) {
      completedCount += 1;
      cursor = cmdFinish;
    } else {
      if (elapsedMs >= cmdStart) {
        const ratio = Math.min(1, Math.max(0, (elapsedMs - cmdStart) / typingDuration));
        currentTyped = cmd.slice(0, Math.floor(ratio * cmd.length));
      }
      return {
        completedCount,
        currentTyped,
        finished: false,
        totalMs: null as number | null,
      };
    }
  }

  return {
    completedCount: commands.length,
    currentTyped: '',
    finished: true,
    totalMs: cursor,
  };
}

function makeClientPlayerId(): string {
  return `p-${Math.random().toString(36).slice(2, 10)}`;
}

export default function DuelModal({
  isOpen,
  onClose,
  onCommandSuccess,
  onAskLia,
}: DuelModalProps) {
  const [mode, setMode] = useState<DuelMode>('ai');
  const [aiDifficulty, setAiDifficulty] = useState<AiDifficulty>('confirme');

  // Shared race state
  const [seed, setSeed] = useState<number>(4219);
  const [phase, setPhase] = useState<'lobby' | 'countdown' | 'racing' | 'handoff' | 'finished'>('lobby');
  const [startAtMs, setStartAtMs] = useState<number>(0);
  const [nowMs, setNowMs] = useState<number>(0);
  const [typed, setTyped] = useState<string>('');
  const [completedCount, setCompletedCount] = useState<number>(0);
  const [mistakes, setMistakes] = useState<number>(0);
  const [errorHint, setErrorHint] = useState<string | null>(null);
  const [playerFinishMs, setPlayerFinishMs] = useState<number | null>(null);

  // Local 2-player state
  const [p1Name, setP1Name] = useState<string>('Joueur 1');
  const [p2Name, setP2Name] = useState<string>('Joueur 2');
  const [localTurn, setLocalTurn] = useState<1 | 2>(1);
  const [p1Result, setP1Result] = useState<{ elapsedMs: number; mistakes: number } | null>(null);
  const [p2Result, setP2Result] = useState<{ elapsedMs: number; mistakes: number } | null>(null);

  // Online room state
  const [playerId] = useState<string>(makeClientPlayerId);
  const [onlineName, setOnlineName] = useState<string>('Etudiant');
  const [joinCodeInput, setJoinCodeInput] = useState<string>('');
  const [onlineRoom, setOnlineRoom] = useState<DuelRoom | null>(null);
  const [clockOffsetMs, setClockOffsetMs] = useState<number>(0);
  const [onlineError, setOnlineError] = useState<string | null>(null);
  const [onlineBusy, setOnlineBusy] = useState<boolean>(false);
  const [copiedCode, setCopiedCode] = useState<boolean>(false);

  const inputRef = useRef<HTMLInputElement>(null);
  const channelRef = useRef<BroadcastChannel | null>(null);

  const commands = useMemo(() => pickDuelCommands(seed, 5), [seed]);

  // Live clock loop during countdown & active race
  useEffect(() => {
    if (!isOpen) return;
    if (phase !== 'countdown' && phase !== 'racing') return;

    const id = setInterval(() => {
      const current = Date.now() + (mode === 'online' ? clockOffsetMs : 0);
      setNowMs(current);
      if (phase === 'countdown' && current >= startAtMs) {
        setPhase('racing');
        requestAnimationFrame(() => inputRef.current?.focus());
      }
    }, 50);

    return () => clearInterval(id);
  }, [isOpen, phase, startAtMs, mode, clockOffsetMs]);

  const applySyncedRoom = useCallback(
    (room: DuelRoom, serverNowMs?: number) => {
      setOnlineRoom(room);
      setSeed(room.seed);
      const offset = typeof serverNowMs === 'number' ? serverNowMs - Date.now() : clockOffsetMs;
      if (typeof serverNowMs === 'number') {
        setClockOffsetMs(offset);
      }
      const syncedNow = Date.now() + offset;

      if (room.status === 'waiting') {
        setPhase('lobby');
      } else if (room.status === 'racing' && room.startAtMs) {
        setStartAtMs(room.startAtMs);
        setNowMs(syncedNow);
        setPhase((prev) => {
          if (prev === 'lobby' || prev === 'finished') {
            setTyped('');
            setCompletedCount(0);
            setMistakes(0);
            setErrorHint(null);
            setPlayerFinishMs(null);
            return syncedNow >= room.startAtMs! ? 'racing' : 'countdown';
          }
          return prev;
        });
      } else if (room.status === 'finished') {
        setPhase('finished');
      }
    },
    [clockOffsetMs]
  );

  // Poll /api/duel & subscribe to BroadcastChannel while in an online room
  useEffect(() => {
    if (!isOpen || mode !== 'online' || !onlineRoom?.code) return;
    const roomCode = onlineRoom.code;

    if (typeof BroadcastChannel !== 'undefined') {
      const bc = new BroadcastChannel(`linuxlab-duel-${roomCode}`);
      channelRef.current = bc;
      bc.onmessage = (ev) => {
        const payload = ev.data as { room?: DuelRoom; serverNowMs?: number } | null;
        if (payload?.room) {
          applySyncedRoom(payload.room, payload.serverNowMs);
        }
      };
    }

    const pollId = setInterval(async () => {
      try {
        const res = await fetch(`/api/duel?code=${encodeURIComponent(roomCode)}`);
        if (!res.ok) return;
        const data = (await res.json()) as { room?: DuelRoom; serverNowMs?: number };
        if (data.room) {
          applySyncedRoom(data.room, data.serverNowMs);
        }
      } catch {
        // ignore transient network errors during poll
      }
    }, 550);

    return () => {
      clearInterval(pollId);
      channelRef.current?.close();
      channelRef.current = null;
    };
  }, [isOpen, mode, onlineRoom?.code, applySyncedRoom]);

  const resetRaceState = useCallback(() => {
    setPhase('lobby');
    setTyped('');
    setCompletedCount(0);
    setMistakes(0);
    setErrorHint(null);
    setPlayerFinishMs(null);
    setLocalTurn(1);
    setP1Result(null);
    setP2Result(null);
    setOnlineRoom(null);
    setOnlineError(null);
  }, []);

  const handleSelectMode = (nextMode: DuelMode) => {
    setMode(nextMode);
    resetRaceState();
  };

  const startCountdown = (newSeed?: number) => {
    if (typeof newSeed === 'number') {
      setSeed(newSeed);
    }
    const targetStart = Date.now() + 3000;
    setStartAtMs(targetStart);
    setNowMs(Date.now());
    setTyped('');
    setCompletedCount(0);
    setMistakes(0);
    setErrorHint(null);
    setPlayerFinishMs(null);
    setPhase('countdown');
  };

  const handleStartAiOrLocal = () => {
    const freshSeed = Math.floor(Math.random() * 900_000) + 1000;
    if (mode === 'local') {
      setLocalTurn(1);
      setP1Result(null);
      setP2Result(null);
    }
    startCountdown(freshSeed);
  };

  const handleCreateOnlineRoom = async () => {
    setOnlineBusy(true);
    setOnlineError(null);
    try {
      const res = await fetch('/api/duel', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'create',
          playerId,
          playerName: onlineName,
        }),
      });
      const data = (await res.json()) as {
        room?: DuelRoom;
        serverNowMs?: number;
        error?: string;
      };
      if (!res.ok || !data.room) {
        setOnlineError(data.error || 'Impossible de créer la salle.');
      } else {
        applySyncedRoom(data.room, data.serverNowMs);
      }
    } catch {
      setOnlineError('Erreur réseau lors de la création de la salle.');
    } finally {
      setOnlineBusy(false);
    }
  };

  const handleJoinOnlineRoom = async () => {
    const code = joinCodeInput.trim().toUpperCase();
    if (!code) {
      setOnlineError('Entrez le code de la salle.');
      return;
    }
    setOnlineBusy(true);
    setOnlineError(null);
    try {
      const res = await fetch('/api/duel', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'join',
          code,
          playerId,
          playerName: onlineName,
        }),
      });
      const data = (await res.json()) as {
        room?: DuelRoom;
        serverNowMs?: number;
        error?: string;
      };
      if (!res.ok || !data.room) {
        setOnlineError(data.error || 'Impossible de rejoindre cette salle.');
      } else {
        applySyncedRoom(data.room, data.serverNowMs);
        channelRef.current?.postMessage({ room: data.room, serverNowMs: data.serverNowMs });
      }
    } catch {
      setOnlineError('Erreur réseau lors de la connexion.');
    } finally {
      setOnlineBusy(false);
    }
  };

  const handleOnlineRematch = async () => {
    if (!onlineRoom) return;
    setOnlineBusy(true);
    try {
      const res = await fetch('/api/duel', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'rematch',
          code: onlineRoom.code,
        }),
      });
      const data = (await res.json()) as { room?: DuelRoom; serverNowMs?: number };
      if (res.ok && data.room) {
        applySyncedRoom(data.room, data.serverNowMs);
        channelRef.current?.postMessage({ room: data.room, serverNowMs: data.serverNowMs });
      }
    } finally {
      setOnlineBusy(false);
    }
  };

  const pushOnlineProgress = async (
    nextCompleted: number,
    nextMistakes: number,
    finished: boolean,
    elapsedMs: number | null
  ) => {
    if (!onlineRoom) return;
    try {
      const res = await fetch('/api/duel', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'progress',
          code: onlineRoom.code,
          playerId,
          completedCount: nextCompleted,
          mistakes: nextMistakes,
          finished,
          elapsedMs,
        }),
      });
      const data = (await res.json()) as { room?: DuelRoom; serverNowMs?: number };
      if (res.ok && data.room) {
        applySyncedRoom(data.room, data.serverNowMs);
        channelRef.current?.postMessage({ room: data.room, serverNowMs: data.serverNowMs });
      }
    } catch {
      // ignore transient errors
    }
  };

  const handleCommandSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (phase !== 'racing') return;

    const currentCmd = commands[completedCount];
    if (!currentCmd) return;

    const normalizedTyped = normalizeDuelInput(typed);
    const normalizedTarget = normalizeDuelInput(currentCmd.command);

    if (normalizedTyped !== normalizedTarget) {
      const nextMistakes = mistakes + 1;
      setMistakes(nextMistakes);
      setErrorHint(`Attendu : ${currentCmd.command}`);
      if (mode === 'online') {
        void pushOnlineProgress(completedCount, nextMistakes, false, null);
      }
      return;
    }

    onCommandSuccess();
    setErrorHint(null);
    setTyped('');
    const nextCompleted = completedCount + 1;
    setCompletedCount(nextCompleted);

    const currentTime = Date.now() + (mode === 'online' ? clockOffsetMs : 0);
    const elapsed = Math.max(100, currentTime - startAtMs);

    if (nextCompleted >= commands.length) {
      setPlayerFinishMs(elapsed);

      if (mode === 'ai') {
        setPhase('finished');
      } else if (mode === 'local') {
        if (localTurn === 1) {
          setP1Result({ elapsedMs: elapsed, mistakes });
          setPhase('handoff');
        } else {
          setP2Result({ elapsedMs: elapsed, mistakes });
          setPhase('finished');
        }
      } else if (mode === 'online') {
        void pushOnlineProgress(nextCompleted, mistakes, true, elapsed);
        setPhase('finished');
      }
    } else if (mode === 'online') {
      void pushOnlineProgress(nextCompleted, mistakes, false, null);
    }
  };

  const elapsedRaceMs =
    phase === 'racing' || phase === 'finished' || phase === 'handoff'
      ? Math.max(0, (playerFinishMs ?? nowMs) - startAtMs)
      : 0;

  const liveClockMs =
    phase === 'racing' ? Math.max(0, nowMs - startAtMs) : elapsedRaceMs;

  const aiState = useMemo(() => {
    if (mode !== 'ai' || (phase !== 'racing' && phase !== 'finished')) {
      return { completedCount: 0, currentTyped: '', finished: false, totalMs: null };
    }
    return computeAiState(commands, Math.max(0, nowMs - startAtMs), aiDifficulty);
  }, [mode, phase, commands, nowMs, startAtMs, aiDifficulty]);

  const opponentOnline = onlineRoom?.players.find((p) => p.playerId !== playerId);
  const selfOnline = onlineRoom?.players.find((p) => p.playerId === playerId);

  const countdownSec =
    phase === 'countdown' ? Math.max(1, Math.ceil((startAtMs - nowMs) / 1000)) : 0;

  const activeTargetCmd = commands[completedCount];

  const handleCopyCode = () => {
    if (!onlineRoom?.code) return;
    navigator.clipboard?.writeText(onlineRoom.code);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 1500);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 p-0 backdrop-blur-xs sm:p-4 dark:bg-black/75">
          <div className="fixed inset-0" onClick={onClose} />
          <motion.div
            initial={{ opacity: 0, scale: 0.98, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.98, y: 8 }}
            transition={{ duration: 0.18 }}
            className="relative z-10 flex h-[100dvh] w-full flex-col overflow-hidden bg-white shadow-xl sm:h-auto sm:max-h-[90vh] sm:max-w-4xl sm:rounded-2xl sm:border sm:border-slate-200 dark:bg-slate-900 sm:dark:border-slate-800"
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-3 border-b border-slate-200 px-4 py-3 sm:items-center sm:px-6 sm:py-4 dark:border-slate-800">
              <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-400">
                  <Swords className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <h2 className="font-display text-base font-bold text-slate-900 sm:text-lg dark:text-slate-100">
                    Défi en Duel Linux — 5 Commandes
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Tapez les 5 commandes exactement le plus vite possible pour battre votre adversaire.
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

            {/* Mode Tabs */}
            <div className="terminal-scroll flex gap-2 overflow-x-auto border-b border-slate-100 bg-slate-50/70 px-4 py-2.5 sm:flex-wrap sm:overflow-visible sm:px-6 sm:py-3 dark:border-slate-800 dark:bg-slate-900/80">
              <button
                type="button"
                onClick={() => handleSelectMode('ai')}
                className={`inline-flex shrink-0 items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors sm:px-3.5 ${
                  mode === 'ai'
                    ? 'border-sky-600 bg-sky-600 text-white'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                <Bot className="h-3.5 w-3.5" />
                <span>Contre l’IA</span>
              </button>
              <button
                type="button"
                onClick={() => handleSelectMode('online')}
                className={`inline-flex shrink-0 items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors sm:px-3.5 ${
                  mode === 'online'
                    ? 'border-sky-600 bg-sky-600 text-white'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                <Users className="h-3.5 w-3.5" />
                <span>Ami en ligne</span>
              </button>
              <button
                type="button"
                onClick={() => handleSelectMode('local')}
                className={`inline-flex shrink-0 items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors sm:px-3.5 ${
                  mode === 'local'
                    ? 'border-sky-600 bg-sky-600 text-white'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                <Monitor className="h-3.5 w-3.5" />
                <span>Même écran (2J)</span>
              </button>
            </div>

            {/* Body */}
            <div className="terminal-scroll flex-1 overflow-y-auto p-4 space-y-5 pb-safe sm:p-6">
              {/* LOBBY */}
              {phase === 'lobby' && (
                <div className="space-y-5">
                  {mode === 'ai' && (
                    <div className="space-y-4">
                      <div>
                        <h3 className="font-display text-sm font-bold text-slate-900 dark:text-slate-100">
                          Choisissez le niveau de l’adversaire IA
                        </h3>
                        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                          L’IA tape en temps réel sous vos yeux sur les 5 mêmes commandes.
                        </p>
                      </div>
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                        {(Object.keys(AI_SPEED_CONFIG) as AiDifficulty[]).map((lvl) => {
                          const item = AI_SPEED_CONFIG[lvl];
                          const active = aiDifficulty === lvl;
                          return (
                            <button
                              key={lvl}
                              type="button"
                              onClick={() => setAiDifficulty(lvl)}
                              className={`rounded-xl border p-4 text-left transition-colors ${
                                active
                                  ? 'border-sky-600 bg-sky-50/70 dark:border-sky-500 dark:bg-sky-950/40'
                                  : 'border-slate-200 bg-slate-50/60 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-800/40 dark:hover:bg-slate-800'
                              }`}
                            >
                              <div className="font-display text-sm font-bold text-slate-900 dark:text-slate-100">
                                {item.label}
                              </div>
                              <div className="mt-1 font-mono text-xs text-sky-700 dark:text-sky-400">
                                {item.desc}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                      <div className="flex justify-end">
                        <button
                          type="button"
                          onClick={handleStartAiOrLocal}
                          className="inline-flex items-center gap-2 rounded-lg bg-sky-600 px-5 py-2.5 text-xs font-semibold text-white hover:bg-sky-700"
                        >
                          <Play className="h-4 w-4" />
                          <span>Lancer le duel</span>
                        </button>
                      </div>
                    </div>
                  )}

                  {mode === 'local' && (
                    <div className="space-y-4">
                      <div>
                        <h3 className="font-display text-sm font-bold text-slate-900 dark:text-slate-100">
                          Duel sur le même écran (Tour par tour chronométré)
                        </h3>
                        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                          Joueur 1 passe d’abord sur 5 commandes, puis Joueur 2 tente de battre son chrono sur la même série exacte.
                        </p>
                      </div>
                      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div>
                          <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                            Nom du Joueur 1
                          </label>
                          <input
                            type="text"
                            value={p1Name}
                            onChange={(e) => setP1Name(e.target.value)}
                            maxLength={24}
                            className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-sky-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                            Nom du Joueur 2
                          </label>
                          <input
                            type="text"
                            value={p2Name}
                            onChange={(e) => setP2Name(e.target.value)}
                            maxLength={24}
                            className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-sky-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                          />
                        </div>
                      </div>
                      <div className="flex justify-end">
                        <button
                          type="button"
                          onClick={handleStartAiOrLocal}
                          className="inline-flex items-center gap-2 rounded-lg bg-sky-600 px-5 py-2.5 text-xs font-semibold text-white hover:bg-sky-700"
                        >
                          <Play className="h-4 w-4" />
                          <span>Démarrer pour {p1Name.trim() || 'Joueur 1'}</span>
                        </button>
                      </div>
                    </div>
                  )}

                  {mode === 'online' && (
                    <div className="space-y-4">
                      {!onlineRoom ? (
                        <>
                          <div>
                            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                              Votre pseudo
                            </label>
                            <input
                              type="text"
                              value={onlineName}
                              onChange={(e) => setOnlineName(e.target.value)}
                              maxLength={24}
                              placeholder="Ex: Amadou"
                              className="mt-1.5 w-full max-w-xs rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-sky-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                            />
                          </div>

                          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3 dark:border-slate-800 dark:bg-slate-800/50">
                              <h4 className="font-display text-sm font-bold text-slate-900 dark:text-slate-100">
                                Créer une nouvelle salle
                              </h4>
                              <p className="text-xs text-slate-500 dark:text-slate-400">
                                Obtenez un code à partager avec un ami. La course démarre dès qu’il rejoint.
                              </p>
                              <button
                                type="button"
                                disabled={onlineBusy}
                                onClick={() => void handleCreateOnlineRoom()}
                                className="inline-flex items-center gap-2 rounded-lg bg-sky-600 px-4 py-2 text-xs font-semibold text-white hover:bg-sky-700 disabled:opacity-50"
                              >
                                {onlineBusy ? (
                                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                ) : (
                                  <Play className="h-3.5 w-3.5" />
                                )}
                                <span>Créer une salle</span>
                              </button>
                            </div>

                            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3 dark:border-slate-800 dark:bg-slate-800/50">
                              <h4 className="font-display text-sm font-bold text-slate-900 dark:text-slate-100">
                                Rejoindre la salle d’un ami
                              </h4>
                              <div className="flex gap-2">
                                <input
                                  type="text"
                                  value={joinCodeInput}
                                  onChange={(e) => setJoinCodeInput(e.target.value.toUpperCase())}
                                  placeholder="CODE (ex: LNX482)"
                                  maxLength={8}
                                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-xs uppercase text-slate-900 focus:border-sky-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                                />
                                <button
                                  type="button"
                                  disabled={onlineBusy}
                                  onClick={() => void handleJoinOnlineRoom()}
                                  className="shrink-0 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50 dark:bg-sky-600 dark:hover:bg-sky-500"
                                >
                                  Rejoindre
                                </button>
                              </div>
                            </div>
                          </div>

                          {onlineError && (
                            <div className="flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200">
                              <AlertCircle className="h-4 w-4 shrink-0" />
                              <span>{onlineError}</span>
                            </div>
                          )}
                        </>
                      ) : (
                        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-5 text-center space-y-4 dark:border-slate-800 dark:bg-slate-800/50">
                          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                            Salle créée — partagez ce code à votre ami pour démarrer le duel en direct :
                          </p>
                          <div className="inline-flex items-center gap-3 rounded-xl border border-sky-200 bg-white px-5 py-3 dark:border-sky-800 dark:bg-slate-900">
                            <span className="font-mono text-2xl font-bold tracking-widest text-sky-700 dark:text-sky-400">
                              {onlineRoom.code}
                            </span>
                            <button
                              type="button"
                              onClick={handleCopyCode}
                              className="rounded-lg border border-slate-200 p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-800 dark:border-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                              title="Copier le code"
                            >
                              {copiedCode ? (
                                <Check className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                              ) : (
                                <Copy className="h-4 w-4" />
                              )}
                            </button>
                          </div>
                          <div className="flex items-center justify-center gap-2 text-xs text-slate-600 dark:text-slate-300">
                            <Loader2 className="h-3.5 w-3.5 animate-spin text-sky-600" />
                            <span>
                              En attente du 2e joueur ({onlineRoom.players.length}/2 connecté)...
                            </span>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* COUNTDOWN */}
              {phase === 'countdown' && (
                <div className="py-12 text-center space-y-3">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    {mode === 'local'
                      ? `Tour de ${localTurn === 1 ? p1Name || 'Joueur 1' : p2Name || 'Joueur 2'}`
                      : 'Préparez vos doigts sur le clavier'}
                  </p>
                  <div className="font-mono text-6xl font-bold text-sky-600 tabular-nums dark:text-sky-400">
                    {countdownSec}
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    5 commandes Linux à taper sans erreur...
                  </p>
                </div>
              )}

              {/* ACTIVE RACE OR FINISHED PROGRESS TRACKS */}
              {(phase === 'racing' || phase === 'finished' || phase === 'handoff') && (
                <div className="space-y-5">
                  {/* Live Race Tracks */}
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {/* Player Track */}
                    <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-2 dark:border-slate-800 dark:bg-slate-800/50">
                      <div className="flex items-center justify-between text-xs font-semibold">
                        <span className="text-slate-900 dark:text-slate-100">
                          {mode === 'local'
                            ? localTurn === 1
                              ? p1Name || 'Joueur 1'
                              : p2Name || 'Joueur 2'
                            : mode === 'online'
                              ? selfOnline?.name || onlineName
                              : 'Vous'}
                        </span>
                        <span className="font-mono text-sky-700 tabular-nums dark:text-sky-400">
                          {completedCount}/5 · {formatRaceTime(liveClockMs)}
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                        <div
                          className="h-full bg-sky-600 transition-all duration-150"
                          style={{ width: `${(completedCount / 5) * 100}%` }}
                        />
                      </div>
                    </div>

                    {/* Opponent Track */}
                    {mode === 'ai' && (
                      <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-2 dark:border-slate-800 dark:bg-slate-800/50">
                        <div className="flex items-center justify-between text-xs font-semibold">
                          <span className="text-slate-900 dark:text-slate-100">
                            {AI_SPEED_CONFIG[aiDifficulty].label}
                          </span>
                          <span className="font-mono text-amber-700 tabular-nums dark:text-amber-400">
                            {aiState.completedCount}/5
                            {aiState.totalMs !== null
                              ? ` · ${formatRaceTime(aiState.totalMs)}`
                              : ''}
                          </span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                          <div
                            className="h-full bg-amber-500 transition-all duration-100"
                            style={{ width: `${(aiState.completedCount / 5) * 100}%` }}
                          />
                        </div>
                        {!aiState.finished && aiState.currentTyped && (
                          <p className="truncate font-mono text-[11px] text-slate-500 dark:text-slate-400">
                            $ {aiState.currentTyped}
                          </p>
                        )}
                      </div>
                    )}

                    {mode === 'online' && (
                      <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-2 dark:border-slate-800 dark:bg-slate-800/50">
                        <div className="flex items-center justify-between text-xs font-semibold">
                          <span className="text-slate-900 dark:text-slate-100">
                            {opponentOnline?.name || 'Adversaire'}
                          </span>
                          <span className="font-mono text-amber-700 tabular-nums dark:text-amber-400">
                            {opponentOnline?.completedCount ?? 0}/5
                            {opponentOnline?.elapsedMs !== null &&
                            opponentOnline?.elapsedMs !== undefined
                              ? ` · ${formatRaceTime(opponentOnline.elapsedMs)}`
                              : ''}
                          </span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                          <div
                            className="h-full bg-amber-500 transition-all duration-150"
                            style={{
                              width: `${((opponentOnline?.completedCount ?? 0) / 5) * 100}%`,
                            }}
                          />
                        </div>
                      </div>
                    )}

                    {mode === 'local' && (
                      <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-2 dark:border-slate-800 dark:bg-slate-800/50">
                        <div className="flex items-center justify-between text-xs font-semibold">
                          <span className="text-slate-900 dark:text-slate-100">
                            {localTurn === 1
                              ? `${p2Name || 'Joueur 2'} (À suivre)`
                              : `${p1Name || 'Joueur 1'} (Chrono cible)`}
                          </span>
                          <span className="font-mono text-amber-700 tabular-nums dark:text-amber-400">
                            {p1Result ? formatRaceTime(p1Result.elapsedMs) : 'En attente'}
                          </span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                          <div
                            className="h-full bg-amber-500 transition-all duration-150"
                            style={{ width: p1Result ? '100%' : '0%' }}
                          />
                        </div>
                      </div>
                    )}
                  </div>

                  {/* ACTIVE TYPING ARENA */}
                  {phase === 'racing' && activeTargetCmd && (
                    <div className="space-y-4">
                      <div className="rounded-xl bg-slate-900 p-4 text-white space-y-3 sm:p-5 dark:border dark:border-slate-800 dark:bg-slate-950">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
                          <span>
                            Commande {completedCount + 1}/5 ·{' '}
                            <span className="text-sky-400 font-semibold">
                              {activeTargetCmd.category}
                            </span>
                          </span>
                          <span className="font-mono tabular-nums">
                            Erreurs : {mistakes}
                          </span>
                        </div>
                        <p className="text-xs text-slate-300">
                          {activeTargetCmd.description}
                        </p>

                        {/* Character-level live diff preview */}
                        <div className="break-all whitespace-pre-wrap rounded-lg border border-slate-800 bg-slate-950/80 px-3.5 py-3 font-mono text-sm tracking-wide sm:px-4 sm:text-lg">
                          <span className="mr-2 text-emerald-400">$</span>
                          {activeTargetCmd.command.split('').map((ch, idx) => {
                            const typedCh = typed[idx];
                            let cls = 'text-slate-400';
                            if (typedCh !== undefined) {
                              cls =
                                typedCh === ch
                                  ? 'text-emerald-400 font-semibold'
                                  : 'bg-rose-500/30 text-rose-300 underline';
                            }
                            return (
                              <span key={idx} className={cls}>
                                {ch}
                              </span>
                            );
                          })}
                        </div>

                        <form onSubmit={handleCommandSubmit} className="flex items-center gap-2 pt-1">
                          <span className="shrink-0 font-mono text-sm font-semibold text-emerald-400">
                            &gt;
                          </span>
                          <input
                            ref={inputRef}
                            type="text"
                            value={typed}
                            onChange={(e) => {
                              setTyped(e.target.value);
                              if (errorHint) setErrorHint(null);
                            }}
                            placeholder="Tapez la commande ci-dessus..."
                            spellCheck={false}
                            autoComplete="off"
                            autoCapitalize="off"
                            autoFocus
                            className="min-w-0 flex-1 rounded-lg border border-slate-700 bg-slate-800/80 px-3 py-2.5 font-mono text-base text-white placeholder:text-slate-500 focus:border-sky-500 focus:outline-none sm:px-3.5 sm:text-sm"
                          />
                          <button
                            type="submit"
                            className="min-h-[42px] shrink-0 rounded-lg bg-sky-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-sky-500 sm:px-4"
                          >
                            Valider
                          </button>
                        </form>

                        {errorHint && (
                          <p className="text-xs font-medium text-rose-400">
                            Commande inexacte — {errorHint}
                          </p>
                        )}
                      </div>

                      {/* Upcoming queue */}
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-5">
                        {commands.map((item, idx) => {
                          const done = idx < completedCount;
                          const active = idx === completedCount;
                          return (
                            <div
                              key={item.id}
                              className={`rounded-lg border px-2.5 py-2 font-mono text-[11px] truncate ${
                                done
                                  ? 'border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/35 dark:text-emerald-300'
                                  : active
                                    ? 'border-sky-500 bg-sky-50 text-sky-900 font-semibold dark:border-sky-600 dark:bg-sky-950/40 dark:text-sky-200'
                                    : 'border-slate-200 bg-slate-50 text-slate-500 dark:border-slate-800 dark:bg-slate-800/40 dark:text-slate-400'
                              }`}
                              title={item.command}
                            >
                              {idx + 1}. {item.command}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* LOCAL HANDOFF BETWEEN J1 AND J2 */}
                  {phase === 'handoff' && mode === 'local' && p1Result && (
                    <div className="rounded-xl border border-sky-200 bg-sky-50/60 p-6 text-center space-y-4 dark:border-sky-800/70 dark:bg-sky-950/30">
                      <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-600 dark:text-emerald-400" />
                      <div className="space-y-1">
                        <h3 className="font-display text-lg font-bold text-slate-900 dark:text-slate-100">
                          {p1Name || 'Joueur 1'} a terminé en {formatRaceTime(p1Result.elapsedMs)} !
                        </h3>
                        <p className="text-xs text-slate-600 dark:text-slate-300">
                          Erreurs : {p1Result.mistakes}. Passez le clavier à{' '}
                          <strong>{p2Name || 'Joueur 2'}</strong> pour la même série de 5 commandes.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setLocalTurn(2);
                          startCountdown();
                        }}
                        className="inline-flex items-center gap-2 rounded-lg bg-sky-600 px-5 py-2.5 text-xs font-semibold text-white hover:bg-sky-700"
                      >
                        <Play className="h-4 w-4" />
                        <span>C’est parti pour {p2Name || 'Joueur 2'}</span>
                      </button>
                    </div>
                  )}

                  {/* FINISHED SCOREBOARD */}
                  {phase === 'finished' && (
                    <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-6 space-y-5 dark:border-slate-800 dark:bg-slate-800/50">
                      <div className="flex flex-wrap items-center justify-between gap-4">
                        <div className="flex items-center gap-3">
                          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-400">
                            <Trophy className="h-6 w-6" />
                          </div>
                          <div>
                            <h3 className="font-display text-lg font-bold text-slate-900 dark:text-slate-100">
                              {mode === 'ai' &&
                                (aiState.totalMs === null ||
                                (playerFinishMs ?? Infinity) <= aiState.totalMs
                                  ? `Victoire contre ${AI_SPEED_CONFIG[aiDifficulty].label} !`
                                  : `${AI_SPEED_CONFIG[aiDifficulty].label} l’emporte cette fois !`)}
                              {mode === 'local' &&
                                p1Result &&
                                p2Result &&
                                (p1Result.elapsedMs <= p2Result.elapsedMs
                                  ? `${p1Name || 'Joueur 1'} remporte le duel !`
                                  : `${p2Name || 'Joueur 2'} remporte le duel !`)}
                              {mode === 'online' &&
                                (!opponentOnline?.finished
                                  ? 'Vous avez terminé ! En attente de votre ami...'
                                  : (playerFinishMs ?? Infinity) <=
                                      (opponentOnline.elapsedMs ?? Infinity)
                                    ? `Victoire contre ${opponentOnline.name} !`
                                    : `${opponentOnline.name} termine devant !`)}
                            </h3>
                            <p className="text-xs text-slate-500 dark:text-slate-400">
                              Votre chrono :{' '}
                              <span className="font-mono font-semibold text-slate-900 dark:text-slate-100">
                                {formatRaceTime(playerFinishMs ?? 0)}
                              </span>{' '}
                              · Erreurs : {mistakes}
                            </p>
                          </div>
                        </div>

                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              onAskLia(
                                `Explique-moi rapidement le rôle de ces 5 commandes du duel Linux : ${commands
                                  .map((c) => `\`${c.command}\``)
                                  .join(', ')}.`,
                                { title: 'Défi en duel', prompt: commands.map((c) => c.command).join(' · ') }
                              )
                            }
                            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:border-sky-300 hover:text-sky-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                          >
                            <Sparkles className="h-3.5 w-3.5 text-sky-600 dark:text-sky-400" />
                            <span>Réviser ces 5 commandes</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              if (mode === 'online') {
                                void handleOnlineRematch();
                              } else {
                                handleStartAiOrLocal();
                              }
                            }}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-sky-600 px-4 py-2 text-xs font-semibold text-white hover:bg-sky-700"
                          >
                            <RotateCcw className="h-3.5 w-3.5" />
                            <span>Rejouer</span>
                          </button>
                        </div>
                      </div>

                      {mode === 'local' && p1Result && p2Result && (
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                          <div className="rounded-lg border border-slate-200 bg-white p-3.5 dark:border-slate-700 dark:bg-slate-900">
                            <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                              {p1Name || 'Joueur 1'}
                            </div>
                            <div className="mt-1 font-mono text-lg font-bold text-slate-900 tabular-nums dark:text-slate-100">
                              {formatRaceTime(p1Result.elapsedMs)}
                            </div>
                            <div className="text-xs text-slate-500 dark:text-slate-400">
                              {p1Result.mistakes} erreur(s)
                            </div>
                          </div>
                          <div className="rounded-lg border border-slate-200 bg-white p-3.5 dark:border-slate-700 dark:bg-slate-900">
                            <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                              {p2Name || 'Joueur 2'}
                            </div>
                            <div className="mt-1 font-mono text-lg font-bold text-slate-900 tabular-nums dark:text-slate-100">
                              {formatRaceTime(p2Result.elapsedMs)}
                            </div>
                            <div className="text-xs text-slate-500 dark:text-slate-400">
                              {p2Result.mistakes} erreur(s)
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
