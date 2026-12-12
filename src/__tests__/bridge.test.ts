import { describe, expect, it, vi } from 'vitest';
import { subscribeToBridge } from '../lib/bridge';

describe('hub <-> userscript postMessage handshake', () => {
  it('connects and merges remote stats when FOCUSLITE_STATE arrives', () => {
    const listeners = new Map<string, Array<(e: unknown) => void>>();
    const posted: unknown[] = [];

    const mockWindow = {
      location: { origin: 'https://xoatus.github.io' },
      addEventListener: (type: string, cb: (e: unknown) => void) => {
        const list = listeners.get(type) ?? [];
        list.push(cb);
        listeners.set(type, list);
      },
      removeEventListener: (type: string, cb: (e: unknown) => void) => {
        const list = listeners.get(type) ?? [];
        listeners.set(
          type,
          list.filter((fn) => fn !== cb),
        );
      },
      postMessage: (msg: unknown) => {
        posted.push(msg);
      },
      setTimeout: globalThis.setTimeout.bind(globalThis),
      clearTimeout: globalThis.clearTimeout.bind(globalThis),
    };

    vi.stubGlobal('window', mockWindow);

    const connectedVersions: string[] = [];
    const receivedBlocked: number[] = [];

    const unsubscribe = subscribeToBridge(
      (version) => connectedVersions.push(version),
      (payload) => receivedBlocked.push(payload.stats?.blockedTotal ?? 0),
    );

    // Initial pull message should be dispatched on subscribe
    expect(posted[0]).toEqual({ type: 'FOCUSLITE_PULL_STATE' });

    // Simulate userscript replying with FOCUSLITE_STATE
    const messageHandlers = listeners.get('message') ?? [];
    for (const handler of messageHandlers) {
      handler({
        source: mockWindow,
        data: {
          type: 'FOCUSLITE_STATE',
          payload: {
            version: '1.0.0',
            stats: { blockedTotal: 7 },
          },
        },
      });
    }

    expect(connectedVersions).toEqual(['1.0.0']);
    expect(receivedBlocked).toEqual([7]);

    unsubscribe();
    vi.unstubAllGlobals();
  });
});
