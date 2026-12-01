import { NextRequest, NextResponse } from 'next/server';
import {
  deriveDefaultExpectedCommand,
  type CompetitionTheme,
  type TerminalCompetitionTask,
} from '@/lib/data/duelChallenges';

export type DuelFormat = 'quiz' | 'typing' | 'terminal';

export interface DuelPlayerState {
  playerId: string;
  name: string;
  completedCount: number;
  mistakes: number;
  finished: boolean;
  verified?: boolean;
  cheated?: boolean;
  finishRank: number | null;
  elapsedMs: number | null;
  updatedAt: number;
}

export interface DuelRoom {
  code: string;
  seed: number;
  format: DuelFormat;
  theme: CompetitionTheme;
  questionCount: number;
  timeLimitSec: number;
  hostPlayerId: string;
  maxPlayers: number;
  autoStartOnJoin: boolean;
  customTasks?: TerminalCompetitionTask[];
  status: 'waiting' | 'racing' | 'finished';
  startAtMs: number | null;
  winnerPlayerId: string | null;
  finishedOrder: string[];
  createdAt: number;
  players: DuelPlayerState[];
}

const ROOM_TTL_MS = 30 * 60 * 1000;
const MAX_FRIENDS = 8;

function getRoomStore(): Map<string, DuelRoom> {
  const g = globalThis as unknown as { __linuxlabDuelRooms?: Map<string, DuelRoom> };
  if (!g.__linuxlabDuelRooms) {
    g.__linuxlabDuelRooms = new Map<string, DuelRoom>();
  }
  const now = Date.now();
  for (const [key, room] of g.__linuxlabDuelRooms.entries()) {
    if (now - room.createdAt > ROOM_TTL_MS) {
      g.__linuxlabDuelRooms.delete(key);
    }
  }
  return g.__linuxlabDuelRooms;
}

function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

function sanitizeName(name: unknown, fallback: string): string {
  if (typeof name !== 'string') return fallback;
  const clean = name.trim().slice(0, 24);
  return clean || fallback;
}

function sanitizeFormat(val: unknown): DuelFormat {
  if (val === 'typing') return 'typing';
  if (val === 'terminal') return 'terminal';
  return 'quiz';
}

function sanitizeTheme(val: unknown): CompetitionTheme {
  if (val === 'roles_commandes' || val === 'fichiers_dossiers') return val;
  return 'toutes';
}

function sanitizeQuestionCount(
  val: unknown,
  format: DuelFormat,
  customCount: number
): number {
  if (format === 'typing') return 5;
  if (format === 'terminal') {
    if (customCount > 0) return Math.min(10, customCount);
    if (typeof val === 'number' && [3, 4, 5, 6].includes(val)) return val;
    return 4;
  }
  if (typeof val === 'number' && [5, 6, 8, 10].includes(val)) return val;
  return 6;
}

function sanitizeCustomTasks(val: unknown): TerminalCompetitionTask[] | undefined {
  if (!Array.isArray(val) || val.length === 0) return undefined;
  const cleaned: TerminalCompetitionTask[] = [];
  for (const item of val.slice(0, 10)) {
    if (!item || typeof item !== 'object') continue;
    const raw = item as Partial<TerminalCompetitionTask>;
    if (typeof raw.question !== 'string' || !raw.question.trim()) continue;
    if (typeof raw.targetPath !== 'string' || !raw.targetPath.trim()) continue;
    const checkType = raw.checkType || 'file_exists';
    const targetPath = raw.targetPath.trim().slice(0, 120);
    const expectedText =
      typeof raw.expectedText === 'string' ? raw.expectedText.slice(0, 120) : undefined;
    const expectedCommand =
      typeof raw.expectedCommand === 'string' && raw.expectedCommand.trim()
        ? raw.expectedCommand.trim().slice(0, 160)
        : deriveDefaultExpectedCommand({ checkType, targetPath, expectedText });

    cleaned.push({
      id: typeof raw.id === 'string' ? raw.id.slice(0, 48) : `custom-${cleaned.length + 1}`,
      category: typeof raw.category === 'string' ? raw.category.slice(0, 40) : 'Question personnalisée',
      question: raw.question.trim().slice(0, 260),
      hint: typeof raw.hint === 'string' ? raw.hint.trim().slice(0, 260) : '',
      expectedCommand,
      expectedLsExample:
        typeof raw.expectedLsExample === 'string' ? raw.expectedLsExample.slice(0, 200) : '',
      inspectCommand:
        typeof raw.inspectCommand === 'string' ? raw.inspectCommand.slice(0, 80) : 'ls -la ~',
      verifyDescription:
        typeof raw.verifyDescription === 'string' ? raw.verifyDescription.slice(0, 200) : '',
      checkType,
      targetPath,
      expectedText,
      expectedMode: typeof raw.expectedMode === 'number' ? raw.expectedMode : undefined,
      isCustom: true,
    });
  }
  return cleaned.length > 0 ? cleaned : undefined;
}

function sanitizeTimeLimitSec(val: unknown): number {
  if (typeof val === 'number' && [0, 60, 90, 120, 180].includes(val)) return val;
  return 90;
}

function resolveTimeoutIfExpired(room: DuelRoom, now: number): void {
  if (
    room.status === 'racing' &&
    room.timeLimitSec > 0 &&
    room.startAtMs !== null &&
    now >= room.startAtMs + room.timeLimitSec * 1000
  ) {
    room.status = 'finished';
    if (!room.winnerPlayerId && room.players.length > 0) {
      const eligible = room.players.filter((p) => !p.cheated);
      const sorted = [...eligible].sort((a, b) => {
        if (b.completedCount !== a.completedCount) return b.completedCount - a.completedCount;
        if (a.mistakes !== b.mistakes) return a.mistakes - b.mistakes;
        return a.updatedAt - b.updatedAt;
      });
      if (sorted[0] && sorted[0].completedCount > 0) {
        room.winnerPlayerId = sorted[0].playerId;
      }
    }
  }
}

export async function GET(req: NextRequest) {
  const code = req.nextUrl.searchParams.get('code')?.trim().toUpperCase();
  if (!code) {
    return NextResponse.json({ error: 'Code de salle manquant.' }, { status: 400 });
  }
  const store = getRoomStore();
  const room = store.get(code);
  if (!room) {
    return NextResponse.json({ error: 'Salle introuvable ou expirée.' }, { status: 404 });
  }
  const now = Date.now();
  resolveTimeoutIfExpired(room, now);
  return NextResponse.json({ room, serverNowMs: now });
}

export async function POST(req: NextRequest) {
  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: 'JSON invalide.' }, { status: 400 });
  }

  const action = typeof body.action === 'string' ? body.action : '';
  const store = getRoomStore();
  const now = Date.now();

  if (action === 'create') {
    const playerId = typeof body.playerId === 'string' ? body.playerId.slice(0, 40) : '';
    if (!playerId) {
      return NextResponse.json({ error: 'Identifiant joueur requis.' }, { status: 400 });
    }
    let code = generateRoomCode();
    while (store.has(code)) {
      code = generateRoomCode();
    }
    const format = sanitizeFormat(body.format);
    const theme = sanitizeTheme(body.theme);
    const customTasks = format === 'terminal' ? sanitizeCustomTasks(body.customTasks) : undefined;
    const questionCount = sanitizeQuestionCount(
      body.questionCount,
      format,
      customTasks?.length ?? 0
    );
    const timeLimitSec = sanitizeTimeLimitSec(body.timeLimitSec);
    const autoStartOnJoin = Boolean(body.autoStartOnJoin);
    const seed = Math.floor(Math.random() * 1_000_000) + 1;

    const room: DuelRoom = {
      code,
      seed,
      format,
      theme,
      questionCount,
      timeLimitSec,
      hostPlayerId: playerId,
      maxPlayers: autoStartOnJoin ? 2 : MAX_FRIENDS,
      autoStartOnJoin,
      ...(customTasks ? { customTasks } : {}),
      status: 'waiting',
      startAtMs: null,
      winnerPlayerId: null,
      finishedOrder: [],
      createdAt: now,
      players: [
        {
          playerId,
          name: sanitizeName(body.playerName, 'Hôte'),
          completedCount: 0,
          mistakes: 0,
          finished: false,
          finishRank: null,
          elapsedMs: null,
          updatedAt: now,
        },
      ],
    };
    store.set(code, room);
    return NextResponse.json({ room, serverNowMs: now });
  }

  const code = typeof body.code === 'string' ? body.code.trim().toUpperCase() : '';
  const room = store.get(code);
  if (!room) {
    return NextResponse.json({ error: 'Salle introuvable ou expirée.' }, { status: 404 });
  }

  if (action === 'join') {
    const playerId = typeof body.playerId === 'string' ? body.playerId.slice(0, 40) : '';
    if (!playerId) {
      return NextResponse.json({ error: 'Identifiant joueur requis.' }, { status: 400 });
    }
    const existing = room.players.find((p) => p.playerId === playerId);
    if (!existing) {
      if (room.status !== 'waiting') {
        return NextResponse.json(
          { error: 'La compétition a déjà commencé dans cette salle.' },
          { status: 409 }
        );
      }
      if (room.players.length >= room.maxPlayers) {
        return NextResponse.json(
          { error: `Cette salle est complète (${room.maxPlayers} joueurs max).` },
          { status: 409 }
        );
      }
      room.players.push({
        playerId,
        name: sanitizeName(body.playerName, `Ami ${room.players.length + 1}`),
        completedCount: 0,
        mistakes: 0,
        finished: false,
        finishRank: null,
        elapsedMs: null,
        updatedAt: now,
      });
    }
    if (room.autoStartOnJoin && room.players.length >= 2 && room.status === 'waiting') {
      room.status = 'racing';
      room.startAtMs = now + 3000;
      room.winnerPlayerId = null;
      room.finishedOrder = [];
    }
    return NextResponse.json({ room, serverNowMs: now });
  }

  if (action === 'start') {
    const playerId = typeof body.playerId === 'string' ? body.playerId.slice(0, 40) : '';
    if (playerId !== room.hostPlayerId) {
      return NextResponse.json(
        { error: 'Seul l’hôte de la salle peut lancer la compétition.' },
        { status: 403 }
      );
    }
    if (room.players.length < 2) {
      return NextResponse.json(
        { error: 'Attendez qu’au moins 1 ami rejoigne la salle pour démarrer.' },
        { status: 400 }
      );
    }
    if (room.status === 'waiting') {
      room.status = 'racing';
      room.startAtMs = now + 3000;
      room.winnerPlayerId = null;
      room.finishedOrder = [];
    }
    return NextResponse.json({ room, serverNowMs: now });
  }

  if (action === 'progress') {
    const playerId = typeof body.playerId === 'string' ? body.playerId.slice(0, 40) : '';
    const player = room.players.find((p) => p.playerId === playerId);
    if (!player) {
      return NextResponse.json({ error: 'Joueur non inscrit dans cette salle.' }, { status: 404 });
    }
    resolveTimeoutIfExpired(room, now);
    if (room.status === 'finished') {
      return NextResponse.json({ room, serverNowMs: now });
    }

    const cheated = Boolean(body.cheated);
    if (cheated) {
      player.cheated = true;
      player.verified = false;
      player.finished = true;
      player.completedCount = 0;
      player.updatedAt = now;
      if (room.players.length > 0 && room.players.every((p) => p.finished)) {
        room.status = 'finished';
      }
      return NextResponse.json({ room, serverNowMs: now });
    }

    const completedCount =
      typeof body.completedCount === 'number'
        ? Math.max(0, Math.min(room.questionCount, Math.floor(body.completedCount)))
        : player.completedCount;
    const mistakes =
      typeof body.mistakes === 'number'
        ? Math.max(0, Math.floor(body.mistakes))
        : player.mistakes;
    const finished = Boolean(body.finished) || completedCount >= room.questionCount;
    const verified =
      typeof body.verified === 'boolean' ? body.verified : completedCount >= room.questionCount;
    const elapsedMs =
      typeof body.elapsedMs === 'number' && body.elapsedMs >= 0
        ? Math.round(body.elapsedMs)
        : player.elapsedMs;

    player.completedCount = completedCount;
    player.mistakes = mistakes;
    player.updatedAt = now;

    if (finished && !player.finished) {
      player.finished = true;
      player.verified = verified;
      player.elapsedMs = elapsedMs;
      if (verified && !player.cheated) {
        if (!room.finishedOrder.includes(playerId)) {
          room.finishedOrder.push(playerId);
        }
        player.finishRank = room.finishedOrder.indexOf(playerId) + 1;

        // First verified non-cheating player to finish all tasks wins!
        if (!room.winnerPlayerId) {
          room.winnerPlayerId = playerId;
          room.status = 'finished';
        }
      } else if (room.players.every((p) => p.finished)) {
        room.status = 'finished';
      }
    }

    return NextResponse.json({ room, serverNowMs: now });
  }

  if (action === 'timeout') {
    resolveTimeoutIfExpired(room, now);
    return NextResponse.json({ room, serverNowMs: now });
  }

  if (action === 'rematch') {
    room.seed = Math.floor(Math.random() * 1_000_000) + 1;
    room.status = room.players.length >= 2 ? 'racing' : 'waiting';
    room.startAtMs = room.players.length >= 2 ? now + 3000 : null;
    room.winnerPlayerId = null;
    room.finishedOrder = [];
    room.players = room.players.map((p) => ({
      ...p,
      completedCount: 0,
      mistakes: 0,
      finished: false,
      verified: undefined,
      cheated: undefined,
      finishRank: null,
      elapsedMs: null,
      updatedAt: now,
    }));
    return NextResponse.json({ room, serverNowMs: now });
  }

  return NextResponse.json({ error: 'Action non reconnue.' }, { status: 400 });
}
