# Email Signature Builder

[![Checks](https://github.com/jdc724/email-signature-builder/actions/workflows/checks.yml/badge.svg)](https://github.com/jdc724/email-signature-builder/actions/workflows/checks.yml)
[![Code: MIT](https://img.shields.io/badge/code-MIT-451a3a)](LICENSE)
[![Content: CC BY 4.0](https://img.shields.io/badge/content-CC%20BY%204.0-451a3a)](LICENSE-CONTENT)

Create professional HTML email signatures that everyone can read.

**[Open the signature builder](https://jdc724.github.io/email-signature-builder/)**

![The builder. A live preview of a signature is beside choices for its layout and color.](assets/img/screenshot-build.png)

## What it does

- **Makes email-ready HTML.** Six layouts use the tables and inline styles that Outlook, Gmail and Apple Mail expect. Copy and paste, or download a file.
- **Checks the signature.** It finds low contrast, vague links, missing picture descriptions, bad addresses and code that's too long for Gmail. It can fix some of these for you.
- **Shows how it will look** on a computer or phone, and in light or dark mail.
- **Makes three versions:** a full signature, a shorter one for replies, and plain text for phones.
- **Handles a whole team.** Design one signature, open a staff spreadsheet, and download a matching signature for each person.
- **Keeps details private.** There are no accounts or analytics, and nothing you type leaves the browser.

| Checks | Staff list |
| --- | --- |
| ![The picture settings with an error beside the description, and a dark preview at phone width](assets/img/screenshot-checks.png) | ![A table of three staff members, with a preview of one signature](assets/img/screenshot-staff.png) |

It also has steps for [adding a signature to six mail programs](scripts/apps.mjs) and a [guide to accessible signatures](scripts/guide.mjs).

## Run it

You need [Node.js](https://nodejs.org/) 20 or later. The site is plain HTML, CSS and JavaScript with no framework.

```sh
npm install
npm start          # http://127.0.0.1:8080/
```

To put it online, copy the files to any web server, or turn on GitHub Pages for the `main` branch. GitHub Pages needs a public repository or a paid GitHub plan.

To use your own content, edit [`assets/js/data.js`](assets/js/data.js), set your address in [`site.json`](site.json), replace or remove the `connect` message there, and run `npm run build`.

## Development

```sh
npm run build      # refresh generated pages after editing content
npm run validate   # signature code, content and internal links
npm test           # features and accessibility, in a real browser
npm run links      # outside links
```

```text
index.html               The app
assets/js/data.js        Layouts, fonts, colors, notices and the example
assets/js/signature.js   Email HTML, plain text, checks and staff lists
assets/js/app.js         Forms, preview, copying and saved signatures
scripts/apps.mjs         Steps for each mail program
scripts/guide.mjs        Guide to accessible signatures
install/, guide/         Generated pages
scripts/                 Build, checks and tests
site.json                Site address and last-reviewed date
```

## Good to know

- **Pictures work best from a web address.** A picture stored inside the signature can work in Outlook and Apple Mail, but Gmail doesn't show it.
- **Mail programs differ.** The automated tests check the code and how it looks in Chromium. They don't open Outlook, Gmail or Apple Mail, so send yourself a test message first.
- **Dark mode is a rough preview.** Each mail program changes colors in its own way.

## Accessibility

**The site** targets WCAG 2.1 AA. Every page and view is tested with [axe-core](https://github.com/dequelabs/axe-core) at desktop and phone widths, in light and dark themes.

**The signatures** use real text, underlined links, described pictures, and layout tables that screen readers don't announce as data. The preset colors have at least 4.5 to 1 contrast on white.

Automated tests can't find every barrier, so please report any you meet.

## Privacy

Signatures are saved in the browser's local storage. They aren't sent anywhere, don't follow you to another device, and are lost if browser data is cleared. Use **My signatures** to download a backup. If you use a picture's web address, your browser loads the picture from that site.

## License and credits

Code is under the [MIT License](LICENSE). Guides and notices, meaning `assets/js/data.js`, `scripts/apps.mjs`, `scripts/guide.mjs` and the pages generated from them, are under [CC BY 4.0](LICENSE-CONTENT). To credit them: "Email Signature Builder by jdc724, CC BY 4.0", with a link to this repository. Signatures you build are yours to use without credit.

The typeface is [Public Sans](https://public-sans.digital.gov/), under the [SIL Open Font License](assets/fonts/OFL.txt). The photo of John Corbin isn't covered by either license. This is a companion to the [Public Health Skill Tree](https://github.com/jdc724/public-health-skill-tree). It is an independent project, not affiliated with Microsoft, Google or Apple. The people and organizations in the examples are invented.
