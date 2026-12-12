import { z } from 'astro/zod';

const DATE = /^\d{4}-\d{2}-\d{2}$/;

/** A blog date: `2026-10-14` (the YAML reader of Astro hands it over as a Date). */
const dateField = z
  .union([z.date(), z.string().regex(DATE, 'must be written YYYY-MM-DD')])
  .pipe(z.coerce.date());

const base = {
  title: z.string().min(1, 'must not be empty'),
  description: z
    .string()
    .min(1, 'must not be empty')
    .max(160, 'must be at most 160 characters (search results cut it)'),
};

/**
 * Front matter of a page: a title and a description; optionally a small line
 * above the h1 (`eyebrow`) and the part of the h1 shown on the gold
 * highlighter (`highlight`, copied exactly from the h1: content-check.ts
 * checks it against the body, where the h1 is).
 */
export const pageSchema = z.strictObject({
  ...base,
  eyebrow: z.string().min(1, 'must not be empty').optional(),
  highlight: z.string().min(1, 'must not be empty').optional(),
});

const text = z.string().min(1, 'must not be empty');

/**
 * The tile of a nikāya guide on the blog page: its place in the canon
 * (`order`, 1 to 5), the abbreviation, the name and the label shown on the
 * tile, and the number of texts of the collection.
 */
export const guideSchema = z.strictObject({
  order: z.number().int().min(1).max(5),
  abbr: text,
  name: text,
  label: text,
  count: z.number().int().positive(),
});

/** A guide's tile data, as written in the front matter. */
export type Guide = z.infer<typeof guideSchema>;

/**
 * Front matter of a blog post: a page's, plus its date, an optional
 * image for link previews: `images/<file name>`, a file of the flat
 * `content/images/` (no sub-folder), and an optional `guide`: the post is
 * then a nikāya guide, shown as a tile on the blog page.
 */
export const blogSchema = z.strictObject({
  ...base,
  date: dateField,
  image: z
    .string()
    .refine((value) => /^images\/[^/]+$/.test(value), {
      message: 'images live flat in content/images/',
      params: { rule: 'frontmatter-image-not-in-images' },
    })
    .optional(),
  guide: guideSchema.optional(),
});

/**
 * Front matter of a home section: a small line above the title (`eyebrow`),
 * the `title`, and the part of the title shown highlighted (`highlight`,
 * copied exactly from the title). A section has no description.
 */
export const sectionSchema = z
  .strictObject({
    eyebrow: z.string().min(1, 'must not be empty').optional(),
    title: base.title,
    highlight: z.string().min(1, 'must not be empty').optional(),
  })
  .superRefine((section, ctx) => {
    if (!section.highlight || section.title.includes(section.highlight)) return;
    ctx.addIssue({
      code: 'custom',
      path: ['highlight'],
      message: `"highlight" must be copied exactly from the title: "${section.highlight}" is not in "${section.title}"`,
      params: { rule: 'highlight-not-in-title' },
    });
  });

/** The kinds of front matter a content file can have. */
export type FrontmatterKind = 'page' | 'blog' | 'section';

/** One problem with a front matter block. */
export interface FrontmatterIssue {
  /** The key it is about; `undefined` for the block as a whole. */
  key: string | undefined;
  /** What is wrong, naming the key. */
  message: string;
  /** The rule's name when it is not the general `front-matter`. */
  rule?: string;
}

/** Checks `data` against the schema of `kind`; empty when it is valid. */
export function frontmatterIssues(kind: FrontmatterKind, data: unknown): FrontmatterIssue[] {
  const result = SCHEMAS[kind].safeParse(data);
  if (result.success) return [];
  return result.error.issues.flatMap((issue) => {
    if (issue.code === 'unrecognized_keys') {
      const inside = issue.path.join('.');
      return issue.keys.map((key) => ({
        key: inside ? issue.path[0].toString() : key,
        message: inside
          ? `unknown key "${inside}.${key}" (allowed: ${GUIDE_KEYS})`
          : `unknown key "${key}" (allowed: ${allowedKeys(kind)})`,
      }));
    }
    const key = typeof issue.path[0] === 'string' ? issue.path[0] : undefined;
    if (issue.code === 'custom') return [{ key, message: issue.message, rule: customRule(issue) }];
    // The line of a key is a top-level one; the message names the whole path (`guide.abbr`).
    const name = issue.path.join('.');
    const subject = name ? `"${name}" ` : 'front matter ';
    const message =
      name && issue.code === 'invalid_type' && issue.input === undefined
        ? `"${name}" is missing`
        : `${subject}${issue.message}`;
    return [{ key, message }];
  });
}

const SCHEMAS = { page: pageSchema, blog: blogSchema, section: sectionSchema };

const GUIDE_KEYS = 'order, abbr, name, label, count';

const ALLOWED_KEYS = {
  page: 'title, description, eyebrow, highlight',
  blog: 'title, description, date, image, guide',
  section: 'eyebrow, title, highlight',
};

function allowedKeys(kind: FrontmatterKind): string {
  return ALLOWED_KEYS[kind];
}

function customRule(issue: { params?: Record<string, unknown> }): string | undefined {
  const rule = issue.params?.rule;
  return typeof rule === 'string' ? rule : undefined;
}
