import { NextRequest, NextResponse } from 'next/server';
import type { DuelFormat } from '@/app/api/duel/route';

export type LeaderboardPeriod = 'week' | 'month';

export interface GlobalLeaderboardEntry {
  id: string;
  playerName: string;
  score: number;
  total: number;
  elapsedMs: number;
  mistakes: number;
  format: DuelFormat;
  mode: 'online' | 'ai' | 'local';
  achievedAt: number;
}

const DAY_MS = 24 * 60 * 60 * 1000;
const MAX_LEADERBOARD_ENTRIES = 120;

function createSeedEntries(now: number): GlobalLeaderboardEntry[] {
  return [
    // Weekly top records (within last 7 days)
    {
      id: 'seed-w1',
      playerName: 'Amina_Sys',
      score: 6,
      total: 6,
      elapsedMs: 11840,
      mistakes: 0,
      format: 'quiz',
      mode: 'online',
      achievedAt: now - 1 * DAY_MS + 3600_000,
    },
    {
      id: 'seed-w2',
      playerName: 'Moussa_Bash',
      score: 6,
      total: 6,
      elapsedMs: 14210,
      mistakes: 0,
      format: 'quiz',
      mode: 'online',
      achievedAt: now - 2 * DAY_MS,
    },
    {
      id: 'seed-w3',
      playerName: 'Fatou_Root',
      score: 5,
      total: 5,
      elapsedMs: 15980,
      mistakes: 0,
      format: 'typing',
      mode: 'ai',
      achievedAt: now - 1 * DAY_MS - 7200_000,
    },
    {
      id: 'seed-w4',
      playerName: 'Karim_Lnx',
      score: 4,
      total: 4,
      elapsedMs: 17450,
      mistakes: 0,
      format: 'terminal',
      mode: 'online',
      achievedAt: now - 3 * DAY_MS,
    },
    {
      id: 'seed-w5',
      playerName: 'Sarr_Kernel',
      score: 6,
      total: 6,
      elapsedMs: 18620,
      mistakes: 1,
      format: 'quiz',
      mode: 'online',
      achievedAt: now - 4 * DAY_MS,
    },
    {
      id: 'seed-w6',
      playerName: 'Diallo_Dev',
      score: 5,
      total: 5,
      elapsedMs: 21340,
      mistakes: 0,
      format: 'typing',
      mode: 'online',
      achievedAt: now - 2 * DAY_MS + 5400_000,
    },
    {
      id: 'seed-w7',
      playerName: 'Ndiaye_CLI',
      score: 4,
      total: 4,
      elapsedMs: 24910,
      mistakes: 1,
      format: 'terminal',
      mode: 'ai',
      achievedAt: now - 5 * DAY_MS,
    },
    {
      id: 'seed-w8',
      playerName: 'Ibrahima_Sh',
      score: 6,
      total: 6,
      elapsedMs: 27400,
      mistakes: 1,
      format: 'quiz',
      mode: 'ai',
      achievedAt: now - 6 * DAY_MS + 1800_000,
    },
    {
      id: 'seed-w9',
      playerName: 'Mariama_Ops',
      score: 5,
      total: 5,
      elapsedMs: 29850,
      mistakes: 1,
      format: 'typing',
      mode: 'local',
      achievedAt: now - 4 * DAY_MS - 3600_000,
    },
    {
      id: 'seed-w10',
      playerName: 'Toure_Ext4',
      score: 6,
      total: 6,
      elapsedMs: 32600,
      mistakes: 2,
      format: 'quiz',
      mode: 'online',
      achievedAt: now - 5 * DAY_MS + 9000_000,
    },
    // Monthly older records (8-26 days ago, beating some weekly times on monthly view)
    {
      id: 'seed-m1',
      playerName: 'Cheikh_Unix',
      score: 6,
      total: 6,
      elapsedMs: 9940,
      mistakes: 0,
      format: 'quiz',
      mode: 'online',
      achievedAt: now - 11 * DAY_MS,
    },
    {
      id: 'seed-m2',
      playerName: 'Awa_SysAdmin',
      score: 5,
      total: 5,
      elapsedMs: 12760,
      mistakes: 0,
      format: 'typing',
      mode: 'online',
      achievedAt: now - 16 * DAY_MS,
    },
    {
      id: 'seed-m3',
      playerName: 'Oumar_Inode',
      score: 4,
      total: 4,
      elapsedMs: 15120,
      mistakes: 0,
      format: 'terminal',
      mode: 'online',
      achievedAt: now - 21 * DAY_MS,
    },
  ];
}

function getLeaderboardStore(): GlobalLeaderboardEntry[] {
  const g = globalThis as unknown as {
    __linuxlabGlobalLeaderboard?: GlobalLeaderboardEntry[];
  };
  if (!g.__linuxlabGlobalLeaderboard) {
    g.__linuxlabGlobalLeaderboard = createSeedEntries(Date.now());
  }
  return g.__linuxlabGlobalLeaderboard;
}

function sortLeaderboard(entries: GlobalLeaderboardEntry[]): GlobalLeaderboardEntry[] {
  return [...entries].sort((a, b) => {
    const ratioA = a.total > 0 ? a.score / a.total : 0;
    const ratioB = b.total > 0 ? b.score / b.total : 0;
    if (ratioB !== ratioA) return ratioB - ratioA;
    if (b.score !== a.score) return b.score - a.score;
    if (a.elapsedMs !== b.elapsedMs) return a.elapsedMs - b.elapsedMs;
    if (a.mistakes !== b.mistakes) return a.mistakes - b.mistakes;
    return b.achievedAt - a.achievedAt;
  });
}

export async function GET(req: NextRequest) {
  const periodParam = req.nextUrl.searchParams.get('period');
  const period: LeaderboardPeriod = periodParam === 'month' ? 'month' : 'week';
  const now = Date.now();
  const windowMs = (period === 'month' ? 30 : 7) * DAY_MS;

  const store = getLeaderboardStore();
  const filtered = store.filter((item) => now - item.achievedAt <= windowMs);
  const top10 = sortLeaderboard(filtered).slice(0, 10);

  return NextResponse.json({
    period,
    entries: top10,
    totalInPeriod: filtered.length,
  });
}

export async function POST(req: NextRequest) {
  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: 'JSON invalide.' }, { status: 400 });
  }

  if (body.cheated === true) {
    return NextResponse.json(
      { error: 'Score disqualifié pour triche.' },
      { status: 403 }
    );
  }

  const playerName =
    typeof body.playerName === 'string' && body.playerName.trim()
      ? body.playerName.trim().slice(0, 24)
      : 'Etudiant';
  const score =
    typeof body.score === 'number' && Number.isFinite(body.score)
      ? Math.max(0, Math.floor(body.score))
      : 0;
  const total =
    typeof body.total === 'number' && Number.isFinite(body.total)
      ? Math.max(1, Math.floor(body.total))
      : 1;
  const elapsedMs =
    typeof body.elapsedMs === 'number' && Number.isFinite(body.elapsedMs)
      ? Math.max(100, Math.round(body.elapsedMs))
      : 0;
  const mistakes =
    typeof body.mistakes === 'number' && Number.isFinite(body.mistakes)
      ? Math.max(0, Math.floor(body.mistakes))
      : 0;

  if (score <= 0 || elapsedMs <= 0) {
    return NextResponse.json(
      { error: 'Score ou chrono invalide pour le classement.' },
      { status: 400 }
    );
  }

  const format: DuelFormat =
    body.format === 'typing'
      ? 'typing'
      : body.format === 'terminal'
        ? 'terminal'
        : 'quiz';
  const mode: 'online' | 'ai' | 'local' =
    body.mode === 'ai' ? 'ai' : body.mode === 'local' ? 'local' : 'online';

  const entryId =
    typeof body.matchId === 'string' && body.matchId.trim()
      ? `${body.matchId.trim().slice(0, 64)}-${playerName}`
      : `lb-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

  const store = getLeaderboardStore();
  if (store.some((item) => item.id === entryId)) {
    return NextResponse.json({ ok: true, duplicate: true });
  }

  const entry: GlobalLeaderboardEntry = {
    id: entryId,
    playerName,
    score: Math.min(score, total),
    total,
    elapsedMs,
    mistakes,
    format,
    mode,
    achievedAt: Date.now(),
  };

  store.unshift(entry);
  if (store.length > MAX_LEADERBOARD_ENTRIES) {
    store.length = MAX_LEADERBOARD_ENTRIES;
  }

  return NextResponse.json({ ok: true, entry });
}
