import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS } from '../lib/defaults';

interface UserscriptExports {
  decideInstagramNavigation: (
    pathname: string,
    settings: typeof DEFAULT_SETTINGS,
  ) => { redirectTo?: string; lockScrollOnly?: boolean; blockType?: string | null } | null;
  decideYouTubeNavigation: (
    pathname: string,
    settings: typeof DEFAULT_SETTINGS,
  ) => { redirectTo?: string; blockType?: string | null } | null;
  buildInstagramCss: (settings: typeof DEFAULT_SETTINGS, pathname?: string) => string;
  buildYouTubeCss: (settings: typeof DEFAULT_SETTINGS) => string;
  isShieldActive: (settings: typeof DEFAULT_SETTINGS) => boolean;
}

function loadUserscriptExports(): UserscriptExports {
  const scriptPath = path.resolve(process.cwd(), 'public/focuslite.user.js');
  const code = fs.readFileSync(scriptPath, 'utf8');
  const sandbox = {
    globalThis: { __FOCUSLITE_TEST_HOOK__: true } as Record<string, unknown>,
    window: { location: { hostname: 'instagram.com', pathname: '/' } },
    document: {},
    history: { pushState: () => {}, replaceState: () => {} },
    Date,
    Math,
    Number,
    String,
    Array,
    JSON,
    Object,
    setTimeout,
    clearTimeout,
  };
  vm.createContext(sandbox);
  vm.runInContext(code, sandbox);
  return sandbox.globalThis.__FOCUSLITE_TEST_EXPORTS__ as UserscriptExports;
}

describe('focuslite.user.js rule engine', () => {
  const engine = loadUserscriptExports();

  it('blocks Instagram /reels/ tab and /explore/ by default', () => {
    expect(engine.decideInstagramNavigation('/reels/', DEFAULT_SETTINGS)).toMatchObject({
      redirectTo: '/',
      blockType: 'reels',
    });
    expect(engine.decideInstagramNavigation('/explore/', DEFAULT_SETTINGS)).toMatchObject({
      redirectTo: '/',
      blockType: 'explore',
    });
  });

  it('allows single DM reel with scroll lock when allowSingleDirectReel is enabled', () => {
    expect(engine.decideInstagramNavigation('/reel/Cx12345/', DEFAULT_SETTINGS)).toMatchObject({
      lockScrollOnly: true,
      blockType: null,
    });

    const strict = structuredClone(DEFAULT_SETTINGS);
    strict.instagram.allowSingleDirectReel = false;
    expect(engine.decideInstagramNavigation('/reel/Cx12345/', strict)).toMatchObject({
      redirectTo: '/',
      blockType: 'reels',
    });
  });

  it('enforces Instagram Direct-only mode cleanly', () => {
    const directMode = structuredClone(DEFAULT_SETTINGS);
    directMode.instagram.directOnly = true;

    expect(engine.decideInstagramNavigation('/', directMode)).toMatchObject({
      redirectTo: '/direct/inbox/',
    });
    expect(engine.decideInstagramNavigation('/direct/inbox/', directMode)).toBeNull();
  });

  it('redirects YouTube /shorts/<id> according to shortsAction setting', () => {
    expect(engine.decideYouTubeNavigation('/shorts/dQw4w9WgXcQ', DEFAULT_SETTINGS)).toMatchObject({
      redirectTo: '/',
      blockType: 'shorts',
    });

    const watchMode = structuredClone(DEFAULT_SETTINGS);
    watchMode.youtube.shortsAction = 'watch';
    expect(engine.decideYouTubeNavigation('/shorts/dQw4w9WgXcQ', watchMode)).toMatchObject({
      redirectTo: '/watch?v=dQw4w9WgXcQ',
      blockType: 'shorts',
    });
  });

  it('never touches Instagram login, challenge, or 2FA pages', () => {
    const directMode = structuredClone(DEFAULT_SETTINGS);
    directMode.instagram.directOnly = true;

    for (const authPath of ['/accounts/login/', '/challenge/123/', '/two_factor/']) {
      expect(engine.decideInstagramNavigation(authPath, directMode)).toBeNull();
      expect(engine.buildInstagramCss(directMode, authPath)).toBe('');
    }
  });

  it('disables CSS and redirects when shield is paused', () => {
    const paused = structuredClone(DEFAULT_SETTINGS);
    paused.pausedUntil = Date.now() + 60000;

    expect(engine.isShieldActive(paused)).toBe(false);
    expect(engine.decideInstagramNavigation('/reels/', paused)).toBeNull();
    expect(engine.decideYouTubeNavigation('/shorts/abc123', paused)).toBeNull();
    expect(engine.buildInstagramCss(paused)).toBe('');
    expect(engine.buildYouTubeCss(paused)).toBe('');
  });
});
