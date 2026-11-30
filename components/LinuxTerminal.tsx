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
}: LinuxTerminalProps) {
  const [input, setInput] = useState('');
  const [historyIndex, setHistoryIndex] = useState<number>(-1);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [showInspector, setShowInspector] = useState(!compact);

  const inputRef = useRef<HTMLInputElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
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
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [entries, vfs.pendingAuth]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (vfs.pendingAuth) {
      onExecute(input);
      setInput('');
      setHistoryIndex(-1);
      setSuggestions([]);
      return;
    }
    const cmd = input.trim();
    if (!cmd) return;
    onExecute(cmd);
    setInput('');
    setHistoryIndex(-1);
    setSuggestions([]);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (vfs.pendingAuth) {
      if (e.key === 'Escape' || (e.ctrlKey && e.key.toLowerCase() === 'c')) {
        e.preventDefault();
        setInput('');
        setSuggestions([]);
        onCancelAuth?.();
      } else if (e.key === 'Tab' || e.key === 'ArrowUp' || e.key === 'ArrowDown') {
        e.preventDefault();
      }
      return;
    }

    if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (vfs.history.length === 0) return;
      const nextIdx =
        historyIndex === -1 ? vfs.history.length - 1 : Math.max(0, historyIndex - 1);
      setHistoryIndex(nextIdx);
      setInput(vfs.history[nextIdx] || '');
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (historyIndex === -1) return;
      if (historyIndex >= vfs.history.length - 1) {
        setHistoryIndex(-1);
        setInput('');
      } else {
        const nextIdx = historyIndex + 1;
        setHistoryIndex(nextIdx);
        setInput(vfs.history[nextIdx] || '');
      }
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
    <div className="flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white">
      {/* Terminal Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-4 py-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <TerminalIcon className="h-4 w-4 text-sky-600" />
          <span
            className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 font-mono text-[11px] font-semibold ${
              vfs.currentUser === 'root'
                ? 'border-rose-200 bg-rose-50 text-rose-700'
                : 'border-emerald-200 bg-emerald-50 text-emerald-700'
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
          <span className="text-xs text-slate-400">·</span>
          <span className="font-mono text-xs text-slate-600 truncate max-w-[180px] sm:max-w-xs">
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
              className="inline-flex items-center gap-1.5 rounded-md border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700 transition-colors hover:bg-rose-100 disabled:opacity-50"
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
              className="inline-flex items-center gap-1.5 rounded-md border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800 transition-colors hover:bg-amber-100 disabled:opacity-50"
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
              className="inline-flex items-center gap-1.5 rounded-md border border-sky-200 bg-sky-50 px-2.5 py-1 text-xs font-semibold text-sky-700 hover:bg-sky-100"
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
                ? 'border-sky-200 bg-sky-50 text-sky-700'
                : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-100'
            }`}
          >
            <FolderTree className="h-3.5 w-3.5" />
            <span>Arborescence</span>
          </button>
          <button
            type="button"
            onClick={onClear}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-100"
            title="Effacer l'écran (clear)"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Effacer</span>
          </button>
          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-100"
            title="Réinitialiser le système de fichiers"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Réinitialiser</span>
          </button>
        </div>
      </div>

      {/* Main Split: Terminal Viewport + Optional Live Inspector */}
      <div className={`grid grid-cols-1 ${showInspector ? 'lg:grid-cols-12' : ''}`}>
        {/* Dark Terminal Viewport */}
        <div
          className={`${showInspector ? 'lg:col-span-8' : ''} flex flex-col bg-slate-900 text-slate-100`}
          onClick={() => inputRef.current?.focus()}
        >
          <div
            ref={scrollRef}
            className={`terminal-scroll overflow-y-auto p-4 font-mono text-[13px] leading-relaxed ${
              compact ? 'h-[400px]' : 'h-[460px]'
            }`}
          >
            <div className="mb-4 border-b border-slate-800 pb-3 text-xs text-slate-400 space-y-1">
              <p>
                Simulateur GNU/Linux LinuxLab — Tapez <span className="text-sky-400">help</span> pour la liste des commandes, <span className="text-sky-400">Tab</span> pour l’autocomplétion et ↑/↓ pour l’historique.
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
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder="Saisissez une commande Linux..."
                    spellCheck={false}
                    autoComplete="off"
                    autoCapitalize="off"
                    className="w-full bg-transparent font-mono text-[13px] text-slate-100 placeholder:text-slate-500 focus:outline-none"
                  />
                </>
              )}
            </form>
          </div>

          {/* Quick Command Chips */}
          <div className="flex flex-wrap items-center gap-1.5 border-t border-slate-800 bg-slate-950/60 px-3 py-2">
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
        </div>

        {/* Live Directory Inspector Sidebar */}
        {showInspector && (
          <aside className="lg:col-span-4 flex flex-col border-t lg:border-t-0 lg:border-l border-slate-200 bg-slate-50">
            <div className="border-b border-slate-200 px-3.5 py-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Répertoire courant
                </span>
                <span className="font-mono text-xs text-slate-500 tabular-nums">
                  {dirChildren.length} éléments
                </span>
              </div>
              <p className="mt-0.5 font-mono text-xs font-medium text-slate-800 truncate">
                {vfs.cwd}
              </p>
            </div>

            <div className="terminal-scroll flex-1 overflow-y-auto p-2.5 max-h-[420px]">
              {vfs.cwd !== '/' && (
                <button
                  type="button"
                  disabled={isAuthPending}
                  onClick={() => onExecute('cd ..')}
                  className="mb-1 flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left font-mono text-xs text-slate-600 hover:bg-slate-200/60 disabled:opacity-40"
                >
                  <ChevronRight className="h-3.5 w-3.5 rotate-180 text-slate-400" />
                  <span>.. (dossier parent)</span>
                </button>
              )}

              {dirChildren.length === 0 ? (
                <p className="px-2 py-6 text-center text-xs text-slate-400">
                  Répertoire vide
                </p>
              ) : (
                <ul className="space-y-1">
                  {dirChildren.map((node) => (
                    <li
                      key={node.name}
                      className="group flex items-center justify-between gap-2 rounded-md border border-transparent px-2 py-1.5 hover:border-slate-200 hover:bg-white"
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
                          <Folder className="h-3.5 w-3.5 shrink-0 text-sky-600" />
                        ) : node.type === 'symlink' ? (
                          <Link2 className="h-3.5 w-3.5 shrink-0 text-indigo-500" />
                        ) : (
                          <FileText className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                        )}
                        <span className="truncate font-mono text-xs font-medium text-slate-800">
                          {node.name}
                        </span>
                      </button>

                      <div className="shrink-0 text-right font-mono text-[10px] text-slate-500 tabular-nums">
                        <div>{formatMode(node)}</div>
                        <div className="text-slate-400">
                          {node.owner} · #{node.inode}
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* Live Users Summary Footer */}
            <div className="border-t border-slate-200 bg-white px-3.5 py-2.5 text-xs text-slate-600">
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
