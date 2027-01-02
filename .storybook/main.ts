import { mergeRsbuildConfig } from '@rsbuild/core';
import { pluginPreact } from '@rsbuild/plugin-preact';

import type { RuleSetRule } from '@rspack/core';
import type { StorybookConfig } from 'storybook-preact-rsbuild';

import { baseConfig } from '../build/rspack.base.conf.ts';

// The userscript's own loaders for SCSS (a string, added with GM_addStyle), markdown and the emoji list. Rsbuild
// compiles the TypeScript itself, with Preact's JSX from its plugin
const loaderRules = (baseConfig.module?.rules ?? []).filter(
  (rule): rule is RuleSetRule =>
    typeof rule === 'object' && rule !== null && !(rule.test instanceof RegExp && rule.test.source.includes('tsx'))
);

// What Storybook's server fetches from the site: the fonts its captured CSS names (which load only from the site's own
// address), the images its markup (the fixtures) and CSS address from its root, and its walkthrough editor
// (helpers/site-editor.ts). These, unlike pages, come without Cloudflare's challenge. Each is a path prefix, so
// `/images` also covers `/images-svg` and `/imagestore`, and `/gameimage` its sized folders. `/smaps` holds a page's
// achievement picture and flag sprites (an achievements list's rows), `/amp-images` the header's logo, and `/imgs` a news
// article's or official review's pictures
const sitePaths = ['/css', '/js-responsive', '/images', '/gameimage', '/sprites', '/smaps', '/amp-images', '/imgs'];
const siteProxy = {
  target: 'https://www.trueachievements.com',
  changeOrigin: true,
  // Nothing of the browser's own goes to the site: its localhost cookies, or the story it came from
  on: {
    proxyReq: (request: { removeHeader: (name: string) => void }) => {
      request.removeHeader('cookie');
      request.removeHeader('referer');
    }
  }
};

const config: StorybookConfig = {
  framework: 'storybook-preact-rsbuild',
  stories: ['../src/**/*.stories.tsx'],
  addons: ['@storybook/addon-a11y'],
  core: { disableTelemetry: true },
  // The placeholder picture, which story captures use for gamers', games' and achievements' (capture.ts), its copy that
  // takes a picture's shape (pictures.ts) and its 16:9 copy for imported reviews' (helpers/reviews.ts), kept in the repo
  // so stories don't fetch them
  staticDirs: [{ from: '../src/resources/placeholder', to: '/images/placeholder' }],
  // The site's background for the toolbar's theme (SitePage marks <html> with it), dark until a story says, as it
  // starts dark
  previewHead: (head) =>
    [
      head,
      '<style>html { background-color: #222222; } html[data-ta-x-theme="normal"] { background-color: #52606d; }</style>'
    ].join('\n'),
  rsbuildFinal: (rsbuildConfig) =>
    mergeRsbuildConfig(rsbuildConfig, {
      plugins: [pluginPreact()],
      server: {
        proxy: Object.fromEntries(sitePaths.map((path) => [path, siteProxy]))
      },
      tools: {
        rspack: (_rspackConfig, { appendRules }) => appendRules(loaderRules)
      }
    })
};

export default config;
