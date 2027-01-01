// Steps for adding a signature to each mail program. Content: CC BY 4.0 (see LICENSE-CONTENT).
// Menus change. Check each one against its source page and update "updated" in site.json.
const paste = 'Click in the signature box and paste. Use Ctrl+V on Windows or Command+V on a Mac.';
export const APPS = [
  {
    slug: 'new-outlook-and-web',
    name: 'New Outlook and Outlook on the web',
    title: 'Add an HTML Signature to New Outlook or Outlook on the Web',
    description:
      'Paste a formatted email signature into new Outlook for Windows, Outlook on the web or Outlook.com, and use it for new messages and replies.',
    lead: 'The steps are almost the same in new Outlook for Windows, Outlook on the web and Outlook.com.',
    steps: [
      'In the builder, select <strong>Copy signature</strong>.',
      'In Outlook, open <strong>Settings</strong>. Depending on your version, it’s a gear button at the top of the page or under <strong>File</strong>.',
      'Select <strong>Accounts</strong>, then <strong>Signatures</strong>.',
      'If you have more than one account, choose the one to change.',
      'Select <strong>Add signature</strong> or <strong>New signature</strong>, and give it a name.',
      paste,
      'Choose whether to use it for new messages, and for replies and forwards.',
      'Select <strong>Save</strong>.',
    ],
    notes: [
      'Add the short version as a second signature. In the builder, choose <strong>Replies</strong> above the preview, then copy again.',
    ],
    source: [
      'Microsoft: add or change a signature in Outlook',
      'https://support.microsoft.com/en-us/outlook/mail/how-to-add-and-change-an-email-signature-in-outlook',
    ],
  },
  {
    slug: 'classic-outlook',
    name: 'Classic Outlook for Windows',
    title: 'Add an HTML Signature to Classic Outlook for Windows',
    description:
      'Paste a formatted email signature into classic Outlook for Windows and set it as the default for new messages, replies and forwards.',
    lead: 'This is the desktop program with a File tab and a wide ribbon. It displays mail with the same engine as Word.',
    steps: [
      'In the builder, select <strong>Copy signature</strong>.',
      'In Outlook, select <strong>New Email</strong>.',
      'On the <strong>Message</strong> tab, select <strong>Signature</strong>, then <strong>Signatures</strong>.',
      'Select <strong>New</strong>, type a name, and select <strong>OK</strong>.',
      'Click in the <strong>Edit signature</strong> box and press Ctrl+V.',
      'Under <strong>Choose default signature</strong>, pick it for new messages. Pick the short version for replies and forwards.',
      'Select <strong>OK</strong>, then open a new message to check it.',
    ],
    notes: [
      'Round and rounded pictures show with square corners in this version.',
      'If the spacing changes after pasting, right-click in the box and look for <strong>Keep Source Formatting</strong>.',
    ],
    source: [
      'Microsoft: create an email signature',
      'https://support.microsoft.com/en-us/outlook/basic-tasks-in-outlook',
    ],
  },
  {
    slug: 'outlook-for-mac',
    name: 'Outlook for Mac',
    title: 'Add an HTML Signature to Outlook for Mac',
    description:
      'Paste a formatted email signature into Outlook for Mac and choose when to use it for new messages, replies and forwards.',
    lead: 'Paste your signature into the Signatures window in Outlook settings.',
    steps: [
      'In the builder, select <strong>Copy signature</strong>.',
      'In Outlook, open the <strong>Outlook</strong> menu and select <strong>Settings</strong>.',
      'Select <strong>Signatures</strong>.',
      'Select the <strong>Add</strong> button, and give the signature a name.',
      'Click in the editor and press Command+V.',
      'Save or close the editor. In the Signatures window, choose it as the default for your account.',
    ],
    notes: [],
    source: [
      'Microsoft: signatures in Outlook for Mac',
      'https://support.microsoft.com/en-us/outlook/create-insert-or-change-a-signature-in-outlook-for-mac',
    ],
  },
  {
    slug: 'gmail',
    name: 'Gmail',
    title: 'Add an HTML Signature to Gmail',
    description:
      'Paste a formatted email signature into Gmail on a computer, stay under the 10,000 character limit and fix the “signature is too long” message.',
    lead: 'Do this on a computer. The settings box keeps your formatting.',
    steps: [
      'In the builder, select <strong>Copy signature</strong>.',
      'In Gmail, select the gear button at the top right, then <strong>See all settings</strong>.',
      'On the <strong>General</strong> tab, scroll to <strong>Signature</strong>.',
      'Select <strong>Create new</strong>, and give the signature a name.',
      paste,
      'Under <strong>Signature defaults</strong>, choose it for new messages. Choose the short version for replies and forwards.',
      'Scroll to the bottom and select <strong>Save Changes</strong>.',
    ],
    notes: [
      'Gmail allows 10,000 characters, and hidden formatting and pictures count. The builder checks this for you.',
      'If Gmail says your signature is too long, use a web address for your picture, or paste the signature without a picture and add a small one in the signature box.',
    ],
    source: ['Google: create a Gmail signature', 'https://support.google.com/mail/answer/8395'],
  },
  {
    slug: 'apple-mail',
    name: 'Apple Mail on a Mac',
    title: 'Add an HTML Signature to Apple Mail on a Mac',
    description:
      'Paste a formatted email signature into Apple Mail on a Mac and keep its font, so it looks the same to the people you write to.',
    lead: 'One checkbox decides whether Mail keeps your font.',
    steps: [
      'In the builder, select <strong>Copy signature</strong>.',
      'In Mail, open the <strong>Mail</strong> menu and select <strong>Settings</strong>.',
      'Select <strong>Signatures</strong>.',
      'In the left column, choose your account. Then select the <strong>Add</strong> button.',
      'Name the signature.',
      'Turn off <strong>Always match my default message font</strong>.',
      'Delete the sample text on the right, then press Command+V.',
      'Close the window, then start a new message to check it.',
    ],
    notes: ['Pictures may not appear in the settings window. Check them in a new message.'],
    source: [
      'Apple: signatures settings in Mail',
      'https://support.apple.com/guide/mail/change-signatures-settings-cpmlprefsig/mac',
    ],
  },
  {
    slug: 'iphone-and-ipad',
    name: 'Mail on iPhone and iPad',
    title: 'Add an Email Signature to Mail on iPhone or iPad',
    description:
      'Mail on iPhone and iPad uses text-only signatures. Copy the plain text version from the builder and add it in the Settings app.',
    lead: 'Apple’s Mail app supports only text here, so use the plain text version.',
    steps: [
      'Open the builder on your phone or tablet, or send yourself the plain text.',
      'Select <strong>Copy plain text</strong>. For something shorter, choose <strong>Replies</strong> above the preview first.',
      'Open the <strong>Settings</strong> app.',
      'Tap <strong>Apps</strong>, then <strong>Mail</strong>.',
      'Under Composing, tap <strong>Signature</strong>.',
      'For a different signature in each account, tap <strong>Per Account</strong>.',
      'Tap the text field, delete what’s there, and paste.',
    ],
    notes: [
      'The Outlook and Gmail apps have their own signature settings. Look in the settings inside each app.',
    ],
    source: [
      'Apple: change your Mail settings on iPhone',
      'https://support.apple.com/guide/iphone/change-mail-settings-iph80dabb18b/ios',
    ],
  },
];
