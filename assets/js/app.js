'use strict';
// Forms, preview, copying, saved signatures and staff lists.
{
  const D = globalThis.DATA;
  const S = globalThis.SIGNATURE;
  const $ = (id) => document.getElementById(id);
  const KEY = 'email-signature-builder';
  const { esc } = S;
  const F_KEYS = Object.keys(S.normalize().f);
  const IMG_KEYS = { src: 'src', alt: 'alt', width: 'width', shape: 'shape', imgLink: 'link' };

  /* ---------- storage ---------- */
  let saved = [];
  let current;
  const newId = () => `s${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
  const blank = () => ({ ...S.normalize(), id: newId() });
  try {
    const data = JSON.parse(localStorage.getItem(KEY));
    saved = (data?.list ?? []).map(S.normalize).filter((s) => s.id);
    current = saved.find((s) => s.id === data.current);
  } catch {}
  current ??= saved[0] ?? blank();

  let storageFailed = false;
  function save() {
    const at = saved.findIndex((s) => s.id === current.id);
    if (at >= 0) saved[at] = current;
    else if (!S.isEmpty(current)) saved.push(current);
    try {
      localStorage.setItem(KEY, JSON.stringify({ current: current.id, list: saved }));
      storageFailed = false;
    } catch {
      if (!storageFailed)
        say(
          'This browser couldn’t save your changes. Copy or download your signature before you leave.',
          true,
        );
      storageFailed = true;
    }
  }
  const title = (s) => s.label || s.f.name.trim() || 'Untitled signature';

  /* ---------- small helpers ---------- */
  function say(message, visible) {
    const box = visible ? $('done') : $('say');
    box.textContent = '';
    setTimeout(() => (box.textContent = message), 50);
  }
  function download(name, content, type) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(content instanceof Blob ? content : new Blob([content], { type }));
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 10000);
  }
  function ask(message, yes) {
    const box = $('ask');
    $('ask-p').textContent = message;
    $('ask-yes').textContent = yes;
    box.returnValue = '';
    box.showModal();
    return new Promise((resolve) =>
      box.addEventListener('close', () => resolve(box.returnValue === 'yes'), { once: true }),
    );
  }
  $('ask-no').onclick = () => $('ask').close();
  $('ask-yes').onclick = () => $('ask').close('yes');

  /* ---------- preview ---------- */
  // A shadow root keeps this page's styles out of the signature, so it looks the way mail will show it.
  // Dark mode: turn dark text light, as many mail programs do.
  const darken = (root) =>
    root.querySelectorAll('[style]').forEach((el) => {
      el.setAttribute(
        'style',
        el
          .getAttribute('style')
          .replace(/#[0-9a-f]{6}/gi, (c) =>
            S.readable(c === '#222222' ? '#e8e8e8' : c === '#555555' ? '#b8b8b8' : c, '#1f1f1f'),
          ),
      );
    });
  function show(host, sig, { reply, dark } = {}) {
    const root = host.shadowRoot ?? host.attachShadow({ mode: 'open' });
    root.innerHTML = `<style>:host{all:initial;display:block;overflow-x:auto}a:focus-visible{outline:3px solid currentColor;outline-offset:2px}</style>${S.html(sig, { reply })}`;
    if (dark) darken(root);
    for (const a of root.querySelectorAll('a[href^="http"]'))
      Object.assign(a, { target: '_blank', rel: 'noopener' });
  }
  const view = (name) => document.querySelector(`[name=v-${name}]:checked`).value;
  const shown = () => {
    if (!S.isEmpty(current)) return current;
    return S.normalize({
      ...current,
      f: D.example.f,
      img: current.style.layout === 'photo' ? D.example.img : {},
    });
  };
  const touched = new Set();
  function draw() {
    const dark = view('theme') === 'dark';
    show($('sig'), shown(), { reply: view('version') === 'reply', dark });
    $('mail').classList.toggle('dark', dark);
    $('mail').classList.toggle('phone', view('screen') === 'phone');
    $('sample').hidden = !S.isEmpty(current);
    $('dark-note').hidden = !dark;
    $('which').textContent = S.isEmpty(current) ? 'New signature' : `Editing ${title(current)}`;
    $('no-pic').hidden = !current.img.src;
    drawChecks();
  }

  const TAB = (where) =>
    ['accent'].includes(where)
      ? 'style'
      : where in IMG_KEYS
        ? 'picture'
        : ['linkText', 'linkUrl', 'notice', ...D.social.map((s) => s[0])].includes(where)
          ? 'extras'
          : 'details';
  let results = [];
  function drawChecks() {
    const box = $('check-list');
    if (S.isEmpty(current)) {
      results = [];
      box.innerHTML = '<p>Add your details to check contrast, links and picture descriptions.</p>';
    } else {
      results = S.check(current);
      const fixes = results.filter((r) => r.level === 'fix').length;
      const html = results.length
        ? `<p>${fixes ? `${fixes} ${fixes === 1 ? 'thing' : 'things'} to fix.` : 'Ready to use. You could also improve this:'}</p><ul>${results
            .map(
              (r, i) =>
                `<li><p><strong>${r.level === 'fix' ? 'Fix' : 'Tip'}:</strong> ${esc(r.message)}</p><div class="row"><button type="button" class="link" data-go="${i}">Go to ${esc(labelOf(r.where))}</button>${r.repair ? `<button type="button" class="link" data-repair="${i}">${esc(r.repair.label)}</button>` : ''}</div></li>`,
            )
            .join('')}</ul>`
        : '<p>No problems found. Your signature is ready to use.</p>';
      if (box.dataset.html !== html) box.innerHTML = html;
      box.dataset.html = html;
    }
    // Repeat a problem beside its field once the person has left that field.
    for (const el of $('form').querySelectorAll('input[id], textarea[id], select[id]')) {
      const problem = touched.has(el.id) && results.find((r) => r.level === 'fix' && r.where === el.id);
      let note = $(`${el.id}-e`);
      if (problem && !note) {
        note = document.createElement('p');
        note.className = 'err';
        note.id = `${el.id}-e`;
        el.after(note);
      }
      if (note) note.textContent = problem ? problem.message : '';
      if (note) note.hidden = !problem;
      const described = (el.getAttribute('aria-describedby') ?? '')
        .split(' ')
        .filter((x) => x && x !== `${el.id}-e`);
      if (problem) described.push(`${el.id}-e`);
      if (described.length) el.setAttribute('aria-describedby', described.join(' '));
      else el.removeAttribute('aria-describedby');
      if (problem) el.setAttribute('aria-invalid', 'true');
      else el.removeAttribute('aria-invalid');
    }
  }
  const labelOf = (id) => document.querySelector(`label[for="${id}"]`).textContent.toLowerCase();

  /* ---------- form ---------- */
  const THUMB = {
    line: '<path class="a" d="M8 8v40"/><path d="M15 12h34M15 22h26M15 32h40M15 42h30"/>',
    photo:
      '<rect class="p" x="6" y="12" width="24" height="24" rx="2"/><path class="a thin" d="M37 8v40"/><path d="M44 12h34M44 22h26M44 32h38M44 42h28"/>',
    classic: '<path d="M8 10h40M8 19h30"/><path class="a thin" d="M8 28h74"/><path d="M8 37h46M8 46h36"/>',
    columns:
      '<path d="M8 14h28M8 24h22M8 34h26"/><path class="a thin" d="M45 8v40"/><path d="M53 14h30M53 24h26M53 34h30"/>',
    agency:
      '<path class="a" d="M8 11h58"/><path class="a thin" d="M8 21h74"/><path d="M8 31h34M8 40h44M8 49h30"/>',
    compact: '<path d="M8 17h40M8 28h58M8 39h72"/>',
  };
  $('layouts').innerHTML = D.layouts
    .map(
      ([id, name, about]) =>
        `<label><input type="radio" name="layout" value="${id}"><svg viewBox="0 0 90 56" aria-hidden="true">${THUMB[id]}</svg><span><strong>${name}</strong><small>${about}</small></span></label>`,
    )
    .join('');
  $('swatches').innerHTML = D.colors
    .map(
      ([name, hex]) =>
        `<label><input type="radio" name="swatch" value="${hex}"><span class="dot" style="--c:${hex}"></span>${name}</label>`,
    )
    .join('');
  $('font').innerHTML = D.fonts.map(([id, name]) => `<option value="${id}">${name}</option>`).join('');
  $('social').innerHTML = D.social
    .map(
      ([id, name, example]) =>
        `<div class="f"><label for="${id}">${name}</label><input id="${id}" inputmode="url" autocomplete="off" aria-describedby="${id}-h"><p class="hint" id="${id}-h">${example}</p></div>`,
    )
    .join('');
  $('notices').innerHTML = D.notices
    .map(([id, name]) => `<button type="button" data-notice="${id}">Add ${name.toLowerCase()}</button>`)
    .join('');

  function fillForm() {
    for (const k of F_KEYS) $(k).value = current.f[k];
    for (const [id, k] of Object.entries(IMG_KEYS)) $(id).value = current.img[k];
    if (S.isStored(current)) $('src').value = '';
    $('src').placeholder = S.isStored(current) ? 'Using a file from this computer' : '';
    $('font').value = current.style.font;
    $('size').value = current.style.size;
    $('accent').value = current.style.accent;
    syncColor();
    document.querySelector(`[name=layout][value=${current.style.layout}]`).checked = true;
  }
  function syncColor() {
    $('picker').value = current.style.accent;
    for (const r of document.querySelectorAll('[name=swatch]')) r.checked = r.value === current.style.accent;
  }
  // Finds the picture's real size, which email needs, and notices addresses that don't work.
  function measure() {
    const { img } = current;
    const src = S.pictureUrl(img.src);
    if (!src) return;
    const probe = new Image();
    const done = (w, h, failed) => {
      if (current.img !== img || S.pictureUrl(img.src) !== src) return;
      Object.assign(img, { w, h, failed });
      save();
      draw();
    };
    probe.onload = () => done(probe.naturalWidth, probe.naturalHeight, false);
    probe.onerror = () => done(0, 0, true);
    probe.src = src;
  }
  let timer;
  $('form').addEventListener('input', ({ target: t }) => {
    if (t.id === 'upload') return;
    if (F_KEYS.includes(t.id)) current.f[t.id] = t.value;
    else if (t.name === 'layout') current.style.layout = t.value;
    else if (t.name === 'swatch' || t.id === 'picker') {
      current.style.accent = t.value;
      $('accent').value = t.value;
      syncColor();
    } else if (t.id === 'accent') {
      const hex = `#${t.value.trim().replace(/^#/, '')}`;
      if (S.isHex(hex)) {
        current.style.accent = hex.toLowerCase();
        syncColor();
      }
    } else if (t.id === 'font') current.style.font = t.value;
    else if (t.id === 'size') current.style.size = +t.value;
    else if (t.id === 'width') {
      if (+t.value >= 40 && +t.value <= 200) current.img.width = Math.round(+t.value);
    } else if (t.id === 'src') {
      Object.assign(current.img, { src: t.value.trim(), w: 0, h: 0, failed: false });
      t.placeholder = '';
      clearTimeout(timer);
      timer = setTimeout(measure, 500);
    } else if (t.id in IMG_KEYS) current.img[IMG_KEYS[t.id]] = t.value;
    save();
    draw();
  });
  // A message that appears while the mouse is down would move the button out from under it.
  let pressing = false;
  addEventListener('pointerdown', () => (pressing = true), true);
  for (const type of ['pointerup', 'pointercancel'])
    addEventListener(type, () => setTimeout(() => (pressing = false)), true);
  const settled = (then) => (pressing ? setTimeout(() => settled(then), 30) : then());
  $('form').addEventListener('change', ({ target: t }) => {
    touched.add(t.id);
    if (t.id === 'width') t.value = current.img.width;
    if (t.id === 'accent' || t.id === 'picker' || t.name === 'swatch') {
      touched.add('accent');
      $('accent').value = current.style.accent;
    }
    settled(drawChecks);
  });
  $('form').addEventListener('submit', (e) => e.preventDefault());

  $('notices').onclick = ({ target }) => {
    const notice = D.notices.find((n) => n[0] === target.dataset.notice);
    if (!notice) return;
    if (current.f.notice.includes(notice[2])) return say(`${notice[1]} is already in your notice.`);
    current.f.notice = [current.f.notice.trim(), notice[2]].filter(Boolean).join('\n');
    $('notice').value = current.f.notice;
    save();
    draw();
    say(`${notice[1]} added to your notice.`);
  };

  /* ---------- pictures from this computer ---------- */
  const load = (src) =>
    new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = reject;
      img.src = src;
    });
  // Shrinks to 400 pixels at most, which stays sharp at the largest signature size.
  function shrink(img, square) {
    const side = Math.min(img.naturalWidth, img.naturalHeight);
    const [sw, sh] = square ? [side, side] : [img.naturalWidth, img.naturalHeight];
    const scale = Math.min(1, 400 / sw, 400 / sh);
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(sw * scale));
    canvas.height = Math.max(1, Math.round(sh * scale));
    const ctx = canvas.getContext('2d');
    ctx.drawImage(
      img,
      (img.naturalWidth - sw) / 2,
      (img.naturalHeight - sh) / 2,
      sw,
      sh,
      0,
      0,
      canvas.width,
      canvas.height,
    );
    const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    let solid = true;
    for (let i = 3; i < pixels.length && solid; i += 4) solid = pixels[i] === 255;
    const png = canvas.toDataURL('image/png');
    const jpeg = solid ? canvas.toDataURL('image/jpeg', 0.88) : png;
    return { src: jpeg.length < png.length ? jpeg : png, w: canvas.width, h: canvas.height, failed: false };
  }
  $('upload').addEventListener('change', async ({ target }) => {
    const file = target.files[0];
    target.value = '';
    if (!file) return;
    const url = URL.createObjectURL(file);
    try {
      Object.assign(current.img, shrink(await load(url)));
      fillForm();
      save();
      draw();
      say('Picture added. Describe it in the next box.');
      if (!current.img.alt) $('alt').focus();
    } catch {
      say('That file couldn’t be opened as a picture. Try a PNG or JPEG file.', true);
    }
    URL.revokeObjectURL(url);
  });
  $('no-pic').onclick = () => {
    Object.assign(current.img, { src: '', alt: '', link: '', w: 0, h: 0, failed: false });
    fillForm();
    save();
    draw();
    $('src').focus();
    say('Picture removed.');
  };

  /* ---------- tabs ---------- */
  const tabs = [...$('tabs').children];
  function openTab(name, focus) {
    for (const t of tabs) {
      const on = t.id === `t-${name}`;
      t.setAttribute('aria-selected', on);
      t.tabIndex = on ? 0 : -1;
      $(t.getAttribute('aria-controls')).hidden = !on;
      if (on && focus) t.focus();
    }
  }
  $('tabs').onclick = ({ target }) => target.role === 'tab' && openTab(target.id.slice(2));
  $('tabs').onkeydown = (e) => {
    const at = tabs.indexOf(document.activeElement);
    const to = { ArrowRight: at + 1, ArrowLeft: at - 1, Home: 0, End: tabs.length - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    openTab(tabs.at(to % tabs.length).id.slice(2), true);
  };
  $('check-list').onclick = async ({ target: { dataset } }) => {
    if (dataset.go) {
      const { where } = results[dataset.go];
      openTab(TAB(where));
      touched.add(where);
      drawChecks();
      $(where).focus();
    } else if (dataset.repair) {
      const { repair } = results[dataset.repair];
      if (repair.accent) current.style.accent = repair.accent;
      if (repair.crop) Object.assign(current.img, shrink(await load(current.img.src), true));
      fillForm();
      save();
      draw();
      $('checks-h').focus();
      say('Fixed.');
    }
  };
  $('to-preview').onclick = (e) => {
    e.preventDefault();
    $('h-build').focus();
    $('h-build').scrollIntoView();
  };
  for (const r of document.querySelectorAll('.views input')) r.onchange = draw;

  /* ---------- copy and download ---------- */
  // Stops before copying the example or a signature with no name.
  function ready() {
    if (current.f.name.trim()) return true;
    touched.add('name');
    openTab('details');
    drawChecks();
    $('name').focus();
    say('Add your name first.', true);
    return false;
  }
  async function copy(plain, rich) {
    try {
      if (!rich) await navigator.clipboard.writeText(plain);
      else
        await navigator.clipboard.write([
          new ClipboardItem({
            'text/html': new Blob([rich], { type: 'text/html' }),
            'text/plain': new Blob([plain], { type: 'text/plain' }),
          }),
        ]);
      return true;
    } catch {
      // Older browsers, and pages that aren't allowed to use the newer clipboard.
      let worked = false;
      const fill = (e) => {
        e.preventDefault();
        e.clipboardData.setData('text/plain', plain);
        if (rich) e.clipboardData.setData('text/html', rich);
        worked = true;
      };
      document.addEventListener('copy', fill, { once: true });
      const ok = document.execCommand('copy');
      document.removeEventListener('copy', fill);
      return ok && worked;
    }
  }
  function told(ok, message) {
    const problems = results.filter((r) => r.level === 'fix').length;
    say(
      ok
        ? message +
            (problems
              ? ` There ${problems === 1 ? 'is 1 thing' : `are ${problems} things`} to fix under Checks.`
              : '')
        : 'Your browser blocked copying. Use “Download file” instead.',
      true,
    );
  }
  const options = () => ({ reply: view('version') === 'reply' });
  const kind = () => (options().reply ? 'reply signature' : 'signature');
  const fileName = () => `${S.safeName(current.f.name)}${options().reply ? ' - replies' : ''}`;
  $('copy').onclick = async () =>
    ready() &&
    told(
      await copy(S.text(current, options()), S.html(current, options())),
      `Your ${kind()} is copied. Paste it into your email settings. “Add to email” has the steps.`,
    );
  $('copy-code').onclick = async () =>
    ready() && told(await copy(S.html(current, options())), 'The HTML code is copied.');
  $('copy-text').onclick = async () =>
    ready() &&
    told(
      await copy(S.text(current, options())),
      'The plain text is copied. Use it on phones and where pictures and colors aren’t allowed.',
    );
  $('get-file').onclick = () => {
    if (!ready()) return;
    download(`${fileName()}.htm`, S.file(current, options()), 'text/html');
    told(true, 'The file is downloaded.');
  };

  /* ---------- saved signatures ---------- */
  function use(sig) {
    current = sig;
    touched.clear();
    fillForm();
    openTab('details');
    save();
    draw();
  }
  $('new').onclick = () => {
    const hadOne = !S.isEmpty(current);
    const next = blank();
    next.style = { ...current.style };
    use(next);
    $('name').focus();
    say(hadOne ? 'New signature started. Your last one is under My signatures.' : 'New signature started.');
  };
  function drawSaved() {
    const box = $('saved');
    if (!saved.length) {
      box.innerHTML =
        '<p>Nothing saved yet. <a href="#build">Build a signature</a>, and it will be kept here.</p>';
      return;
    }
    box.innerHTML = `<ul class="cards">${saved
      .map(
        (s, i) =>
          `<li><div class="f"><label for="label-${i}">Name of this signature</label><input id="label-${i}" data-i="${i}" maxlength="80" autocomplete="off" value="${esc(title(s))}"></div><div class="paper" data-show="${i}" role="group" aria-label="${esc(title(s))}"></div><div class="row">${[
            ['edit', 'Edit'],
            ['twin', 'Duplicate'],
            ['gone', 'Delete'],
          ]
            .map(
              ([act, word]) =>
                `<button type="button" data-act="${act}" data-i="${i}">${word}<span class="vh"> ${esc(title(s))}</span></button>`,
            )
            .join('')}</div></li>`,
      )
      .join('')}</ul>`;
    for (const el of box.querySelectorAll('[data-show]')) show(el, saved[el.dataset.show]);
  }
  $('saved').addEventListener('change', ({ target }) => {
    saved[target.dataset.i].label = target.value.trim();
    save();
    drawSaved();
    say('Name saved.');
  });
  $('saved').addEventListener('click', async ({ target }) => {
    const { act, i } = target.closest('button')?.dataset ?? {};
    const sig = saved[i];
    if (act === 'edit') {
      use(sig);
      location.hash = 'build';
    } else if (act === 'twin') {
      const copyOf = S.normalize(structuredClone(sig));
      saved.splice(+i + 1, 0, { ...copyOf, id: newId(), label: `${title(sig)} copy`.slice(0, 80) });
      save();
      drawSaved();
      $(`label-${+i + 1}`).focus();
      say('Copy made.');
    } else if (
      act === 'gone' &&
      (await ask(`This deletes ${title(sig)} from this browser. It can’t be undone.`, 'Delete it'))
    ) {
      saved.splice(i, 1);
      if (current.id === sig.id) use(saved[0] ?? blank());
      save();
      drawSaved();
      $('h-saved').focus();
      say('Signature deleted.');
    }
  });
  const note = (message) => ($('backup-note').textContent = message);
  $('backup').onclick = () => {
    if (!saved.length) return note('There is nothing to back up yet.');
    download(
      'email signatures backup.json',
      JSON.stringify({ signatures: saved }, null, 2),
      'application/json',
    );
    note('Backup downloaded.');
  };
  $('restore').onchange = async ({ target }) => {
    const file = target.files[0];
    target.value = '';
    if (!file) return;
    try {
      const list = JSON.parse(await file.text())
        .signatures.map((s) => ({ ...S.normalize(s), id: newId() }))
        .filter((s) => !S.isEmpty(s));
      saved.push(...list);
      if (S.isEmpty(current) && list.length) use(list[0]);
      save();
      drawSaved();
      note(`${list.length} ${list.length === 1 ? 'signature' : 'signatures'} added.`);
    } catch {
      note('That file isn’t a backup from this builder.');
    }
  };
  $('clear').onclick = async () => {
    if (
      !(await ask(
        'This deletes every signature saved in this browser. It can’t be undone.',
        'Delete everything',
      ))
    )
      return;
    saved = [];
    use(blank());
    try {
      localStorage.removeItem(KEY);
    } catch {}
    drawSaved();
    $('h-saved').focus();
    note('Everything is deleted.');
  };

  /* ---------- staff list ---------- */
  let source = '';
  const base = () => saved.find((s) => s.id === $('base').value) ?? current;
  function drawStaff() {
    const keep = $('base').value || current.id;
    $('base').innerHTML = saved.length
      ? saved.map((s) => `<option value="${s.id}">${esc(title(s))}</option>`).join('')
      : '<option value="">Build a signature first</option>';
    if (saved.some((s) => s.id === keep)) $('base').value = keep;
    drawPeople();
  }
  const people = () => (saved.length && source ? S.staff(source, base()) : { people: [], ignored: [] });
  const fixes = (s) => S.check(s).filter((r) => r.level === 'fix');
  function drawPeople() {
    const box = $('people');
    box.innerHTML = '';
    const message = $('list-note');
    if (!source) return (message.textContent = '');
    if (!saved.length)
      return (message.textContent = 'Build and save a signature first, then open the list again.');
    let list;
    try {
      list = people();
    } catch (error) {
      return (message.textContent = error.message);
    }
    const count = list.people.length;
    if (!count)
      return (message.textContent =
        'The list has no people in it. Add one person to each row below the headings.');
    message.textContent = `${count} ${count === 1 ? 'person' : 'people'} found.${list.ignored.length ? ` These columns weren’t used: ${list.ignored.join(', ')}.` : ''}`;
    box.innerHTML = `<h2>Check and download</h2><div class="scroll" role="region" aria-label="Staff list" tabindex="0"><table><thead><tr><th scope="col">Name</th><th scope="col">Job title</th><th scope="col">Checks</th></tr></thead><tbody>${list.people
      .map((s) => {
        const wrong = fixes(s);
        return `<tr><th scope="row">${esc(s.f.name || 'No name')}</th><td>${esc(s.f.title)}</td><td>${wrong.length ? `<ul>${wrong.map((r) => `<li>${esc(r.message)}</li>`).join('')}</ul>` : 'Ready'}</td></tr>`;
      })
      .join('')}</tbody></table></div>
<div class="f narrow"><label for="person">Preview</label><select id="person">${list.people.map((s, i) => `<option value="${i}">${esc(s.f.name || `Row ${i + 2}`)}</option>`).join('')}</select></div><div class="paper" id="person-sig" role="group" aria-label="Signature preview"></div>
<button type="button" class="go" id="zip">Download all signatures</button><p>The download has three files for each person: the signature, a shorter one for replies, and plain text. Each person can open their file, select everything, and copy it into their email settings.</p>`;
    const preview = () => show($('person-sig'), list.people[$('person').value]);
    $('person').onchange = preview;
    preview();
    $('zip').onclick = () => {
      download('email signatures.zip', globalThis.zip(S.staffFiles(list.people)));
      say('Signatures downloaded.');
    };
  }
  $('base').onchange = drawPeople;
  $('template').onclick = () => {
    const head = S.COLUMNS.map((c) => c[0]).join(',');
    const row =
      'Jordan Rivera,"MPH, CHES",,Immunization Program Manager,Community Health Division,319-555-0142,204,,jordan.rivera@example.org,';
    download('staff list.csv', `\uFEFF${head}\r\n${row}\r\n`, 'text/csv');
    say('Spreadsheet downloaded.');
  };
  $('list').onchange = async ({ target }) => {
    const file = target.files[0];
    target.value = '';
    if (!file) return;
    const bytes = await file.arrayBuffer();
    try {
      source = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
    } catch {
      source = new TextDecoder('windows-1252').decode(bytes); // older Excel files
    }
    drawPeople();
  };

  /* ---------- pages ---------- */
  const VIEWS = { build: 'Build', saved: 'My signatures', staff: 'Staff list' };
  const pageTitle = document.title;
  function route(moved) {
    const name = location.hash.slice(1) in VIEWS ? location.hash.slice(1) : 'build';
    for (const v of Object.keys(VIEWS)) $(`v-${v}`).hidden = v !== name;
    for (const a of document.querySelectorAll('header nav a'))
      if (a.hash === `#${name}`) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    document.title = name === 'build' ? pageTitle : `${VIEWS[name]} | Email Signature Builder`;
    if (name === 'saved') drawSaved();
    if (name === 'staff') drawStaff();
    if (moved) {
      scrollTo(0, 0);
      $(`h-${name}`).focus();
    }
  }
  addEventListener('hashchange', () => location.hash !== '#main' && route(true));
  $('skip').onclick = (e) => {
    e.preventDefault();
    $('main').focus();
  };
  $('no-js').remove();
  fillForm();
  route();
  draw();
  if (current.img.src && !current.img.w) measure();
}
