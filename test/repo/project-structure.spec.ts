import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

// On Windows, paths ignore case, so `./Snackbar` resolves to a file `snackbar.tsx` sitting beside a folder `Snackbar/`
// and the import silently gets the wrong module. Linux CI resolves it the other way, so only this test catches it.
const findCaseClashes = (root: string): string[] => {
  const clashes: string[] = [];

  const walk = (dir: string): void => {
    const entries = fs.readdirSync(dir, { withFileTypes: true });
    const folders = entries.filter((entry) => entry.isDirectory());
    const files = entries.filter((entry) => entry.isFile());

    for (const file of files) {
      const stem = file.name.slice(0, file.name.indexOf('.') === -1 ? undefined : file.name.indexOf('.'));
      const clash = folders.find((folder) => folder.name !== stem && folder.name.toLowerCase() === stem.toLowerCase());

      if (clash) {
        clashes.push(
          `${path.relative(root, path.join(dir, file.name))} <-> ${path.relative(root, path.join(dir, clash.name))}/`
        );
      }
    }

    folders.forEach((folder) => walk(path.join(dir, folder.name)));
  };

  walk(root);

  return clashes;
};

// src/dev is the dev build's alone (the off switch, capture mode, the DevTools hooks): a file the release scripts build
// from importing it would put all that in them, and no lint rule checks it. Specs, stories and spec helpers may
const testOnly = /\.(spec|stories|spec-helpers)\.tsx?$/;
// The one path alias that can reach src/dev (tsconfig.json: the others each name a folder outside it): the repo root,
// the folder src is in
const projectRoot = '@ta-x-project-root/';
const importPath = /(?:\bfrom\s*|\bimport\s*\(?\s*)['"]([^'"]+)['"]/g;

const findDevImports = (src: string): string[] => {
  const dev = path.join(src, 'dev');
  const found: string[] = [];

  const walk = (dir: string): void => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const file = path.join(dir, entry.name);

      if (entry.isDirectory()) {
        if (file !== dev) {
          walk(file);
        }
      } else if (/\.tsx?$/.test(entry.name) && !testOnly.test(entry.name)) {
        for (const [, specifier] of fs.readFileSync(file, 'utf8').matchAll(importPath)) {
          const target = specifier.startsWith('.')
            ? path.resolve(dir, specifier)
            : specifier.startsWith(projectRoot)
              ? path.resolve(path.dirname(src), specifier.slice(projectRoot.length))
              : '';

          if (target === dev || target.startsWith(`${dev}${path.sep}`)) {
            found.push(`${path.relative(src, file)} -> ${specifier}`);
          }
        }
      }
    }
  };

  walk(src);

  return found;
};

describe('project structure', () => {
  test('should have no release code importing src/dev', () => {
    expect(findDevImports(path.resolve(import.meta.dirname, '../../src'))).toEqual([]);
  });

  test('should detect release code importing src/dev, but not its specs, stories or spec helpers', () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'ta-x-dev-imports-'));
    // The repo's root, with src in it, as the project-root alias reaches src through it
    const src = path.join(root, 'src');
    const write = (file: string, text: string): void => {
      fs.mkdirSync(path.dirname(path.join(src, file)), { recursive: true });
      fs.writeFileSync(path.join(src, file), text);
    };

    try {
      write(path.join('dev', 'capture', 'condense.ts'), "import { logger } from '../../lib';");
      write(path.join('features', 'a.ts'), "import { condense } from '../dev/capture/condense';");
      write(path.join('features', 'b.tsx'), "export { condense } from '../dev/capture';\nconst c = import('../dev');");
      write(path.join('features', 'c.ts'), "import { developer } from './developer';\nimport x from 'dev';");
      write(
        path.join('features', 'd.ts'),
        "import { condense } from '@ta-x-project-root/src/dev/capture/condense';\nimport x from '@ta-x-project-root/dev';"
      );
      write(path.join('features', 'a.spec.ts'), "import { condense } from '../dev/capture/condense';");
      write(path.join('features', 'a.stories.tsx'), "import { condense } from '../dev/capture/condense';");
      write(path.join('features', 'a.spec-helpers.ts'), "import { condense } from '../dev/capture/condense';");

      expect(findDevImports(src)).toEqual([
        `${path.join('features', 'a.ts')} -> ../dev/capture/condense`,
        `${path.join('features', 'b.tsx')} -> ../dev/capture`,
        `${path.join('features', 'b.tsx')} -> ../dev`,
        `${path.join('features', 'd.ts')} -> @ta-x-project-root/src/dev/capture/condense`
      ]);
    } finally {
      fs.rmSync(root, { recursive: true, force: true });
    }
  });

  test('should have no file beside a folder whose name differs only by case', () => {
    expect(findCaseClashes(path.resolve(import.meta.dirname, '../../src'))).toEqual([]);
  });

  test('should detect a file beside a folder whose name differs only by case', () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'ta-x-case-clash-'));

    try {
      fs.mkdirSync(path.join(root, 'snackbar', 'Snackbar'), { recursive: true });
      fs.writeFileSync(path.join(root, 'snackbar', 'snackbar.tsx'), '');
      fs.writeFileSync(path.join(root, 'snackbar', 'add-snackbar.tsx'), '');

      expect(findCaseClashes(root)).toEqual([
        `${path.join('snackbar', 'snackbar.tsx')} <-> ${path.join('snackbar', 'Snackbar')}/`
      ]);
    } finally {
      fs.rmSync(root, { recursive: true, force: true });
    }
  });
});
