import { existsSync } from 'node:fs';
import { join } from 'node:path';

import { mergeRsbuildConfig } from '@rsbuild/core';
import { pluginPreact } from '@rsbuild/plugin-preact';

import type { RuleSetRule } from '@rspack/core';
import type { StorybookConfig } from 'storybook-preact-rsbuild';

import { baseConfig } from '../build/rspack.base.conf.ts';

// The typography and layout every page embeds in a <style> of its own, which no stylesheet file has, so it's the one
// part read from a page: captured into this git-ignored folder (storybook.md, "The site's CSS"). Without it the
// stories still show, in the browser's default fonts
const siteCss = join(import.meta.dirname, 'site-css');
const inlineSheet = existsSync(join(siteCss, 'inline.css')) ? ['/site-css/inline.css'] : [];

// The site's own stylesheets, every page type's our features run on (each loads its own bundles), each once, as the
// pages list them (read from each page in the browser). Linked by their address on the site, and fetched from it
// through Storybook's server (below) when a story loads, so they're always the site's current ones. The site ignores
// the number after /vcss/, so these don't go stale
const siteSheets = [
  '/vcss/1/v5/bundles/achievement-d.min.css',
  '/vcss/1/v5/base-d.min.css',
  '/css/libs/ta-responsive-font.min.css',
  '/vcss/1/v5/bundles/input-form.min.css',
  // Where the page has its own <style>
  ...inlineSheet,
  '/css/v5/sidebar-base.min.css',
  '/css/v5/bundles/site-search-nav.min.css',
  '/vcss/1/v5/bundles/game-hub-d.min.css',
  '/css/libs/chartist/chartist-custom.min.css',
  '/js-responsive/libs/swipebox/swipebox.min.css',
  '/vcss/1/v5/bundles/logged-in-menus-base.min.css',
  '/vcss/1/v5/bundles/logged-in-menus-other.min.css',
  '/vcss/1/v5/bundles/logged-in-other.min.css',
  '/vcss/1/v5/bundles/game-nf-mod-d.min.css',
  '/vcss/1/v5/bundles/game-nf-mod.min.css',
  '/vcss/1/v5/bundles/list-page.min.css',
  '/vcss/1/v5/bundles/game-clips-list.min.css',
  '/vcss/1/v5/bundles/forum-messageboard-d.min.css',
  '/vcss/1/v5/bundles/hot-threads.min.css',
  '/vcss/1/v5/bundles/forum-messageboard.min.css',
  '/vcss/1/v5/bundles/newslist.min.css',
  '/vcss/1/v5/bundles/newsitem-light-d.min.css',
  '/css/v5/bundles/forum-thread.min.css',
  '/vcss/1/v5/bundles/forum-thread-d.min.css',
  '/vcss/1/v5/bundles/targets-active-right-panel.min.css',
  '/vcss/1/v5/bundles/achievement.min.css',
  '/vcss/1/v5/bundles/gamer-wishlist.min.css',
  '/vcss/1/v5/bundles/admin.min.css',
  '/vcss/1/v5/bundles/walkthrough-page.min.css',
  '/vcss/1/v5/bundles/walkthrough.min.css',
  '/vcss/1/v5/bundles/walkthrough-d.min.css',
  // The walkthrough editor's TinyMCE skin, which its script adds once the editor starts
  '/js-responsive/libs/tiny_mce/skins/light/skin.min.css'
];

// The userscript's own loaders for SCSS (a string, added with GM_addStyle), markdown and the emoji list. Rsbuild
// compiles the TypeScript itself, with Preact's JSX from its plugin
const loaderRules = (baseConfig.module?.rules ?? []).filter(
  (rule): rule is RuleSetRule =>
    typeof rule === 'object' && rule !== null && !(rule.test instanceof RegExp && rule.test.source.includes('tsx'))
);

// What Storybook's server fetches from the site: its stylesheets (with their fonts, which load only from the site's own
// address) and the images its markup (the fixtures) and stylesheets address from its root. Stylesheets, fonts and
// images, unlike pages, come without Cloudflare's challenge. Each is a path prefix, so `/images` also covers
// `/images-svg` and `/imagestore`, and `/gameimage` its sized folders
const sitePaths = ['/vcss', '/css', '/js-responsive', '/images', '/gameimage', '/sprites'];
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
  staticDirs: existsSync(siteCss) ? [{ from: './site-css', to: '/site-css' }] : [],
  previewHead: (head) => `${head}\n${siteSheets.map((sheet) => `<link rel="stylesheet" href="${sheet}">`).join('\n')}`,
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
