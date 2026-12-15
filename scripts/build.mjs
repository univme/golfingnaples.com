import { cp, rm, readFile, access, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('../', import.meta.url));
for (const file of ['index.html','styles.css','app.js','model.js','robots.txt','sitemap.xml','llms.txt','assets/social.jpg','edition.css','assets/edition-social.jpg','assets/gulf-coast-first-light-wide.webp','assets/gulf-coast-first-light-mobile.webp','assets/collection-still.webp','brand-kit.css','cinema.css','news-ticker.css','news-ticker.js','field-guide.css','local-feature.css','local-feature.js','assets/field/ball-striking-tip-sheet.svg','assets/field/golf-shot-shapes.svg','assets/field/ball-position-guide.webp','assets/field/ball-position-guide-small.webp','assets/brand/horizontal-dark.webp','assets/brand/stacked-dark.webp','assets/brand/stacked-light.webp','assets/brand/favicon.png','assets/brand/touch-icon.png','assets/brand/social.jpg','assets/fonts/cormorant.woff2','assets/fonts/cormorant-italic.woff2','assets/fonts/plus-jakarta.woff2']) await access(`${root}/site/${file}`);
JSON.parse(await readFile(`${root}/vercel.json`,'utf8'));
await rm(`${root}/dist`,{recursive:true,force:true});
await cp(`${root}/site`,`${root}/dist`,{recursive:true});
// Keep Vercel previews out of search while allowing the production domain to be crawled.
if (['preview', 'development'].includes(process.env.VERCEL_ENV)) {
  const html = await readFile(`${root}/dist/index.html`, 'utf8');
  await writeFile(`${root}/dist/index.html`, html.replace(/<meta name="robots" content="[^"]*">/, '<meta name="robots" content="noindex,nofollow">'));
  await writeFile(`${root}/dist/robots.txt`, 'User-agent: *\nDisallow: /\n');
  await writeFile(`${root}/dist/sitemap.xml`, '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"></urlset>\n');
}
console.log(`Built dist/: ${process.env.VERCEL_ENV || 'local production check'}.`);
