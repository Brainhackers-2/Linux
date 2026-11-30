export interface UserStats {
  totalTerminalSeconds: number;
  successfulCommandsCount: number;
  dailyCommands: Record<string, number>;
}

export interface DailyCommandPoint {
  dateKey: string;
  label: string;
  fullDate: string;
  commands: number;
}

const STORAGE_KEY = 'linuxlab-user-stats-v1';
const SERVER_SNAPSHOT: UserStats = {
  totalTerminalSeconds: 0,
  successfulCommandsCount: 0,
  dailyCommands: {},
};

let cachedStats: UserStats | null = null;
const listeners = new Set<() => void>();

export function toLocalDateKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function sanitizeDailyCommands(raw: unknown): Record<string, number> {
  if (!raw || typeof raw !== 'object') return {};
  const result: Record<string, number> = {};
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (/^\d{4}-\d{2}-\d{2}$/.test(k) && typeof v === 'number' && Number.isFinite(v) && v >= 0) {
      result[k] = Math.floor(v);
    }
  }
  return result;
}

function pruneDailyCommands(map: Record<string, number>, keepDays = 14): Record<string, number> {
  const keys = Object.keys(map).sort();
  if (keys.length <= keepDays) return map;
  const trimmed: Record<string, number> = {};
  for (const k of keys.slice(-keepDays)) {
    trimmed[k] = map[k];
  }
  return trimmed;
}

function readStatsFromStorage(): UserStats {
  if (typeof window === 'undefined') return SERVER_SNAPSHOT;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return { totalTerminalSeconds: 0, successfulCommandsCount: 0, dailyCommands: {} };
    }
    const parsed = JSON.parse(raw) as Partial<UserStats>;
    return {
      totalTerminalSeconds:
        typeof parsed.totalTerminalSeconds === 'number' && parsed.totalTerminalSeconds >= 0
          ? Math.floor(parsed.totalTerminalSeconds)
          : 0,
      successfulCommandsCount:
        typeof parsed.successfulCommandsCount === 'number' && parsed.successfulCommandsCount >= 0
          ? Math.floor(parsed.successfulCommandsCount)
          : 0,
      dailyCommands: sanitizeDailyCommands(parsed.dailyCommands),
    };
  } catch {
    return { totalTerminalSeconds: 0, successfulCommandsCount: 0, dailyCommands: {} };
  }
}

function persistStats(stats: UserStats) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(stats));
  } catch {
    // Ignore storage quota / private mode restrictions
  }
}

function notify() {
  listeners.forEach((cb) => cb());
}

export function subscribeUserStats(cb: () => void): () => void {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

export function getUserStatsSnapshot(): UserStats {
  if (typeof window === 'undefined') return SERVER_SNAPSHOT;
  if (cachedStats === null) {
    cachedStats = readStatsFromStorage();
  }
  return cachedStats;
}

export function getServerUserStatsSnapshot(): UserStats {
  return SERVER_SNAPSHOT;
}

export function recordSuccessfulCommand(count = 1): void {
  const current = getUserStatsSnapshot();
  const todayKey = toLocalDateKey(new Date());
  const nextDaily = pruneDailyCommands({
    ...current.dailyCommands,
    [todayKey]: (current.dailyCommands[todayKey] ?? 0) + count,
  });
  cachedStats = {
    ...current,
    successfulCommandsCount: current.successfulCommandsCount + count,
    dailyCommands: nextDaily,
  };
  persistStats(cachedStats);
  notify();
}

export function getLast7DaysCommandSeries(
  stats: UserStats,
  referenceDate = new Date()
): DailyCommandPoint[] {
  const shortDays = ['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam'];
  const points: DailyCommandPoint[] = [];

  for (let offset = 6; offset >= 0; offset--) {
    const d = new Date(
      referenceDate.getFullYear(),
      referenceDate.getMonth(),
      referenceDate.getDate() - offset
    );
    const dateKey = toLocalDateKey(d);
    const shortDay = shortDays[d.getDay()] ?? '';
    const dayNum = String(d.getDate()).padStart(2, '0');
    const monthNum = String(d.getMonth() + 1).padStart(2, '0');
    const label = offset === 0 ? "Auj." : `${shortDay} ${dayNum}`;
    const fullDate = d.toLocaleDateString('fr-FR', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
    });

    points.push({
      dateKey,
      label,
      fullDate,
      commands: stats.dailyCommands[dateKey] ?? 0,
    });
  }

  return points;
}

export function addTerminalSeconds(seconds = 1): void {
  const current = getUserStatsSnapshot();
  const nextSeconds = current.totalTerminalSeconds + seconds;
  cachedStats = {
    ...current,
    totalTerminalSeconds: nextSeconds,
  };
  // Persist every 5 seconds to reduce synchronous storage writes
  if (nextSeconds % 5 === 0) {
    persistStats(cachedStats);
  }
  notify();
}

export function flushUserStats(): void {
  if (cachedStats) {
    persistStats(cachedStats);
  }
}

export function formatDurationFr(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const seconds = safe % 60;
  if (hours > 0) {
    return `${hours}h ${String(minutes).padStart(2, '0')}m ${String(seconds).padStart(2, '0')}s`;
  }
  return `${String(minutes).padStart(2, '0')}m ${String(seconds).padStart(2, '0')}s`;
}
