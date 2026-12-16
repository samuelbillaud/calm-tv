import { describe, expect, it } from 'vitest';

import { decodeMessage } from '../../src/lib/home-watcher.ts';
import { createTizenPlatform } from '../../src/platform/tizen.ts';

/** A TV that records what Calm TV does, in order. */
function fakeTv(withWatcher: boolean) {
  const events: string[] = [];
  const api = {
    application: {
      launch: (id: string, ok?: () => void) => {
        events.push(`launch ${id}`);
        ok?.();
      },
      getCurrentApplication: () => ({ appInfo: { id: 'CalmTvHome.CalmTV' } }),
    },
    messageport: {
      requestRemoteMessagePort: (appId: string, port: string) => {
        if (!withWatcher) {
          throw new Error('NotFoundError');
        }

        return {
          sendMessage: (data: { key: string; value: unknown }[]) => {
            const message = decodeMessage(data);

            events.push(`${appId}/${port} ${message?.type} ${JSON.stringify(message)}`);
          },
        };
      },
    },
  } as unknown as TizenApi;

  return { platform: createTizenPlatform(api), events };
}

const netflix = { id: 'org.tizen.netflix-app', name: 'Netflix', icon: null } as never;

describe('the Tizen platform and the Home watcher', () => {
  it('tells the watcher before it launches an app', async () => {
    const { platform, events } = fakeTv(true);

    await platform.launchApp(netflix);

    expect(events).toHaveLength(2);
    expect(events[0]).toContain('away');
    expect(events[0]).toContain('org.tizen.netflix-app');
    expect(events[1]).toBe('launch org.tizen.netflix-app');
  });

  it('launches all the same when no watcher is installed', async () => {
    const { platform, events } = fakeTv(false);

    await platform.launchApp(netflix);

    expect(events).toEqual(['launch org.tizen.netflix-app']);
  });
});
