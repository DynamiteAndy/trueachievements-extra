import fs from 'node:fs';
import path from 'node:path';

import css from '@ta-x-scss/index.scss';

const src = path.resolve(import.meta.dirname, '../../src');

// Each styles.ts, with the class names, js- hooks and custom properties it defines (one per key, in order)
const stylesFiles = (fs.readdirSync(src, { recursive: true }) as string[])
  .filter((file) => path.basename(file) === 'styles.ts')
  .map((file) => ({
    file: file.split(path.sep).join('/'),
    names: [...fs.readFileSync(path.join(src, file), 'utf8').matchAll(/'((?:js-|--)?ta-x-[a-z0-9-]+)'/g)].map(
      ([, name]) => name
    )
  }));

// Our class names are short (ta-x-, the feature, then its part), so nothing in their folder keeps two features' names
// apart: two styles.ts files, or two keys of one, defining one name would share each other's rules (or, for a js- hook,
// each other's queries)
describe('class names', () => {
  test('are each defined by one styles.ts only', () => {
    const owners = new Map<string, string[]>();
    stylesFiles.forEach(({ file, names }) =>
      new Set(names).forEach((name) => owners.set(name, [...(owners.get(name) ?? []), file]))
    );

    expect([...owners].filter(([, files]) => files.length > 1)).toEqual([]);
  });

  test('are each given to one key of their styles.ts', () => {
    expect(
      stylesFiles.flatMap(({ file, names }) =>
        names.filter((name, index) => names.indexOf(name) !== index).map((name) => `${file}: ${name}`)
      )
    ).toEqual([]);
  });

  test('in the stylesheet are each named in our code', () => {
    const code = (fs.readdirSync(src, { recursive: true }) as string[])
      .filter((file) => /\.tsx?$/.test(file) && !/\.(spec|stories)\.tsx?$/.test(file))
      // Writes the markup of the settings menu's documents
      .concat('../build/helpers/markdown.ts')
      .map((file) => fs.readFileSync(path.join(src, file), 'utf8'))
      .join('\n');
    const named = new Set([...code.matchAll(/ta-x-[a-z0-9-]+/g)].map(([name]) => name));
    const styled = new Set([...css.matchAll(/\.(?:js-|mce-)?(ta-x-[a-z0-9-]+)/g)].map(([, name]) => name));

    expect([...styled].filter((name) => !named.has(name))).toEqual([]);
  });

  test('finds the styles.ts files and their names', () => {
    expect(stylesFiles.length).toBeGreaterThan(20);
    expect(stylesFiles.flatMap(({ names }) => names)).toEqual(
      expect.arrayContaining(['ta-x-wishlist-pill', 'js-ta-x-theme-toggle', '--ta-x-sticky-toolbar-floating-menu'])
    );
  });
});
