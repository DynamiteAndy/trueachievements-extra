import { copyFileSync, mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

// Saves the one part of trueachievements.com's CSS that Storybook can't fetch: the typography and layout each page
// embeds in a <style> of its own (.storybook/site-css/inline.css, kept out of git). Storybook fetches the site's
// stylesheet files, fonts and images itself (.storybook/main.ts); pages answer anything but a browser with Cloudflare's
// challenge, so this comes from a browser tab: run this, run the snippet it prints in a trueachievements.com tab's
// console (it downloads the page's largest <style> of its own), then run this again with the downloaded file
const saveTo = join(import.meta.dirname, '../.storybook/site-css/inline.css');
const download = 'trueachievements-inline.css';

const snippet = `(() => {
  const ours = (style) => style.textContent.includes('trueachievement-extras');
  const [style] = [...document.head.querySelectorAll('style')].filter((style) => !ours(style)).sort((a, b) => b.textContent.length - a.textContent.length);
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([style.textContent], { type: 'text/css' }));
  link.download = '${download}';
  link.click();
  return style.textContent.length;
})()`;

const file = process.argv[2];

if (!file) {
  console.log(
    `Run this in a trueachievements.com tab's console, then run this script again with the ${download} it downloads:\n\n${snippet}\n`
  );
} else if (readFileSync(file, 'utf8').trimStart().startsWith('<')) {
  console.error(`${file} isn't CSS (a page, not the download?): nothing saved`);
  process.exitCode = 1;
} else {
  mkdirSync(join(saveTo, '..'), { recursive: true });
  copyFileSync(file, saveTo);
  console.log(`Saved ${saveTo}. Restart Storybook to link it.`);
}
