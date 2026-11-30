'use client';

import React, { useState, useMemo } from 'react';
import { Search, Play, AlertTriangle, Sparkles, ShieldAlert } from 'lucide-react';
import {
  COMMANDS_ATLAS,
  COMMAND_CATEGORIES,
  CommandCategory,
} from '@/lib/data/commands';

interface CommandAtlasProps {
  onRunInTerminal: (command: string) => void;
  onAskLia: (question: string, meta?: { title: string; prompt: string }) => void;
}

export default function CommandAtlas({ onRunInTerminal, onAskLia }: CommandAtlasProps) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<'Toutes' | CommandCategory>('Toutes');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return COMMANDS_ATLAS.filter((cmd) => {
      const matchCat = category === 'Toutes' || cmd.category === category;
      if (!matchCat) return false;
      if (!q) return true;
      return (
        cmd.name.toLowerCase().includes(q) ||
        cmd.summary.toLowerCase().includes(q) ||
        cmd.syntax.toLowerCase().includes(q) ||
        cmd.options.some(
          (o) =>
            o.flag.toLowerCase().includes(q) || o.desc.toLowerCase().includes(q)
        )
      );
    });
  }, [query, category]);

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* Search & Category Filter Header */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-4 transition-colors sm:p-5 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
          <div className="min-w-0">
            <h2 className="font-display text-lg font-bold text-slate-900 sm:text-xl dark:text-slate-100">
              Atlas des Commandes GNU/Linux
            </h2>
            <p className="mt-0.5 text-xs sm:text-sm text-slate-600 dark:text-slate-300">
              Référence complète des commandes du cours, options d’examen et exemples exécutables.
            </p>
          </div>
          <span className="font-mono text-xs font-medium text-slate-500 tabular-nums shrink-0 dark:text-slate-400">
            {filtered.length} commande{filtered.length > 1 ? 's' : ''} affichée{filtered.length > 1 ? 's' : ''}
          </span>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row">
          <div className="relative flex-1 min-w-0">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Rechercher une commande (find, sed, chmod...)"
              className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-4 text-base text-slate-900 placeholder:text-slate-400 focus:border-sky-500 focus:bg-white focus:outline-none sm:text-sm dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:bg-slate-800"
            />
          </div>
          {query.trim() && (
            <button
              type="button"
              onClick={() =>
                onAskLia(
                  `Explique-moi en détail la commande ou notion Linux "${query.trim()}" : rôle, syntaxe, options principales, exemples concrets exécutables et pièges d'examen.`,
                  { title: 'Atlas des Commandes', prompt: query.trim() }
                )
              }
              className="inline-flex min-h-[40px] shrink-0 items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-slate-800 dark:bg-sky-600 dark:hover:bg-sky-500"
            >
              <Sparkles className="h-3.5 w-3.5 text-sky-400 dark:text-white" />
              <span>Expliquer « {query.trim()} » avec Lia</span>
            </button>
          )}
        </div>

        <div className="terminal-scroll flex gap-1.5 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible sm:pb-0">
          {COMMAND_CATEGORIES.map((cat) => {
            const active = category === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`shrink-0 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                  active
                    ? 'border-sky-600 bg-sky-600 text-white'
                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 dark:hover:text-white'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>
      </div>

      {/* Command Cards Grid */}
      {filtered.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-6 text-center space-y-4 sm:p-10 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-sm text-slate-600 dark:text-slate-300">
            « <strong className="font-mono text-slate-900 dark:text-slate-100">{query}</strong> » ne figure pas dans la liste rapide, mais <strong>Lia</strong> connaît toutes les commandes GNU/Linux.
          </p>
          <button
            type="button"
            onClick={() =>
              onAskLia(
                `Explique-moi la commande GNU/Linux "${query.trim()}" : à quoi elle sert, sa syntaxe, ses options clés, 2 exemples concrets et les pièges à éviter.`,
                { title: 'Commande hors atlas', prompt: query.trim() }
              )
            }
            className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-sky-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-sky-700"
          >
            <Sparkles className="h-4 w-4" />
            <span>Demander à Lia d’expliquer « {query.trim()} »</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {filtered.map((cmd) => (
            <div
              key={cmd.name}
              className="flex min-w-0 flex-col justify-between rounded-xl border border-slate-200 bg-white p-4 transition-colors sm:p-5 dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="space-y-3 min-w-0">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-mono text-lg font-bold text-slate-900 dark:text-slate-100">
                        {cmd.name}
                      </h3>
                      <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                        · {cmd.category}
                      </span>
                      {cmd.requiresRoot && (
                        <span className="inline-flex items-center gap-1 rounded-md border border-rose-200 bg-rose-50 px-1.5 py-0.5 text-[11px] font-semibold text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/50 dark:text-rose-300">
                          <ShieldAlert className="h-3 w-3" />
                          <span>root requis</span>
                        </span>
                      )}
                    </div>
                    <p className="mt-1 break-all font-mono text-xs text-sky-700 dark:text-sky-400">
                      {cmd.syntax}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        onAskLia(
                          `Explique-moi la commande Linux "${cmd.name}" (${cmd.syntax}), ses options principales et donne-moi 2 exemples concrets dont un piège d'examen.`,
                          { title: `Commande ${cmd.name}`, prompt: cmd.syntax }
                        )
                      }
                      className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:border-sky-300 hover:text-sky-700 sm:min-h-0 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-sky-500 dark:hover:text-sky-300"
                      title="Demander une explication à Lia"
                    >
                      <Sparkles className="h-3.5 w-3.5 text-sky-600 dark:text-sky-400" />
                      <span>Lia</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onRunInTerminal(cmd.example)}
                      className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-sky-200 bg-sky-50 px-3 py-1.5 text-xs font-semibold text-sky-700 transition-colors hover:bg-sky-100 sm:min-h-0 dark:border-sky-800/70 dark:bg-sky-950/60 dark:text-sky-300 dark:hover:bg-sky-900/60"
                    >
                      <Play className="h-3.5 w-3.5" />
                      <span>Tester</span>
                    </button>
                  </div>
                </div>

                <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                  {cmd.summary}
                </p>

                {cmd.options.length > 0 && (
                  <div className="rounded-lg border border-slate-100 bg-slate-50/70 p-3 space-y-1.5 dark:border-slate-800 dark:bg-slate-800/50">
                    {cmd.options.map((opt) => (
                      <div key={opt.flag} className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 text-xs">
                        <code className="shrink-0 font-mono font-semibold text-slate-900 dark:text-slate-100">
                          {opt.flag}
                        </code>
                        <span className="text-slate-400 dark:text-slate-500">—</span>
                        <span className="min-w-0 flex-1 break-words text-slate-600 dark:text-slate-300">{opt.desc}</span>
                      </div>
                    ))}
                  </div>
                )}

                {cmd.examTrap && (
                  <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50/60 px-3 py-2 text-xs text-amber-950 dark:border-amber-800/60 dark:bg-amber-950/30 dark:text-amber-100">
                    <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
                    <span className="min-w-0 break-words">{cmd.examTrap}</span>
                  </div>
                )}
              </div>

              <div className="mt-4 border-t border-slate-100 pt-3 dark:border-slate-800">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                  Exemple :{' '}
                </span>
                <code className="break-all font-mono text-xs text-slate-800 dark:text-slate-200">$ {cmd.example}</code>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
