import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { importDirection } from '../../build/import-direction.ts';

// Lint's import rules (build/import-direction.ts), run by oxlint itself over a file for each import below: a glob in them
// that matches too much or too little shows only there
describe('import direction', () => {
  const oxlint = path.resolve(import.meta.dirname, '../../node_modules/oxlint/bin/oxlint');

  const imports: { file: string; from: string; refused: boolean }[] = [
    // Only the folders before, through their aliases
    { file: 'src/page/a.ts', from: '@ta-x-lib', refused: false },
    { file: 'src/page/b.ts', from: '@ta-x-ui', refused: true },
    { file: 'src/page/c.ts', from: '../ui/toast', refused: true },
    { file: 'src/page/sticky/d.ts', from: '../../ui/toast', refused: true },
    { file: 'src/page/e.ts', from: '../lib/string', refused: true },
    // A folder's own, whatever its name
    { file: 'src/page/f.ts', from: './ui/button', refused: false },
    { file: 'src/page/g.ts', from: './sticky/ui', refused: false },
    // Stories keep the folder's rules, but a ui story may show a feature
    { file: 'src/ui/tabs/a.stories.tsx', from: '../../lib/string', refused: true },
    { file: 'src/ui/tabs/b.stories.tsx', from: '../../features/forum', refused: false },
    { file: 'src/ui/tabs/c.stories.tsx', from: '@ta-x-storybook', refused: false },
    { file: 'src/ui/tabs/d.stories.tsx', from: '@ta-x-ui', refused: true },
    { file: 'src/features/news/a.stories.tsx', from: '../../ui/tabs', refused: true },
    { file: 'src/features/news/b.stories.tsx', from: '@ta-x-features', refused: true },
    { file: 'src/features/news/c.stories.tsx', from: '@ta-x-ui', refused: false },
    { file: 'src/dev/capture/a.stories.tsx', from: '@ta-x-features', refused: false }
  ];

  test('should refuse only the imports that go the wrong way or past an alias', () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'ta-x-import-direction-'));
    onTestFinished(() => fs.rmSync(root, { recursive: true }));
    const config = path.join(root, '.oxlintrc.json');
    fs.writeFileSync(config, JSON.stringify({ plugins: [], categories: {}, overrides: importDirection }));
    imports.forEach(({ file, from }) => {
      fs.mkdirSync(path.dirname(path.join(root, file)), { recursive: true });
      fs.writeFileSync(path.join(root, file), `import { a } from '${from}';\nexport const b = a;\n`);
    });

    let output = '';
    try {
      output = execFileSync(process.execPath, [oxlint, '-c', config, '--format=json', 'src'], {
        cwd: root,
        encoding: 'utf8'
      });
    } catch (error) {
      // It exits 1 when it refuses any
      output = (error as { stdout: string }).stdout;
    }
    const { diagnostics } = JSON.parse(output) as { diagnostics: { filename: string; code: string }[] };
    const refused = diagnostics
      .filter(({ code }) => code.includes('no-restricted-imports'))
      .map(({ filename }) => filename.replaceAll('\\', '/'));

    expect(refused.toSorted()).toEqual(
      imports
        .filter((item) => item.refused)
        .map(({ file }) => file)
        .toSorted()
    );
  });
});
