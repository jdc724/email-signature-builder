# Contributing

The most useful reports say how a signature looked in a real mail program. You don't need to write code: [open an issue](https://github.com/jdc724/email-signature-builder/issues/new/choose) and describe what you saw.

Use made-up names, phone numbers and email addresses.

## Edit the content

| To change | Edit |
| --- | --- |
| Layout names, fonts, colors, notices, social links, the example | [`assets/js/data.js`](assets/js/data.js) |
| Steps for a mail program | [`scripts/apps.mjs`](scripts/apps.mjs) |
| The guide | [`scripts/guide.mjs`](scripts/guide.mjs) |

Write in plain language. Check steps against the company's own help page, and update the date in `site.json`.

## Edit the signature code

[`assets/js/signature.js`](assets/js/signature.js) makes the email HTML. Classic Outlook ignores most modern CSS, so:

- use tables with `role="presentation"`, and put every style inline;
- set the font on every cell;
- give pictures a width and height attribute;
- keep links underlined, and write labels as words;
- keep the code well under Gmail's limit of 10,000 characters.

## Build and test

You need [Node.js](https://nodejs.org/) 20 or later.

```sh
npm install
npx playwright install chromium   # once, for the browser tests
npm run build                     # refresh generated pages after editing content
npm run validate                  # signature code, content and internal links
npm test                          # features and accessibility
npm start                         # http://127.0.0.1:8080/
```

Don't edit files in `install/` or `guide/`, `sitemap.xml`, `404.html`, or the marked blocks in `index.html`. The build overwrites them.

## Accessibility

Changes must meet WCAG 2.1 AA. The tests catch common failures, but please also try your change with only a keyboard, at 200% zoom, and with a screen reader if you can.

## Licensing

By contributing, you agree that code is shared under the [MIT License](LICENSE) and content under [CC BY 4.0](LICENSE-CONTENT).
