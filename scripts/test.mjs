// Browser tests: main features, keyboard use, page errors, sideways scrolling and axe accessibility rules.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { chromium } from 'playwright';
import { APPS } from './apps.mjs';
import { DATA } from './content.mjs';
import { serve } from './serve.mjs';

const axe = readFileSync(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8');
const server = await serve(0);
const url = `http://127.0.0.1:${server.address().port}/`;
// Set CHROMIUM_PATH to use a browser that is already installed.
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
const problems = [];

async function open(options) {
  const context = await browser.newContext({ reducedMotion: 'reduce', ...options });
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  const page = await context.newPage();
  page.on('pageerror', (e) => problems.push(`Script error: ${e.message}`));
  return page;
}
async function audit(page, label) {
  if (!(await page.evaluate('!!window.axe'))) await page.evaluate(axe);
  const found = await page.evaluate(
    `axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'] }).then((r) => r.violations.map((v) => v.id + ': ' + v.nodes[0].html.slice(0, 140)))`,
  );
  problems.push(...found.map((f) => `${label}: ${f}`));
  if (await page.evaluate('document.documentElement.scrollWidth > innerWidth'))
    problems.push(`${label}: scrolls sideways`);
}
const clipboard = (page, type) =>
  page.evaluate(async (t) => {
    const [item] = await navigator.clipboard.read();
    return item.types.includes(t) ? (await item.getType(t)).text() : '';
  }, type);
const copied = (page, words) =>
  page.waitForFunction((w) => document.querySelector('#done').textContent.includes(w), words);
const csv =
  'Name,Job title,Phone,Email\nAna Lee,Nurse,319-555-0101,ana.lee@example.org\nSam Ortiz,Inspector,12,sam.ortiz@example.org\n';
const list = { name: 'staff.csv', mimeType: 'text/csv', buffer: Buffer.from(csv) };

try {
  /* ---------- features ---------- */
  const page = await open({ viewport: { width: 1300, height: 900 } });
  await page.goto(url);
  assert.ok(await page.isVisible('#connect'), 'the invitation shows on a first visit');
  await page.focus('#connect-close');
  await page.keyboard.press('Enter');
  assert.ok(await page.isHidden('#connect'), 'the invitation closes from the keyboard');

  assert.ok(await page.isVisible('#sample'), 'an example shows first');
  await page.click('#copy');
  assert.equal(
    await page.evaluate('document.activeElement.id'),
    'name',
    'the example can’t be copied by mistake',
  );
  await page.fill('#name', 'Ana Lee');
  await page.fill('#title', 'Public Health Nurse');
  await page.fill('#org', 'Cedar County Health Department');
  await page.fill('#phone', '319-555-0101');
  await page.fill('#email', 'ana.lee@');
  await page.press('#email', 'Tab');
  assert.equal(await page.getAttribute('#email', 'aria-invalid'), 'true', 'a bad email address is marked');
  assert.match(await page.innerText('#email-e'), /name@example.org/);
  await page.fill('#email', 'ana.lee@example.org');
  assert.equal(await page.getAttribute('#email', 'aria-invalid'), null, 'the mark clears when it is fixed');

  await page.focus('#t-details');
  await page.keyboard.press('ArrowRight');
  assert.ok(await page.isVisible('#p-style'), 'arrow keys move between tabs');
  await page.fill('#accent', 'ff9900');
  await page.click('[data-repair]');
  assert.notEqual(await page.inputValue('#accent'), '#ff9900', 'a light color can be repaired');
  assert.match(await page.innerText('#check-list'), /No problems/);

  await page.click('#copy');
  await copied(page, 'copied');
  assert.match(await clipboard(page, 'text/html'), /role="presentation"[^]*Ana Lee/);
  assert.match(await clipboard(page, 'text/plain'), /^Ana Lee\nPublic Health Nurse/);
  await page.check('[name=v-version][value=reply]', { force: true });
  await page.click('#copy-code');
  await copied(page, 'HTML code');
  const code = await clipboard(page, 'text/plain');
  assert.ok(code.startsWith('<table') && !code.includes('ana.lee'), 'the reply version is shorter');
  await page.check('[name=v-version][value=full]', { force: true });
  const [file] = await Promise.all([page.waitForEvent('download'), page.click('#get-file')]);
  assert.equal(file.suggestedFilename(), 'Ana Lee.htm');

  // A wide picture, stored in the signature and then cropped
  await page.click('#t-picture');
  const wide = await page.evaluate(() => {
    const c = Object.assign(document.createElement('canvas'), { width: 800, height: 400 });
    c.getContext('2d').fillRect(0, 0, 800, 400);
    return c.toDataURL('image/png').split(',')[1];
  });
  await page.setInputFiles('#upload', {
    name: 'logo.png',
    mimeType: 'image/png',
    buffer: Buffer.from(wide, 'base64'),
  });
  await page.waitForFunction(() => document.activeElement.id === 'alt');
  await page.fill('#alt', 'Cedar County Health Department logo');
  await page.selectOption('#shape', 'circle');
  await page.click('[data-repair]');
  await page.waitForFunction(() => !document.querySelector('#check-list').textContent.includes('oval'));
  await page.reload();
  await page.waitForFunction(
    () => document.querySelector('#sig').shadowRoot.querySelector('img')?.naturalWidth > 0,
  );
  const size = await page.evaluate(() => {
    const i = document.querySelector('#sig').shadowRoot.querySelector('img');
    return [i.width, i.height, i.alt];
  });
  assert.deepEqual(size, [96, 96, 'Cedar County Health Department logo'], 'work survives a reload');

  // Saved signatures
  await page.click('header a[href="./#saved"]');
  await page.waitForFunction(() => document.activeElement.id === 'h-saved');
  await page.click('[data-act=twin]');
  assert.equal(await page.locator('#saved li').count(), 2);
  const [backup] = await Promise.all([page.waitForEvent('download'), page.click('#backup')]);
  await page.click('[data-act=gone] >> nth=1');
  await page.keyboard.press('Escape');
  assert.equal(await page.locator('#saved li').count(), 2, 'Escape cancels a deletion');
  await page.click('[data-act=gone] >> nth=1');
  await page.click('#ask-yes');
  await page.waitForFunction(() => document.querySelectorAll('#saved li').length === 1);
  await page.setInputFiles('#restore', await backup.path());
  await page.waitForFunction(() => document.querySelectorAll('#saved li').length === 3);

  // Staff list
  await page.click('header a[href="./#staff"]');
  await page.setInputFiles('#list', list);
  await page.waitForSelector('#zip');
  assert.equal(await page.locator('#people .scroll tbody tr').count(), 2);
  assert.match(await page.innerText('#people .scroll tbody tr:nth-child(2)'), /phone number/i);
  const [zip] = await Promise.all([page.waitForEvent('download'), page.click('#zip')]);
  const bytes = readFileSync(await zip.path());
  assert.equal(bytes.readUInt32LE(0), 0x04034b50);
  for (const name of ['Ana Lee.htm', 'Ana Lee - replies.htm', 'Sam Ortiz.txt'])
    assert.ok(bytes.includes(name), name);
  await page.click('header a[href="./#saved"]');
  await page.click('#clear');
  await page.click('#ask-yes');
  await page.waitForFunction((k) => !localStorage.getItem(k), 'email-signature-builder');
  assert.match(await page.innerText('#saved'), /Nothing saved/);

  /* ---------- accessibility ---------- */
  const paths = ['404.html', 'guide/', 'install/', ...APPS.map((a) => `install/${a.slug}.html`)];
  let views = 0;
  for (const [width, colorScheme] of [
    [1300, 'light'],
    [360, 'dark'],
    [320, 'light'],
  ]) {
    const view = await open({ viewport: { width, height: 800 }, colorScheme });
    const look = async (label) => {
      views++;
      await audit(view, `${label} at ${width}px`);
    };
    await view.goto(url);
    await look('first visit');
    for (const [id] of DATA.layouts) {
      await view.click('#t-style');
      await view.check(`[name=layout][value=${id}]`);
      for (const theme of ['dark', 'light']) {
        await view.check(`[name=v-theme][value=${theme}]`, { force: true });
        await look(`${id} layout, ${theme} mail`);
      }
    }
    await view.click('#t-details');
    await view.fill('#name', 'Ana Lee');
    await view.fill('#phone', '12');
    await view.press('#phone', 'Tab');
    await look('details with a problem');
    await view.click('#t-picture');
    await look('picture');
    await view.click('#t-extras');
    await view.click('[data-notice=language]');
    await look('links and notices');
    await view.click('header a[href="./#saved"]');
    await look('saved');
    await view.click('[data-act=gone]');
    await look('delete question');
    await view.click('#ask-no');
    await view.click('header a[href="./#staff"]');
    await view.setInputFiles('#list', list);
    await view.waitForSelector('#zip');
    await look('staff list');
    for (const path of paths) {
      await view.goto(url + path);
      await look(path);
    }
  }
  assert.deepEqual(problems, []);
  console.log(`Features work, and ${views} views have no automated accessibility violations.`);
} finally {
  await browser.close();
  server.close();
}
