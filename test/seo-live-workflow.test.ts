import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { parse } from 'yaml';

const ROOT = join(import.meta.dirname, '..');
const text = (path: string) => readFileSync(join(ROOT, path), 'utf8');

interface Step {
  name?: string;
  uses?: string;
  run?: string;
  with?: Record<string, unknown>;
}
interface Job {
  permissions?: Record<string, string>;
  steps: Step[];
}

const FILE = '.github/workflows/seo-live.yml';
const source = text(FILE);
const workflow = parse(source);
const jobs: Job[] = Object.values(workflow.jobs ?? {});
const steps: Step[] = jobs.flatMap((job) => job.steps ?? []);

describe('seo-live.yml: when it runs', () => {
  it('runs on a schedule and by hand only', () => {
    expect(Object.keys(workflow.on ?? {}).sort()).toEqual(['schedule', 'workflow_dispatch']);
  });

  it('the schedule is weekly', () => {
    const schedule: { cron: string }[] = workflow.on?.schedule ?? [];
    expect(schedule).toHaveLength(1);
    const fields = schedule[0].cron.split(/\s+/);
    expect(fields).toHaveLength(5);
    const [, , dayOfMonth, month, dayOfWeek] = fields;
    expect(dayOfMonth).toBe('*');
    expect(month).toBe('*');
    expect(dayOfWeek).toMatch(/^\d$/);
  });
});

describe('seo-live.yml: what it may do', () => {
  it('reads the repository and nothing else', () => {
    expect(workflow.permissions).toEqual({ contents: 'read' });
    expect(jobs.length).toBeGreaterThan(0);
    for (const job of jobs) expect(job.permissions).toBeUndefined();
  });

  it('uses no secret, no token and no Cloudflare name', () => {
    for (const word of [
      'secrets.',
      'GITHUB_TOKEN',
      'CLOUDFLARE_',
      'wrangler',
      'dev.palicanon.app',
    ]) {
      expect(source, word).not.toContain(word);
    }
  });
});

describe('seo-live.yml: what it runs', () => {
  it('sets up Node from .nvmrc, installs from the lockfile, then runs the live suite', () => {
    expect(steps).toHaveLength(4);
    expect(steps[0].uses ?? '').toMatch(/^actions\/checkout@/);
    expect(steps[0].with?.['persist-credentials']).toBe(false);
    expect(steps[1].uses ?? '').toMatch(/^actions\/setup-node@/);
    expect(steps[1].with?.['node-version-file']).toBe('.nvmrc');
    expect(steps[2].run).toBe('npm ci');
    expect(steps[3].run).toBe('npm run test:live');
  });

  it('does not run the build or the other suites', () => {
    for (const step of steps) {
      for (const command of ['build', 'vitest run --coverage', 'test:dist']) {
        expect(step.run ?? '', command).not.toContain(command);
      }
    }
  });

  it('the other workflows do not run the live suite', () => {
    for (const file of ['seo.yml', 'ci.yml', 'deploy.yml']) {
      expect(text(`.github/workflows/${file}`), file).not.toContain('test:live');
    }
  });
});
