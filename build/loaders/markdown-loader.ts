import { minify, presets } from 'htmlnano';

import type { LoaderContext } from '@rspack/core';

import { documentationSections, latestChangelog, renderMarkdown } from '../helpers/markdown.ts';

import type { Documentation } from '../helpers/markdown.ts';

// A sanitised fragment has no styles, scripts or SVG, so their minifiers (and the optional packages they need) stay off; no
// config file lookup, so the output depends on this file alone
const MINIFY_OPTS = {
  preset: presets.safe,
  skipConfigLoading: true,
  minifyCss: false,
  minifySvg: false,
  minifyJs: false
} as const;

const minified = (html: string): Promise<string> => minify(html, MINIFY_OPTS);

// Imports a markdown file as an HTML string, rendered at build time so marked and sanitize-html don't ship in the
// userscript. `CHANGELOG.md?latest` gives only the latest version's changes, with a link to the rest;
// `?sections` (FEATURE-DOCUMENTATION.md, CREDITS.md) its intro and each top-level section apart
export const loadMarkdown = async (markdown: string, resourceQuery = ''): Promise<string | Documentation> => {
  if (resourceQuery === '?sections') {
    const { intro, sections } = documentationSections(markdown);

    return {
      intro: await minified(intro),
      sections: await Promise.all(sections.map(async ({ title, html }) => ({ title, html: await minified(html) })))
    };
  }

  return minified(resourceQuery === '?latest' ? latestChangelog(markdown) : renderMarkdown(markdown));
};

export default async function markdownLoader(this: LoaderContext<unknown>, content: string): Promise<string> {
  return `export default ${JSON.stringify(await loadMarkdown(content, this.resourceQuery))}`;
}
