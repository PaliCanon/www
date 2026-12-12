import { describe, expect, it } from 'vitest';
import type { Answer } from '../src/lib/seo/live/answer';
import { GAP_MS, TIMEOUT_MS, USER_AGENT, createClient, page } from './live/fetch';

const ORIGIN = 'https://audio.palicanon.app';

type Reply = Response | Error;

interface Rig {
  client: ReturnType<typeof createClient>;
  calls: Array<{ url: string; init: RequestInit }>;
  /** Every sleep and every fetch, in order: `fetch` or `sleep:<ms>`. */
  events: string[];
  waits: number[];
  maxInFlight: () => number;
}

/** A client over a fake fetch (no network) and a fake sleep that resolves at once. */
function rig(reply: (url: string, n: number) => Reply, delayed = false): Rig {
  const calls: Rig['calls'] = [];
  const events: string[] = [];
  const waits: number[] = [];
  let inFlight = 0;
  let most = 0;
  const fetchImpl = (async (input: string | URL | Request, init?: RequestInit) => {
    const url = String(input);
    calls.push({ url, init: init ?? {} });
    events.push('fetch');
    inFlight += 1;
    most = Math.max(most, inFlight);
    if (delayed) await new Promise((resolve) => setTimeout(resolve, 0));
    inFlight -= 1;
    const result = reply(url, calls.length);
    if (result instanceof Error) throw result;
    return result;
  }) as typeof fetch;
  const sleep = (ms: number): Promise<void> => {
    waits.push(ms);
    events.push(`sleep:${ms}`);
    return Promise.resolve();
  };
  return {
    client: createClient({ fetchImpl, sleep }),
    calls,
    events,
    waits,
    maxInFlight: () => most,
  };
}

const ok = (): Reply =>
  new Response('<title>x</title>', { status: 200, headers: { 'content-type': 'text/html' } });

/** The waits that are retry waits, not the pause between two requests. */
const retryWaits = (waits: number[]): number[] => waits.filter((ms) => ms !== GAP_MS);

describe('the polite fetch client', () => {
  it('sends the named user agent, English, and a time limit', async () => {
    const { client, calls } = rig(ok);
    await client.get(ORIGIN, '/a');
    const init = calls[0]?.init;
    const headers = init?.headers as Record<string, string>;
    expect(calls[0]?.url).toBe(`${ORIGIN}/a`);
    expect(headers['user-agent']).toBe(USER_AGENT);
    expect(headers['accept-language']).toBe('en');
    expect(init?.signal).toBeInstanceOf(AbortSignal);
    expect(TIMEOUT_MS).toBe(20_000);
  });

  it('does not follow redirects unless asked', async () => {
    const { client, calls } = rig(ok);
    await client.get(ORIGIN, '/a');
    await client.get(ORIGIN, '/a', { follow: true });
    expect(calls.map((call) => call.init.redirect)).toEqual(['manual', 'follow']);
  });

  it('reads status, lower-cased headers and body into a page', async () => {
    const { client } = rig(
      () =>
        new Response('hello', {
          status: 200,
          headers: { 'Content-Type': 'text/html', Location: '/b' },
        }),
    );
    expect(await client.get(ORIGIN, '/a')).toEqual({
      kind: 'page',
      status: 200,
      headers: { 'content-type': 'text/html', location: '/b' },
      body: 'hello',
    });
  });

  it('does not read the body of an image', async () => {
    const { client } = rig(
      () => new Response('PNGDATA', { status: 200, headers: { 'content-type': 'image/png' } }),
    );
    expect(await client.get(ORIGIN, '/a.png')).toMatchObject({ kind: 'page', body: '' });
  });

  it('asks the same address once', async () => {
    const { client, calls } = rig(ok);
    const first = client.get(ORIGIN, '/a');
    const second = client.get(ORIGIN, '/a');
    expect(second).toBe(first);
    expect(await second).toBe(await first);
    expect(calls).toHaveLength(1);
  });

  it('one request at a time per host', async () => {
    const { client, maxInFlight, calls } = rig(ok, true);
    await Promise.all([
      client.get(ORIGIN, '/a'),
      client.get(ORIGIN, '/b'),
      client.get(ORIGIN, '/c'),
    ]);
    expect(calls).toHaveLength(3);
    expect(maxInFlight()).toBe(1);
  });

  it('pauses GAP_MS between two requests to one host', async () => {
    const { client, events } = rig(ok);
    await client.get(ORIGIN, '/a');
    await client.get(ORIGIN, '/b');
    expect(events).toEqual(['fetch', `sleep:${GAP_MS}`, 'fetch']);
  });

  it('retries a 503 twice with a growing wait, then is unreachable', async () => {
    const { client, calls, waits } = rig(() => new Response('', { status: 503 }));
    const answer = await client.get(ORIGIN, '/a');
    expect(calls).toHaveLength(3);
    expect(retryWaits(waits)).toEqual([2000, 4000]);
    expect(answer).toMatchObject({ kind: 'unreachable', status: 503 });
    expect(answer).toHaveProperty('detail', expect.stringContaining('2 retries'));
  });

  it('a 503 then a 200 is a page after one retry', async () => {
    const { client, calls, waits } = rig((_url, n) =>
      n === 1 ? new Response('', { status: 503 }) : (ok() as Response),
    );
    const answer = await client.get(ORIGIN, '/a');
    expect(calls).toHaveLength(2);
    expect(retryWaits(waits)).toEqual([2000]);
    expect(answer).toMatchObject({ kind: 'page', status: 200 });
  });

  it('honours Retry-After on a 429', async () => {
    const { client, waits } = rig((_url, n) =>
      n === 1 ? new Response('', { status: 429, headers: { 'Retry-After': '7' } }) : ok(),
    );
    await client.get(ORIGIN, '/a');
    expect(retryWaits(waits)).toEqual([7000]);
  });

  it('retries a network error and says it', async () => {
    const { client, calls } = rig(() => new TypeError('fetch failed'));
    const answer = await client.get(ORIGIN, '/a');
    expect(calls).toHaveLength(3);
    expect(answer).toMatchObject({ kind: 'unreachable', status: null });
    expect(answer).toHaveProperty('detail', expect.stringContaining('fetch failed'));
  });

  it('a challenge is not retried', async () => {
    for (const status of [403, 503]) {
      const { client, calls } = rig(
        () => new Response('', { status, headers: { 'cf-mitigated': 'challenge' } }),
      );
      const answer = await client.get(ORIGIN, '/a');
      expect(calls).toHaveLength(1);
      expect(answer.kind).toBe('challenged');
    }
  });

  it('a 404 is a page, not retried', async () => {
    const { client, calls } = rig(() => new Response('gone', { status: 404 }));
    const answer = await client.get(ORIGIN, '/a');
    expect(calls).toHaveLength(1);
    expect(answer).toMatchObject({ kind: 'page', status: 404 });
  });
});

describe('page()', () => {
  it('returns a page; throws unreachable/challenged with the standard message', () => {
    const host = 'audio.palicanon.app';
    const address = '/s/dn7';
    const found = { kind: 'page', status: 404, headers: {}, body: '' } as const;
    expect(page(found, host, address)).toBe(found);
    const unreachable: Answer = {
      kind: 'unreachable',
      status: 503,
      detail: 'status 503 after 2 retries',
    };
    expect(() => page(unreachable, host, address)).toThrow(
      /^unreachable: audio\.palicanon\.app\/s\/dn7 .*could not read the site/,
    );
    const challenged: Answer = {
      kind: 'challenged',
      status: 403,
      detail: 'challenged by the proxy',
    };
    expect(() => page(challenged, host, address)).toThrow(
      /^challenged: audio\.palicanon\.app\/s\/dn7 .*could not read the site/,
    );
  });
});
