import { createDefaultData, DEFAULT_SETTINGS, DEFAULT_STATS, formatLocalDay } from './defaults';
import type { FocusLiteData } from '../types/focus';

const STORAGE_KEY = 'focuslite_hub_data_v1';

export function loadData(): FocusLiteData {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultData();
    const parsed = JSON.parse(raw) as Partial<FocusLiteData>;
    return normalizeData(parsed);
  } catch {
    return createDefaultData();
  }
}

export function saveData(data: FocusLiteData): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota or private-mode errors gracefully
  }
}

export function normalizeData(input: Partial<FocusLiteData> | null | undefined): FocusLiteData {
  const fallback = createDefaultData();
  if (!input || typeof input !== 'object') return fallback;

  const today = formatLocalDay(new Date());
  const rawActiveDays = Array.isArray(input.stats?.activeDays)
    ? input.stats.activeDays.filter((d): d is string => typeof d === 'string')
    : [];
  const activeDays = Array.from(new Set([...rawActiveDays, today]));

  return {
    version: 1,
    profile: {
      name: typeof input.profile?.name === 'string' ? input.profile.name.slice(0, 40) : '',
      dailyDoomscrollMinutes:
        typeof input.profile?.dailyDoomscrollMinutes === 'number' &&
        input.profile.dailyDoomscrollMinutes >= 10 &&
        input.profile.dailyDoomscrollMinutes <= 720
          ? input.profile.dailyDoomscrollMinutes
          : fallback.profile.dailyDoomscrollMinutes,
      startedAt:
        typeof input.profile?.startedAt === 'string' && Number.isFinite(Date.parse(input.profile.startedAt))
          ? input.profile.startedAt
          : fallback.profile.startedAt,
      enabledApps: {
        instagram: input.profile?.enabledApps?.instagram ?? true,
        youtube: input.profile?.enabledApps?.youtube ?? true,
      },
      onboarded: Boolean(input.profile?.onboarded),
    },
    settings: {
      masterEnabled: input.settings?.masterEnabled ?? DEFAULT_SETTINGS.masterEnabled,
      pausedUntil:
        typeof input.settings?.pausedUntil === 'number' ? input.settings.pausedUntil : null,
      instagram: {
        ...DEFAULT_SETTINGS.instagram,
        ...(input.settings?.instagram ?? {}),
      },
      youtube: {
        ...DEFAULT_SETTINGS.youtube,
        ...(input.settings?.youtube ?? {}),
      },
    },
    stats: {
      blockedTotal: Math.max(0, Number(input.stats?.blockedTotal ?? DEFAULT_STATS.blockedTotal) || 0),
      blockedByApp: {
        instagram: Math.max(0, Number(input.stats?.blockedByApp?.instagram ?? 0) || 0),
        youtube: Math.max(0, Number(input.stats?.blockedByApp?.youtube ?? 0) || 0),
      },
      blockedByType: {
        reels: Math.max(0, Number(input.stats?.blockedByType?.reels ?? 0) || 0),
        explore: Math.max(0, Number(input.stats?.blockedByType?.explore ?? 0) || 0),
        shorts: Math.max(0, Number(input.stats?.blockedByType?.shorts ?? 0) || 0),
      },
      lastBlockedAt:
        typeof input.stats?.lastBlockedAt === 'number' ? input.stats.lastBlockedAt : null,
      activeDays,
    },
  };
}

export function exportDataJson(data: FocusLiteData): string {
  return JSON.stringify(data, null, 2);
}

export function parseImportedJson(raw: string): FocusLiteData | null {
  try {
    const parsed = JSON.parse(raw) as Partial<FocusLiteData>;
    if (!parsed || typeof parsed !== 'object') return null;
    if (!parsed.profile && !parsed.settings) return null;
    return normalizeData(parsed);
  } catch {
    return null;
  }
}
