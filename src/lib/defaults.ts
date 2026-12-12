import type { FocusLiteData, ShieldSettings, ShieldStats, UserProfile } from '../types/focus';

export const HUB_VERSION = '1.0.0';
export const SCRIPT_FILENAME = 'focuslite.user.js';

export const DAILY_MINUTE_PRESETS = [
  { minutes: 30, label: '30 мин' },
  { minutes: 60, label: '1 час' },
  { minutes: 90, label: '1.5 ч' },
  { minutes: 120, label: '2 ч' },
  { minutes: 180, label: '3+ ч' },
] as const;

export const DEFAULT_SETTINGS: ShieldSettings = {
  masterEnabled: true,
  pausedUntil: null,
  instagram: {
    hideReels: true,
    allowSingleDirectReel: true,
    hideExplore: true,
    hideSuggested: true,
    directOnly: false,
  },
  youtube: {
    hideShorts: true,
    shortsAction: 'home',
    hideHomeFeed: false,
    hideComments: false,
    hideRelated: false,
  },
};

export const DEFAULT_STATS: ShieldStats = {
  blockedTotal: 0,
  blockedByApp: {
    instagram: 0,
    youtube: 0,
  },
  blockedByType: {
    reels: 0,
    explore: 0,
    shorts: 0,
  },
  lastBlockedAt: null,
  activeDays: [],
};

export function createDefaultProfile(now = new Date()): UserProfile {
  return {
    name: '',
    dailyDoomscrollMinutes: 90,
    startedAt: now.toISOString(),
    enabledApps: {
      instagram: true,
      youtube: true,
    },
    onboarded: false,
  };
}

export function createDefaultData(now = new Date()): FocusLiteData {
  const today = formatLocalDay(now);
  return {
    version: 1,
    profile: createDefaultProfile(now),
    settings: structuredClone(DEFAULT_SETTINGS),
    stats: {
      ...structuredClone(DEFAULT_STATS),
      activeDays: [today],
    },
  };
}

export function formatLocalDay(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getInstagramLaunchUrl(directOnly: boolean): string {
  return directOnly ? 'https://www.instagram.com/direct/inbox/' : 'https://www.instagram.com/';
}

export function getYouTubeLaunchUrl(hideHomeFeed: boolean): string {
  return hideHomeFeed ? 'https://m.youtube.com/feed/subscriptions' : 'https://m.youtube.com/';
}
