// The guide to accessible signatures. Content: CC BY 4.0 (see LICENSE-CONTENT).
export const GUIDE = [
  [
    'Why it matters',
    `<p>Your signature goes out with every message, often to someone who needs to reach you quickly. Some readers use a screen reader, magnify the page, or have pictures turned off. A few lines of real text work for all of them.</p>`,
  ],
  [
    'Text',
    `<ul class="ticks">
<li><strong>Don’t use one big picture.</strong> Screen readers can’t read the words in it, phone numbers can’t be tapped, and it disappears when pictures are blocked.</li>
<li><strong>Use 11 point (15 pixel) text or larger</strong> where you can, in a plain font. Skip script fonts.</li>
<li><strong>Write words, not symbols.</strong> “Phone” is clearer than a handset icon or the letter P.</li>
<li><strong>Use normal capitals.</strong> All capitals are harder to read, and a screen reader may spell them out.</li>
<li><strong>Keep it short.</strong> In a long thread, every signature is read again and again. Use a shorter one for replies.</li>
</ul>`,
  ],
  [
    'Color',
    `<ul class="ticks">
<li><strong>Check the contrast.</strong> WCAG 2.1 AA asks for at least 4.5 to 1 for normal text. Light gray, orange and bright green often fail on white.</li>
<li><strong>Underline links.</strong> Color alone doesn’t show everyone what can be selected.</li>
<li><strong>Look at it in dark mode.</strong> Mail programs change colors by themselves. A dark logo with a clear background can vanish, so give it a white background or a light outline.</li>
</ul>`,
  ],
  [
    'Pictures',
    `<ul class="ticks">
<li><strong>Use one at most,</strong> such as a small logo or a photo.</li>
<li><strong>Describe it.</strong> Write what it is, such as “Cedar County Health Department logo”. Don’t write “logo” alone or leave a file name.</li>
<li><strong>Repeat any words in the logo as text.</strong></li>
<li><strong>Don’t use moving pictures.</strong> They distract, and they can’t be paused in an email.</li>
</ul>`,
  ],
  [
    'Links',
    `<ul class="ticks">
<li><strong>Say where each link goes.</strong> “Find a vaccine clinic” makes sense on its own. “Click here” doesn’t.</li>
<li><strong>Write out social links.</strong> “LinkedIn” as a word is easier to find and tap than a tiny icon.</li>
<li><strong>Choose a few.</strong> Three good links beat eight that nobody uses.</li>
</ul>`,
  ],
  [
    'Layout',
    `<ul class="ticks">
<li><strong>Keep a sensible reading order.</strong> Screen readers go from left to right and top to bottom, one table cell at a time.</li>
<li><strong>Mark layout tables.</strong> Email still needs tables for columns. The code <code>role="presentation"</code> tells screen readers that a table isn’t data. This builder adds it.</li>
<li><strong>Check a phone.</strong> Side-by-side columns get tight on a narrow screen.</li>
</ul>`,
  ],
  [
    'Notices',
    `<p>Ask whether you need one. Long legal notices are rarely read, and a screen reader may read them aloud in every message. If your organization requires one, use its approved wording and put it last. The notices in this builder are plain language examples, not legal advice.</p>`,
  ],
  [
    'Test it',
    `<ol class="do">
<li>Send a message to yourself and to a coworker who uses a different mail program.</li>
<li>Open it on a phone, and in dark mode.</li>
<li>Try every link and phone number.</li>
<li>Turn off pictures and check that nothing important is missing.</li>
<li>Listen to it with a screen reader. NVDA is free for Windows, and VoiceOver comes with Apple devices.</li>
</ol>`,
  ],
];
