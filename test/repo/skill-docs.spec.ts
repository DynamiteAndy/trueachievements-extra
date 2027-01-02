import fs from 'node:fs';
import path from 'node:path';

// The project's own notes for agents (.claude/skills): a file, heading, command or version they name that's gone
// sends every later session looking for it
const root = path.resolve(import.meta.dirname, '../..');
const skills = path.join(root, '.claude/skills');
const read = (file: string): string => fs.readFileSync(file, 'utf8');
const files = fs
  .globSync('**/*.md', { cwd: skills })
  .map((file) => file.replaceAll('\\', '/'))
  .filter((file) => !/local(-history)?\.md$/.test(file) || file.endsWith('creating-local.md'))
  .map((name) => ({ name, dir: path.dirname(path.join(skills, name)), text: read(path.join(skills, name)) }));
// Old names are the point of history.md, so only its links are checked
const rules = files.filter(({ name }) => !name.endsWith('/history.md'));
// Each developer's own, never committed
const uncommitted = /(^|\/)local(-history)?\.md$/;
const withoutFences = (text: string): string => text.replace(/^```[\s\S]*?^```/gm, '');

const missing = (find: (file: (typeof files)[number]) => string[], among = files): string[] =>
  among.flatMap((file) => find(file).map((what) => `${file.name}: ${what}`));

test('should link only to files that exist', () => {
  expect(
    missing(({ dir, text }) =>
      [...withoutFences(text).matchAll(/\]\((?!https?:|#)([^)#\s]+)/g)]
        .map(([, target]) => target)
        .filter((target) => !uncommitted.test(target) && !fs.existsSync(path.join(dir, target)))
    )
  ).toEqual([]);
});

test('should name only repo files that exist', () => {
  // Not a pattern or an example (src/…, <name>, *, {a,b}), nor what git ignores (test/tools output)
  const repoPath = /`((?:src|test|build|\.storybook|\.github|\.claude)\/[\w./@-]+)`/g;

  expect(
    missing(
      ({ text }) =>
        [...text.matchAll(repoPath)]
          .map(([, target]) => target)
          .filter((target) => !fs.existsSync(path.join(root, target))),
      rules
    )
  ).toEqual([]);
});

test('should name only package.json scripts that exist', () => {
  const { scripts } = JSON.parse(read(path.join(root, 'package.json'))) as { scripts: Record<string, string> };

  expect(
    missing(
      ({ text }) =>
        [...text.matchAll(/pnpm (?:run ([a-z][\w:-]*)|([a-z]+:[\w:-]+))/g)]
          .map(([, run, short]) => run ?? short)
          .filter((name) => !(name in scripts)),
      rules
    )
  ).toEqual([]);
});

test('should point only at headings that exist', () => {
  const plain = (text: string): string => text.replace(/[`*]/g, '');

  expect(
    missing(
      ({ dir, text }) =>
        [...plain(text).matchAll(/([\w-]+\.md)\)? → "([^"]+)"/g)]
          .filter(([, file, heading]) => {
            const target = [path.join(dir, file), path.join(skills, 'trueachievements-extra', file)].find(
              fs.existsSync
            );

            return target && !uncommitted.test(file) && !plain(read(target)).includes(heading);
          })
          .map(([reference]) => reference),
      rules
    )
  ).toEqual([]);
});

test('should date nothing outside history.md', () => {
  expect(
    // In code, a date is an example's
    missing(
      ({ text }) => [...text.replace(/`[^`\n]*`/g, '').matchAll(/\b20\d\d-\d\d-\d\d\b/g)].map(([date]) => date),
      rules
    )
  ).toEqual([]);
});

test('should give the pinned Node and pnpm versions', () => {
  const node = read(path.join(root, '.nvmrc')).trim();
  const { packageManager } = JSON.parse(read(path.join(root, 'package.json'))) as { packageManager: string };
  const [, pnpm] = /^pnpm@([\d.]+)/.exec(packageManager) ?? [];
  const skill = read(path.join(skills, 'trueachievements-extra/SKILL.md'));

  expect([/node -v` \(expect `([^`]+)`/.exec(skill)?.[1], /pnpm -v` \(expect `([^`]+)`/.exec(skill)?.[1]]).toEqual([
    node,
    pnpm
  ]);
});
