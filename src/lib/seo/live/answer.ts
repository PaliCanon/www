/** Retries after the first try: at most three requests per address. */
export const MAX_RETRIES = 2;
/** The wait before retry n (0-based) is `BASE_WAIT_MS * 2 ** n`: 2 s, then 4 s. */
export const BASE_WAIT_MS = 2_000;
/** A `Retry-After` above this is capped. */
export const MAX_WAIT_MS = 60_000;

const CLIP = 200;
const CHALLENGE_STATUSES = [403, 429, 503];
const TITLE_MARKER = /<title>\s*Just a moment/i;
const SCRIPT_MARKER = /cdn-cgi\/challenge-platform/i;
const NOT_A_REGRESSION = ' (the check could not read the site: not a regression of the site)';

/** One answer as read: header names are lowercase. */
export interface Raw {
  status: number;
  headers: Readonly<Record<string, string>>;
  body: string;
}

/** A refused connection, a timeout, a DNS failure: no answer at all. */
export interface NetworkError {
  error: string;
}

export type Outcome = Raw | NetworkError;

/** A page (read by the rows, even a 404 or a noindex), or a site the check could not read. */
export type Answer =
  | { kind: 'page'; status: number; headers: Readonly<Record<string, string>>; body: string }
  | { kind: 'unreachable'; status: number | null; detail: string }
  | { kind: 'challenged'; status: number; detail: string };

/** What the proxy's challenge left in `raw`, or null when it is not a challenge. */
function challengeMarker(raw: Raw): string | null {
  if (raw.headers['cf-mitigated'] === 'challenge') return 'the cf-mitigated: challenge header';
  if (!CHALLENGE_STATUSES.includes(raw.status)) return null;
  if (TITLE_MARKER.test(raw.body)) return 'the "Just a moment" challenge page';
  if (SCRIPT_MARKER.test(raw.body)) return 'the /cdn-cgi/challenge-platform script';
  return null;
}

/** True when the proxy challenged the request: its header, or its page on a 403, 429 or 503. */
export function isChallenge(raw: Raw): boolean {
  return challengeMarker(raw) !== null;
}

function isRaw(outcome: Outcome): outcome is Raw {
  return 'status' in outcome;
}

/** True when another try may help: a network error, a 429 or a 5xx that is not a challenge. */
export function isRetryable(outcome: Outcome): boolean {
  if (!isRaw(outcome)) return true;
  return (outcome.status === 429 || outcome.status >= 500) && !isChallenge(outcome);
}

/**
 * The wait before retry `retry` (0-based), in ms: the `Retry-After` when it is whole seconds or an
 * HTTP date (against `now`, ms since epoch), else the growing backoff; never above `MAX_WAIT_MS`.
 */
export function retryWaitMs(retry: number, retryAfter: string | undefined, now = 0): number {
  const value = (retryAfter ?? '').trim();
  let asked: number | null = null;
  if (/^\d+$/.test(value)) asked = Number(value) * 1000;
  else if (/^[a-z]{3}, /i.test(value)) {
    const date = Date.parse(value);
    if (!Number.isNaN(date)) asked = Math.max(0, date - now);
  }
  return Math.min(asked ?? BASE_WAIT_MS * 2 ** retry, MAX_WAIT_MS);
}

/** The kind of an outcome after `retries` retries: a challenge, an unreachable host, or a page. */
export function answerOf(outcome: Outcome, retries: number): Answer {
  const after = `after ${retries} ${retries === 1 ? 'retry' : 'retries'}`;
  if (!isRaw(outcome)) {
    return { kind: 'unreachable', status: null, detail: `${outcome.error} ${after}` };
  }
  const marker = challengeMarker(outcome);
  if (marker !== null) {
    return {
      kind: 'challenged',
      status: outcome.status,
      detail: `challenged by the proxy: ${marker}`,
    };
  }
  if (isRetryable(outcome)) {
    return {
      kind: 'unreachable',
      status: outcome.status,
      detail: `status ${outcome.status} ${after}`,
    };
  }
  return { kind: 'page', status: outcome.status, headers: outcome.headers, body: outcome.body };
}

export type FailureKind = 'unreachable' | 'challenged' | 'mismatch';

/** `text` on one line, at most 200 characters, ending with `…` when cut. */
function clip(text: string): string {
  const line = text.replace(/\s*[\r\n]+\s*/g, ' ');
  return line.length > CLIP ? `${line.slice(0, CLIP - 1)}…` : line;
}

/** A failure message: its kind first, then host and address, what was expected, what was read. */
export function failure(
  kind: FailureKind,
  host: string,
  address: string,
  expected: string,
  read: string,
): string {
  const message = `${kind}: ${host}${address} expected ${expected}; read ${clip(read)}`;
  return kind === 'mismatch' ? message : `${message}${NOT_A_REGRESSION}`;
}
