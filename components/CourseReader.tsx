'use client';

import React, { useState } from 'react';
import {
  BookOpen,
  Play,
  AlertTriangle,
  Sparkles,
  CheckCircle2,
  Circle,
  ChevronRight,
} from 'lucide-react';
import { COURSE_MODULES } from '@/lib/data/courses';

interface CourseReaderProps {
  completedModules: string[];
  onToggleComplete: (moduleId: string) => void;
  onRunInTerminal: (command: string) => void;
  onAskLia: (question: string, meta?: { title: string; prompt: string }) => void;
}

export default function CourseReader({
  completedModules,
  onToggleComplete,
  onRunInTerminal,
  onAskLia,
}: CourseReaderProps) {
  const [selectedId, setSelectedId] = useState<string>(COURSE_MODULES[0].id);

  const activeModule =
    COURSE_MODULES.find((m) => m.id === selectedId) || COURSE_MODULES[0];
  const isCompleted = completedModules.includes(activeModule.id);

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Left Curriculum Sidebar */}
      <aside className="lg:col-span-4 space-y-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900">
                Programme complet
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Tous les cours, TP & bonus experts
              </p>
            </div>
            <span className="font-mono text-xs font-semibold text-sky-700 tabular-nums">
              {completedModules.length}/{COURSE_MODULES.length}
            </span>
          </div>

          <div className="mt-3 space-y-1.5">
            {COURSE_MODULES.map((mod) => {
              const selected = mod.id === activeModule.id;
              const done = completedModules.includes(mod.id);
              return (
                <button
                  key={mod.id}
                  type="button"
                  onClick={() => setSelectedId(mod.id)}
                  className={`flex w-full items-start gap-3 rounded-lg border p-3 text-left transition-colors ${
                    selected
                      ? 'border-sky-200 bg-sky-50/70'
                      : 'border-transparent hover:border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <span className="mt-0.5 font-mono text-xs font-semibold text-slate-400 tabular-nums">
                    {mod.number}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`text-sm font-semibold leading-snug ${
                          selected ? 'text-sky-900' : 'text-slate-800'
                        }`}
                      >
                        {mod.title}
                      </span>
                      {done && (
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                      )}
                    </div>
                    <p className="mt-1 text-xs text-slate-500">
                      {mod.level} · {mod.duration}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </aside>

      {/* Right Lesson Content */}
      <article className="lg:col-span-8 space-y-6">
        <div className="rounded-xl border border-slate-200 bg-white p-6">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-5">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-500">
                <span className="text-sky-700 font-semibold">Module {activeModule.number}</span>
                <span>·</span>
                <span>{activeModule.level}</span>
                <span>·</span>
                <span>{activeModule.duration}</span>
                <span>·</span>
                <span>{activeModule.sourceRef}</span>
              </div>
              <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
                {activeModule.title}
              </h1>
              <p className="text-sm text-slate-600">{activeModule.subtitle}</p>
            </div>

            <button
              type="button"
              onClick={() => onToggleComplete(activeModule.id)}
              className={`inline-flex shrink-0 items-center gap-2 rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors ${
                isCompleted
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              {isCompleted ? (
                <>
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  <span>Module maîtrisé</span>
                </>
              ) : (
                <>
                  <Circle className="h-4 w-4 text-slate-400" />
                  <span>Marquer comme maîtrisé</span>
                </>
              )}
            </button>
          </div>

          {/* Sections */}
          <div className="mt-6 space-y-8">
            {activeModule.sections.map((section) => (
              <section key={section.id} className="space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-slate-900">
                      <BookOpen className="h-4 w-4 text-sky-600" />
                      <span>{section.title}</span>
                    </h2>
                    <p className="mt-1 text-sm leading-relaxed text-slate-600">
                      {section.summary}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onAskLia(
                        `Explique-moi en détail la notion "${section.title}" du module "${activeModule.title}" avec des exemples concrets et un petit exercice pratique.`,
                        { title: activeModule.title, prompt: section.title }
                      )
                    }
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:border-sky-300 hover:text-sky-700"
                  >
                    <Sparkles className="h-3.5 w-3.5 text-sky-600" />
                    <span>Demander à Lia</span>
                  </button>
                </div>

                {section.keyPoints && section.keyPoints.length > 0 && (
                  <ul className="space-y-2 rounded-lg border border-slate-200 bg-slate-50/70 p-4">
                    {section.keyPoints.map((pt, idx) => (
                      <li key={idx} className="flex items-start gap-2.5 text-sm text-slate-700">
                        <ChevronRight className="mt-0.5 h-4 w-4 shrink-0 text-sky-600" />
                        <span className="leading-relaxed">{pt}</span>
                      </li>
                    ))}
                  </ul>
                )}

                {section.table && (
                  <div className="overflow-x-auto rounded-lg border border-slate-200">
                    <table className="w-full border-collapse text-left text-sm">
                      <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-600">
                        <tr>
                          {section.table.headers.map((h) => (
                            <th key={h} className="border-b border-slate-200 px-4 py-2.5">
                              {h}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 bg-white">
                        {section.table.rows.map((row, rIdx) => (
                          <tr key={rIdx} className="group hover:bg-slate-50/60">
                            {row.map((cell, cIdx) => (
                              <td
                                key={cIdx}
                                className={`px-4 py-2.5 ${
                                  cIdx === 0
                                    ? 'font-mono text-xs font-semibold text-slate-900'
                                    : 'text-slate-600'
                                }`}
                              >
                                {cIdx === 0 ? (
                                  <div className="flex items-center justify-between gap-2">
                                    <span>{cell}</span>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        onAskLia(
                                          `Explique-moi clairement "${cell}" dans le contexte du cours "${section.title}" (${row.slice(1).join(' — ')}) avec des exemples concrets.`,
                                          { title: activeModule.title, prompt: cell }
                                        )
                                      }
                                      className="inline-flex shrink-0 items-center gap-1 rounded border border-slate-200 bg-white px-1.5 py-0.5 font-sans text-[10px] font-medium text-slate-500 opacity-75 transition-opacity hover:border-sky-300 hover:text-sky-700 group-hover:opacity-100"
                                      title={`Demander à Lia d'expliquer ${cell}`}
                                    >
                                      <Sparkles className="h-2.5 w-2.5 text-sky-600" />
                                      <span>Lia</span>
                                    </button>
                                  </div>
                                ) : (
                                  cell
                                )}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                {section.examples && section.examples.length > 0 && (
                  <div className="space-y-2.5">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Exemples concrets à tester
                    </h3>
                    <div className="grid grid-cols-1 gap-2.5">
                      {section.examples.map((ex, eIdx) => (
                        <div
                          key={eIdx}
                          className="flex flex-col justify-between gap-3 rounded-lg border border-slate-200 bg-white p-3.5 sm:flex-row sm:items-center"
                        >
                          <div className="min-w-0 space-y-1">
                            <code className="block overflow-x-auto font-mono text-xs font-semibold text-sky-700">
                              $ {ex.command}
                            </code>
                            <p className="text-xs text-slate-600">{ex.explanation}</p>
                          </div>
                          <div className="flex shrink-0 items-center gap-2">
                            <button
                              type="button"
                              onClick={() =>
                                onAskLia(
                                  `Explique-moi étape par étape cette commande du cours : \`${ex.command}\` (rôle de chaque option/argument et résultat attendu).`,
                                  { title: activeModule.title, prompt: ex.command }
                                )
                              }
                              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:border-sky-300 hover:text-sky-700"
                              title="Demander à Lia d'expliquer cette commande"
                            >
                              <Sparkles className="h-3.5 w-3.5 text-sky-600" />
                              <span>Expliquer</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => onRunInTerminal(ex.command)}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-sky-200 bg-sky-50 px-3 py-1.5 text-xs font-semibold text-sky-700 transition-colors hover:bg-sky-100"
                            >
                              <Play className="h-3.5 w-3.5" />
                              <span>Tester</span>
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {section.examTrap && (
                  <div className="rounded-lg border border-amber-200 bg-amber-50/70 p-4">
                    <div className="flex items-start gap-2.5">
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-wider text-amber-800">
                          Piège d’examen fréquent
                        </p>
                        <p className="mt-1 text-sm text-amber-950">{section.examTrap}</p>
                      </div>
                    </div>
                  </div>
                )}

                {section.expertTip && (
                  <div className="rounded-lg border border-sky-200 bg-sky-50/60 p-4">
                    <div className="flex items-start gap-2.5">
                      <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-sky-600" />
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-wider text-sky-800">
                          Pour épater le professeur
                        </p>
                        <p className="mt-1 text-sm text-slate-800">{section.expertTip}</p>
                      </div>
                    </div>
                  </div>
                )}
              </section>
            ))}
          </div>
        </div>
      </article>
    </div>
  );
}
