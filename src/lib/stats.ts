import type { FocusLiteData, ShieldSettings } from '../types/focus';

const MINUTES_SAVED_PER_BLOCKED_ATTEMPT = 4;

export interface SavedSummary {
  totalMinutes: number;
  hours: number;
  minutes: number;
  streakDays: number;
  isPaused: boolean;
  pauseMinutesLeft: number;
  activeRuleCount: {
    instagram: number;
    youtube: number;
  };
}

export function isShieldPaused(settings: ShieldSettings, nowMs = Date.now()): boolean {
  return typeof settings.pausedUntil === 'number' && settings.pausedUntil > nowMs;
}

export function isShieldEffectivelyActive(settings: ShieldSettings, nowMs = Date.now()): boolean {
  return settings.masterEnabled && !isShieldPaused(settings, nowMs);
}

export function computeSavedSummary(data: FocusLiteData, nowMs = Date.now()): SavedSummary {
  const startedMs = Date.parse(data.profile.startedAt);
  const elapsedMs = Number.isFinite(startedMs) ? Math.max(0, nowMs - startedMs) : 0;
  const elapsedDays = elapsedMs / (1000 * 60 * 60 * 24);

  const active = isShieldEffectivelyActive(data.settings, nowMs);
  const paused = isShieldPaused(data.settings, nowMs);
  const pauseMinutesLeft =
    paused && data.settings.pausedUntil
      ? Math.max(1, Math.ceil((data.settings.pausedUntil - nowMs) / 60000))
      : 0;

  // Baseline saved minutes grow steadily since onboarding while shield is enabled,
  // plus real blocked Reels/Shorts interceptions tracked by the userscript.
  const baselineMinutes = data.settings.masterEnabled
    ? Math.floor(elapsedDays * data.profile.dailyDoomscrollMinutes)
    : 0;
  const interceptedMinutes = data.stats.blockedTotal * MINUTES_SAVED_PER_BLOCKED_ATTEMPT;
  const totalMinutes = Math.max(0, baselineMinutes + interceptedMinutes);

  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  const uniqueDays = new Set(data.stats.activeDays);
  const calendarDays = Math.max(1, Math.floor(elapsedDays) + 1);
  const streakDays = active ? Math.max(uniqueDays.size, calendarDays) : uniqueDays.size;

  const ig = data.settings.instagram;
  const yt = data.settings.youtube;

  const instagramCount = [
    ig.hideReels,
    ig.hideExplore,
    ig.hideSuggested,
    ig.directOnly,
  ].filter(Boolean).length;

  const youtubeCount = [
    yt.hideShorts,
    yt.hideHomeFeed,
    yt.hideComments,
    yt.hideRelated,
  ].filter(Boolean).length;

  return {
    totalMinutes,
    hours,
    minutes,
    streakDays,
    isPaused: paused,
    pauseMinutesLeft,
    activeRuleCount: {
      instagram: instagramCount,
      youtube: youtubeCount,
    },
  };
}

export function formatSavedDuration(hours: number, minutes: number): string {
  if (hours === 0 && minutes === 0) return '0 мин';
  if (hours === 0) return `${minutes} мин`;
  if (minutes === 0) return `${hours} ч`;
  return `${hours} ч ${minutes} мин`;
}

export function formatBaseline(minutes: number): string {
  if (minutes < 60) return `${minutes} мин/день`;
  const h = minutes / 60;
  return `${Number.isInteger(h) ? h : h.toFixed(1)} ч/день`;
}

export function formatDaysRu(count: number): string {
  const mod10 = count % 10;
  const mod100 = count % 100;
  if (mod10 === 1 && mod100 !== 11) return `${count} день`;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return `${count} дня`;
  return `${count} дней`;
}

export function getInstagramSummaryText(settings: ShieldSettings): string {
  const parts: string[] = [];
  if (settings.instagram.directOnly) {
    return 'Только Директ';
  }
  if (settings.instagram.hideReels) parts.push('Reels');
  if (settings.instagram.hideExplore) parts.push('Explore');
  if (settings.instagram.hideSuggested) parts.push('Рекомендации');
  if (parts.length === 0) return 'Фильтры выключены';
  return `${parts.slice(0, 2).join(' · ')} скрыты`;
}

export function getYouTubeSummaryText(settings: ShieldSettings): string {
  const parts: string[] = [];
  if (settings.youtube.hideShorts) parts.push('Shorts');
  if (settings.youtube.hideHomeFeed) parts.push('Главная');
  if (settings.youtube.hideComments) parts.push('Комментарии');
  if (settings.youtube.hideRelated) parts.push('Похожие');
  if (parts.length === 0) return 'Фильтры выключены';
  return `${parts.slice(0, 2).join(' · ')} скрыты`;
}
