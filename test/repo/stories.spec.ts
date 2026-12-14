import fs from 'node:fs';
import path from 'node:path';

// Storybook shows every component in its states (the project skill's storybook.md), on its own or as part of what it
// shows in, so a story draws each component, and each captured page a story reads must exist: an `?raw` import of a
// missing fixture still type-checks
describe('stories', () => {
  const root = path.join(import.meta.dirname, '../..');
  const sourceFiles = (fs.readdirSync(path.join(root, 'src'), { recursive: true }) as string[]).map((file) =>
    file.replaceAll('\\', '/')
  );
  const storyFiles = sourceFiles.filter((file) => file.endsWith('.stories.tsx'));

  // A component is a <Name>/<Name>.tsx folder; the icons share one gallery
  const components = sourceFiles.filter((file) => {
    const [folder, name] = file.split('/').slice(-2);
    return /^[A-Z]\w*\.tsx$/.test(name) && folder === name.replace(/\.tsx$/, '') && !file.startsWith('ui/icons/');
  });

  // The files a story draws on: the names each file imports, followed to the files exporting them (by name, so importing
  // one thing from an index doesn't count as all of it), and its default imports, followed by path
  const reachedByStories = (): Set<string> => {
    const code = sourceFiles.filter((file) => /\.tsx?$/.test(file) && !/\.spec\b|\.stories\./.test(file));
    const read = (file: string): string => fs.readFileSync(path.join(root, 'src', file), 'utf8');
    const exporters = new Map<string, string[]>();
    code.forEach((file) =>
      [...read(file).matchAll(/^export (?:async )?(?:const|function) (\w+)/gm)].forEach(([, name]) =>
        exporters.set(name, [...(exporters.get(name) ?? []), file])
      )
    );
    const importsOf = (file: string): string[] =>
      [...read(file).matchAll(/^(?:import|export)\s+(?!type\b)(\w+)?,?\s*(?:\{([^}]*)\})?\s*from '([^']+)'/gm)].flatMap(
        ([, byDefault, names = '', from]) => {
          const target = path.posix.join(path.posix.dirname(file), from);
          const defaultFiles =
            byDefault && from.startsWith('.')
              ? ['.ts', '.tsx', '/index.ts', '/index.tsx'].map((end) => `${target}${end}`)
              : [];
          const named = names
            .split(',')
            .map((name) => name.trim())
            .filter((name) => name && !name.startsWith('type '))
            .flatMap((name) => exporters.get(name.split(' as ')[0]) ?? []);

          return [...defaultFiles.filter((each) => code.includes(each)), ...named];
        }
      );

    const reached = new Set(storyFiles);
    reached.forEach((file) => importsOf(file).forEach((imported) => reached.add(imported)));

    return reached;
  };

  test('should show every component in a story', () => {
    const reached = reachedByStories();

    expect(components.length).toBeGreaterThan(0);
    expect(components.filter((component) => !reached.has(component))).toEqual([]);
  });

  test('should have the icons in one gallery', () => {
    expect(storyFiles).toContain('ui/icons/Icons.stories.tsx');
  });

  // Every story's controls read alike: named, grouped and described by the shared helpers (.storybook/helpers/controls.ts)
  test('should make every control with the shared helpers', () => {
    const byHand = storyFiles.filter((file) =>
      /\bcontrol: ['{]/.test(fs.readFileSync(path.join(root, 'src', file), 'utf8'))
    );

    expect(byHand).toEqual([]);
  });

  test('should name a setting as the settings menu does', () => {
    const labels = new Set(
      sourceFiles
        .filter((file) => file.endsWith('Settings.tsx'))
        .flatMap((file) => [...fs.readFileSync(path.join(root, 'src', file), 'utf8').matchAll(/\blabel="([^"]+)"/g)])
        .map(([, label]) => label)
    );
    const named = storyFiles.flatMap((file) =>
      [
        ...fs
          .readFileSync(path.join(root, 'src', file), 'utf8')
          .matchAll(/\b(?:settingToggle\(|choice\(\s*'Settings',)\s*'([^']+)'/g)
      ].map(([, label]) => label)
    );

    expect(named.length).toBeGreaterThan(0);
    expect(named.filter((label) => !labels.has(label))).toEqual([]);
  });

  test('should only read captured pages that exist', () => {
    const helperFiles = (fs.readdirSync(path.join(root, '.storybook'), { recursive: true }) as string[])
      .filter((file) => /\.tsx?$/.test(file))
      .map((file) => path.join(root, '.storybook', file));
    const fixtures = [...storyFiles.map((file) => path.join(root, 'src', file)), ...helperFiles].flatMap((file) =>
      [...fs.readFileSync(file, 'utf8').matchAll(/'@ta-x-test-views\/([^']+?)\?raw'/g)].map(([, fixture]) => fixture)
    );
    const missing = fixtures.filter((fixture) => !fs.existsSync(path.join(root, 'test/html', fixture)));

    expect(fixtures.length).toBeGreaterThan(0);
    expect(missing).toEqual([]);
  });
});
