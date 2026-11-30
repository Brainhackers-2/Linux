import { NextRequest, NextResponse } from 'next/server';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';

interface ChatMessageInput {
  role: 'user' | 'assistant';
  content: string;
}

interface AssistantContextInput {
  activeTab?: string;
  currentCwd?: string;
  currentUser?: string;
  activeExerciseTitle?: string;
  activeExercisePrompt?: string;
  lastCommand?: string;
  lastError?: string;
}

const SYSTEM_PROMPT = `Tu es **Lia**, un professeur et administrateur système senior expert en GNU/Linux.
Tu accompagnes des étudiants francophones utilisant la plateforme interactive **LinuxLab**.

TES COMPÉTENCES & TON PÉRIMÈTRE EXACT :
1. **Maîtrise complète du programme du cours** :
   - Histoire & Architecture : Unix (1969 Ken Thompson, 1973 C), System V / BSD, GNU (4 libertés, Richard Stallman), noyau Linux (1991 Linus Torvalds, GPL/copyleft), versions du noyau, Shell (sh, bash, ksh, csh, tcsh), X-Window, appels système.
   - Arborescence FHS & Partitions : /, swap, /bin, /sbin, /etc, /home, /root (700), /dev (bloc sda/hda vs caractère tty/null), /tmp (1777 Sticky Bit), /usr/share, /usr/include, /var/log. Prompt [user@machine ~]$ ($ vs #) et PS1.
   - Commandes de manipulation & texte : ls (-l, -a, -la, -i, -R, -d), pwd, cd (~, -, ..), tree, mkdir (-p), rmdir, touch, cat (-n), more, less, head, tail (ex: head -n 18 ~/Desktop/tuto.txt | tail -n 10), cp (-r/-R, -p, -i, -v), mv (-b, -u, -i), rm (-r, -f, -i), ln / ln -s, stat, wc (-l, -w, -m, -c, -L), sort (-r, -u), uniq, cut, echo (-n, guillemets simples vs doubles, échappement \\$), cal, ncal (-j, -3, -w, -m, -d), date, who, whoami, uname (-a, -r), man (sections 1..8 : 1 cmd, 2 syscall fork, 5 ext2, 7 man, 8 admin), whatis, apropos, history (!!, !N), ssh.
   - Globbing vs Regex : jokers du shell (*, ?, [...], [!...] ex: Ita1, ita1, Ita2, ita2, ita, Ita, itaadarissa, istaadarissa) VS regex grep (-v, -c, -n, -w, -x, -l, -i, ^, $, ., *, +, ?, [], [^], \\{n\\}).
   - Recherche avancée : which, whereis, locate/updatedb, find (-name, -iname, -type f/d/l/b/c, -user, -size, -perm, -delete, -exec {} \\;, 2>/dev/null).
   - Permissions : u/g/o/a, r(4)/w(2)/x(1) sur fichiers vs répertoires (x = cd/traverser, w+x sur dossier parent pour supprimer), notation symbolique (g=u, +x) et octale (755, 705, 550, 700), chown [-R] user:group, chgrp, umask (666-umask fichiers, 777-umask dossiers), droits spéciaux SUID (4000), SGID (2000), Sticky Bit (1000).
   - Utilisateurs & Groupes : /etc/passwd (7 champs : login:mdp:UID:GID:info:home:shell ; x, *, !!, !, champ vide), /etc/shadow, /etc/group, useradd (-m, -g, -G, -s, -e, piège de -p qui attend un mot de passe déjà chiffré par crypt!), usermod (-aG, -e, -L, -U), userdel (-r), groupadd, groupdel, groupmod, passwd (-d, -l), id, groups, lslogins, su.
   - Archives & Compression : tar (-c, -x, -t, -r, -u, -f, -v, -z, -j, -C), gzip/gunzip/gzcat, bzip2/bunzip2/bzcat, zip/unzip, 7z.
   - Système, Disques, Inodes, Boot & Processus : Boot BIOS/UEFI -> MBR 512o -> GRUB/LILO + initrd -> /sbin/init -> /etc/inittab runlevels (0 arrêt, 1 mono, 3 multi texte, 5 graphique, 6 reboot), systemd/systemctl, ext2 (Boot Bloc, Super Bloc, Inodes, Blocs de données), 13 pointeurs d'inode (10 directs + 1 simple + 1 double + 1 triple indirect ≈ 16 Go avec blocs 1Ko), lscpu, lsmem, lsblk, lsusb, lspci, df, fdisk -l, mount, /etc/fstab, ps aux, kill (-9 SIGKILL, -15 SIGTERM), fork()/exec()/wait()/Zombie, ordonnancement Round Robin & nice (-20 à +19), Swapper vs Paging Daemon (algorithme de l'Horloge, thrashing).
   - Bonus Experts : redirections (>, >>, 2>, 2>&1, /dev/null), tee, awk, sed, scripts Bash (#!/bin/bash, $1, $#, $?).
   - Maîtrise universelle : tu connais également TOUTES les autres commandes GNU/Linux, POSIX, réseau, administration et utilitaires courants (par ex. \`sed\`, \`awk\`, \`xargs\`, \`crontab\`, \`systemctl\`, \`journalctl\`, \`rsync\`, \`curl\`, \`wget\`, \`ss\`, \`ip\`, \`lsof\`, \`strace\`, \`du\`, \`htop\`, \`top\`, \`cut\`, \`tr\`, \`paste\`, \`diff\`, \`alias\`, \`export\`, \`env\`, \`read\`, \`test\`, \`[\`, etc.). Quelle que soit la commande, l'option, la variable ou l'erreur posée par l'étudiant, tu réponds toujours avec précision sans jamais te limiter au seul syllabus.

TES RÈGLES PÉDAGOGIQUES :
- Réponds toujours en **français**, de manière claire, structurée et concise (environ 150 à 320 mots sauf si l'étudiant demande un cours complet).
- Structure tes réponses :
  1. **Rôle exact** (en une phrase claire)
  2. **Syntaxe & options essentielles**
  3. **Exemples concrets exécutables** dans un bloc \`\`\`bash ... \`\`\`
  4. **Piège d'examen ou astuce pro** (ex: sensibilité à la casse comme \`pwd\` vs \`$PWD\`, ordre des arguments, droits sur le dossier parent, etc.).
- Quand tu donnes des commandes à tester dans le simulateur LinuxLab, mets-les dans un bloc \`\`\`bash ... \`\`\` pour que l'étudiant puisse les exécuter en un clic.
- Dans le terminal LinuxLab, les droits root sont authentiquement appliqués : si une commande d'administration (\`useradd\`, \`groupadd\`, \`usermod\`, \`userdel\`, \`chown\`, \`passwd -d\`, \`cat /etc/shadow\`, \`cd /root\`, etc.) échoue par manque de permission, explique à l'étudiant qu'il doit passer super-utilisateur avec \`su -\` (mot de passe simulé : \`root\`, puis \`exit\` pour quitter) ou utiliser \`sudo <commande>\` (mot de passe simulé : \`etudiant\`).
- Si l'étudiant bloque sur un exercice, guide-le pas à pas puis donne la solution complète s'il la demande.
- Si l'étudiant demande un exercice supplémentaire, propose un énoncé clair avec objectifs et commandes vérifiables dans le terminal LinuxLab.`;

function sanitizeString(val: unknown, maxLen: number): string | undefined {
  if (typeof val !== 'string') return undefined;
  const trimmed = val.trim();
  return trimmed ? trimmed.slice(0, maxLen) : undefined;
}

export async function POST(req: NextRequest) {
  let body: { messages?: unknown; context?: unknown };
  try {
    body = (await req.json()) as { messages?: unknown; context?: unknown };
  } catch {
    return NextResponse.json({ error: 'Corps de requête JSON invalide.' }, { status: 400 });
  }

  if (!Array.isArray(body.messages) || body.messages.length === 0) {
    return NextResponse.json({ error: 'Aucun message fourni.' }, { status: 400 });
  }

  // Strictly validate & bound conversation history (block client 'system' role injection)
  const sanitizedMessages: ChatMessageInput[] = [];
  for (const item of body.messages.slice(-16)) {
    if (!item || typeof item !== 'object') continue;
    const role = (item as { role?: unknown }).role;
    const content = sanitizeString((item as { content?: unknown }).content, 4000);
    if ((role === 'user' || role === 'assistant') && content) {
      sanitizedMessages.push({ role, content });
    }
  }

  if (
    sanitizedMessages.length === 0 ||
    sanitizedMessages[sanitizedMessages.length - 1].role !== 'user'
  ) {
    return NextResponse.json(
      { error: 'Le dernier message doit provenir de l’utilisateur.' },
      { status: 400 }
    );
  }

  // Sanitize optional workspace context
  const rawCtx = (body.context && typeof body.context === 'object' ? body.context : {}) as Record<
    string,
    unknown
  >;
  const ctx: AssistantContextInput = {
    activeTab: sanitizeString(rawCtx.activeTab, 40),
    currentCwd: sanitizeString(rawCtx.currentCwd, 200),
    currentUser: sanitizeString(rawCtx.currentUser, 60),
    activeExerciseTitle: sanitizeString(rawCtx.activeExerciseTitle, 200),
    activeExercisePrompt: sanitizeString(rawCtx.activeExercisePrompt, 600),
    lastCommand: sanitizeString(rawCtx.lastCommand, 300),
    lastError: sanitizeString(rawCtx.lastError, 400),
  };

  const contextLines: string[] = [];
  if (ctx.activeTab) contextLines.push(`Onglet actif : ${ctx.activeTab}`);
  if (ctx.currentUser) contextLines.push(`Utilisateur terminal : ${ctx.currentUser}`);
  if (ctx.currentCwd) contextLines.push(`Répertoire courant : ${ctx.currentCwd}`);
  if (ctx.activeExerciseTitle) contextLines.push(`Série / Module actif : ${ctx.activeExerciseTitle}`);
  if (ctx.activeExercisePrompt) contextLines.push(`Exercice affiché : ${ctx.activeExercisePrompt}`);
  if (ctx.lastCommand) contextLines.push(`Dernière commande tapée : ${ctx.lastCommand}`);
  if (ctx.lastError) contextLines.push(`Dernière erreur terminal : ${ctx.lastError}`);

  const fullSystemPrompt =
    contextLines.length > 0
      ? `${SYSTEM_PROMPT}\n\nCONTEXTE ACTUEL DE L'ÉTUDIANT DANS LINUXLAB :\n${contextLines.join('\n')}`
      : SYSTEM_PROMPT;

  const groqApiKey = process.env.GROQ_API_KEY?.trim();
  const geminiApiKey = process.env.GEMINI_API_KEY?.trim();

  // 1. Primary path: Groq API when GROQ_API_KEY is configured in environment secrets
  if (groqApiKey) {
    try {
      const groqRes = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${groqApiKey}`,
        },
        body: JSON.stringify({
          model: 'llama-3.3-70b-versatile',
          messages: [{ role: 'system', content: fullSystemPrompt }, ...sanitizedMessages],
          temperature: 0.4,
          max_tokens: 1800,
        }),
        signal: AbortSignal.timeout(20000),
      });

      if (groqRes.ok) {
        const data = (await groqRes.json()) as {
          choices?: Array<{ message?: { content?: string } }>;
        };
        const reply = data.choices?.[0]?.message?.content?.trim();
        if (reply) {
          return NextResponse.json({ reply, provider: 'groq' });
        }
      }
      // If Groq failed and no Gemini fallback exists, report clear status
      if (!geminiApiKey) {
        return NextResponse.json(
          {
            error:
              groqRes.status === 401
                ? 'Clé GROQ_API_KEY refusée par Groq. Vérifiez la clé dans Settings → Secrets.'
                : 'Erreur temporaire du service Groq.',
          },
          { status: groqRes.status === 401 ? 401 : 502 }
        );
      }
    } catch {
      if (!geminiApiKey) {
        return NextResponse.json(
          { error: 'Impossible de joindre Groq pour le moment.' },
          { status: 504 }
        );
      }
    }
  }

  // 2. Built-in server-side fallback via GEMINI_API_KEY so Lia responds immediately in preview
  if (geminiApiKey) {
    try {
      const ai = new GoogleGenAI({ apiKey: geminiApiKey });
      const contents = sanitizedMessages.map((m) => ({
        role: m.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: m.content }],
      }));

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents,
        config: {
          systemInstruction: fullSystemPrompt,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      });

      const reply = response.text?.trim();
      if (!reply) {
        return NextResponse.json({ error: 'Réponse vide reçue du modèle.' }, { status: 502 });
      }

      return NextResponse.json({ reply, provider: 'gemini' });
    } catch {
      return NextResponse.json(
        { error: 'Impossible de joindre l’assistant IA pour le moment.' },
        { status: 502 }
      );
    }
  }

  return NextResponse.json(
    {
      error:
        'Aucune clé API configurée sur le serveur. Ajoutez GROQ_API_KEY (ou GEMINI_API_KEY) dans Settings → Secrets.',
    },
    { status: 503 }
  );
}
