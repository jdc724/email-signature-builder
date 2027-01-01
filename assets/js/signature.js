'use strict';
// Turns saved details into email HTML and plain text, and checks them. Runs in the browser and in Node.
{
  const D = globalThis.DATA;
  const INK = '#222222';
  const MUTED = '#555555';
  const GMAIL_LIMIT = 10000;

  const esc = (s) =>
    String(s ?? '').replace(
      /[&<>"']/g,
      (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
    );

  /* ---------- the saved shape ---------- */
  const TEXT = [
    'name',
    'creds',
    'pronouns',
    'title',
    'dept',
    'org',
    'phone',
    'ext',
    'mobile',
    'email',
    'web',
  ];
  const FIELDS = [...TEXT, 'address', 'hours', 'linkText', 'linkUrl', 'notice', ...D.social.map((s) => s[0])];
  const pick = (value, allowed, fallback) => (allowed.includes(value) ? value : fallback);
  const number = (value, low, high, fallback) =>
    Number.isFinite(+value) && value !== '' && value !== null
      ? Math.min(high, Math.max(low, Math.round(+value)))
      : fallback;
  const isHex = (s) => /^#[0-9a-f]{6}$/i.test(s);

  // Accepts anything, including an old or edited backup, and returns a complete, safe signature.
  function normalize(raw = {}) {
    const { f = {}, style = {}, img = {} } = raw ?? {};
    const src = typeof img?.src === 'string' ? img.src.trim() : '';
    return {
      id: String(raw?.id ?? '').replace(/[^\w-]/g, ''),
      label: String(raw?.label ?? '').slice(0, 80),
      f: Object.fromEntries(
        FIELDS.map((k) => [k, typeof f?.[k] === 'string' ? f[k].slice(0, k === 'notice' ? 2000 : 300) : '']),
      ),
      style: {
        layout: pick(
          style?.layout,
          D.layouts.map((l) => l[0]),
          'line',
        ),
        font: pick(
          style?.font,
          D.fonts.map((l) => l[0]),
          'arial',
        ),
        size: pick(+style?.size, [14, 15, 16], 15),
        accent: isHex(style?.accent) ? style.accent.toLowerCase() : D.colors[0][1],
      },
      img: {
        src,
        alt: typeof img?.alt === 'string' ? img.alt.slice(0, 300) : '',
        link: typeof img?.link === 'string' ? img.link.slice(0, 300) : '',
        width: number(img?.width, 40, 200, 96),
        shape: pick(img?.shape, ['square', 'rounded', 'circle'], 'square'),
        w: number(img?.w, 0, 20000, 0),
        h: number(img?.h, 0, 20000, 0),
        failed: img?.failed === true,
      },
    };
  }
  const isEmpty = (sig) => !Object.values(sig.f).some((v) => v.trim()) && !sig.img.src;

  /* ---------- addresses and phone numbers ---------- */
  function webUrl(text) {
    const s = String(text ?? '').trim();
    if (!s || /\s/.test(s)) return '';
    try {
      const url = new URL(/^[a-z][a-z\d+.-]*:/i.test(s) && !/^[^/]+:\d/.test(s) ? s : `https://${s}`);
      if (!['http:', 'https:'].includes(url.protocol) || url.username) return '';
      return /^[^.]+(\.[^.]+)+$/.test(url.hostname) ? url.href : '';
    } catch {
      return '';
    }
  }
  const shownUrl = (text) =>
    String(text)
      .trim()
      .replace(/^https?:\/\//i, '')
      .replace(/^www\./i, '')
      .replace(/\/$/, '');
  const isEmail = (s) => /^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>".]+$/.test(s.trim());
  function phoneUrl(text, ext = '') {
    const digits = text.replace(/\D/g, '');
    if (digits.length < 7 || digits.length > 15) return '';
    const plus = text.trim().startsWith('+') ? '+' : digits.length === 10 ? '+1' : '';
    const extension = ext.replace(/\D/g, '');
    return `tel:${plus}${digits}${extension ? `,${extension}` : ''}`;
  }
  // Pictures can be web addresses or ones stored inside the signature. Nothing else, such as SVG code.
  const pictureUrl = (src) => (/^data:image\/(png|jpeg|gif);base64,[\w+/=]+$/.test(src) ? src : webUrl(src));
  const isStored = (sig) => sig.img.src.startsWith('data:');

  /* ---------- color ---------- */
  const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const toHex = (c) =>
    `#${c
      .map((v) =>
        Math.round(Math.min(255, Math.max(0, v)))
          .toString(16)
          .padStart(2, '0'),
      )
      .join('')}`;
  const light = (hex) => {
    const [r, g, b] = rgb(hex).map((v) => {
      const s = v / 255;
      return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  function contrast(a, b) {
    const [hi, lo] = [light(a), light(b)].sort((x, y) => y - x);
    return (hi + 0.05) / (lo + 0.05);
  }
  // Moves a color toward black or white until it is readable on the background.
  function readable(hex, background = '#ffffff') {
    const target = light(background) > 0.18 ? 0 : 255;
    let c = rgb(hex);
    while (contrast(toHex(c), background) < 4.6) c = c.map((v) => v + (target - v) * 0.06);
    return toHex(c);
  }

  /* ---------- the same content for HTML and plain text ---------- */
  function content(sig, reply) {
    const f = Object.fromEntries(Object.entries(sig.f).map(([k, v]) => [k, v.trim()]));
    const contact = [];
    if (f.phone)
      contact.push({
        label: 'Phone',
        text: f.phone + (f.ext ? ` ext. ${f.ext}` : ''),
        href: phoneUrl(f.phone, f.ext),
      });
    if (f.mobile && !reply) contact.push({ label: 'Mobile', text: f.mobile, href: phoneUrl(f.mobile) });
    if (f.email && !reply)
      contact.push({ label: 'Email', text: f.email, href: isEmail(f.email) ? `mailto:${f.email}` : '' });
    if (f.web && !reply) contact.push({ label: 'Web', text: shownUrl(f.web), href: webUrl(f.web) });
    return {
      name: f.name,
      after: `${f.creds ? `, ${f.creds}` : ''}${f.pronouns && !reply ? ` (${f.pronouns.replace(/^\(|\)$/g, '')})` : ''}`,
      job: [f.title, reply ? '' : f.dept].filter(Boolean),
      org: f.org,
      contact,
      place: reply ? [] : [f.address, f.hours].filter(Boolean),
      action:
        !reply && f.linkText && webUrl(f.linkUrl) ? { text: f.linkText, href: webUrl(f.linkUrl) } : null,
      social: reply
        ? []
        : D.social.filter(([k]) => webUrl(f[k])).map(([k, text]) => ({ text, href: webUrl(f[k]) })),
      notice: reply ? '' : f.notice,
    };
  }

  /* ---------- email HTML ---------- */
  // Tables and inline styles, because classic Outlook ignores most modern CSS. role="presentation" tells
  // screen readers that the tables are only for layout.
  function html(sig, { reply = false } = {}) {
    const c = content(sig, reply);
    const { accent, size } = sig.style;
    const layout = reply ? 'compact' : sig.style.layout;
    const font = D.fonts.find((x) => x[0] === sig.style.font)[2];
    const base = `font-family:${font};font-size:${size}px;line-height:1.45;color:${INK}`;

    const link = ({ text, href }) =>
      href
        ? `<a href="${esc(href)}" style="color:${accent};text-decoration:underline">${esc(text)}</a>`
        : esc(text);
    const item = (x) => (x.label ? `${x.label}:&nbsp;${link(x)}` : link(x));
    const para = (lines, last) =>
      lines.length ? `<p style="margin:0 0 ${last ? 0 : 8}px 0">${lines.join('<br>')}</p>` : '';
    const group = (...blocks) => {
      const full = blocks.filter((b) => b.length);
      return full.map((b, i) => para(b, i === full.length - 1)).join('');
    };
    const cell = (inner, style = '') =>
      `<td valign="top" style="${base};text-align:left;vertical-align:top${style ? `;${style}` : ''}">${inner}</td>`;
    const table = (rows) =>
      `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse">${rows}</table>`;

    const name = c.name
      ? [
          `<strong style="font-size:${size + (layout === 'compact' ? 0 : 4)}px;color:${accent}">${esc(c.name)}</strong>${esc(c.after)}`,
        ]
      : [];
    const org = c.org ? [`<strong>${esc(c.org)}</strong>`] : [];
    const job = c.job.map(esc);
    const contact = [...c.contact.map(item), ...c.place.map(esc)];
    const gap = '&nbsp;&nbsp; ';
    const links = [
      ...(c.action ? [`<strong>${link(c.action)}</strong>`] : []),
      ...(c.social.length ? [c.social.map(link).join(gap)] : []),
    ];

    const src = reply ? '' : pictureUrl(sig.img.src);
    let picture = '';
    if (src) {
      const { width, shape, w, h, alt } = sig.img;
      const height = w && h ? Math.round((width * h) / w) : 0;
      const corner = { square: '', rounded: ';border-radius:8px', circle: ';border-radius:50%' }[shape];
      picture = `<img src="${esc(src)}" alt="${esc(alt.trim())}" width="${width}"${height ? ` height="${height}"` : ''} style="display:block;border:0;width:${width}px;${height ? `height:${height}px` : 'height:auto'}${corner}">`;
      const href = webUrl(sig.img.link);
      if (href)
        picture = `<a href="${esc(href)}" style="color:${accent};text-decoration:none">${picture}</a>`;
    }

    let main;
    if (layout === 'compact') {
      const line2 = [...c.job, c.org].filter(Boolean).map(esc).join(', ');
      const text = group(
        [
          ...name,
          ...(line2 ? [line2] : []),
          ...(c.contact.length ? [c.contact.map(item).join(gap)] : []),
          ...c.place.map(esc),
        ],
        links,
      );
      main = `<tr>${picture ? cell(picture, 'padding:0 14px 0 0') : ''}${cell(text)}</tr>`;
    } else if (layout === 'line') {
      main = `<tr>${cell(group([...name, ...job, ...org], contact, links), `border-left:3px solid ${accent};padding:0 0 0 14px`)}${picture ? cell(picture, 'padding:0 0 0 24px') : ''}</tr>`;
    } else if (layout === 'photo') {
      main = `<tr>${picture ? cell(picture, 'padding:0 18px 0 0') : ''}${cell(group([...name, ...job, ...org], contact, links), picture ? `border-left:1px solid ${accent};padding:0 0 0 18px` : '')}</tr>`;
    } else if (layout === 'columns') {
      const right = group(contact, links);
      const left =
        group([...name, ...job, ...org]) +
        (picture ? `<div style="padding:10px 0 0 0">${picture}</div>` : '');
      main = `<tr>${cell(left, 'padding:0 20px 0 0')}${right ? cell(right, `border-left:2px solid ${accent};padding:0 0 0 20px`) : ''}</tr>`;
    } else {
      const top =
        layout === 'agency'
          ? group(
              c.org ? [`<strong style="font-size:${size + 2}px;color:${accent}">${esc(c.org)}</strong>`] : [],
            )
          : group([...name, ...job, ...org]);
      const below =
        layout === 'agency'
          ? group([...name.map((n) => n.replace(`color:${accent}`, `color:${INK}`)), ...job], contact, links)
          : group(contact, links);
      const rule = `border-top:2px solid ${accent};padding:8px 0 0 0`;
      main =
        (layout === 'agency' && picture ? `<tr>${cell(picture, 'padding:0 0 8px 0')}</tr>` : '') +
        (top ? `<tr>${cell(top, 'padding:0 0 8px 0')}</tr>` : '') +
        (below ? `<tr>${cell(below, top ? rule : '')}</tr>` : '') +
        (layout === 'classic' && picture ? `<tr>${cell(picture, 'padding:12px 0 0 0')}</tr>` : '');
    }
    const notice = c.notice
      ? table(
          `<tr><td style="${base.replace(`font-size:${size}px`, 'font-size:13px').replace(INK, MUTED)};text-align:left;padding:12px 0 0 0;max-width:560px">${c.notice
            .split(/\n{2,}/)
            .map((p, i, all) => para(p.split('\n').map(esc), i === all.length - 1))
            .join('')}</td></tr>`,
        )
      : '';
    return table(main) + notice;
  }

  const file = (sig, options) =>
    `<!DOCTYPE html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n<title>Email signature${sig.f.name.trim() ? ` for ${esc(sig.f.name.trim())}` : ''}</title>\n</head>\n<body>\n${html(sig, options)}\n</body>\n</html>\n`;

  /* ---------- plain text, for phones and text-only mail ---------- */
  function text(sig, { reply = false } = {}) {
    const c = content(sig, reply);
    const groups = [
      [c.name ? c.name + c.after : '', ...c.job, c.org],
      [...c.contact.map((x) => `${x.label}: ${x.text}`), ...c.place],
      [...(c.action ? [c.action] : []), ...c.social].map((x) => `${x.text}: ${x.href}`),
      [c.notice],
    ];
    return groups
      .map((g) => g.filter(Boolean).join('\n'))
      .filter(Boolean)
      .join(reply ? '\n' : '\n\n');
  }

  /* ---------- checks ---------- */
  // Each result: level ("fix" or "tip"), where (form field), message, and sometimes an automatic repair.
  function check(sig) {
    const out = [];
    const add = (level, where, message, repair) => out.push({ level, where, message, repair });
    const f = Object.fromEntries(Object.entries(sig.f).map(([k, v]) => [k, v.trim()]));
    const { img, style } = sig;

    if (!f.name) add('fix', 'name', 'Add your name.');
    else if (f.name.length > 4 && f.name === f.name.toUpperCase() && /[A-Z]{3}/.test(f.name))
      add('tip', 'name', 'All capitals are harder to read. Try normal capitals for your name.');
    if (f.creds.split(',').filter((x) => x.trim()).length > 4)
      add('tip', 'creds', 'Consider keeping only the credentials that matter to your readers.');
    for (const k of ['phone', 'mobile'])
      if (f[k] && !phoneUrl(f[k]))
        add(
          'fix',
          k,
          'Check this phone number. It should have 7 to 15 digits. Put an extension in its own box.',
        );
    if (f.ext && !f.phone) add('fix', 'phone', 'There is an extension but no phone number.');
    if (f.email && !isEmail(f.email))
      add('fix', 'email', 'Check the email address. It should look like name@example.org.');
    if (!f.phone && !f.mobile && !f.email)
      add('tip', 'phone', 'Add a phone number or email address, so people can reach you.');

    const names = { web: 'website', ...Object.fromEntries(D.social.map((s) => [s[0], s[1]])) };
    for (const [k, label] of Object.entries(names))
      if (f[k] && !webUrl(f[k]))
        add('fix', k, `Check the ${label} address. It should look like example.org/page.`);
    if (f.linkText && !f.linkUrl) add('fix', 'linkUrl', 'Add the web address for your featured link.');
    if (f.linkUrl && !webUrl(f.linkUrl))
      add('fix', 'linkUrl', 'Check the featured link address. It should look like example.org/page.');
    if (f.linkUrl && !f.linkText) add('fix', 'linkText', 'Say where your featured link goes.');
    if (
      /^((click|tap|press) )?(here|this|link|more|learn more|read more|click|website)[.!]?$/i.test(f.linkText)
    )
      add(
        'fix',
        'linkText',
        'Say where the link goes, such as “Find a vaccine clinic”. Screen reader users often hear links on their own.',
      );
    if (D.social.filter(([k]) => f[k]).length > 3)
      add('tip', 'linkedin', 'Three social links or fewer are easier to scan.');

    if (contrast(style.accent, '#ffffff') < 4.5)
      add(
        'fix',
        'accent',
        `This color is too light to read on white. Its contrast is ${Math.floor(contrast(style.accent, '#ffffff') * 10) / 10} to 1, and it needs 4.5 to 1.`,
        { label: 'Use a darker shade', accent: readable(style.accent) },
      );

    if (!img.src && style.layout === 'photo')
      add('tip', 'src', 'This layout is made for a picture. Add one, or choose another layout.');
    if (img.src) {
      const stored = isStored(sig);
      if (!pictureUrl(img.src))
        add('fix', 'src', 'Check the picture address. It should start with https://.');
      else if (/^http:/i.test(pictureUrl(img.src)))
        add('fix', 'src', 'Use an https:// picture address. Many mail programs block http:// pictures.');
      else if (img.failed)
        add(
          'fix',
          'src',
          'The picture didn’t load. Open the address in a private window to check that anyone can see it.',
        );
      if (!img.alt.trim())
        add('fix', 'alt', 'Describe the picture for people who can’t see it or whose mail blocks pictures.');
      else if (
        /\.(png|jpe?g|gif|webp|svg)$/i.test(img.alt.trim()) ||
        /^(logo|image|picture|photo|icon)$/i.test(img.alt.trim())
      )
        add(
          'fix',
          'alt',
          'Make the picture description specific, such as “Cedar County Health Department logo”.',
        );
      if (img.link && !webUrl(img.link))
        add('fix', 'imgLink', 'Check the picture link. It should look like example.org/page.');
      if (img.shape === 'circle' && img.w && img.h && Math.abs(img.w / img.h - 1) > 0.03)
        add(
          'tip',
          'shape',
          'A circle needs a square picture, or it will look like an oval.',
          stored ? { label: 'Crop it to a square', crop: true } : undefined,
        );
      if (stored)
        add(
          'tip',
          'src',
          'This picture is stored inside the signature. That can work in Outlook and Apple Mail, but not in Gmail. A web address works in more places.',
        );
    }
    if (f.notice.length > 300)
      add('tip', 'notice', 'Long notices are rarely read. Try for two sentences or fewer.');
    if (f.notice.length > 20 && f.notice === f.notice.toUpperCase())
      add('tip', 'notice', 'All capitals are harder to read. Use normal capitals for the notice.');

    const length = html(sig).length;
    if (length > GMAIL_LIMIT && !isStored(sig))
      add(
        'fix',
        'notice',
        `This is too long for Gmail. It has ${length.toLocaleString('en-US')} characters of code, and the limit is 10,000.`,
      );
    return out.sort((a, b) => (a.level === b.level ? 0 : a.level === 'fix' ? -1 : 1));
  }

  /* ---------- staff lists ---------- */
  // Column heading to field. A missing column keeps the shared value. An empty cell is left out.
  const COLUMNS = [
    ['Name', 'name'],
    ['Credentials', 'creds'],
    ['Pronouns', 'pronouns'],
    ['Job title', 'title'],
    ['Department', 'dept'],
    ['Phone', 'phone'],
    ['Extension', 'ext'],
    ['Mobile', 'mobile'],
    ['Email', 'email'],
    ['LinkedIn', 'linkedin'],
  ];
  function parseCsv(source) {
    const s = source.replace(/^\uFEFF/, '');
    const first = s.split(/\r?\n/, 1)[0];
    const mark = [',', ';', '\t'].sort((a, b) => first.split(b).length - first.split(a).length)[0];
    const rows = [[]];
    let value = '';
    let quoted = false;
    for (let i = 0; i < s.length; i++) {
      const ch = s[i];
      if (quoted) {
        if (ch === '"' && s[i + 1] === '"') value += s[++i];
        else if (ch === '"') quoted = false;
        else value += ch;
      } else if (ch === '"' && !value) quoted = true;
      else if (ch === mark || ch === '\n') {
        rows.at(-1).push(value.trim());
        value = '';
        if (ch === '\n') rows.push([]);
      } else if (ch !== '\r') value += ch;
    }
    rows.at(-1).push(value.trim());
    return rows.filter((r) => r.some(Boolean));
  }
  function staff(source, shared) {
    const [head = [], ...rows] = parseCsv(source);
    const key = (x) => x.toLowerCase().replace(/[^a-z]/g, '');
    const fields = head.map((h) => COLUMNS.find(([label]) => key(label) === key(h))?.[1]);
    if (!fields.includes('name')) throw new Error('The list needs a column named “Name” in its first row.');
    const personal = { mobile: '', linkedin: '', ext: '', creds: '', pronouns: '', phone: '', email: '' };
    return {
      ignored: head.filter((h, i) => h && !fields[i]),
      people: rows.map((row) => {
        const own = Object.fromEntries(fields.map((k, i) => [k, row[i] ?? '']).filter(([k]) => k));
        return normalize({ ...shared, f: { ...shared.f, ...personal, ...own } });
      }),
    };
  }
  const safeName = (s) =>
    s
      .normalize('NFC')
      .replace(/[^\p{L}\p{N} _-]/gu, '')
      .trim()
      .slice(0, 60) || 'signature';
  // Three files for each person, with a number added when two people share a name.
  function staffFiles(people) {
    const used = new Map();
    return people.flatMap((sig) => {
      const name = safeName(sig.f.name);
      const n = (used.get(name.toLowerCase()) ?? 0) + 1;
      used.set(name.toLowerCase(), n);
      const label = n > 1 ? `${name} ${n}` : name;
      return [
        [`${label}.htm`, file(sig)],
        [`${label} - replies.htm`, file(sig, { reply: true })],
        [`${label}.txt`, text(sig)],
      ];
    });
  }

  globalThis.SIGNATURE = {
    COLUMNS,
    GMAIL_LIMIT,
    check,
    contrast,
    esc,
    file,
    html,
    isEmpty,
    isHex,
    isStored,
    normalize,
    parseCsv,
    pictureUrl,
    readable,
    safeName,
    staff,
    staffFiles,
    text,
    webUrl,
  };
}
