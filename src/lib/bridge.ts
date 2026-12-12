import type { BridgeStatePayload, ShieldSettings, ShieldStats } from '../types/focus';

export interface BridgeStatus {
  connected: boolean;
  version: string | null;
}

declare global {
  interface Window {
    __FOCUSLITE_BRIDGE__?: {
      version: string;
    };
  }
}

export function getInitialBridgeStatus(): BridgeStatus {
  if (typeof window !== 'undefined' && window.__FOCUSLITE_BRIDGE__?.version) {
    return {
      connected: true,
      version: window.__FOCUSLITE_BRIDGE__.version,
    };
  }
  return { connected: false, version: null };
}

export function requestBridgeSync(): void {
  if (typeof window === 'undefined') return;
  window.postMessage({ type: 'FOCUSLITE_PULL_STATE' }, window.location.origin);
}

export function pushSettingsToBridge(settings: ShieldSettings): void {
  if (typeof window === 'undefined') return;
  window.postMessage(
    {
      type: 'FOCUSLITE_PUSH_SETTINGS',
      payload: { settings },
    },
    window.location.origin,
  );
}

export function mergeStatsFromBridge(
  localStats: ShieldStats,
  remoteStats?: Partial<ShieldStats>,
): ShieldStats {
  if (!remoteStats) return localStats;
  const activeDays = Array.from(
    new Set([
      ...localStats.activeDays,
      ...(Array.isArray(remoteStats.activeDays) ? remoteStats.activeDays : []),
    ]),
  );

  return {
    blockedTotal: Math.max(localStats.blockedTotal, Number(remoteStats.blockedTotal ?? 0) || 0),
    blockedByApp: {
      instagram: Math.max(
        localStats.blockedByApp.instagram,
        Number(remoteStats.blockedByApp?.instagram ?? 0) || 0,
      ),
      youtube: Math.max(
        localStats.blockedByApp.youtube,
        Number(remoteStats.blockedByApp?.youtube ?? 0) || 0,
      ),
    },
    blockedByType: {
      reels: Math.max(
        localStats.blockedByType.reels,
        Number(remoteStats.blockedByType?.reels ?? 0) || 0,
      ),
      explore: Math.max(
        localStats.blockedByType.explore,
        Number(remoteStats.blockedByType?.explore ?? 0) || 0,
      ),
      shorts: Math.max(
        localStats.blockedByType.shorts,
        Number(remoteStats.blockedByType?.shorts ?? 0) || 0,
      ),
    },
    lastBlockedAt:
      typeof remoteStats.lastBlockedAt === 'number'
        ? Math.max(localStats.lastBlockedAt ?? 0, remoteStats.lastBlockedAt)
        : localStats.lastBlockedAt,
    activeDays,
  };
}

export function subscribeToBridge(
  onConnect: (version: string) => void,
  onState: (payload: BridgeStatePayload) => void,
): () => void {
  const handleReady = (event: Event) => {
    const custom = event as CustomEvent<{ version?: string }>;
    const version = custom.detail?.version ?? window.__FOCUSLITE_BRIDGE__?.version ?? '1.0.0';
    onConnect(version);
    requestBridgeSync();
  };

  const handleMessage = (event: MessageEvent) => {
    if (event.source !== window) return;
    const msg = event.data as { type?: string; payload?: BridgeStatePayload } | null;
    if (!msg || typeof msg !== 'object') return;

    if (msg.type === 'FOCUSLITE_STATE' && msg.payload) {
      if (msg.payload.version) {
        onConnect(msg.payload.version);
      }
      onState(msg.payload);
    }
  };

  window.addEventListener('focuslite:ready', handleReady);
  window.addEventListener('message', handleMessage);

  // Trigger initial and short delayed pulls to handle script injection timing across Safari/Chrome
  requestBridgeSync();
  const retry1 = window.setTimeout(requestBridgeSync, 300);
  const retry2 = window.setTimeout(requestBridgeSync, 1000);

  return () => {
    window.clearTimeout(retry1);
    window.clearTimeout(retry2);
    window.removeEventListener('focuslite:ready', handleReady);
    window.removeEventListener('message', handleMessage);
  };
}
