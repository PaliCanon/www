import {
  MAX_RETRIES,
  answerOf,
  failure,
  isRetryable,
  retryWaitMs,
  type Answer,
  type Outcome,
} from '../../src/lib/seo/live/answer';

export const USER_AGENT =
  'PaliCanon-SEO-Live/1 (+https://palicanon.app; weekly check of our own sites)';
/** Per request. */
export const TIMEOUT_MS = 20_000;
/** The pause between two requests to one host. */
export const GAP_MS = 300;

export interface Deps {
  fetchImpl: typeof fetch;
  sleep: (ms: number) => Promise<void>;
}

export interface GetOptions {
  /** Follow redirects. By default a 301 is read as a page. */
  follow?: boolean;
}

export interface Client {
  get(origin: string, path: string, options?: GetOptions): Promise<Answer>;
}

const defaultDeps: Deps = {
  fetchImpl: (input, init) => globalThis.fetch(input, init),
  sleep: (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
};

/** One request, read into an outcome: a refusal, a timeout or a DNS failure is an `error`. */
async function read(deps: Deps, url: string, follow: boolean): Promise<Outcome> {
  try {
    const response = await deps.fetchImpl(url, {
      headers: { 'user-agent': USER_AGENT, 'accept-language': 'en', accept: '*/*' },
      redirect: follow ? 'follow' : 'manual',
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    const headers: Record<string, string> = {};
    response.headers.forEach((value, name) => {
      headers[name.toLowerCase()] = value;
    });
    const isImage = (headers['content-type'] ?? '').startsWith('image/');
    return { status: response.status, headers, body: isImage ? '' : await response.text() };
  } catch (reason) {
    return { error: String(reason) };
  }
}

/** The request and its retries (a growing wait, `Retry-After` honoured), as an answer. */
async function ask(deps: Deps, url: string, follow: boolean): Promise<Answer> {
  let retries = 0;
  let outcome = await read(deps, url, follow);
  while (isRetryable(outcome) && retries < MAX_RETRIES) {
    const retryAfter = 'headers' in outcome ? outcome.headers['retry-after'] : undefined;
    // Date.now() only matters for a Retry-After given as an HTTP date.
    await deps.sleep(retryWaitMs(retries, retryAfter, Date.now()));
    retries += 1;
    outcome = await read(deps, url, follow);
  }
  return answerOf(outcome, retries);
}

/** A client: one request at a time per host, each address asked once. */
export function createClient(overrides: Partial<Deps> = {}): Client {
  const deps: Deps = { ...defaultDeps, ...overrides };
  const answers = new Map<string, Promise<Answer>>();
  const queues = new Map<string, Promise<unknown>>();

  /** Runs `task` after the host's earlier tasks, with a pause when it is not the first. */
  function enqueue(origin: string, task: () => Promise<Answer>): Promise<Answer> {
    const earlier = queues.get(origin);
    const run = async (): Promise<Answer> => {
      if (earlier !== undefined) {
        await earlier;
        await deps.sleep(GAP_MS);
      }
      return task();
    };
    const result = run();
    queues.set(
      origin,
      result.catch(() => undefined),
    );
    return result;
  }

  return {
    get(origin, path, options = {}) {
      const follow = options.follow === true;
      const key = `${origin}${path}|${follow}`;
      let answer = answers.get(key);
      if (answer === undefined) {
        answer = enqueue(origin, () => ask(deps, `${origin}${path}`, follow));
        answers.set(key, answer);
      }
      return answer;
    },
  };
}

export const client: Client = createClient();

export type Page = Extract<Answer, { kind: 'page' }>;

/** The page, or a thrown Error (a red test) with the standard message for an unreadable answer. */
export function page(answer: Answer, host: string, address: string): Page {
  if (answer.kind === 'page') return answer;
  throw new Error(failure(answer.kind, host, address, 'a page we can read', answer.detail));
}
