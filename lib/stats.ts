export interface UserStats {
  totalTerminalSeconds: number;
  successfulCommandsCount: number;
}

const STORAGE_KEY = 'linuxlab-user-stats-v1';
const SERVER_SNAPSHOT: UserStats = {
  totalTerminalSeconds: 0,
  successfulCommandsCount: 0,
};

let cachedStats: UserStats | null = null;
const listeners = new Set<() => void>();

function readStatsFromStorage(): UserStats {
  if (typeof window === 'undefined') return SERVER_SNAPSHOT;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { totalTerminalSeconds: 0, successfulCommandsCount: 0 };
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
    };
  } catch {
    return { totalTerminalSeconds: 0, successfulCommandsCount: 0 };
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
  cachedStats = {
    ...current,
    successfulCommandsCount: current.successfulCommandsCount + count,
  };
  persistStats(cachedStats);
  notify();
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
