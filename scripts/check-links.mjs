// Opens every outside link in the built pages. Fails only on links that are clearly gone (404, 410 or no such host).
// Some sites refuse automated visits, so refusals are listed for a person to check.
import { readFileSync, readdirSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const files = [
  'index.html',
  'README.md',
  ...['install', 'guide'].flatMap((d) => readdirSync(new URL(d, root)).map((f) => `${d}/${f}`)),
];
const own = JSON.parse(readFileSync(new URL('site.json', root), 'utf8'));
const links = new Set(
  files
    .flatMap((f) => [
      ...readFileSync(new URL(f, root), 'utf8').matchAll(/(?:href="|\]\()(https:\/\/[^")\s]+)/g),
    ])
    .map((m) => m[1])
    .filter((u) => !u.startsWith(own.site) && !u.startsWith(own.repository)),
);
const gone = [];
const unsure = [];
await Promise.all(
  [...links].map(async (url) => {
    try {
      const res = await fetch(url, {
        signal: AbortSignal.timeout(30000),
        headers: { 'user-agent': 'email-signature-builder link check' },
      });
      await res.body?.cancel();
      if ([404, 410].includes(res.status)) gone.push(`${res.status}  ${url}`);
      else if (!res.ok) unsure.push(`${res.status}  ${url}`);
    } catch (error) {
      (error.cause?.code === 'ENOTFOUND' ? gone : unsure).push(`${error.cause?.code ?? error.name}  ${url}`);
    }
  }),
);
if (unsure.length) console.log(`Could not confirm (check by hand):\n  ${unsure.join('\n  ')}\n`);
if (gone.length) {
  console.error(`Broken:\n  ${gone.join('\n  ')}`);
  process.exit(1);
}
console.log('No broken links found.');
