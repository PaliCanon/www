import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import dist from '../vitest.dist.config';
import e2e from '../vitest.e2e.config';
import live from '../vitest.live.config';
import unit from '../vitest.config';
import { FACTS, SITES, type Fact } from './live/sites';

// The live suite (task 021) reaches production: it must be reachable from
// `npm run test:live` only, and its table and wiring are pinned here.

const ROOT = join(import.meta.dirname, '..');
const text = (path: string) => readFileSync(join(ROOT, path), 'utf8');

describe('the live suite is isolated', () => {
  it('the unit suite does not include test/live', () => {
    expect(unit.test?.include).toEqual(['src/lib/**/*.test.ts', 'test/*.test.ts']);
  });

  it('the dist and e2e suites do not include test/live', () => {
    expect(dist.test?.include).toEqual(['test/dist/**/*.test.ts']);
    expect(e2e.test?.include).toEqual(['test/e2e/**/*.test.ts']);
  });

  it('the live suite includes only test/live', () => {
    expect(live.test?.include).toEqual(['test/live/**/*.test.ts']);
  });

  it('npm test and test:dist do not run the live suite; test:live does', () => {
    const { scripts } = JSON.parse(text('package.json')) as { scripts: Record<string, string> };
    expect(scripts['test']).not.toContain('live');
    expect(scripts['test:dist']).not.toContain('live');
    expect(scripts['test:live']).toBe('vitest run --config vitest.live.config.ts');
  });
});

describe('the live suite reads without side effects and has no escape', () => {
  it('the readers and the answer do no I/O', () => {
    const forbidden = /\bfetch\s*\(|node:(fs|http|https|net)|process\.env|Date\.now/;
    for (const path of ['src/lib/seo/live/read.ts', 'src/lib/seo/live/answer.ts']) {
      expect(text(path), path).not.toMatch(forbidden);
    }
  });

  it('the suite imports www robots rule and retypes no bot', () => {
    const source = text('test/live/seo.test.ts');
    expect(source).toContain('src/lib/seo/robots');
    for (const bot of ['Googlebot', 'GPTBot', 'Bingbot', 'ClaudeBot']) {
      expect(source, bot).not.toContain(bot);
    }
  });

  it('no row of the suite can be skipped by a flag', () => {
    for (const path of ['test/live/seo.test.ts', 'test/live/sites.ts']) {
      for (const flag of ['.skip', 'skipIf', 'runIf', '.todo', 'process.env']) {
        expect(text(path), `${path}: ${flag}`).not.toContain(flag);
      }
    }
  });
});

describe('the table of facts', () => {
  it('every fact names its repository and its task', () => {
    expect(FACTS.length).toBeGreaterThan(0);
    for (const row of FACTS) {
      const label = `${row.fact} ${JSON.stringify(row)}`;
      expect(row.repository, label).toBeTruthy();
      expect(row.task, label).toMatch(/^\d{3}$/);
      expect(row.why, label).toBeTruthy();
    }
  });

  it('the bands are ordered, and the map ceiling is under the unlisted texts', () => {
    const bands = FACTS.filter(
      (row): row is Extract<Fact, { fact: 'sitemap-band' }> => row.fact === 'sitemap-band',
    );
    expect(bands.map((band) => band.site).sort()).toEqual([...SITES].sort());
    expect(bands).toHaveLength(5);
    for (const band of bands) {
      expect(band.min, band.site).toBeGreaterThanOrEqual(1);
      expect(band.min, band.site).toBeLessThanOrEqual(band.max);
    }
    const map = bands.find((band) => band.site === 'map');
    expect(map?.max).toBeLessThan(8269);
    expect(map?.max).toBeGreaterThan(7309);
  });
});
