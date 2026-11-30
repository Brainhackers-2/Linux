import { NextRequest, NextResponse } from 'next/server';

export interface DuelPlayerState {
  playerId: string;
  name: string;
  completedCount: number;
  mistakes: number;
  finished: boolean;
  elapsedMs: number | null;
  updatedAt: number;
}

export interface DuelRoom {
  code: string;
  seed: number;
  status: 'waiting' | 'racing' | 'finished';
  startAtMs: number | null;
  createdAt: number;
  players: DuelPlayerState[];
}

const ROOM_TTL_MS = 30 * 60 * 1000;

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
  return NextResponse.json({ room, serverNowMs: Date.now() });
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
    const seed = Math.floor(Math.random() * 1_000_000) + 1;
    const room: DuelRoom = {
      code,
      seed,
      status: 'waiting',
      startAtMs: null,
      createdAt: now,
      players: [
        {
          playerId,
          name: sanitizeName(body.playerName, 'Joueur 1'),
          completedCount: 0,
          mistakes: 0,
          finished: false,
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
      if (room.players.length >= 2) {
        return NextResponse.json({ error: 'Cette salle est déjà complète (2 joueurs max).' }, { status: 409 });
      }
      room.players.push({
        playerId,
        name: sanitizeName(body.playerName, 'Joueur 2'),
        completedCount: 0,
        mistakes: 0,
        finished: false,
        elapsedMs: null,
        updatedAt: now,
      });
    }
    if (room.players.length === 2 && room.status === 'waiting') {
      room.status = 'racing';
      room.startAtMs = now + 3000;
    }
    return NextResponse.json({ room, serverNowMs: now });
  }

  if (action === 'progress') {
    const playerId = typeof body.playerId === 'string' ? body.playerId.slice(0, 40) : '';
    const player = room.players.find((p) => p.playerId === playerId);
    if (!player) {
      return NextResponse.json({ error: 'Joueur non inscrit dans cette salle.' }, { status: 404 });
    }
    const completedCount =
      typeof body.completedCount === 'number'
        ? Math.max(0, Math.min(5, Math.floor(body.completedCount)))
        : player.completedCount;
    const mistakes =
      typeof body.mistakes === 'number'
        ? Math.max(0, Math.floor(body.mistakes))
        : player.mistakes;
    const finished = Boolean(body.finished) || completedCount >= 5;
    const elapsedMs =
      typeof body.elapsedMs === 'number' && body.elapsedMs >= 0
        ? Math.round(body.elapsedMs)
        : player.elapsedMs;

    player.completedCount = completedCount;
    player.mistakes = mistakes;
    player.finished = finished;
    player.elapsedMs = finished ? elapsedMs : player.elapsedMs;
    player.updatedAt = now;

    if (room.players.length >= 2 && room.players.every((p) => p.finished)) {
      room.status = 'finished';
    }
    return NextResponse.json({ room, serverNowMs: now });
  }

  if (action === 'rematch') {
    room.seed = Math.floor(Math.random() * 1_000_000) + 1;
    room.status = room.players.length >= 2 ? 'racing' : 'waiting';
    room.startAtMs = room.players.length >= 2 ? now + 3000 : null;
    room.players = room.players.map((p) => ({
      ...p,
      completedCount: 0,
      mistakes: 0,
      finished: false,
      elapsedMs: null,
      updatedAt: now,
    }));
    return NextResponse.json({ room, serverNowMs: now });
  }

  return NextResponse.json({ error: 'Action non reconnue.' }, { status: 400 });
}
