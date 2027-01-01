// Checks the content, the signature code, and every internal link in the built pages.
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DATA, SIGNATURE as S } from './content.mjs';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const example = (over = {}) =>
  S.normalize({ f: { ...DATA.example.f, ...over.f }, style: { ...over.style }, img: { ...over.img } });
const problems = (sig) =>
  S.check(sig)
    .filter((r) => r.level === 'fix')
    .map((r) => r.where);

/* ---------- content ---------- */
for (const [name, hex] of DATA.colors) assert.ok(S.contrast(hex, '#ffffff') >= 4.5, `${name} is too light`);
for (const [id, , text] of DATA.notices) assert.ok(text.length <= 300, `${id} notice is too long`);
assert.deepEqual(problems(example()), [], 'the example has no problems');

/* ---------- signatures ---------- */
const logo = { src: 'https://example.org/logo.png', alt: 'Example logo', w: 300, h: 150, width: 120 };
for (const [layout] of DATA.layouts)
  for (const reply of [false, true])
    for (const img of [{}, logo]) {
      const sig = example({ style: { layout }, img });
      const html = S.html(sig, { reply });
      const label = `${layout}${reply ? ' reply' : ''}${img.src ? ' with a logo' : ''}`;
      for (const tag of ['table', 'tr', 'td', 'a', 'strong'])
        assert.equal(
          (html.match(new RegExp(`<${tag}[ >]`, 'g')) ?? []).length,
          (html.match(new RegExp(`</${tag}>`, 'g')) ?? []).length,
          `${label}: <${tag}> tags are balanced`,
        );
      assert.ok(!/<table(?! role="presentation")/.test(html), `${label}: tables are marked as layout`);
      assert.ok(!/class=|<style|<script|undefined|NaN/.test(html), `${label}: only inline styles`);
      assert.ok(html.length < S.GMAIL_LIMIT / 2, `${label}: well under the Gmail limit`);
      for (const value of [
        'Jordan Rivera',
        'Immunization Program Manager',
        'Cedar County Health Department',
        '319-555-0142',
      ])
        assert.ok(
          html.includes(value) && S.text(sig, { reply }).includes(value),
          `${label}: includes ${value}`,
        );
      assert.equal(html.includes('<img'), !reply && !!img.src, `${label}: picture`);
      if (!reply && img.src) assert.match(html, /alt="Example logo" width="120" height="60"/);
    }

// Typed text can't become code, and only web addresses become links.
const hostile = example({
  f: {
    name: '<img src=x onerror=alert(1)>',
    web: 'javascript:alert(1)',
    linkText: '"><script>',
    linkUrl: 'data:text/html,x',
  },
  img: { src: 'data:image/svg+xml;base64,AAAA', alt: '" onload="x' },
});
assert.ok(!/<script|<img|href="(javascript|data):/.test(S.html(hostile)));
for (const bad of [
  '',
  'hello',
  'two words.com',
  'javascript:alert(1)',
  'https://',
  'mailto:a@b.co',
  'https://user@example.org',
])
  assert.equal(S.webUrl(bad), '', `${bad} isn't a web address`);
assert.equal(S.webUrl('example.org/a'), 'https://example.org/a');
assert.equal(S.webUrl('example.org:8080/a'), 'https://example.org:8080/a');
assert.match(S.html(example()), /href="tel:\+13195550142,204"/);

/* ---------- checks ---------- */
for (const [where, over] of [
  ['name', { f: { name: '' } }],
  ['phone', { f: { phone: '123' } }],
  ['email', { f: { email: 'jordan@' } }],
  ['web', { f: { web: 'my site' } }],
  ['linkText', { f: { linkText: 'Click here' } }],
  ['linkUrl', { f: { linkUrl: '' } }],
  ['accent', { style: { accent: '#ff9900' } }],
  ['alt', { img: { ...logo, alt: '' } }],
  ['alt', { img: { ...logo, alt: 'logo.png' } }],
  ['src', { img: { ...logo, src: 'http://example.org/logo.png' } }],
  ['src', { img: { ...logo, failed: true } }],
])
  assert.deepEqual(problems(example(over)), [where], `${JSON.stringify(over)} is caught`);
for (const hex of ['#ffff00', '#ff9900', '#ffffff', '#00cc66'])
  assert.ok(S.contrast(S.readable(hex), '#ffffff') >= 4.5, `${hex} can be repaired`);
assert.ok(S.contrast(S.readable('#1f3a6e', '#1f1f1f'), '#1f1f1f') >= 4.5, 'dark mode colors are readable');
for (const junk of [
  undefined,
  null,
  {},
  { f: null, style: null, img: null },
  { f: { name: 5 }, style: { layout: 'x', size: 'y' } },
])
  assert.ok(S.html(S.normalize(junk)), 'damaged backups are repaired');

/* ---------- staff lists ---------- */
const csv =
  '\uFEFFName,Credentials,job title,Phone,Favorite color\r\n"Lee, Ana","MPH, RN",Nurse,319-555-0101,Red\r\nAna ""Ann"" Lee,,Nurse,,\r\nLee Ana,,,,\r\n\r\n';
const { people, ignored } = S.staff(csv, example({ img: logo }));
assert.equal(people.length, 3);
assert.deepEqual(ignored, ['Favorite color']);
assert.equal(people[0].f.name, 'Lee, Ana');
assert.equal(people[0].f.creds, 'MPH, RN');
assert.equal(people[1].f.phone, '', 'an empty cell is left out');
assert.equal(people[1].f.email, '', 'one person never gets another person’s email');
assert.equal(people[0].f.dept, 'Community Health Division', 'a missing column keeps the shared value');
assert.equal(people[0].img.src, logo.src);
assert.equal(S.staff('Name;Phone\nAna;319-555-0101', example()).people[0].f.phone, '319-555-0101');
assert.throws(() => S.staff('Person\nAna', example()), /Name/);
const names = S.staffFiles(people).map((f) => f[0]);
assert.equal(names.length, 9);
assert.equal(new Set(names).size, 9, 'file names are unique');

/* ---------- pages ---------- */
const errors = [];
const files = [
  'index.html',
  ...['install', 'guide'].flatMap((d) => readdirSync(join(ROOT, d)).map((f) => `${d}/${f}`)),
];
const pages = new Map(files.map((f) => [f, readFileSync(join(ROOT, f), 'utf8')]));
const titles = new Set();
for (const [file, html] of pages) {
  const title = html.match(/<title>(.*?)<\/title>/)[1];
  if (titles.has(title)) errors.push(`${file}: repeated title`);
  titles.add(title);
  const description = html.match(/<meta name="description" content="(.*?)"/)[1];
  if (description.length > 175) errors.push(`${file}: description is ${description.length} characters`);
  for (const [, json] of html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/g))
    JSON.parse(json);
  const ids = [...html.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]);
  if (new Set(ids).size !== ids.length) errors.push(`${file}: repeated id`);
  for (const [, href] of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
    if (/^(https?:|mailto:|tel:)/.test(href)) continue;
    const [path, hash] = href.split('#');
    let target = path ? normalize(join(dirname(file), path)) : file;
    if (target === '.' || target === './') target = 'index.html';
    else if (target.endsWith('/')) target += 'index.html';
    if (!existsSync(join(ROOT, target))) errors.push(`${file}: broken link ${href}`);
    else if (
      hash && target === 'index.html'
        ? !/^(build|saved|staff|main|h-build)$/.test(hash)
        : hash && !pages.get(target)?.includes(`id="${hash}"`)
    )
      errors.push(`${file}: broken link ${href}`);
  }
}
assert.deepEqual(errors, []);
console.log(`Content, signature code, staff lists and ${pages.size} pages are valid.`);
