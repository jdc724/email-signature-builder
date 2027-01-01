'use strict';
// Layouts, fonts, colors, notices, links and the example. Content: CC BY 4.0 (see LICENSE-CONTENT).
globalThis.DATA = {
  // id, name, short description
  layouts: [
    ['line', 'Side line', 'A colored line beside your details'],
    ['photo', 'Picture first', 'Logo or photo on the left'],
    ['classic', 'Classic', 'Name on top, contact details below a rule'],
    ['columns', 'Two columns', 'Name on the left, contact details on the right'],
    ['agency', 'Agency first', 'Your organization leads, then your name'],
    ['compact', 'Compact', 'Three or four short lines'],
  ],
  // Fonts that most computers and phones already have. Email can't carry its own font reliably.
  fonts: [
    ['arial', 'Arial', 'Arial, Helvetica, sans-serif'],
    ['calibri', 'Calibri', 'Calibri, Carlito, Arial, sans-serif'],
    ['verdana', 'Verdana', 'Verdana, Geneva, sans-serif'],
    ['tahoma', 'Tahoma', 'Tahoma, Geneva, sans-serif'],
    ['trebuchet', 'Trebuchet MS', "'Trebuchet MS', Helvetica, sans-serif"],
    ['georgia', 'Georgia', "Georgia, 'Times New Roman', serif"],
    ['times', 'Times New Roman', "'Times New Roman', Times, serif"],
  ],
  // Every color here has at least 4.5 to 1 contrast on white. "npm run validate" checks.
  colors: [
    ['Navy', '#1f3a6e'],
    ['Blue', '#0b57a4'],
    ['Teal', '#0b6163'],
    ['Green', '#1c6434'],
    ['Plum', '#7a2460'],
    ['Red', '#a32020'],
    ['Brown', '#7a4a12'],
    ['Charcoal', '#333333'],
  ],
  // field id, name shown in the signature, example address
  social: [
    ['linkedin', 'LinkedIn', 'linkedin.com/in/yourname'],
    ['facebook', 'Facebook', 'facebook.com/yourpage'],
    ['instagram', 'Instagram', 'instagram.com/yourpage'],
    ['youtube', 'YouTube', 'youtube.com/@yourchannel'],
    ['bluesky', 'Bluesky', 'bsky.app/profile/yourname'],
    ['x', 'X', 'x.com/yourname'],
  ],
  notices: [
    [
      'confidential',
      'Confidentiality',
      'This message may contain confidential information. If it reached you by mistake, please tell me and delete it.',
    ],
    [
      'health',
      'Health information',
      'Please don’t send personal health information by regular email. Call me and we’ll find a secure way to share it.',
    ],
    [
      'records',
      'Public records',
      'Email to and from this office may be a public record and may be released on request.',
    ],
    [
      'language',
      'Language and format help',
      'Need this in another language or format? Tell me, and we’ll provide it at no cost to you.',
    ],
    ['hours', 'Flexible hours', 'I may write outside usual working hours. Please reply when it suits you.'],
  ],
  // Shown until someone types their own details. The person and agency are invented.
  example: {
    f: {
      name: 'Jordan Rivera',
      creds: 'MPH, CHES',
      pronouns: 'they/them',
      title: 'Immunization Program Manager',
      dept: 'Community Health Division',
      org: 'Cedar County Health Department',
      phone: '319-555-0142',
      ext: '204',
      email: 'jordan.rivera@example.org',
      web: 'www.example.org/vaccines',
      address: '120 Main Street, Cedar Falls, IA 50613',
      linkText: 'Find a vaccine clinic near you',
      linkUrl: 'www.example.org/clinics',
      linkedin: 'linkedin.com/in/example',
    },
    // A plain tree logo, shown only with the "Picture first" layout.
    img: {
      src: 'data:image/png;base64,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',
      alt: 'Cedar County Health Department logo',
      w: 192,
      h: 192,
    },
  },
};
