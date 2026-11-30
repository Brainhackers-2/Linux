'use client';

import React, { useState, useRef, useEffect } from 'react';
import {
  Terminal as TerminalIcon,
  RotateCcw,
  Trash2,
  FolderTree,
  ChevronRight,
  Folder,
  FileText,
  Link2,
  Sparkles,
  ShieldAlert,
  ShieldCheck,
  LogOut,
  ArrowUp,
  ArrowDown,
  Maximize2,
  Minimize2,
} from 'lucide-react';
import {
  VfsState,
  VfsNode,
  formatMode,
  getNodeAtPath,
  getAutocompleteSuggestions,
} from '@/lib/linux/vfs';

export interface TerminalEntry {
  id: string;
  prompt: string;
  command: string;
  output: string;
  error?: string;
}

interface LinuxTerminalProps {
  vfs: VfsState;
  entries: TerminalEntry[];
  onExecute: (cmd: string) => void;
  onCancelAuth?: () => void;
  onClear: () => void;
  onReset: () => void;
  prefillCommand?: string | null;
  onConsumePrefill?: () => void;
  onAskLia?: (question: string, meta?: { title: string; prompt: string }) => void;
  compact?: boolean;
  disableGlobalShortcuts?: boolean;
  focusSignal?: number;
  activePromptBanner?: string;
}

const QUICK_CHIPS = [
  'ls -la',
  'pwd',
  'tree ~',
  'cat /etc/passwd',
  'ps aux',
  'find /dev -type c | wc -l',
  'help',
];

function getPromptLabel(vfs: VfsState): string {
  const home = vfs.env.HOME || `/home/${vfs.currentUser}`;
  const shortDir =
    vfs.cwd === home
      ? '~'
      : vfs.cwd === '/'
        ? '/'
        : vfs.cwd.split('/').filter(Boolean).pop() || vfs.cwd;
  const symbol = vfs.currentUser === 'root' ? '#' : '$';
  return `[${vfs.currentUser}@linuxlab ${shortDir}]${symbol}`;
}

export default function LinuxTerminal({
  vfs,
  entries,
  onExecute,
  onCancelAuth,
  onClear,
  onReset,
  prefillCommand,
  onConsumePrefill,
  onAskLia,
  compact = false,
  disableGlobalShortcuts = false,
  focusSignal = 0,
  activePromptBanner,
}: LinuxTerminalProps) {
  const [input, setInput] = useState('');
  const [historyIndex, setHistoryIndex] = useState<number>(-1);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [showInspector, setShowInspector] = useState(!compact);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const inputRef = useRef<HTMLInputElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const draftInputRef = useRef<string>('');
  const isAuthPending = Boolean(vfs.pendingAuth);

  useEffect(() => {
    if (prefillCommand) {
      inputRef.current?.focus();
      onConsumePrefill?.();
    }
  }, [prefillCommand, onConsumePrefill]);

  useEffect(() => {
    if (isAuthPending) {
      inputRef.current?.focus();
    }
  }, [isAuthPending]);

  useEffect(() => {
    if (focusSignal > 0) {
      inputRef.current?.focus();
    }
  }, [focusSignal]);

  useEffect(() => {
    if (!isFullscreen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isFullscreen]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [entries, vfs.pendingAuth]);

  const placeCaretAtEnd = (value: string) => {
    requestAnimationFrame(() => {
      const el = inputRef.current;
      if (el) {
        el.focus();
        const len = value.length;
        el.setSelectionRange(len, len);
      }
    });
  };

  const navigateHistory = (direction: 'up' | 'down') => {
    if (isAuthPending || vfs.history.length === 0) return;

    if (direction === 'up') {
      if (historyIndex === -1) {
        draftInputRef.current = input;
      }
      const nextIdx =
        historyIndex === -1 ? vfs.history.length - 1 : Math.max(0, historyIndex - 1);
      const nextVal = vfs.history[nextIdx] || '';
      setHistoryIndex(nextIdx);
      setInput(nextVal);
      setSuggestions([]);
      placeCaretAtEnd(nextVal);
      return;
    }

    if (historyIndex === -1) return;
    if (historyIndex >= vfs.history.length - 1) {
      const draft = draftInputRef.current;
      setHistoryIndex(-1);
      setInput(draft);
      setSuggestions([]);
      placeCaretAtEnd(draft);
    } else {
      const nextIdx = historyIndex + 1;
      const nextVal = vfs.history[nextIdx] || '';
      setHistoryIndex(nextIdx);
      setInput(nextVal);
      setSuggestions([]);
      placeCaretAtEnd(nextVal);
    }
  };

  const submitCurrentInput = () => {
    if (vfs.pendingAuth) {
      onExecute(input);
      setInput('');
      setHistoryIndex(-1);
      draftInputRef.current = '';
      setSuggestions([]);
      return;
    }
    const cmd = input.trim();
    if (!cmd) {
      inputRef.current?.focus();
      return;
    }
    onExecute(cmd);
    setInput('');
    setHistoryIndex(-1);
    draftInputRef.current = '';
    setSuggestions([]);
  };

  useEffect(() => {
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      if (disableGlobalShortcuts) return;
      if (e.key === 'Escape' && isFullscreen && !vfs.pendingAuth) {
        e.preventDefault();
        setIsFullscreen(false);
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        const activeEl = document.activeElement as HTMLElement | null;
        const isOtherInput =
          activeEl &&
          activeEl !== inputRef.current &&
          (activeEl.tagName === 'INPUT' ||
            activeEl.tagName === 'TEXTAREA' ||
            activeEl.isContentEditable);
        if (isOtherInput) return;

        e.preventDefault();
        if (vfs.pendingAuth) {
          onExecute(input);
          setInput('');
          setHistoryIndex(-1);
          draftInputRef.current = '';
          setSuggestions([]);
          return;
        }
        const cmd = input.trim();
        if (cmd) {
          onExecute(cmd);
          setInput('');
          setHistoryIndex(-1);
          draftInputRef.current = '';
          setSuggestions([]);
        }
        inputRef.current?.focus();
      }
    };

    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, [disableGlobalShortcuts, input, isFullscreen, onExecute, vfs.pendingAuth]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    submitCurrentInput();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (vfs.pendingAuth) {
      if (e.key === 'Escape' || (e.ctrlKey && e.key.toLowerCase() === 'c')) {
        e.preventDefault();
        setInput('');
        setSuggestions([]);
        onCancelAuth?.();
      } else if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault();
        submitCurrentInput();
      } else if (e.key === 'Tab' || e.key === 'ArrowUp' || e.key === 'ArrowDown') {
        e.preventDefault();
      }
      return;
    }

    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      submitCurrentInput();
    } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'l') {
      e.preventDefault();
      onClear();
    } else if (e.key === 'ArrowUp' || (e.ctrlKey && e.key.toLowerCase() === 'p')) {
      e.preventDefault();
      navigateHistory('up');
    } else if (e.key === 'ArrowDown' || (e.ctrlKey && e.key.toLowerCase() === 'n')) {
      e.preventDefault();
      navigateHistory('down');
    } else if (e.ctrlKey && e.key.toLowerCase() === 'c') {
      e.preventDefault();
      setInput('');
      setHistoryIndex(-1);
      draftInputRef.current = '';
      setSuggestions([]);
    } else if (e.key === 'Tab') {
      e.preventDefault();
      const matches = getAutocompleteSuggestions(input, vfs);
      if (matches.length === 1) {
        const parts = input.split(/\s+/);
        parts[parts.length - 1] = matches[0];
        setInput(parts.join(' ') + ' ');
        setSuggestions([]);
      } else if (matches.length > 1) {
        setSuggestions(matches.slice(0, 10));
      }
    } else {
      if (suggestions.length > 0) setSuggestions([]);
    }
  };

  const currentDirNode = getNodeAtPath(vfs, vfs.cwd);
  const dirChildren: VfsNode[] =
    currentDirNode?.type === 'dir' && currentDirNode.children
      ? Object.values(currentDirNode.children).sort((a, b) => {
          if (a.type === 'dir' && b.type !== 'dir') return -1;
          if (a.type !== 'dir' && b.type === 'dir') return 1;
          return a.name.localeCompare(b.name);
        })
      : [];

  const promptLabel = getPromptLabel(vfs);

  return (
    <div
      className={
        isFullscreen
          ? 'fixed inset-0 z-50 flex flex-col overflow-hidden bg-white dark:bg-slate-900'
          : 'flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white transition-colors dark:border-slate-800 dark:bg-slate-900'
      }
    >
      {/* Terminal Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-4 py-2.5 dark:border-slate-800 dark:bg-slate-900/90">
        <div className="flex flex-wrap items-center gap-2">
          <TerminalIcon className="h-4 w-4 text-sky-600 dark:text-sky-400" />
          <span
            className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 font-mono text-[11px] font-semibold ${
              vfs.currentUser === 'root'
                ? 'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/50 dark:text-rose-300'
                : 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/50 dark:text-emerald-300'
            }`}
          >
            {vfs.currentUser === 'root' ? (
              <>
                <ShieldAlert className="h-3 w-3" />
                <span># root (UID 0)</span>
              </>
            ) : (
              <>
                <ShieldCheck className="h-3 w-3" />
                <span>$ {vfs.currentUser}</span>
              </>
            )}
          </span>
          <span className="text-xs text-slate-400 dark:text-slate-600">·</span>
          <span className="font-mono text-xs text-slate-600 truncate max-w-[180px] sm:max-w-xs dark:text-slate-300">
            {vfs.cwd}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {vfs.currentUser !== 'root' ? (
            <button
              type="button"
              disabled={isAuthPending}
              onClick={() => {
                onExecute('su -');
                inputRef.current?.focus();
              }}
              className="inline-flex items-center gap-1.5 rounded-md border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700 transition-colors hover:bg-rose-100 disabled:opacity-50 dark:border-rose-900/60 dark:bg-rose-950/50 dark:text-rose-300 dark:hover:bg-rose-900/60"
              title="Lancer su - pour devenir super-utilisateur (mot de passe : root)"
            >
              <ShieldAlert className="h-3.5 w-3.5" />
              <span>Passer root (su -)</span>
            </button>
          ) : (
            <button
              type="button"
              disabled={isAuthPending}
              onClick={() => {
                onExecute('exit');
                inputRef.current?.focus();
              }}
              className="inline-flex items-center gap-1.5 rounded-md border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800 transition-colors hover:bg-amber-100 disabled:opacity-50 dark:border-amber-800/60 dark:bg-amber-950/50 dark:text-amber-300 dark:hover:bg-amber-900/50"
              title="Quitter la session super-utilisateur (exit)"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Quitter root (exit)</span>
            </button>
          )}
          {onAskLia && (
            <button
              type="button"
              onClick={() => {
                const last = entries[entries.length - 1];
                if (last?.error) {
                  onAskLia(
                    `Ma commande "${last.command}" a renvoyé l'erreur : "${last.error}". Explique-moi pourquoi et comment la corriger.`,
                    { title: 'Terminal LinuxLab', prompt: last.command }
                  );
                } else if (last?.command && last.command !== '••••••••' && last.command !== '^C') {
                  onAskLia(
                    `Explique-moi en détail ce que fait la commande "${last.command}", ses options et son résultat dans le terminal.`,
                    { title: 'Terminal LinuxLab', prompt: last.command }
                  );
                } else {
                  onAskLia(
                    'Explique-moi comment utiliser su -, sudo et les privilèges super-utilisateur root sous GNU/Linux.',
                    { title: 'Terminal LinuxLab', prompt: 'Super-utilisateur root (su / sudo)' }
                  );
                }
              }}
              className="inline-flex items-center gap-1.5 rounded-md border border-sky-200 bg-sky-50 px-2.5 py-1 text-xs font-semibold text-sky-700 hover:bg-sky-100 dark:border-sky-800/70 dark:bg-sky-950/60 dark:text-sky-300 dark:hover:bg-sky-900/60"
              title="Demander à Lia d'expliquer la dernière commande"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>Expliquer</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowInspector((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium transition-colors ${
              showInspector
                ? 'border-sky-200 bg-sky-50 text-sky-700 dark:border-sky-800/70 dark:bg-sky-950/60 dark:text-sky-300'
                : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
            }`}
          >
            <FolderTree className="h-3.5 w-3.5" />
            <span>Arborescence</span>
          </button>
          <button
            type="button"
            onClick={onClear}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
            title="Effacer l'écran (clear)"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Effacer</span>
          </button>
          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
            title="Réinitialiser le système de fichiers"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Réinitialiser</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setIsFullscreen((prev) => !prev);
              requestAnimationFrame(() => inputRef.current?.focus());
            }}
            className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium transition-colors ${
              isFullscreen
                ? 'border-sky-600 bg-sky-600 text-white hover:bg-sky-700'
                : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
            }`}
            title={isFullscreen ? 'Quitter le plein écran (Échap)' : 'Passer le terminal en plein écran'}
            aria-label={isFullscreen ? 'Quitter le plein écran' : 'Passer le terminal en plein écran'}
          >
            {isFullscreen ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
            <span className="hidden sm:inline">{isFullscreen ? 'Quitter plein écran' : 'Plein écran'}</span>
          </button>
        </div>
      </div>

      {isFullscreen && activePromptBanner && (
        <div className="border-b border-slate-200 bg-sky-50/70 px-4 py-2 text-xs text-slate-800 dark:border-slate-800 dark:bg-sky-950/35 dark:text-sky-100">
          <span className="font-semibold text-sky-700 dark:text-sky-400">Consigne active : </span>
          <span>{activePromptBanner}</span>
        </div>
      )}

      {/* Main Split: Terminal Viewport + Optional Live Inspector */}
      <div
        className={`grid grid-cols-1 ${showInspector ? 'lg:grid-cols-12' : ''} ${
          isFullscreen ? 'flex-1 min-h-0' : ''
        }`}
      >
        {/* Dark Terminal Viewport */}
        <div
          className={`${showInspector ? 'lg:col-span-8' : ''} flex flex-col bg-slate-900 text-slate-100 dark:bg-slate-950 ${
            isFullscreen ? 'min-h-0 flex-1' : ''
          }`}
          onClick={() => inputRef.current?.focus()}
        >
          <div
            ref={scrollRef}
            className={`terminal-scroll overflow-y-auto p-4 font-mono text-[13px] leading-relaxed ${
              isFullscreen ? 'flex-1 min-h-0' : compact ? 'h-[400px]' : 'h-[460px]'
            }`}
          >
            <div className="mb-4 border-b border-slate-800 pb-3 text-xs text-slate-400 space-y-1">
              <p>
                Simulateur GNU/Linux LinuxLab — Tapez <span className="text-sky-400">help</span> pour la liste des commandes, <span className="text-sky-400">Tab</span> pour l’autocomplétion, <span className="text-sky-400">↑/↓</span> pour l’historique et <span className="text-sky-400">Ctrl+Entrée</span> pour exécuter.
              </p>
              <p className="text-[11px] text-slate-400">
                Super-utilisateur : tapez <span className="text-rose-400 font-semibold">su -</span> (mot de passe : <span className="text-amber-300 font-semibold">root</span>) ou <span className="text-amber-300 font-semibold">sudo &lt;commande&gt;</span> (mot de passe : <span className="text-amber-300 font-semibold">etudiant</span>), puis <span className="text-sky-400">exit</span> pour quitter.
              </p>
            </div>

            {entries.map((entry) => {
              const isAuthLine =
                entry.command === '••••••••' ||
                entry.command === '^C' ||
                entry.prompt.includes('Mot de passe');
              return (
                <div key={entry.id} className="group mb-3">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <div className="flex flex-wrap items-baseline gap-2 min-w-0 flex-1">
                      <span
                        className={`font-semibold ${
                          isAuthLine
                            ? 'text-amber-300'
                            : entry.prompt.endsWith('#')
                              ? 'text-rose-400'
                              : 'text-emerald-400'
                        }`}
                      >
                        {entry.prompt}
                      </span>
                      <span className="text-slate-100 break-all">{entry.command}</span>
                    </div>
                    {onAskLia && !isAuthLine && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          const promptQuestion = entry.error
                            ? `J'ai tapé "${entry.command}" dans le terminal et j'ai obtenu l'erreur : "${entry.error}". Explique-moi pourquoi et comment corriger.`
                            : `Explique-moi ce que fait la commande "${entry.command}"${entry.output ? ` (qui a affiché : ${entry.output.slice(0, 180)})` : ''} avec des exemples concrets.`;
                          onAskLia(promptQuestion, {
                            title: 'Commande Terminal',
                            prompt: entry.command,
                          });
                        }}
                        className="inline-flex shrink-0 items-center gap-1 rounded border border-slate-700 bg-slate-800/90 px-2 py-0.5 font-sans text-[11px] font-medium text-sky-300 opacity-85 transition-opacity hover:border-sky-500 hover:text-white group-hover:opacity-100"
                        title="Demander à Lia d'expliquer cette commande"
                      >
                        <Sparkles className="h-3 w-3" />
                        <span>Expliquer</span>
                      </button>
                    )}
                  </div>
                  {entry.output && (
                    <pre className="mt-1 whitespace-pre-wrap break-words font-mono text-[12.5px] text-slate-200">
                      {entry.output}
                    </pre>
                  )}
                  {entry.error && (
                    <pre className="mt-1 whitespace-pre-wrap break-words font-mono text-[12.5px] text-rose-400">
                      {entry.error}
                    </pre>
                  )}
                </div>
              );
            })}

            {/* Autocomplete suggestions */}
            {suggestions.length > 0 && !isAuthPending && (
              <div className="mb-2 flex flex-wrap gap-3 rounded bg-slate-800/80 px-3 py-1.5 text-xs text-sky-300">
                {suggestions.map((s) => (
                  <span key={s}>{s}</span>
                ))}
              </div>
            )}

            {/* Active Prompt Input or Password Challenge */}
            <form onSubmit={handleSubmit} className="flex items-center gap-2">
              {vfs.pendingAuth ? (
                <>
                  <ShieldAlert className="h-3.5 w-3.5 shrink-0 text-amber-400" />
                  <span className="shrink-0 font-semibold text-amber-300">
                    {vfs.pendingAuth.prompt}
                  </span>
                  <input
                    ref={inputRef}
                    type="password"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder="Mot de passe puis Entrée (Esc annuler)..."
                    spellCheck={false}
                    autoComplete="off"
                    autoCapitalize="off"
                    className="w-full bg-transparent font-mono text-[13px] text-amber-100 placeholder:text-slate-500 focus:outline-none"
                  />
                  {onCancelAuth && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setInput('');
                        onCancelAuth();
                      }}
                      className="shrink-0 rounded border border-slate-700 bg-slate-800 px-2 py-0.5 font-sans text-[11px] font-medium text-slate-300 hover:border-rose-500 hover:text-rose-300"
                    >
                      Annuler (Esc)
                    </button>
                  )}
                </>
              ) : (
                <>
                  <span
                    className={`shrink-0 font-semibold ${
                      vfs.currentUser === 'root' ? 'text-rose-400' : 'text-emerald-400'
                    }`}
                  >
                    {promptLabel}
                  </span>
                  <input
                    ref={inputRef}
                    type="text"
                    value={input}
                    onChange={(e) => {
                      setInput(e.target.value);
                      if (historyIndex !== -1) {
                        setHistoryIndex(-1);
                      }
                      draftInputRef.current = e.target.value;
                    }}
                    onKeyDown={handleKeyDown}
                    placeholder="Saisissez une commande (Entrée / Ctrl+Entrée, ↑/↓ historique, Tab)..."
                    spellCheck={false}
                    autoComplete="off"
                    autoCapitalize="off"
                    className="w-full bg-transparent font-mono text-[13px] text-slate-100 placeholder:text-slate-500 focus:outline-none"
                  />
                </>
              )}
            </form>
          </div>

          {/* Quick Command Chips & History Navigation */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800 bg-slate-950/60 px-3 py-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="mr-1 text-[11px] font-medium text-slate-400">Raccourcis :</span>
              {QUICK_CHIPS.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  disabled={isAuthPending}
                  onClick={(e) => {
                    e.stopPropagation();
                    onExecute(chip);
                    inputRef.current?.focus();
                  }}
                  className="rounded border border-slate-700 bg-slate-800/80 px-2 py-0.5 font-mono text-[11px] text-slate-300 transition-colors hover:border-sky-500 hover:text-sky-300 disabled:opacity-40"
                >
                  {chip}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1">
              <span className="mr-1 font-mono text-[11px] text-slate-400 tabular-nums">
                {historyIndex !== -1
                  ? `Hist. ${historyIndex + 1}/${vfs.history.length}`
                  : `Hist. (${vfs.history.length})`}
              </span>
              <button
                type="button"
                disabled={isAuthPending || vfs.history.length === 0 || historyIndex === 0}
                onClick={(e) => {
                  e.stopPropagation();
                  navigateHistory('up');
                }}
                className="inline-flex h-6 w-6 items-center justify-center rounded border border-slate-700 bg-slate-800/90 text-slate-300 transition-colors hover:border-sky-500 hover:text-sky-300 disabled:opacity-35"
                title="Commande précédente (Flèche haut ↑)"
                aria-label="Commande précédente dans l'historique"
              >
                <ArrowUp className="h-3 w-3" />
              </button>
              <button
                type="button"
                disabled={isAuthPending || historyIndex === -1}
                onClick={(e) => {
                  e.stopPropagation();
                  navigateHistory('down');
                }}
                className="inline-flex h-6 w-6 items-center justify-center rounded border border-slate-700 bg-slate-800/90 text-slate-300 transition-colors hover:border-sky-500 hover:text-sky-300 disabled:opacity-35"
                title="Commande suivante (Flèche bas ↓)"
                aria-label="Commande suivante dans l'historique"
              >
                <ArrowDown className="h-3 w-3" />
              </button>
            </div>
          </div>
        </div>

        {/* Live Directory Inspector Sidebar */}
        {showInspector && (
          <aside
            className={`lg:col-span-4 flex flex-col border-t lg:border-t-0 lg:border-l border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-900/70 ${
              isFullscreen ? 'min-h-0 overflow-hidden' : ''
            }`}
          >
            <div className="border-b border-slate-200 px-3.5 py-2.5 dark:border-slate-800">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Répertoire courant
                </span>
                <span className="font-mono text-xs text-slate-500 tabular-nums dark:text-slate-400">
                  {dirChildren.length} éléments
                </span>
              </div>
              <p className="mt-0.5 font-mono text-xs font-medium text-slate-800 truncate dark:text-slate-200">
                {vfs.cwd}
              </p>
            </div>

            <div
              className={`terminal-scroll flex-1 overflow-y-auto p-2.5 ${
                isFullscreen ? 'min-h-0 max-h-none' : 'max-h-[420px]'
              }`}
            >
              {vfs.cwd !== '/' && (
                <button
                  type="button"
                  disabled={isAuthPending}
                  onClick={() => onExecute('cd ..')}
                  className="mb-1 flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left font-mono text-xs text-slate-600 hover:bg-slate-200/60 disabled:opacity-40 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  <ChevronRight className="h-3.5 w-3.5 rotate-180 text-slate-400 dark:text-slate-500" />
                  <span>.. (dossier parent)</span>
                </button>
              )}

              {dirChildren.length === 0 ? (
                <p className="px-2 py-6 text-center text-xs text-slate-400 dark:text-slate-500">
                  Répertoire vide
                </p>
              ) : (
                <ul className="space-y-1">
                  {dirChildren.map((node) => (
                    <li
                      key={node.name}
                      className="group flex items-center justify-between gap-2 rounded-md border border-transparent px-2 py-1.5 hover:border-slate-200 hover:bg-white dark:hover:border-slate-700 dark:hover:bg-slate-800"
                    >
                      <button
                        type="button"
                        disabled={isAuthPending}
                        onClick={() => {
                          if (node.type === 'dir') {
                            onExecute(`cd ${node.name}`);
                          } else {
                            onExecute(`cat ${node.name}`);
                          }
                        }}
                        className="flex min-w-0 flex-1 items-center gap-2 text-left disabled:opacity-40"
                      >
                        {node.type === 'dir' ? (
                          <Folder className="h-3.5 w-3.5 shrink-0 text-sky-600 dark:text-sky-400" />
                        ) : node.type === 'symlink' ? (
                          <Link2 className="h-3.5 w-3.5 shrink-0 text-indigo-500 dark:text-indigo-400" />
                        ) : (
                          <FileText className="h-3.5 w-3.5 shrink-0 text-slate-400 dark:text-slate-500" />
                        )}
                        <span className="truncate font-mono text-xs font-medium text-slate-800 dark:text-slate-200">
                          {node.name}
                        </span>
                      </button>

                      <div className="shrink-0 text-right font-mono text-[10px] text-slate-500 tabular-nums dark:text-slate-400">
                        <div>{formatMode(node)}</div>
                        <div className="text-slate-400 dark:text-slate-500">
                          {node.owner} · #{node.inode}
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* Live Users Summary Footer */}
            <div className="border-t border-slate-200 bg-white px-3.5 py-2.5 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
              <div className="flex items-center justify-between">
                <span>Comptes actifs : {vfs.users.length}</span>
                <span>Groupes : {vfs.groups.length}</span>
                <span>Processus : {vfs.processes.length}</span>
              </div>
            </div>
          </aside>
        )}
      </div>
    </div>
  );
}
