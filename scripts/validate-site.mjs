import { existsSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, normalize, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const repositoryRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const siteRoot = join(repositoryRoot, 'docs');
const pages = [join(siteRoot, 'index.html'), join(siteRoot, 'en', 'index.html')];
const requiredExternalLinks = [
  'https://buy.polar.sh/polar_cl_0fE4nDdogIP2uWNTZ9ZuHLU5g8EGq8VtU2jiY0MOjGw',
  'https://polar.sh/ai-image-scribe/portal',
  'https://github.com/rupertgermann/ai-image-scribe-releases/issues',
];
const requiredScreenshots = [
  'library-grid.png',
  'batch-selection.png',
  'metadata-detail.png',
  'timeline.png',
];

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

function localTarget(pagePath, href) {
  const path = href.split('#', 1)[0].split('?', 1)[0];
  if (!path || path.startsWith('#') || /^[a-z][a-z0-9+.-]*:/i.test(path)) return null;
  const candidate = normalize(join(dirname(pagePath), path));
  if (path.endsWith('/')) return join(candidate, 'index.html');
  if (existsSync(candidate)) return candidate;
  return join(candidate, 'index.html');
}

export function validateSite() {
  const errors = [];
  const record = (callback) => {
    try { callback(); } catch (error) { errors.push(error.message); }
  };

  for (const pagePath of pages) {
    record(() => assert(existsSync(pagePath), `Missing page: ${relative(repositoryRoot, pagePath)}`));
    if (!existsSync(pagePath)) continue;

    const html = readFileSync(pagePath, 'utf8');
    const label = relative(repositoryRoot, pagePath);
    record(() => assert(/^<!doctype html>/i.test(html), `${label}: missing doctype`));
    record(() => assert(/<html lang="(?:de|en)">/.test(html), `${label}: missing supported lang`));
    record(() => assert(/<meta name="viewport"/.test(html), `${label}: missing viewport`));
    record(() => assert(/<meta name="description"/.test(html), `${label}: missing description`));
    record(() => assert(/class="skip-link"/.test(html), `${label}: missing skip link`));
    record(() => assert(/<main id="main">/.test(html), `${label}: missing main landmark`));
    record(() => assert(!/(TODO|example\.com|AI Image Scribe Pro\b)/i.test(html), `${label}: contains placeholder or retired product name`));

    const imageTags = [...html.matchAll(/<img\b[^>]*>/g)].map((match) => match[0]);
    record(() => assert(imageTags.length >= 3, `${label}: must show at least three product showcase images`));
    for (const imageTag of imageTags) {
      record(() => assert(/\balt="[^"]+"/.test(imageTag), `${label}: screenshot is missing descriptive alt text`));
      record(() => assert(/\bwidth="\d+"/.test(imageTag) && /\bheight="\d+"/.test(imageTag), `${label}: screenshot is missing intrinsic dimensions`));
    }

    for (const screenshot of requiredScreenshots) {
      record(() => assert(html.includes(screenshot), `${label}: missing screenshot reference: ${screenshot}`));
    }

    for (const requiredLink of requiredExternalLinks) {
      record(() => assert(html.includes(requiredLink), `${label}: missing ${requiredLink}`));
    }

    for (const match of html.matchAll(/href="([^"]+)"/g)) {
      const target = localTarget(pagePath, match[1]);
      if (!target) continue;
      record(() => {
        const insideSite = !relative(siteRoot, target).startsWith('..');
        assert(insideSite, `${label}: local link escapes site root: ${match[1]}`);
        assert(existsSync(target), `${label}: broken local link: ${match[1]}`);
      });
    }
  }

  for (const screenshot of requiredScreenshots) {
    const screenshotPath = join(siteRoot, 'assets', 'screenshots', screenshot);
    record(() => assert(existsSync(screenshotPath), `Missing screenshot: docs/assets/screenshots/${screenshot}`));
    if (existsSync(screenshotPath)) {
      record(() => assert(statSync(screenshotPath).size > 100_000, `Screenshot is unexpectedly small: docs/assets/screenshots/${screenshot}`));
    }
  }

  const cssPath = join(siteRoot, 'styles.css');
  record(() => assert(existsSync(cssPath), 'Missing docs/styles.css'));
  if (existsSync(cssPath)) {
    const css = readFileSync(cssPath, 'utf8');
    record(() => assert(css.includes(':focus-visible'), 'CSS: missing visible keyboard focus'));
    record(() => assert(css.includes('@media (max-width: 580px)'), 'CSS: missing mobile layout'));
    record(() => assert(css.includes('prefers-reduced-motion'), 'CSS: missing reduced-motion handling'));
  }

  if (errors.length) throw new Error(errors.join('\n'));
  return { pages: pages.length, requiredExternalLinks: requiredExternalLinks.length, screenshots: requiredScreenshots.length };
}

if (resolve(process.argv[1] ?? '') === fileURLToPath(import.meta.url)) {
  const result = validateSite();
  console.log(`Validated ${result.pages} pages, ${result.requiredExternalLinks} required external links, and ${result.screenshots} product showcase images.`);
}
