'use client';

import React, { useState, useEffect } from 'react';
import {
  Shield,
  HardDrive,
  Users,
  Play,
  Trash2,
  RotateCcw,
  Sparkles,
  Maximize2,
  Minimize2,
} from 'lucide-react';

interface SimulatorsViewProps {
  onRunInTerminal: (command: string) => void;
  onAskLia: (question: string, meta?: { title: string; prompt: string }) => void;
  disableGlobalShortcuts?: boolean;
}

type LabTab = 'permissions' | 'inodes' | 'passwd';

export default function SimulatorsView({
  onRunInTerminal,
  onAskLia,
  disableGlobalShortcuts = false,
}: SimulatorsViewProps) {
  const [activeLab, setActiveLab] = useState<LabTab>('permissions');
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    if (!isFullscreen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const handleEsc = (e: KeyboardEvent) => {
      if (disableGlobalShortcuts) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        setIsFullscreen(false);
      }
    };
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleEsc);
    };
  }, [isFullscreen, disableGlobalShortcuts]);

  // Lab 1: Permissions & Umask state
  const [targetType, setTargetType] = useState<'file' | 'dir'>('dir');
  const [perms, setPerms] = useState({
    ur: true, uw: true, ux: true,
    gr: true, gw: false, gx: true,
    or: false, ow: false, ox: true,
    suid: false, sgid: false, sticky: false,
  });
  const [umaskVal, setUmaskVal] = useState<'022' | '027' | '077' | '002'>('022');

  // Lab 2: Inodes & Links state
  const [blockKb, setBlockKb] = useState<1 | 2 | 4>(1);
  const [originalDeleted, setOriginalDeleted] = useState(false);

  // Lab 3: /etc/passwd & password states
  const [selectedFieldIdx, setSelectedFieldIdx] = useState<number>(1);

  const togglePerm = (key: keyof typeof perms) =>
    setPerms((prev) => ({ ...prev, [key]: !prev[key] }));

  const uVal = (perms.ur ? 4 : 0) + (perms.uw ? 2 : 0) + (perms.ux ? 1 : 0);
  const gVal = (perms.gr ? 4 : 0) + (perms.gw ? 2 : 0) + (perms.gx ? 1 : 0);
  const oVal = (perms.or ? 4 : 0) + (perms.ow ? 2 : 0) + (perms.ox ? 1 : 0);
  const sVal = (perms.suid ? 4 : 0) + (perms.sgid ? 2 : 0) + (perms.sticky ? 1 : 0);

  const octalString = sVal > 0 ? `${sVal}${uVal}${gVal}${oVal}` : `${uVal}${gVal}${oVal}`;
  const symU = `${perms.ur ? 'r' : '-'}${perms.uw ? 'w' : '-'}${perms.suid ? (perms.ux ? 's' : 'S') : perms.ux ? 'x' : '-'}`;
  const symG = `${perms.gr ? 'r' : '-'}${perms.gw ? 'w' : '-'}${perms.sgid ? (perms.gx ? 's' : 'S') : perms.gx ? 'x' : '-'}`;
  const symO = `${perms.or ? 'r' : '-'}${perms.ow ? 'w' : '-'}${perms.sticky ? (perms.ox ? 't' : 'T') : perms.ox ? 'x' : '-'}`;
  const rwxString = `${targetType === 'dir' ? 'd' : '-'}${symU}${symG}${symO}`;

  // Umask math
  const umaskInt = parseInt(umaskVal, 8);
  const defaultFileOctal = (0o666 & ~umaskInt).toString(8).padStart(3, '0');
  const defaultDirOctal = (0o777 & ~umaskInt).toString(8).padStart(3, '0');

  // Inode 13 pointers math (4-byte block addresses)
  const ptrsPerBlock = (blockKb * 1024) / 4;
  const directBlocks = 10;
  const singleBlocks = ptrsPerBlock;
  const doubleBlocks = ptrsPerBlock * ptrsPerBlock;
  const tripleBlocks = ptrsPerBlock * ptrsPerBlock * ptrsPerBlock;
  const totalBlocks = directBlocks + singleBlocks + doubleBlocks + tripleBlocks;
  const maxSizeGb = (totalBlocks * blockKb) / (1024 * 1024);

  const PASSWD_FIELDS = [
    {
      label: 'etudiant',
      title: '1. Login (Nom d’utilisateur)',
      desc: 'Identifiant unique de connexion (sans espace ni majuscule recommandée).',
    },
    {
      label: 'x',
      title: '2. Indicateur de mot de passe',
      desc: 'x = haché dans /etc/shadow ; * = compte système bloqué ; !! = créé sans mot de passe ; ! = verrouillé ; champ vide = AUCUN mot de passe (passwd -d).',
    },
    {
      label: '1000',
      title: '3. UID (User ID)',
      desc: '0 = root (super-utilisateur), 1–999 = comptes système/démons, ≥ 1000 = utilisateurs standards.',
    },
    {
      label: '1000',
      title: '4. GID (Group ID primaire)',
      desc: 'Numéro du groupe principal attribué automatiquement aux fichiers créés par cet utilisateur.',
    },
    {
      label: 'Etudiant Master,,,',
      title: '5. Commentaire (GECOS)',
      desc: 'Informations descriptives (Nom complet, bureau, téléphone).',
    },
    {
      label: '/home/etudiant',
      title: '6. Répertoire personnel ($HOME)',
      desc: 'Dossier ouvert automatiquement à la connexion et désigné par ~.',
    },
    {
      label: '/bin/bash',
      title: '7. Shell de connexion',
      desc: 'Interpréteur lancé à l’ouverture de session (/bin/bash, /bin/sh, ou /usr/sbin/nologin pour bloquer la connexion interactive).',
    },
  ];

  return (
    <div
      className={
        isFullscreen
          ? 'fixed inset-0 z-50 flex h-[100dvh] w-full flex-col overflow-hidden bg-slate-50 dark:bg-slate-950'
          : 'space-y-5 sm:space-y-6'
      }
    >
      {/* Lab Switcher */}
      <div
        className={
          isFullscreen
            ? 'border-b border-slate-200 bg-white px-4 py-3 transition-colors sm:px-6 sm:py-4 dark:border-slate-800 dark:bg-slate-900'
            : 'rounded-xl border border-slate-200 bg-white p-4 transition-colors dark:border-slate-800 dark:bg-slate-900'
        }
      >
        <div
          className={`flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:gap-4 ${
            isFullscreen ? 'mx-auto max-w-7xl' : ''
          }`}
        >
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900 sm:text-xl dark:text-slate-100">
              Simulateurs Interactifs GNU/Linux
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
              Visualisez et calculez instantanément les mécanismes clés évalués en examen.
            </p>
          </div>
          <div className="terminal-scroll flex items-center gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible sm:pb-0">
            <button
              type="button"
              onClick={() => setActiveLab('permissions')}
              className={`inline-flex min-h-[38px] shrink-0 items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors sm:px-3.5 sm:py-2 ${
                activeLab === 'permissions'
                  ? 'border-sky-600 bg-sky-600 text-white'
                  : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              <Shield className="h-4 w-4" />
              <span>Permissions & Umask</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveLab('inodes')}
              className={`inline-flex min-h-[38px] shrink-0 items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors sm:px-3.5 sm:py-2 ${
                activeLab === 'inodes'
                  ? 'border-sky-600 bg-sky-600 text-white'
                  : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              <HardDrive className="h-4 w-4" />
              <span>Inodes & Liens (ln)</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveLab('passwd')}
              className={`inline-flex min-h-[38px] shrink-0 items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors sm:px-3.5 sm:py-2 ${
                activeLab === 'passwd'
                  ? 'border-sky-600 bg-sky-600 text-white'
                  : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              <Users className="h-4 w-4" />
              <span>Anatomie /etc/passwd</span>
            </button>
            <button
              type="button"
              onClick={() => setIsFullscreen((prev) => !prev)}
              className={`inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors sm:py-2 ${
                isFullscreen
                  ? 'border-slate-900 bg-slate-900 text-white hover:bg-slate-800 dark:border-sky-500 dark:bg-sky-600 dark:hover:bg-sky-500'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
              }`}
              title={isFullscreen ? 'Quitter le plein écran (Échap)' : 'Afficher les simulateurs en plein écran'}
            >
              {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
              <span>{isFullscreen ? 'Réduire' : 'Plein écran'}</span>
            </button>
          </div>
        </div>
      </div>

      <div className={isFullscreen ? 'terminal-scroll flex-1 overflow-y-auto p-4 sm:p-6' : ''}>
        <div className={isFullscreen ? 'mx-auto max-w-7xl space-y-5 sm:space-y-6' : 'space-y-5 sm:space-y-6'}>

      {/* LAB 1: Permissions & Umask */}
      {activeLab === 'permissions' && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:gap-6">
          <div className="lg:col-span-7 min-w-0 rounded-xl border border-slate-200 bg-white p-4 space-y-5 transition-colors sm:p-6 sm:space-y-6 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4 dark:border-slate-800">
              <div>
                <h3 className="font-display text-lg font-bold text-slate-900 dark:text-slate-100">
                  Calculateur chmod (Octal, Symbolique & Bits Spéciaux)
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Cochez les droits pour voir leur effet réel sur un fichier ou un répertoire.
                </p>
              </div>
              <div className="flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-xs font-semibold dark:border-slate-700 dark:bg-slate-800">
                <button
                  type="button"
                  onClick={() => setTargetType('file')}
                  className={`rounded-md px-3 py-1 ${
                    targetType === 'file'
                      ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-100'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  Fichier (-)
                </button>
                <button
                  type="button"
                  onClick={() => setTargetType('dir')}
                  className={`rounded-md px-3 py-1 ${
                    targetType === 'dir'
                      ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-100'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  Répertoire (d)
                </button>
              </div>
            </div>

            {/* Matrix */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              {[
                { label: 'Propriétaire (u)', r: 'ur', w: 'uw', x: 'ux', val: uVal },
                { label: 'Groupe (g)', r: 'gr', w: 'gw', x: 'gx', val: gVal },
                { label: 'Autres (o)', r: 'or', w: 'ow', x: 'ox', val: oVal },
              ].map((col) => (
                <div
                  key={col.label}
                  className="rounded-lg border border-slate-200 bg-slate-50/70 p-4 space-y-3 dark:border-slate-800 dark:bg-slate-800/50"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">{col.label}</span>
                    <span className="font-mono text-sm font-bold text-sky-700 tabular-nums dark:text-sky-400">
                      {col.val}
                    </span>
                  </div>
                  <div className="space-y-2 text-xs">
                    {[
                      { k: col.r as keyof typeof perms, lbl: 'Lecture (r = 4)' },
                      { k: col.w as keyof typeof perms, lbl: 'Écriture (w = 2)' },
                      { k: col.x as keyof typeof perms, lbl: 'Exécution (x = 1)' },
                    ].map((item) => (
                      <label key={item.k} className="flex cursor-pointer items-center gap-2 text-slate-700 dark:text-slate-300">
                        <input
                          type="checkbox"
                          checked={perms[item.k]}
                          onChange={() => togglePerm(item.k)}
                          className="h-4 w-4 rounded border-slate-300 text-sky-600 focus:ring-sky-500 dark:border-slate-600 dark:bg-slate-900"
                        />
                        <span>{item.lbl}</span>
                      </label>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            {/* Special Bits */}
            <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-800/50">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Bits Spéciaux (Niveau Expert)
                </span>
                <span className="font-mono text-xs font-bold text-sky-700 tabular-nums dark:text-sky-400">
                  Préfixe : {sVal}
                </span>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 text-xs">
                <label className="flex cursor-pointer items-start gap-2 rounded-md border border-slate-200 bg-white p-2.5 dark:border-slate-700 dark:bg-slate-900">
                  <input
                    type="checkbox"
                    checked={perms.suid}
                    onChange={() => togglePerm('suid')}
                    className="mt-0.5 h-4 w-4 rounded border-slate-300 text-sky-600 dark:border-slate-600"
                  />
                  <div>
                    <div className="font-semibold text-slate-900 dark:text-slate-100">SUID (4000)</div>
                    <div className="text-slate-500 dark:text-slate-400">Exécute avec l’UID du propriétaire</div>
                  </div>
                </label>
                <label className="flex cursor-pointer items-start gap-2 rounded-md border border-slate-200 bg-white p-2.5 dark:border-slate-700 dark:bg-slate-900">
                  <input
                    type="checkbox"
                    checked={perms.sgid}
                    onChange={() => togglePerm('sgid')}
                    className="mt-0.5 h-4 w-4 rounded border-slate-300 text-sky-600 dark:border-slate-600"
                  />
                  <div>
                    <div className="font-semibold text-slate-900 dark:text-slate-100">SGID (2000)</div>
                    <div className="text-slate-500 dark:text-slate-400">Héritage automatique du groupe</div>
                  </div>
                </label>
                <label className="flex cursor-pointer items-start gap-2 rounded-md border border-slate-200 bg-white p-2.5 dark:border-slate-700 dark:bg-slate-900">
                  <input
                    type="checkbox"
                    checked={perms.sticky}
                    onChange={() => togglePerm('sticky')}
                    className="mt-0.5 h-4 w-4 rounded border-slate-300 text-sky-600 dark:border-slate-600"
                  />
                  <div>
                    <div className="font-semibold text-slate-900 dark:text-slate-100">Sticky Bit (1000)</div>
                    <div className="text-slate-500 dark:text-slate-400">Protection suppression (/tmp)</div>
                  </div>
                </label>
              </div>
            </div>

            {/* Result Banner */}
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl bg-slate-900 p-4 text-white dark:border dark:border-slate-800 dark:bg-slate-950">
              <div className="min-w-0 space-y-1">
                <div className="text-[11px] uppercase tracking-wider text-slate-400">
                  Résultat ls -l & commande équivalente
                </div>
                <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1 font-mono">
                  <span className="text-lg font-bold text-emerald-400 sm:text-xl">{rwxString}</span>
                  <span className="break-all text-base font-bold text-sky-400 tabular-nums sm:text-lg">
                    chmod {octalString} {targetType === 'dir' ? '~/Dossier1' : '~/app.php'}
                  </span>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    onAskLia(
                      `Explique-moi ce que signifie exactement \`chmod ${octalString}\` (${rwxString}) sur un ${targetType === 'dir' ? 'répertoire' : 'fichier'}, y compris les bits spéciaux éventuels.`,
                      { title: 'Simulateur Permissions', prompt: `chmod ${octalString}` }
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-semibold text-sky-300 hover:bg-slate-700"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>Expliquer avec Lia</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onRunInTerminal(
                      `chmod ${octalString} ${targetType === 'dir' ? '~/Dossier1' : '~/app.php'} && ls -ld ${targetType === 'dir' ? '~/Dossier1' : '~/app.php'}`
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-lg bg-sky-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-sky-500"
                >
                  <Play className="h-3.5 w-3.5" />
                  <span>Appliquer au Terminal</span>
                </button>
              </div>
            </div>
          </div>

          {/* Right Column: Live Behavioral Impact & Umask */}
          <div className="lg:col-span-5 space-y-6">
            <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-3 transition-colors dark:border-slate-800 dark:bg-slate-900">
              <h4 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
                Ce que ces droits autorisent concrètement
              </h4>
              {targetType === 'dir' ? (
                <ul className="space-y-2 text-xs text-slate-600 dark:text-slate-300">
                  <li>
                    <strong className="text-slate-900 dark:text-slate-100">Propriétaire (u) :</strong>{' '}
                    {perms.ur ? 'Peut lister (ls). ' : 'Ne peut pas lister. '}
                    {perms.uw && perms.ux ? 'Peut créer/supprimer des fichiers. ' : 'Ne peut pas créer/supprimer. '}
                    {perms.ux ? 'Peut entrer (cd).' : 'cd bloqué !'}
                  </li>
                  <li>
                    <strong className="text-slate-900 dark:text-slate-100">Groupe (g) :</strong>{' '}
                    {perms.gr ? 'Lecture OK. ' : 'Lecture refusée. '}
                    {perms.gw && perms.gx ? 'Écriture OK. ' : 'Écriture refusée. '}
                    {perms.gx ? 'Traversée (cd) OK.' : 'Traversée refusée.'}
                  </li>
                  <li>
                    <strong className="text-slate-900 dark:text-slate-100">Autres (o) :</strong>{' '}
                    {perms.or ? 'Lecture OK. ' : 'Lecture refusée. '}
                    {perms.ow && perms.ox ? 'Écriture OK. ' : 'Écriture refusée. '}
                    {perms.ox ? 'Traversée (cd) OK.' : 'Traversée refusée.'}
                  </li>
                </ul>
              ) : (
                <ul className="space-y-2 text-xs text-slate-600 dark:text-slate-300">
                  <li>
                    <strong className="text-slate-900 dark:text-slate-100">Propriétaire (u) :</strong>{' '}
                    {perms.ur ? 'cat/lecture OK. ' : 'Lecture bloquée. '}
                    {perms.uw ? 'Modification OK. ' : 'Modification bloquée. '}
                    {perms.ux ? 'Exécution ./script OK.' : 'Non exécutable.'}
                  </li>
                  <li>
                    <strong className="text-slate-900 dark:text-slate-100">Groupe (g) :</strong>{' '}
                    {perms.gr ? 'Lecture OK. ' : 'Pas de lecture. '}
                    {perms.gw ? 'Écriture OK. ' : 'Pas d’écriture. '}
                    {perms.gx ? 'Exécution OK.' : 'Pas d’exécution.'}
                  </li>
                  <li>
                    <strong className="text-slate-900 dark:text-slate-100">Autres (o) :</strong>{' '}
                    {perms.or ? 'Lecture OK. ' : 'Pas de lecture. '}
                    {perms.ow ? 'Écriture OK. ' : 'Pas d’écriture. '}
                    {perms.ox ? 'Exécution OK.' : 'Pas d’exécution.'}
                  </li>
                </ul>
              )}
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4 transition-colors dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h4 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
                    Simulateur umask (Droits à la création)
                  </h4>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                    Fichiers = 666 & ~umask · Dossiers = 777 & ~umask
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    onAskLia(
                      `Explique-moi le calcul de \`umask ${umaskVal}\` qui donne ${defaultFileOctal} pour les fichiers et ${defaultDirOctal} pour les dossiers.`,
                      { title: 'Simulateur umask', prompt: `umask ${umaskVal}` }
                    )
                  }
                  className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:border-sky-300 hover:text-sky-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-sky-500 dark:hover:text-sky-300"
                >
                  <Sparkles className="h-3 w-3 text-sky-600 dark:text-sky-400" />
                  <span>Lia</span>
                </button>
              </div>
              <div className="flex gap-2">
                {(['022', '027', '077', '002'] as const).map((u) => (
                  <button
                    key={u}
                    type="button"
                    onClick={() => setUmaskVal(u)}
                    className={`rounded-lg border px-3 py-1.5 font-mono text-xs font-semibold ${
                      umaskVal === u
                        ? 'border-sky-600 bg-sky-600 text-white'
                        : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
                    }`}
                  >
                    {u}
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-3 text-center">
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-800/60">
                  <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Nouveau fichier (touch)</div>
                  <div className="mt-1 font-mono text-lg font-bold text-slate-900 tabular-nums dark:text-slate-100">
                    {defaultFileOctal}
                  </div>
                </div>
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-800/60">
                  <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Nouveau dossier (mkdir)</div>
                  <div className="mt-1 font-mono text-lg font-bold text-sky-700 tabular-nums dark:text-sky-400">
                    {defaultDirOctal}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* LAB 2: Inodes & Hard vs Symbolic Links */}
      {activeLab === 'inodes' && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:gap-6">
          <div className="lg:col-span-6 min-w-0 rounded-xl border border-slate-200 bg-white p-4 space-y-5 transition-colors sm:p-6 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4 dark:border-slate-800">
              <div className="min-w-0">
                <h3 className="font-display text-base font-bold text-slate-900 sm:text-lg dark:text-slate-100">
                  Calculateur des 13 Pointeurs d’Inode (ext2)
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Adresses sur 4 octets · 10 directs + 1 simple + 1 double + 1 triple indirect
                </p>
              </div>
              <div className="flex shrink-0 gap-1.5">
                {([1, 2, 4] as const).map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => setBlockKb(sz)}
                    className={`rounded-md border px-2.5 py-1.5 font-mono text-xs font-semibold ${
                      blockKb === sz
                        ? 'border-sky-600 bg-sky-600 text-white'
                        : 'border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                    }`}
                  >
                    {sz} Ko
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2 text-xs">
              {[
                { label: '10 pointeurs directs', blocks: directBlocks },
                { label: `1 simple indirect (${ptrsPerBlock} adr.)`, blocks: singleBlocks },
                { label: `1 double indirect (${ptrsPerBlock}² adr.)`, blocks: doubleBlocks },
                { label: `1 triple indirect (${ptrsPerBlock}³ adr.)`, blocks: tripleBlocks },
              ].map((row) => (
                <div
                  key={row.label}
                  className="flex flex-wrap items-center justify-between gap-1.5 rounded-lg border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 dark:border-slate-800 dark:bg-slate-800/50"
                >
                  <span className="font-medium text-slate-700 dark:text-slate-300">{row.label}</span>
                  <span className="font-mono font-semibold text-slate-900 tabular-nums dark:text-slate-100">
                    {row.blocks.toLocaleString('fr-FR')} blocs (
                    {((row.blocks * blockKb) / 1024).toLocaleString('fr-FR', {
                      maximumFractionDigits: 2,
                    })}{' '}
                    Mo)
                  </span>
                </div>
              ))}
            </div>

            <div className="rounded-xl bg-slate-900 p-4 text-white flex flex-wrap items-center justify-between gap-3 dark:border dark:border-slate-800 dark:bg-slate-950">
              <div>
                <div className="text-xs text-slate-400">Taille maximale d’un fichier</div>
                <div className="font-mono text-2xl font-bold text-sky-400 tabular-nums">
                  {maxSizeGb.toLocaleString('fr-FR', { maximumFractionDigits: 2 })} Go
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <div className="text-right font-mono text-xs text-slate-400 tabular-nums">
                  {ptrsPerBlock} pointeurs / bloc
                </div>
                <button
                  type="button"
                  onClick={() =>
                    onAskLia(
                      `Explique-moi pas à pas le calcul des 13 pointeurs d'un inode ext2 avec des blocs de ${blockKb} Ko (10 directs + simple + double + triple indirect).`,
                      { title: 'Inodes ext2', prompt: `Blocs ${blockKb} Ko` }
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-semibold text-sky-300 hover:bg-slate-700"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>Expliquer</span>
                </button>
              </div>
            </div>
          </div>

          {/* Hard vs Soft link interactive simulation */}
          <div className="lg:col-span-6 min-w-0 rounded-xl border border-slate-200 bg-white p-4 space-y-5 transition-colors sm:p-6 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4 dark:border-slate-800">
              <div>
                <h3 className="font-display text-lg font-bold text-slate-900 dark:text-slate-100">
                  Simulateur Lien Physique vs Lien Symbolique
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Testez ce qui arrive aux données lorsqu’on supprime le fichier d’origine.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOriginalDeleted((p) => !p)}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold ${
                  originalDeleted
                    ? 'border-sky-200 bg-sky-50 text-sky-700 dark:border-sky-800/70 dark:bg-sky-950/60 dark:text-sky-300'
                    : 'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/50 dark:text-rose-300'
                }`}
              >
                {originalDeleted ? (
                  <>
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>Restaurer rapport.txt</span>
                  </>
                ) : (
                  <>
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Exécuter rm rapport.txt</span>
                  </>
                )}
              </button>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 text-xs">
              <div
                className={`rounded-lg border p-3.5 ${
                  originalDeleted
                    ? 'border-dashed border-slate-300 bg-slate-50 opacity-50 dark:border-slate-700 dark:bg-slate-800/40'
                    : 'border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-800/60'
                }`}
              >
                <div className="font-mono font-bold text-slate-900 dark:text-slate-100">rapport.txt</div>
                <div className="mt-1 font-mono text-slate-500 dark:text-slate-400">Inode #1042</div>
                <div className="mt-2 font-semibold text-slate-700 dark:text-slate-300">
                  {originalDeleted ? 'Supprimé du dossier' : 'Fichier original'}
                </div>
              </div>

              <div className="rounded-lg border border-emerald-200 bg-emerald-50/50 p-3.5 dark:border-emerald-800/60 dark:bg-emerald-950/30">
                <div className="font-mono font-bold text-slate-900 dark:text-slate-100">lien_dur (ln)</div>
                <div className="mt-1 font-mono text-emerald-700 dark:text-emerald-400">Inode #1042 (identique)</div>
                <div className="mt-2 font-semibold text-emerald-700 dark:text-emerald-300">
                  Données toujours lisibles ! (compteur liens = {originalDeleted ? '1' : '2'})
                </div>
              </div>

              <div
                className={`rounded-lg border p-3.5 ${
                  originalDeleted
                    ? 'border-rose-200 bg-rose-50/60 dark:border-rose-900/60 dark:bg-rose-950/35'
                    : 'border-sky-200 bg-sky-50/50 dark:border-sky-800/60 dark:bg-sky-950/30'
                }`}
              >
                <div className="font-mono font-bold text-slate-900 dark:text-slate-100">lien_sym (ln -s)</div>
                <div className="mt-1 font-mono text-slate-600 dark:text-slate-400">Inode #1043 (distinct)</div>
                <div
                  className={`mt-2 font-semibold ${
                    originalDeleted
                      ? 'text-rose-700 dark:text-rose-300'
                      : 'text-sky-700 dark:text-sky-300'
                  }`}
                >
                  {originalDeleted
                    ? 'Lien cassé ! Cible rapport.txt introuvable'
                    : 'Pointe vers "rapport.txt"'}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* LAB 3: /etc/passwd Inspector */}
      {activeLab === 'passwd' && (
        <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-5 transition-colors sm:p-6 sm:space-y-6 dark:border-slate-800 dark:bg-slate-900">
          <div>
            <h3 className="font-display text-base font-bold text-slate-900 sm:text-lg dark:text-slate-100">
              Anatomie interactive d’une ligne de /etc/passwd
            </h3>
            <p className="mt-0.5 text-xs sm:text-sm text-slate-600 dark:text-slate-300">
              Cliquez sur chacun des 7 champs séparés par deux-points (:) pour afficher sa signification exacte.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1 rounded-xl bg-slate-900 p-3 font-mono text-xs sm:p-4 sm:text-base dark:border dark:border-slate-800 dark:bg-slate-950">
            {PASSWD_FIELDS.map((field, idx) => (
              <React.Fragment key={field.title}>
                <button
                  type="button"
                  onClick={() => setSelectedFieldIdx(idx)}
                  className={`min-h-[34px] rounded-md px-2 py-1 transition-colors sm:min-h-0 ${
                    selectedFieldIdx === idx
                      ? 'bg-sky-600 text-white font-bold'
                      : 'text-slate-200 hover:bg-slate-800'
                  }`}
                >
                  {field.label}
                </button>
                {idx < PASSWD_FIELDS.length - 1 && (
                  <span className="text-slate-500 font-bold">:</span>
                )}
              </React.Fragment>
            ))}
          </div>

          <div className="rounded-xl border border-sky-200 bg-sky-50/60 p-4 sm:p-5 dark:border-sky-800/60 dark:bg-sky-950/30">
            <h4 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
              {PASSWD_FIELDS[selectedFieldIdx].title}
            </h4>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-700 dark:text-slate-200">
              {PASSWD_FIELDS[selectedFieldIdx].desc}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2">
            <button
              type="button"
              onClick={() =>
                onAskLia(
                  `Explique-moi en détail le champ "${PASSWD_FIELDS[selectedFieldIdx].title}" du fichier /etc/passwd et donne des cas pratiques d'examen (et lien avec /etc/shadow et passwd/usermod).`,
                  { title: 'Anatomie /etc/passwd', prompt: PASSWD_FIELDS[selectedFieldIdx].title }
                )
              }
              className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:border-sky-300 hover:text-sky-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-sky-500 dark:hover:text-sky-300"
            >
              <Sparkles className="h-3.5 w-3.5 text-sky-600 dark:text-sky-400" />
              <span>Expliquer ce champ avec Lia</span>
            </button>
            <button
              type="button"
              onClick={() => onRunInTerminal('cat /etc/passwd')}
              className="inline-flex items-center gap-2 rounded-lg border border-sky-200 bg-sky-50 px-4 py-2 text-xs font-semibold text-sky-700 hover:bg-sky-100 dark:border-sky-800/70 dark:bg-sky-950/60 dark:text-sky-300 dark:hover:bg-sky-900/60"
            >
              <Play className="h-3.5 w-3.5" />
              <span>Inspecter /etc/passwd dans le terminal</span>
            </button>
          </div>
        </div>
      )}
        </div>
      </div>
    </div>
  );
}
