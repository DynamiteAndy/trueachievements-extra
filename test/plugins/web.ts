import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import { transform } from 'lightningcss';
import { compile, compileString } from 'sass';

import { loadMarkdown } from '../../build/loaders/markdown-loader.ts';

interface ResolveContext {
  resolve: (source: string, importer?: string, options?: { skipSelf: boolean }) => Promise<{ id: string } | null>;
}

// Reads a stylesheet's source, by its path
type ReadStylesheet = (file: string) => string;

// As build/rspack.base.conf.ts gives sass-loader
const loadPaths = [path.join(import.meta.dirname, '../../src/scss')];

// The file a sass address (`…/tabs`) stands for, partials and index files included
const findStylesheet = (address: string): string | undefined => {
  const { dir, name } = path.parse(address.replace(/\.scss$/, '.'));

  return [`${name}.scss`, `_${name}.scss`, `${name}/_index.scss`, `${name}/index.scss`]
    .map((file) => path.join(dir, file))
    .find((file) => fs.existsSync(file));
};

// Sass reads the files a stylesheet uses from disk itself, so handing it other source for one takes an importer
const compileReading = (filename: string, read: ReadStylesheet): string => {
  const importer = {
    canonicalize: (url: string): URL | null => {
      const addresses = url.startsWith('file:') ? [fileURLToPath(url)] : loadPaths.map((from) => path.join(from, url));
      const file = addresses.map(findStylesheet).find((found) => found !== undefined);
      return file === undefined ? null : pathToFileURL(file);
    },
    load: (url: URL) => ({ contents: read(fileURLToPath(url)), syntax: 'scss' as const })
  };

  return compileString(read(filename), { url: pathToFileURL(filename), importer, importers: [importer] }).css;
};

// Compiles the imports rspack's loaders handle: .scss to CSS and .md to HTML, as the build does. A stylesheet goes
// through sass and then lightningcss's minifier, as build/rspack.base.conf.ts's loaders take it, so a spec reads the CSS
// that ships. The mutation check (test/tools/mutate) passes `readStylesheet`, to change one's source in memory
export default ({ readStylesheet }: { readStylesheet?: ReadStylesheet } = {}) => {
  const scssRegex = /\.scss$/;
  const mdRegex = /\.md$/;
  // A .scss import becomes this virtual module, so Vite's and Vitest's own CSS steps (which turn every stylesheet
  // into an empty string in specs) never see it
  const scssPrefix = '\0ta-x-scss:';

  return {
    name: 'vitest-web',
    enforce: 'pre' as const,

    async resolveId(this: ResolveContext, source: string, importer?: string) {
      if (!scssRegex.test(source)) {
        return null;
      }

      // Ending in .js, as an id ending in .scss is still blanked
      const resolved = await this.resolve(source, importer, { skipSelf: true });
      return resolved ? `${scssPrefix}${resolved.id}.js` : null;
    },

    load(id: string) {
      if (!id.startsWith(scssPrefix)) {
        return null;
      }

      // From the file, with the build's load path, so its @use and @import resolve as they do in the build
      const filename = id.slice(scssPrefix.length, -'.js'.length);
      const css = readStylesheet ? compileReading(filename, readStylesheet) : compile(filename, { loadPaths }).css;
      const { code } = transform({ filename, code: Buffer.from(css), minify: true });
      return `export default ${JSON.stringify(code.toString())};`;
    },

    async transform(code: string, id: string) {
      const [file, query] = id.split('?');

      if (mdRegex.test(file)) {
        return {
          code: `export default ${JSON.stringify(await loadMarkdown(code, query ? `?${query}` : ''))};`
        };
      }
    }
  };
};
