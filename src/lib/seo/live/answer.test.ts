import { describe, expect, it } from 'vitest';
import {
  BASE_WAIT_MS,
  MAX_RETRIES,
  MAX_WAIT_MS,
  answerOf,
  failure,
  isChallenge,
  isRetryable,
  retryWaitMs,
  type Raw,
} from './answer';

function raw(status: number, body = '', headers: Record<string, string> = {}): Raw {
  return { status, headers, body };
}

const JUST_A_MOMENT = '<html><head><title>Just a moment...</title></head><body></body></html>';
const CHALLENGE_SCRIPT =
  '<script src="/cdn-cgi/challenge-platform/h/b/orchestrate/jsch/v1"></script>';

describe('constants', () => {
  it('MAX_RETRIES is 2, the wait grows', () => {
    expect(MAX_RETRIES).toBe(2);
    expect(BASE_WAIT_MS).toBe(2_000);
    expect(MAX_WAIT_MS).toBe(60_000);
  });
});

describe('isChallenge', () => {
  it('the cf-mitigated header is a challenge at any status', () => {
    expect(isChallenge(raw(200, '', { 'cf-mitigated': 'challenge' }))).toBe(true);
    expect(isChallenge(raw(403, '', { 'cf-mitigated': 'challenge' }))).toBe(true);
  });

  it('a 403 or 503 carrying the challenge page is a challenge', () => {
    expect(isChallenge(raw(403, JUST_A_MOMENT))).toBe(true);
    expect(isChallenge(raw(503, CHALLENGE_SCRIPT))).toBe(true);
  });

  it('the origin\'s own 403 or a 200 that mentions "Just a moment" is not', () => {
    expect(isChallenge(raw(403, 'Forbidden'))).toBe(false);
    expect(isChallenge(raw(200, JUST_A_MOMENT))).toBe(false);
    expect(isChallenge(raw(200, '', { 'cf-mitigated': 'other' }))).toBe(false);
  });
});

describe('isRetryable', () => {
  it('429, 500, 502, 503, 504 yes; 200, 301, 403, 404 no; a network error yes; a challenged 503 no', () => {
    for (const status of [429, 500, 502, 503, 504]) {
      expect(isRetryable(raw(status))).toBe(true);
    }
    for (const status of [200, 301, 403, 404]) {
      expect(isRetryable(raw(status))).toBe(false);
    }
    expect(isRetryable({ error: 'ECONNREFUSED' })).toBe(true);
    expect(isRetryable(raw(503, JUST_A_MOMENT))).toBe(false);
    expect(isRetryable(raw(429, '', { 'cf-mitigated': 'challenge' }))).toBe(false);
  });
});

describe('retryWaitMs', () => {
  it('grows 2000 then 4000 without Retry-After', () => {
    expect(retryWaitMs(0, undefined)).toBe(2_000);
    expect(retryWaitMs(1, undefined)).toBe(4_000);
  });

  it('"7" gives 7000', () => {
    expect(retryWaitMs(0, '7')).toBe(7_000);
    expect(retryWaitMs(1, ' 7 ')).toBe(7_000);
    expect(retryWaitMs(0, '0')).toBe(0);
  });

  it('a date 10 s after now gives 10000; a date in the past gives 0', () => {
    const now = Date.parse('Wed, 21 Oct 2026 07:28:00 GMT');
    expect(retryWaitMs(0, 'Wed, 21 Oct 2026 07:28:10 GMT', now)).toBe(10_000);
    expect(retryWaitMs(0, 'Wed, 21 Oct 2026 07:27:00 GMT', now)).toBe(0);
    expect(retryWaitMs(0, 'Wed, 21 Oct 2026 07:28:10 GMT')).toBe(MAX_WAIT_MS);
  });

  it('"3600" is capped at 60000, a far date too', () => {
    expect(retryWaitMs(0, '3600')).toBe(60_000);
    const now = Date.parse('Wed, 21 Oct 2026 07:28:00 GMT');
    expect(retryWaitMs(0, 'Wed, 21 Oct 2026 09:28:00 GMT', now)).toBe(60_000);
  });

  it('"soon", "" and "-5" fall back to the backoff', () => {
    expect(retryWaitMs(1, 'soon')).toBe(4_000);
    expect(retryWaitMs(1, '')).toBe(4_000);
    expect(retryWaitMs(0, '-5')).toBe(2_000);
    expect(retryWaitMs(0, 'Xyz, 99 Foo 2026 99:99:99 GMT')).toBe(2_000);
  });
});

describe('answerOf', () => {
  it("a 200, a site's own 404 and a 301 are pages, untouched", () => {
    for (const status of [200, 404, 301]) {
      const headers = { 'content-type': 'text/html', location: '/x' };
      const answer = answerOf({ status, headers, body: '<h1>x</h1>' }, 0);
      expect(answer).toEqual({ kind: 'page', status, headers, body: '<h1>x</h1>' });
    }
  });

  it('a 503 after 2 retries is unreachable with the status and "after 2 retries"', () => {
    const answer = answerOf(raw(503), 2);
    expect(answer).toMatchObject({ kind: 'unreachable', status: 503 });
    expect(answer.kind === 'unreachable' && answer.detail).toBe('status 503 after 2 retries');
  });

  it('a 429 too', () => {
    const answer = answerOf(raw(429), 2);
    expect(answer).toMatchObject({ kind: 'unreachable', status: 429 });
    expect(answer.kind === 'unreachable' && answer.detail).toContain('after 2 retries');
  });

  it('a network error is unreachable with status null and its text', () => {
    const answer = answerOf({ error: 'connect ECONNREFUSED' }, 2);
    expect(answer).toEqual({
      kind: 'unreachable',
      status: null,
      detail: 'connect ECONNREFUSED after 2 retries',
    });
  });

  it('a challenge is challenged, even on a 503', () => {
    const page = answerOf(raw(503, JUST_A_MOMENT), 0);
    expect(page).toMatchObject({ kind: 'challenged', status: 503 });
    expect(page.kind === 'challenged' && page.detail).toContain('Just a moment');
    const script = answerOf(raw(403, CHALLENGE_SCRIPT), 0);
    expect(script.kind === 'challenged' && script.detail).toContain('challenge-platform');
    const header = answerOf(raw(200, '', { 'cf-mitigated': 'challenge' }), 0);
    expect(header).toMatchObject({ kind: 'challenged', status: 200 });
    expect(header.kind === 'challenged' && header.detail).toContain('cf-mitigated');
  });
});

describe('failure', () => {
  it('starts with its kind and names host, address, expected and read', () => {
    const message = failure('mismatch', 'map.palicanon.app', '/mn10', 'one h1', '2 h1');
    expect(message.startsWith('mismatch: map.palicanon.app/mn10')).toBe(true);
    expect(message).toContain('expected one h1');
    expect(message).toContain('read 2 h1');
    expect(message).not.toContain('could not read');
  });

  it('unreachable and challenged say the check could not read the site', () => {
    for (const kind of ['unreachable', 'challenged'] as const) {
      const message = failure(kind, 'audio.palicanon.app', '/', 'a page', 'status 503');
      expect(
        message.startsWith(`${kind}: audio.palicanon.app/ expected a page; read status 503`),
      ).toBe(true);
      expect(
        message.endsWith('(the check could not read the site: not a regression of the site)'),
      ).toBe(true);
    }
  });

  it('clips a long read to 200 characters and puts it on one line', () => {
    const message = failure('mismatch', 'h', '/a', 'x', `${'a'.repeat(150)}\n${'b'.repeat(150)}`);
    const read = message.slice(message.indexOf('read ') + 5);
    expect(read).toBe(`${'a'.repeat(150)} ${'b'.repeat(48)}…`);
    expect(read).toHaveLength(200);
    expect(message).not.toContain('\n');
    const short = failure('mismatch', 'h', '/a', 'x', 'one\ntwo\r\nthree');
    expect(short.endsWith('read one two three')).toBe(true);
  });
});
