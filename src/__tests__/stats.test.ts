import { describe, expect, it } from 'vitest';
import { createDefaultData } from '../lib/defaults';
import {
  computeSavedSummary,
  formatBaseline,
  formatDaysRu,
  formatSavedDuration,
  getInstagramSummaryText,
  getYouTubeSummaryText,
} from '../lib/stats';

describe('stats helpers', () => {
  it('computes saved minutes from elapsed time and blocked attempts', () => {
    const start = new Date('2026-12-10T10:00:00.000Z');
    const now = new Date('2026-12-12T10:00:00.000Z'); // exactly 2 days later
    const data = createDefaultData(start);
    data.profile.dailyDoomscrollMinutes = 60; // 2 days * 60 = 120 min
    data.stats.blockedTotal = 5; // 5 * 4 = 20 min

    const summary = computeSavedSummary(data, now.getTime());
    expect(summary.totalMinutes).toBe(140);
    expect(summary.hours).toBe(2);
    expect(summary.minutes).toBe(20);
    expect(summary.streakDays).toBe(3);
    expect(summary.isPaused).toBe(false);
  });

  it('detects active pause state and minutes remaining', () => {
    const now = Date.now();
    const data = createDefaultData(new Date(now));
    data.settings.pausedUntil = now + 10 * 60 * 1000;

    const summary = computeSavedSummary(data, now);
    expect(summary.isPaused).toBe(true);
    expect(summary.pauseMinutesLeft).toBe(10);
  });

  it('formats Russian durations and day pluralization cleanly', () => {
    expect(formatSavedDuration(0, 0)).toBe('0 мин');
    expect(formatSavedDuration(0, 45)).toBe('45 мин');
    expect(formatSavedDuration(3, 0)).toBe('3 ч');
    expect(formatSavedDuration(2, 15)).toBe('2 ч 15 мин');
    expect(formatBaseline(90)).toBe('1.5 ч/день');
    expect(formatBaseline(30)).toBe('30 мин/день');
    expect(formatDaysRu(1)).toBe('1 день');
    expect(formatDaysRu(2)).toBe('2 дня');
    expect(formatDaysRu(5)).toBe('5 дней');
    expect(formatDaysRu(11)).toBe('11 дней');
    expect(formatDaysRu(21)).toBe('21 день');
  });

  it('produces concise filter summaries', () => {
    const data = createDefaultData();
    expect(getInstagramSummaryText(data.settings)).toBe('Reels · Explore скрыты');
    expect(getYouTubeSummaryText(data.settings)).toBe('Shorts скрыты');

    data.settings.instagram.directOnly = true;
    expect(getInstagramSummaryText(data.settings)).toBe('Только Директ');
  });
});
