import { describe, expect, it } from 'vitest';
import { createDefaultData } from '../lib/defaults';
import { exportDataJson, normalizeData, parseImportedJson } from '../lib/storage';
import { mergeStatsFromBridge } from '../lib/bridge';

describe('storage and bridge helpers', () => {
  it('round-trips exported JSON cleanly', () => {
    const original = createDefaultData();
    original.profile.name = 'Макс';
    original.profile.onboarded = true;
    original.stats.blockedTotal = 12;

    const json = exportDataJson(original);
    const restored = parseImportedJson(json);

    expect(restored).not.toBeNull();
    expect(restored?.profile.name).toBe('Макс');
    expect(restored?.profile.onboarded).toBe(true);
    expect(restored?.stats.blockedTotal).toBe(12);
  });

  it('rejects invalid imported JSON', () => {
    expect(parseImportedJson('not-json')).toBeNull();
    expect(parseImportedJson('{"foo":"bar"}')).toBeNull();
  });

  it('clamps out-of-range fields safely', () => {
    const normalized = normalizeData({
      profile: {
        name: 'A'.repeat(100),
        dailyDoomscrollMinutes: 9999,
        startedAt: 'invalid-date',
        enabledApps: { instagram: true, youtube: false },
        onboarded: true,
      },
    });
    expect(normalized.profile.name.length).toBe(40);
    expect(normalized.profile.dailyDoomscrollMinutes).toBe(90);
  });

  it('merges remote bridge stats monotonically without losing counts', () => {
    const local = createDefaultData().stats;
    local.blockedTotal = 3;
    local.blockedByApp.instagram = 2;
    local.blockedByApp.youtube = 1;

    const merged = mergeStatsFromBridge(local, {
      blockedTotal: 7,
      blockedByApp: { instagram: 5, youtube: 2 },
      blockedByType: { reels: 4, explore: 1, shorts: 2 },
      activeDays: ['2026-12-11'],
    });

    expect(merged.blockedTotal).toBe(7);
    expect(merged.blockedByApp.instagram).toBe(5);
    expect(merged.blockedByType.shorts).toBe(2);
    expect(merged.activeDays).toContain('2026-12-11');
  });
});
