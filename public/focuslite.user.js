// ==UserScript==
// @name         FocusLite Shield
// @namespace    https://xoatus.github.io/FocusLite/
// @version      1.0.1
// @description  Blocks Instagram Reels & Explore and YouTube Shorts. Syncs toggles and live stats with FocusLite Hub locally on your device.
// @author       FocusLite
// @match        https://www.instagram.com/*
// @match        https://m.instagram.com/*
// @match        https://instagram.com/*
// @match        https://m.youtube.com/*
// @match        https://www.youtube.com/*
// @match        https://youtube.com/*
// @match        https://xoatus.github.io/FocusLite/*
// @match        http://localhost:*/*
// @match        http://127.0.0.1:*/*
// @grant        GM.getValue
// @grant        GM.setValue
// @run-at       document-start
// @downloadURL  https://xoatus.github.io/FocusLite/focuslite.user.js
// @updateURL    https://xoatus.github.io/FocusLite/focuslite.user.js
// ==/UserScript==

(function focusLiteShield() {
  'use strict';

  const VERSION = '1.0.1';
  const STORE_KEY = 'focuslite_shared_state_v1';
  const STYLE_ID = 'focuslite-shield-style';
  const TOAST_ID = 'focuslite-shield-toast';

  const INSTAGRAM_AUTH_PREFIXES = [
    '/accounts/',
    '/challenge/',
    '/two_factor',
    '/consent/',
    '/oauth/',
    '/session/',
  ];

  function isInstagramAuthPath(pathname) {
    const p = pathname || '/';
    return INSTAGRAM_AUTH_PREFIXES.some((prefix) => p.startsWith(prefix));
  }

  const DEFAULT_SETTINGS = {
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

  const DEFAULT_STATS = {
    blockedTotal: 0,
    blockedByApp: { instagram: 0, youtube: 0 },
    blockedByType: { reels: 0, explore: 0, shorts: 0 },
    lastBlockedAt: null,
    activeDays: [],
  };

  const SUGGESTED_MARKERS = [
    'suggested for you',
    'suggested posts',
    'suggested reels',
    'рекомендации для вас',
    'рекомендованные публикации',
    'рекомендуемые видео reels',
  ];

  function todayIso() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function mergeSettings(raw) {
    const s = raw && typeof raw === 'object' ? raw : {};
    return {
      masterEnabled: typeof s.masterEnabled === 'boolean' ? s.masterEnabled : DEFAULT_SETTINGS.masterEnabled,
      pausedUntil: typeof s.pausedUntil === 'number' ? s.pausedUntil : null,
      instagram: { ...DEFAULT_SETTINGS.instagram, ...(s.instagram || {}) },
      youtube: { ...DEFAULT_SETTINGS.youtube, ...(s.youtube || {}) },
    };
  }

  function mergeStats(raw) {
    const st = raw && typeof raw === 'object' ? raw : {};
    const days = Array.isArray(st.activeDays) ? st.activeDays.filter((x) => typeof x === 'string') : [];
    const today = todayIso();
    if (!days.includes(today)) days.push(today);
    return {
      blockedTotal: Math.max(0, Number(st.blockedTotal) || 0),
      blockedByApp: {
        instagram: Math.max(0, Number(st.blockedByApp?.instagram) || 0),
        youtube: Math.max(0, Number(st.blockedByApp?.youtube) || 0),
      },
      blockedByType: {
        reels: Math.max(0, Number(st.blockedByType?.reels) || 0),
        explore: Math.max(0, Number(st.blockedByType?.explore) || 0),
        shorts: Math.max(0, Number(st.blockedByType?.shorts) || 0),
      },
      lastBlockedAt: typeof st.lastBlockedAt === 'number' ? st.lastBlockedAt : null,
      activeDays: days,
    };
  }

  async function readSharedState() {
    try {
      let raw = null;
      if (typeof GM !== 'undefined' && typeof GM.getValue === 'function') {
        raw = await GM.getValue(STORE_KEY, null);
      } else {
        raw = window.localStorage.getItem(STORE_KEY);
      }
      const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
      return {
        settings: mergeSettings(parsed?.settings),
        stats: mergeStats(parsed?.stats),
      };
    } catch {
      return {
        settings: mergeSettings(null),
        stats: mergeStats(null),
      };
    }
  }

  async function writeSharedState(state) {
    try {
      const payload = JSON.stringify({
        settings: mergeSettings(state.settings),
        stats: mergeStats(state.stats),
      });
      if (typeof GM !== 'undefined' && typeof GM.setValue === 'function') {
        await GM.setValue(STORE_KEY, payload);
      } else {
        window.localStorage.setItem(STORE_KEY, payload);
      }
    } catch {
      // Ignore storage write errors in restricted frames
    }
  }

  function isShieldActive(settings) {
    if (!settings.masterEnabled) return false;
    if (typeof settings.pausedUntil === 'number' && settings.pausedUntil > Date.now()) {
      return false;
    }
    return true;
  }

  // ---- Pure URL decision helpers ----
  function decideInstagramNavigation(pathname, settings) {
    if (!isShieldActive(settings)) return null;
    const ig = settings.instagram;
    const path = pathname || '/';

    // Never interfere with login, 2FA, checkpoints, or consent flows
    if (isInstagramAuthPath(path)) return null;

    if (ig.directOnly) {
      const allowedDirect = path.startsWith('/direct');
      if (!allowedDirect) {
        return {
          redirectTo: '/direct/inbox/',
          blockType: path.startsWith('/reel') ? 'reels' : path.startsWith('/explore') ? 'explore' : null,
          reason: 'Режим «Только Директ»',
        };
      }
      return null;
    }

    if (ig.hideReels) {
      if (path === '/reels' || path === '/reels/') {
        return {
          redirectTo: '/',
          blockType: 'reels',
          reason: 'Reels скрыт',
        };
      }
      if (/^\/reels?\/[^/]+/.test(path)) {
        if (ig.allowSingleDirectReel) {
          return {
            lockScrollOnly: true,
            blockType: null,
            reason: '1 ролик без свайпа',
          };
        }
        return {
          redirectTo: '/',
          blockType: 'reels',
          reason: 'Reels скрыт',
        };
      }
    }

    if (ig.hideExplore && (path === '/explore' || path.startsWith('/explore/'))) {
      return {
        redirectTo: '/',
        blockType: 'explore',
        reason: '«Интересное» скрыто',
      };
    }

    return null;
  }

  function decideYouTubeNavigation(pathname, settings) {
    if (!isShieldActive(settings)) return null;
    const yt = settings.youtube;
    const path = pathname || '/';

    if (yt.hideShorts) {
      const match = path.match(/^\/shorts\/([a-zA-Z0-9_-]+)/);
      if (match) {
        const videoId = match[1];
        if (yt.shortsAction === 'watch') {
          return {
            redirectTo: `/watch?v=${videoId}`,
            blockType: 'shorts',
            reason: 'Открыто в обычном плеере',
          };
        }
        return {
          redirectTo: yt.hideHomeFeed ? '/feed/subscriptions' : '/',
          blockType: 'shorts',
          reason: 'Shorts скрыт',
        };
      }
      if (path === '/shorts' || path === '/shorts/') {
        return {
          redirectTo: yt.hideHomeFeed ? '/feed/subscriptions' : '/',
          blockType: 'shorts',
          reason: 'Shorts скрыт',
        };
      }
    }

    return null;
  }

  function buildInstagramCss(settings, pathname = '/') {
    if (!isShieldActive(settings) || isInstagramAuthPath(pathname)) return '';
    const ig = settings.instagram;
    const rules = ['[data-focuslite-hidden="true"] { display: none !important; }'];

    if (ig.hideReels || ig.directOnly) {
      rules.push(`
        a[href="/reels/"],
        a[href="/reels"],
        a[href^="/reels/"] {
          display: none !important;
        }
      `);
    }

    if (ig.hideExplore || ig.directOnly) {
      rules.push(`
        a[href="/explore/"],
        a[href="/explore"],
        a[href^="/explore/"] {
          display: none !important;
        }
      `);
    }

    if (ig.directOnly) {
      rules.push(`
        a[href="/"][role="link"] {
          display: none !important;
        }
      `);
    }

    return rules.join('\n');
  }

  function buildYouTubeCss(settings) {
    if (!isShieldActive(settings)) return '';
    const yt = settings.youtube;
    const rules = [];

    if (yt.hideShorts) {
      rules.push(`
        ytm-reel-shelf-renderer,
        ytd-reel-shelf-renderer,
        ytd-rich-shelf-renderer[is-shorts],
        ytd-rich-section-renderer:has(ytd-rich-shelf-renderer[is-shorts]),
        ytd-rich-section-renderer:has(a[href^="/shorts/"]),
        ytm-rich-section-renderer:has(a[href^="/shorts/"]),
        ytm-item-section-renderer:has(ytm-reel-shelf-renderer),
        grid-shelf-view-model:has(a[href^="/shorts/"]),
        ytm-shorts-lockup-view-model,
        ytm-shorts-lockup-view-model-v2,
        ytm-video-with-context-renderer:has(a[href^="/shorts/"]),
        ytm-compact-video-renderer:has(a[href^="/shorts/"]),
        ytd-video-renderer:has(a[href^="/shorts/"]),
        ytd-grid-video-renderer:has(a[href^="/shorts/"]),
        ytd-rich-item-renderer:has(a[href^="/shorts/"]),
        ytm-pivot-bar-item-renderer:has(.pivot-shorts),
        ytm-pivot-bar-item-renderer:has([aria-label*="Shorts" i]),
        ytd-guide-entry-renderer:has(a[title="Shorts"]),
        ytd-mini-guide-entry-renderer:has(a[title="Shorts"]),
        yt-tab-shape[tab-title="Shorts"],
        a[title="Shorts"] {
          display: none !important;
        }
      `);
    }

    if (yt.hideHomeFeed) {
      rules.push(`
        ytm-browse[page-subtype="home"] ytm-rich-grid-renderer,
        ytm-browse[page-subtype="home"] ytm-section-list-renderer,
        ytd-browse[page-subtype="home"] ytd-rich-grid-renderer,
        ytd-browse[page-subtype="home"] #contents {
          display: none !important;
        }
      `);
    }

    if (yt.hideComments) {
      rules.push(`
        ytm-comments-entry-point-header-renderer,
        ytm-comment-section-renderer,
        ytd-comments,
        #comments {
          display: none !important;
        }
      `);
    }

    if (yt.hideRelated) {
      rules.push(`
        ytm-item-section-renderer[section-identifier="related-items"],
        ytd-watch-next-secondary-results-renderer,
        #related {
          display: none !important;
        }
      `);
    }

    return rules.join('\n');
  }

  function applyStyle(cssText) {
    let el = document.getElementById(STYLE_ID);
    if (!cssText) {
      if (el) el.remove();
      return;
    }
    if (!el) {
      el = document.createElement('style');
      el.id = STYLE_ID;
      (document.head || document.documentElement).appendChild(el);
    }
    if (el.textContent !== cssText) {
      el.textContent = cssText;
    }
  }

  let toastTimer = null;
  function showToast(text) {
    if (!document.body) return;
    let toast = document.getElementById(TOAST_ID);
    if (!toast) {
      toast = document.createElement('div');
      toast.id = TOAST_ID;
      Object.assign(toast.style, {
        position: 'fixed',
        top: '14px',
        left: '50%',
        transform: 'translateX(-50%)',
        zIndex: '2147483647',
        background: 'rgba(13, 18, 25, 0.94)',
        color: '#ECFDF5',
        border: '1px solid rgba(52, 211, 153, 0.4)',
        borderRadius: '999px',
        padding: '8px 16px',
        fontFamily: '-apple-system, BlinkMacSystemFont, Inter, sans-serif',
        fontSize: '13px',
        fontWeight: '600',
        boxShadow: '0 10px 28px rgba(0,0,0,0.45)',
        pointerEvents: 'none',
        transition: 'opacity 0.2s ease',
      });
      document.body.appendChild(toast);
    }
    toast.textContent = `🛡 FocusLite: ${text}`;
    toast.style.opacity = '1';
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      if (toast) toast.style.opacity = '0';
    }, 2400);
  }

  // ---- Hub Bridge Mode ----
  let hubBridgeInitialized = false;

  async function publishHubState() {
    const state = await readSharedState();
    window.postMessage(
      {
        type: 'FOCUSLITE_STATE',
        payload: {
          version: VERSION,
          settings: state.settings,
          stats: state.stats,
        },
      },
      window.location.origin,
    );
  }

  function initHubBridge() {
    if (hubBridgeInitialized) return;
    hubBridgeInitialized = true;

    window.addEventListener('message', async (event) => {
      if (event.source !== window) return;
      const msg = event.data;
      if (!msg || typeof msg !== 'object') return;

      if (msg.type === 'FOCUSLITE_PULL_STATE') {
        await publishHubState();
      }

      if (msg.type === 'FOCUSLITE_PUSH_SETTINGS' && msg.payload?.settings) {
        const state = await readSharedState();
        state.settings = mergeSettings(msg.payload.settings);
        await writeSharedState(state);
      }
    });

    // Proactively announce readiness via postMessage (works across isolated extension worlds)
    publishHubState();
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', () => {
        publishHubState();
      });
    }
  }

  // ---- Social App Guard Mode ----
  let currentHost = window.location.hostname.replace(/^www\.|^m\./, '');
  let isInstagram = currentHost === 'instagram.com';
  let isYouTube = currentHost === 'youtube.com';

  let activeState = {
    settings: mergeSettings(null),
    stats: mergeStats(null),
  };
  let lastBlockStamp = 0;
  let scrollLockActive = false;

  async function recordBlock(app, blockType) {
    if (!blockType) return;
    const now = Date.now();
    if (now - lastBlockStamp < 2500) return;
    lastBlockStamp = now;

    const fresh = await readSharedState();
    fresh.stats.blockedTotal += 1;
    if (app === 'instagram') fresh.stats.blockedByApp.instagram += 1;
    if (app === 'youtube') fresh.stats.blockedByApp.youtube += 1;
    if (blockType === 'reels') fresh.stats.blockedByType.reels += 1;
    if (blockType === 'explore') fresh.stats.blockedByType.explore += 1;
    if (blockType === 'shorts') fresh.stats.blockedByType.shorts += 1;
    fresh.stats.lastBlockedAt = now;
    activeState = fresh;
    await writeSharedState(fresh);
  }

  function preventSwipe(event) {
    if (!scrollLockActive) return;
    event.preventDefault();
  }

  function setScrollLock(enabled) {
    if (scrollLockActive === enabled) return;
    scrollLockActive = enabled;
    if (enabled) {
      window.addEventListener('wheel', preventSwipe, { passive: false, capture: true });
      window.addEventListener('touchmove', preventSwipe, { passive: false, capture: true });
      if (document.documentElement) {
        document.documentElement.style.overflowY = 'hidden';
      }
    } else {
      window.removeEventListener('wheel', preventSwipe, true);
      window.removeEventListener('touchmove', preventSwipe, true);
      if (document.documentElement) {
        document.documentElement.style.overflowY = '';
      }
    }
  }

  function filterInstagramSuggestedPosts() {
    if (!isInstagram || !isShieldActive(activeState.settings) || !activeState.settings.instagram.hideSuggested) {
      return;
    }
    const articles = document.querySelectorAll('article:not([data-focuslite-checked="1"])');
    for (const article of articles) {
      const text = (article.textContent || '').slice(0, 260).toLowerCase();
      if (SUGGESTED_MARKERS.some((marker) => text.includes(marker))) {
        article.setAttribute('data-focuslite-hidden', 'true');
      }
      article.setAttribute('data-focuslite-checked', '1');
    }
  }

  function enforceRules() {
    if (isInstagram) {
      applyStyle(buildInstagramCss(activeState.settings, window.location.pathname));
      if (isInstagramAuthPath(window.location.pathname)) {
        setScrollLock(false);
        return;
      }
      const decision = decideInstagramNavigation(window.location.pathname, activeState.settings);
      if (decision?.lockScrollOnly) {
        setScrollLock(true);
        showToast(decision.reason);
      } else {
        setScrollLock(false);
        if (decision?.redirectTo && window.location.pathname !== decision.redirectTo) {
          recordBlock('instagram', decision.blockType);
          showToast(decision.reason);
          window.location.replace(decision.redirectTo);
        }
      }
      filterInstagramSuggestedPosts();
    } else if (isYouTube) {
      applyStyle(buildYouTubeCss(activeState.settings));
      const decision = decideYouTubeNavigation(window.location.pathname, activeState.settings);
      if (decision?.redirectTo && `${window.location.pathname}${window.location.search}` !== decision.redirectTo) {
        recordBlock('youtube', decision.blockType);
        showToast(decision.reason);
        window.location.replace(decision.redirectTo);
      }
    }
  }

  function hookSpaNavigation() {
    const origPush = history.pushState;
    const origReplace = history.replaceState;
    history.pushState = function pushStatePatched() {
      const res = origPush.apply(this, arguments);
      setTimeout(enforceRules, 0);
      return res;
    };
    history.replaceState = function replaceStatePatched() {
      const res = origReplace.apply(this, arguments);
      setTimeout(enforceRules, 0);
      return res;
    };
    window.addEventListener('popstate', enforceRules);
    window.addEventListener('yt-navigate-finish', enforceRules);
  }

  async function boot() {
    if (!isInstagram && !isYouTube) {
      const checkAndInitHub = () => {
        const isHub =
          document.documentElement?.dataset?.focusliteHub === 'true' ||
          window.location.pathname.toLowerCase().includes('/focuslite');
        if (isHub) initHubBridge();
      };
      checkAndInitHub();
      if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', checkAndInitHub);
      }
      return;
    }

    // Apply default blocking CSS immediately at document-start to prevent visual flash
    enforceRules();
    hookSpaNavigation();

    // Load synced settings from GM storage and re-apply
    activeState = await readSharedState();
    enforceRules();

    // Observe dynamic SPA updates with debounce so React login/forms stay responsive
    let observeTimer = null;
    const observer = new MutationObserver(() => {
      if (observeTimer) return;
      observeTimer = setTimeout(() => {
        observeTimer = null;
        if (isInstagram) filterInstagramSuggestedPosts();
        enforceRules();
      }, 150);
    });

    const startObserver = () => {
      if (document.body) {
        observer.observe(document.body, { childList: true, subtree: true });
        enforceRules();
      } else {
        setTimeout(startObserver, 100);
      }
    };
    startObserver();

    // Re-check shared state when returning to this tab after toggling settings in FocusLite Hub
    document.addEventListener('visibilitychange', async () => {
      if (document.visibilityState === 'visible') {
        activeState = await readSharedState();
        enforceRules();
      }
    });
  }

  // Expose pure helpers for automated tests when loaded in Node/Vitest
  if (typeof globalThis !== 'undefined' && globalThis.__FOCUSLITE_TEST_HOOK__) {
    globalThis.__FOCUSLITE_TEST_EXPORTS__ = {
      decideInstagramNavigation,
      decideYouTubeNavigation,
      buildInstagramCss,
      buildYouTubeCss,
      isShieldActive,
    };
    return;
  }

  boot();
})();
