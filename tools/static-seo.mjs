import { copyFile, mkdir, readFile, stat, writeFile } from 'node:fs/promises';

const browser = new URL('../dist/app/browser/', import.meta.url);
const pages = JSON.parse(await readFile(new URL('../src/app/pages/generated/pages.json', import.meta.url), 'utf8'));
const origin = 'https://itkamianets.com';
const asset = (path) => new URL(path.replace(/^\//, ''), browser);
const xmlEscape = (value) => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;');

for (const page of pages) {
  const html = await readFile(asset(page.path + 'index.html'), 'utf8');
  await stat(asset(page.image));
  if (!html.includes('<h1') || !html.includes('href="' + origin + page.path + '"') ||
    !html.includes('property="og:image" content="' + origin + page.image + '"') ||
    !html.includes('type="application/ld+json"')) {
    throw new Error('Prerendered content or SEO is missing for ' + page.path);
  }
}
const entries = pages.filter((page) => !page.noindex).map((page) =>
  '  <url><loc>' + xmlEscape(origin + page.path) + '</loc><image:image><image:loc>' +
  xmlEscape(origin + page.image) + '</image:loc></image:image></url>',
);
await writeFile(asset('/sitemap.xml'), '<?xml version="1.0" encoding="UTF-8"?>\n' +
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n' +
  entries.join('\n') + '\n</urlset>\n');
await writeFile(asset('/robots.txt'), 'User-agent: *\nAllow: /\nDisallow: /api/\nSitemap: ' + origin + '/sitemap.xml\n');
await copyFile(asset('/404/index.html'), asset('/404.html'));
await copyFile(new URL('../CNAME', import.meta.url), asset('/CNAME'));
await writeFile(asset('/.nojekyll'), '');

const oldRoutes = {
  'our-work': '/students/',
  grants: '/businesses/#grants',
  'students-directory': '/businesses/employees/',
  contacts: '/contact/',
  hackathon: '/hackathons/',
  services: '/businesses/',
  companies: '/businesses/',
  events: '/news/',
  salaries: '/jobs/',
  education: '/students/',
  workmap: '/businesses/projects/',
};
for (const [slug, target] of Object.entries(oldRoutes)) {
  await mkdir(asset('/' + slug + '/'), { recursive: true });
  await writeFile(asset('/' + slug + '/index.html'), `<!doctype html>
<html lang="uk"><meta charset="utf-8"><meta name="robots" content="noindex, follow">
<link rel="canonical" href="${origin + target.split('#')[0]}">
<meta http-equiv="refresh" content="0; url=${target}">
<title>Сторінку переміщено | IT Kamianets</title><a href="${target}">Відкрити сторінку</a></html>
`);
}
console.log('Verified SEO and share images for ' + pages.length + ' prerendered pages.');
