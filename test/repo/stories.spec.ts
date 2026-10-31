import fs from 'node:fs';
import path from 'node:path';

// Storybook shows every component in its states (the project skill's storybook.md), so each component has stories,
// and each captured page a story reads must exist: an `?raw` import of a missing fixture still type-checks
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

  test('should have a stories file for every component', () => {
    const withoutStories = components.filter(
      (component) => !storyFiles.includes(component.replace(/\.tsx$/, '.stories.tsx'))
    );

    expect(components.length).toBeGreaterThan(0);
    expect(withoutStories).toEqual([]);
  });

  test('should have the icons in one gallery', () => {
    expect(storyFiles).toContain('ui/icons/Icons.stories.tsx');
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
