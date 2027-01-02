// Claude Code runs this when it finishes a reply (.claude/settings.json's Stop hook): it lints once, only if code has
// changed since the last commit, and hands any errors back to be fixed first. Exit code 2 is what tells Claude to carry
// on; a second go at the same reply is let through, so an error it can't fix doesn't hold it for ever
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import path from 'node:path';

const cwd = path.resolve(import.meta.dirname, '..');
const { stop_hook_active: alreadyAsked } = JSON.parse(readFileSync(0, 'utf8')) as { stop_hook_active?: boolean };
const code = ['src', 'test', 'build', '.storybook', '*.mts', 'tsconfig.json'];
const changed = spawnSync('git', ['status', '--porcelain', '--', ...code], { cwd, encoding: 'utf8' }).stdout;

if (!alreadyAsked && changed) {
  const lint = spawnSync('pnpm run lint', {
    cwd,
    encoding: 'utf8',
    shell: true,
    // pnpm would first install packages it finds out of date, and nobody would see it
    env: { ...process.env, pnpm_config_verify_deps_before_run: 'false' }
  });

  if (lint.status !== 0) {
    console.error(lint.stdout + lint.stderr);
    process.exitCode = 2;
  }
}
