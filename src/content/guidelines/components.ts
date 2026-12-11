import type { GuideSection } from './types';

/** Components: the sections of this part of the guidelines. */
export const SECTIONS: GuideSection[] = [
  {
    id: 'buttons',
    title: 'Buttons',
    summary:
      'Buttons start actions; links go places. A view has one main action. Every button is a pill with a short verb phrase, and every button has the same five states.',
    rules: [
      {
        level: 'must',
        text: 'Use one main action per view: the solid button (.ml-btn), or the accent button (.ml-btn--accent, brand Primary) for the single most important call to action on a page. Put secondary actions in a ghost button (.ml-btn--ghost) or a text link; on photos and dark maps use .ml-btn--glass.',
      },
      {
        level: 'must',
        text: 'Labels are verbs in sentence case, two or three words, no full stop: “Get started”, “Download PNG”, “Copy code”.',
      },
      {
        level: 'must',
        text: 'Keep a hit area of at least 44 × 44 px (default size). The small size (34 px) is for dense toolbars and cards only.',
      },
      {
        level: 'must',
        text: 'Show all five states: rest, hover (lift 1 px), focus (2 px --ml-focus ring, 2 px offset), pressed (scale 0.98) and disabled (40 % opacity, no pointer events).',
      },
      {
        level: 'should',
        text: 'Put an icon after the label for direction (→, ↗) and before it for an object (download, copy, search).',
      },
      { level: 'should', text: 'Order button groups by importance from left to right, primary first, with 12 px between them.' },
      {
        level: 'avoid',
        text: 'Two main actions side by side, buttons that look like links (or the reverse), all-caps labels, and labels like “Click here” or “Submit”.',
      },
    ],
    tables: [
      {
        title: 'Button specs',
        head: ['Variant', 'Class', 'Height', 'Padding', 'Type', 'Fill'],
        rows: [
          [
            'Solid (main action)',
            '.ml-btn',
            '44 px',
            '0 22 px',
            'Inter Semibold 15 px',
            '--ml-fg on --ml-bg (inverts per theme)',
          ],
          ['Accent', '.ml-btn--accent', '44 px', '0 22 px', 'Inter Semibold 15 px', '--ml-accent, text --ml-on-accent'],
          ['Ghost', '.ml-btn--ghost', '44 px', '0 22 px', 'Inter Semibold 15 px', 'Transparent, 1 px --ml-fg at 28 %'],
          ['Glass', '.ml-btn--glass', '44 px', '0 22 px', 'Inter Semibold 15 px', 'White at 12 % with blur, on imagery'],
          ['Small', '.ml-btn--sm', '34 px', '0 14 px', 'Inter Semibold 13 px', 'Any variant'],
          ['Icon only', '.ml-btn--icon', '44 × 44 px', '0', '16–18 px icon', 'Any variant, needs aria-label'],
        ],
      },
    ],
  },
  {
    id: 'links',
    title: 'Links',
    summary: 'Links take people somewhere. In running text they are underlined; standing alone they are an arrow link.',
    rules: [
      {
        level: 'must',
        text: 'Underline links in paragraphs (1 px, offset 3 px) in --ml-accent; the underline may thicken on hover but never disappears.',
      },
      { level: 'must', text: 'Write link text that says where it goes (“Read the Style Spec”), never “here” or a bare URL.' },
      {
        level: 'must',
        text: 'Links that leave maplibre.org use SmartLink, which opens them with the ↗ marker and rel="noopener".',
      },
      {
        level: 'should',
        text: 'Use the arrow link (.ml-link-arrow, Inter Semibold 15 px, accent, → that moves 3 px on hover) for “read more” actions after a card or section.',
      },
      {
        level: 'avoid',
        text: 'Colour as the only signal of a link in text, and links on headings that look like plain headings.',
      },
    ],
  },
  {
    id: 'forms',
    title: 'Form controls',
    summary:
      'Inputs, selects, checkboxes and toggles share one shape and one set of states, and always come with a visible label.',
    rules: [
      {
        level: 'must',
        text: 'Every control has a visible label above it (Inter Medium, --ml-text-caption). Placeholders show an example, never the label.',
      },
      {
        level: 'must',
        text: 'Text inputs and selects are 40 px tall, --ml-radius-md, a 1 px --ml-border outline on --ml-bg, 12 px horizontal padding, Inter Regular 15 px.',
      },
      {
        level: 'must',
        text: 'Focus shows the 2 px --ml-focus ring; errors show --ml-danger-strong text below the field and a --ml-danger outline, with the message in words, not colour alone.',
      },
      { level: 'should', text: 'Use native controls (input, select, checkbox) and style them, rather than rebuilding them.' },
      {
        level: 'should',
        text: 'Use a segmented control (.ml-segmented) for two to five mutually exclusive options that apply at once; use a select for more.',
      },
      { level: 'avoid', text: 'Disabled submit buttons with no explanation, and validating while someone is still typing.' },
    ],
    tables: [
      {
        title: 'Control specs',
        head: ['Control', 'Height', 'Radius', 'Type', 'States'],
        rows: [
          ['Text input, select', '40 px', '--ml-radius-md', 'Inter Regular 15 px', 'rest, hover, focus, error, disabled'],
          [
            'Checkbox, radio',
            '18 px box',
            '--ml-radius-xs / round',
            'Label Inter Regular 15 px',
            'off, on, mixed, focus, disabled',
          ],
          ['Toggle', '22 × 38 px', '--ml-radius-pill', 'Label Inter Regular 15 px', 'off, on, focus, disabled'],
          [
            'Segmented control',
            '32 px items, 4 px track',
            '--ml-radius-pill',
            'Inter Semibold 13 px',
            'rest, hover, selected, focus',
          ],
        ],
      },
    ],
  },
  {
    id: 'tags',
    title: 'Tags, badges and chips',
    summary:
      'Tags label an item (status, owner, category). Chips list related things, such as platforms or plugins. Neither is a button unless it is built as one.',
    rules: [
      {
        level: 'must',
        text: 'Tags (.ml-tag) are 24 px pills, Inter Semibold --ml-text-micro, coloured only with the --ml-badge-* tokens; they never wrap.',
      },
      {
        level: 'must',
        text: 'Use colour tags for meaning only: Official (.ml-tag--official), MapLibre organisation (.ml-tag--org), third party (.ml-tag--third); everything else is the neutral .ml-tag. Everything else is a neutral tag.',
      },
      { level: 'should', text: 'Keep tag text to one or two words, in sentence case, without full stops.' },
      {
        level: 'should',
        text: 'Use chips (Inter Regular 13 px, 32 px tall, hairline outline) for lists of names; make them links only when each has its own page.',
      },
      {
        level: 'must',
        text: 'A filter or tab chip that shows a count ends in a count badge (ChipCount): a 26 px circle, a pill for three or more digits, concentric with the chip’s rounded end and 5 px from its edge, in Inter Semibold --ml-text-badge (11 px) on the chip’s text colour at 16 %. A chip without a count keeps its padding on both sides.',
      },
      { level: 'avoid', text: 'More than three tags on one item, and tags used as decoration.' },
    ],
    table: {
      title: 'Badge colours',
      head: ['Badge', 'Light (default, glass)', 'Dark (default, glass)'],
      rows: [
        ['Neutral .ml-tag', 'gray-600 on navy 7 %', 'gray-300 on white 7 %'],
        ['Official .ml-tag--official', 'blue-500 on blue 16 % (5.1:1)', 'blue-300 on blue 16 % (6.8:1)'],
        ['MapLibre organisation .ml-tag--org', 'green-700 on green 16 % (5.3:1)', 'green-300 on green 18 % (8.2:1)'],
        ['Third party .ml-tag--third', 'amber-700 on amber 16 % (6.4:1)', 'amber-300 on amber 18 % (7.6:1)'],
      ],
    },
  },
  {
    id: 'tabs',
    title: 'Tabs and segmented controls',
    summary: 'Tabs switch between views of the same thing without leaving the page.',
    rules: [
      {
        level: 'must',
        text: 'Follow the WAI-ARIA tabs pattern: role="tablist", arrow keys move between tabs, Home and End jump to the ends, and each tab controls its panel (src/lib/tabs.ts).',
      },
      {
        level: 'must',
        text: 'Show the selected tab with a raised pill (--ml-bg with a soft shadow) inside a --ml-tint track; the others are --ml-fg-secondary.',
      },
      { level: 'should', text: 'Keep tab labels to one or two words and the set to two to six tabs.' },
      {
        level: 'avoid',
        text: 'Tabs for steps in a sequence (use a stepper or a numbered list), and tabs that navigate to other pages.',
      },
    ],
  },
  {
    id: 'navigation',
    title: 'Navigation',
    summary:
      'Three layers: the top menu (site-wide), its panels (what is in each area) and the section bar (pages within one area). All three are neutral, so the content keeps the colour.',
    rules: [
      {
        level: 'must',
        text: 'The top menu, its panels and the section bar use text colour and weight only: no accent colour, no underlines. The current page is full-strength text (--ml-fg, Semibold), the rest are --ml-fg-secondary.',
      },
      {
        level: 'must',
        text: 'The top menu bar is 52 px (--ml-nav-height); the section bar sits under it at 48 px. Both take the light or dark tone of the section under them, and both are frosted the same way: --ml-section-bar-light (White at 74 %) or --ml-section-bar-dark (--ml-dark at 74 %) with --ml-section-bar-blur (saturate 180 %, blur 20 px), the same recipe as the scrolled top menu, with a hairline below. Never opaque.',
      },
      {
        level: 'must',
        text: 'Menus open on hover and on click or Enter, close on Escape and when focus leaves, and are fully usable with a keyboard.',
      },
      {
        level: 'should',
        text: 'Give each panel one large list of the area’s main pages, one list of shortcuts and at most one featured card.',
      },
      { level: 'should', text: 'The only coloured element in the top menu is the Sponsor action (--ml-sponsor outline).' },
      {
        level: 'avoid',
        text: 'More than five items in the top menu, icons in place of labels, and a section bar on pages that have no siblings.',
      },
    ],
    tables: [
      {
        title: 'Navigation specs',
        head: ['Layer', 'Height', 'Type', 'Current item'],
        rows: [
          [
            'Top menu',
            '52 px',
            'Inter Medium --ml-text-caption (13 px), --ml-fg-secondary',
            'Full-strength text (--ml-fg), Semibold, for the area you are in',
          ],
          ['Menu panel', 'Content height', 'Main links Inter Semibold 24 px; shortcuts Inter Regular 15 px', 'None'],
          [
            'Section bar',
            '48 px',
            'Name Inter Semibold --ml-text-ui; pages Inter Medium --ml-text-caption, --ml-fg-secondary',
            'Full-strength text, Semibold',
          ],
          ['Footer', 'Content height', 'Group titles Inter Semibold 13 px; links Inter Regular 13 px', 'None'],
        ],
      },
    ],
  },
  {
    id: 'cards',
    title: 'Cards and tiles',
    summary:
      'Cards group one idea: a heading, a sentence and, at most, one action or one piece of art. Tiles are cards on the tile grid of three columns by three rows (Foundations, Tile grid).',
    rules: [
      {
        level: 'must',
        text: 'Cards use --ml-radius-lg, --ml-bg-subtle (or a dark/accent tone) and 24–32 px padding. The whole card is the link when it has one action.',
      },
      { level: 'must', text: 'Card titles are Inter Semibold (--ml-text-h4 or --ml-text-feature), never Alata.' },
      {
        level: 'must',
        text: 'Lay tiles on the 3 × 3 tile grid (IconCards with layout="bento" and the product Bento, src/content/tileGrid.ts), with the layout for the number of tiles; see Tile grid in Foundations.',
      },
      {
        level: 'must',
        text: 'Tiles stand out from their section by tone. Overview tiles (IconCards on the tile grid) take turns: dark, a tint of the tile’s accent, light; each has its own accent (blue, violet, green, amber) on its label, link and icon. Product feature tiles (Bento) and Highlights cards are dark, white or a tint of the product colour, card by card. Dark cards and tiles may glow softly with their product colour from a bottom corner; nothing else glows. Cards on a light section have a hairline edge, never a large shadow.',
      },
      {
        level: 'should',
        text: 'Use three to nine tiles. For two, use two cards side by side; for more than nine, an equal grid of cards (repeat(auto-fill, minmax(260px, 1fr))) or a list.',
      },
      {
        level: 'should',
        text: 'Hover lifts a linked card by 2 px and shows the accent outline; it never changes the card’s size.',
      },
      {
        level: 'avoid',
        text: 'Cards inside cards, more than one call to action per card, and mixing card heights within a row.',
      },
    ],
  },
  {
    id: 'tables',
    title: 'Tables',
    summary: 'Tables compare values across rows. They are for data, never for layout.',
    rules: [
      {
        level: 'must',
        text: 'Header cells are uppercase labels (Inter Semibold 12 px, --ml-tracking-caps, --ml-fg-muted) with scope="col".',
      },
      {
        level: 'must',
        text: 'Rows are separated by 1 px --ml-border lines; cells have 10 × 16 px padding and Inter Regular --ml-text-small (14 px) text.',
      },
      {
        level: 'should',
        text: 'Set codes, tokens and numbers in JetBrains Mono, right-align numbers with tabular figures (font-variant-numeric: tabular-nums) and thousands separated by commas (12,400), and let wide tables scroll sideways inside a rounded frame.',
      },
      { level: 'avoid', text: 'Zebra stripes, vertical rules and cells with more than two lines of text.' },
    ],
  },
  {
    id: 'code',
    title: 'Code',
    summary: 'Code is shown on a dark panel in every theme, with a title bar, a copy button and calm syntax colours.',
    rules: [
      {
        level: 'must',
        text: 'Show code with CodeBlock: a dark (--ml-dark) panel, --ml-radius-md, a title bar naming the file or language, a Copy button, JetBrains Mono 13 px at line height 1.65.',
      },
      { level: 'must', text: 'Every snippet runs as shown: real package names, current versions, no pseudo-code.' },
      {
        level: 'must',
        text: 'Inline code (a token, a file name, a command) uses JetBrains Mono at 0.9 em on --ml-tint, with 2 × 6 px padding and --ml-radius-sm.',
      },
      {
        level: 'should',
        text: 'Show keyboard keys with .ml-kbd (0.75 em, --ml-tint-strong, --ml-radius-xs) and write them as they appear on the key: ⌘K, Ctrl + K, Esc.',
      },
      { level: 'should', text: 'Keep snippets under 25 lines; link to the full example for anything longer.' },
      { level: 'avoid', text: 'Screenshots of code, line numbers on short snippets, and more than five syntax colours.' },
    ],
    tables: [
      {
        title: 'Syntax colours',
        head: ['Token', 'Colour'],
        rows: [
          ['Text', '#E6EDF3'],
          ['Keyword', '#FF7B72'],
          ['String', '#A5D6FF'],
          ['Number, constant', '#79C0FF'],
          ['Comment', '#8B949E'],
        ],
      },
    ],
  },
  {
    id: 'tooltips',
    title: 'Tooltips and popovers',
    summary:
      'Tooltips name or briefly explain a control; popovers hold more, such as a map popup or a menu. Neither may hide information people need to finish a task.',
    rules: [
      {
        level: 'must',
        text: 'Tooltips are short (one line, no full stop), appear on hover after 400 ms and immediately on keyboard focus, stay open while the pointer is over them, and disappear on Escape (WCAG 1.4.13).',
      },
      {
        level: 'must',
        text: 'Tooltips are always default-dark (--ml-dark, --ml-gray-50 text, Inter Regular --ml-text-micro, 6 × 10 px padding, --ml-radius-sm). Popovers follow Surfaces: solid in the tone of the page, 14 × 16 px padding, --ml-radius-md, elevation 2, with an 8 px pointer at their anchor (centred, like a map popup’s tip).',
      },
      { level: 'must', text: 'Icon-only buttons get both an aria-label and a tooltip with the same words.' },
      {
        level: 'should',
        text: 'Place tooltips above the control, centred, 8 px away, with a 9 px diamond pointer in the tooltip’s fill and hairline, so it reads on any background; flip only when there is no room.',
      },
      {
        level: 'avoid',
        text: 'Tooltips on plain text, tooltips with links or buttons inside (use a popover), and the browser’s title attribute as the only explanation.',
      },
    ],
  },
  {
    id: 'menus',
    title: 'Dropdown menus',
    summary:
      'A dropdown menu offers a short list of actions or choices from one button, such as a base map style, a language or a download format. It opens under its button on a floating surface and closes as soon as a choice is made.',
    rules: [
      {
        level: 'must',
        text: 'Build it as a WAI-ARIA menu button: a <button> with aria-haspopup="menu" and aria-expanded, and a role="menu" list of menuitem (actions) or menuitemradio (one choice, with aria-checked).',
      },
      {
        level: 'must',
        text: 'Enter, Space or Arrow Down opens it and focuses the chosen item (Arrow Up the last); arrow keys move, Home and End jump, Enter or Space chooses, and Escape closes it and returns focus to the button. Tab and a click outside close it.',
      },
      {
        level: 'must',
        text: 'The menu takes the surface of its mode (default, glass or blue, light or dark), --ml-radius-md, 6 px padding and elevation 2, and opens 6 px below its button, left-aligned; it flips up only when there is no room.',
      },
      {
        level: 'must',
        text: 'The button names the current value (“Style: Positron”) and ends in a chevron that turns over while the menu is open. Items are 34 px tall, Inter Regular --ml-text-caption; the chosen one is Medium with a check mark, never colour alone.',
      },
      {
        level: 'should',
        text: 'Keep menus to two to seven items, in a meaningful order (most used first, or alphabetical); hover and keyboard focus share one highlight, a 9 % tint of the surface text.',
      },
      {
        level: 'should',
        text: 'Use a native <select> in forms, where the value is submitted, and a segmented control for two to five options that should stay visible.',
      },
      {
        level: 'avoid',
        text: 'Navigation hidden in a dropdown, menus inside menus, menus that open on hover alone, and long lists that need scrolling (use search instead).',
      },
    ],
  },
  {
    id: 'overlays',
    title: 'Dialogs and the command palette',
    summary:
      'Overlays interrupt, so they are rare, small and easy to leave. For menus that open from a button, see Dropdown menus.',
    rules: [
      {
        level: 'must',
        text: 'Dialogs trap focus, return it to the opener when closed, close on Escape and on the backdrop, and have a visible close button and a title.',
      },
      {
        level: 'must',
        text: 'The backdrop is --ml-navy-950 at 60% with a light blur; the dialog is --ml-bg with --ml-radius-xl and up to 560 px wide.',
      },
      {
        level: 'should',
        text: 'Open the site search with ⌘K / Ctrl + K and show results as a list grouped by type, with the first result highlighted.',
      },
      { level: 'avoid', text: 'Dialogs on page load, dialogs on top of dialogs, and newsletter or cookie pop-ups.' },
    ],
  },
  {
    id: 'feedback',
    title: 'Status, loading and empty states',
    summary: 'Tell people what is happening, what happened and what they can do next, in plain words.',
    rules: [
      {
        level: 'must',
        text: 'Confirm quick actions in place (“Copied” on the Copy button for 1.6 s) and announce them to screen readers with aria-live="polite".',
      },
      {
        level: 'must',
        text: 'Show map loading and map errors as Map loading and errors describes (MapLoader on MapFrame); this section covers everything else that loads or fails',
      },
      { level: 'must', text: 'Use --ml-success and --ml-danger for status, always with an icon or a word; never colour alone.' },
      {
        level: 'should',
        text: 'Empty and error pages say what is missing, why, and offer the next step (search, home, popular pages), like the 404 page.',
      },
      {
        level: 'avoid',
        text: 'Spinners for less than 300 ms, toasts for anything that needs a decision, and blaming the visitor (“You entered an invalid…”).',
      },
    ],
  },
  {
    id: 'lists',
    title: 'Lists',
    summary: 'Lists break up steps and sets of items so they can be scanned.',
    rules: [
      { level: 'must', text: 'Use numbered lists for steps people follow in order, and bullet lists for everything else.' },
      {
        level: 'must',
        text: 'Start each item the same way (all verbs, or all nouns) and keep items parallel in length; end items with a full stop only when they are full sentences.',
      },
      {
        level: 'should',
        text: 'Bullets are 6 px round markers in --ml-fg-muted, indented 20 px, with 8 px between items and Inter Regular at body size.',
      },
      { level: 'should', text: 'Keep lists to seven items or fewer; split longer ones under subheadings.' },
      {
        level: 'avoid',
        text: 'Nesting more than two levels, single-item lists, and lists of one-word items that would read better as a sentence.',
      },
    ],
  },
  {
    id: 'quotes',
    title: 'Quotes',
    summary: 'Quotes let users and contributors speak for the project. They are evidence, so they must be real.',
    rules: [
      {
        level: 'must',
        text: 'Quote real people only, word for word, with their name, role and organisation, and link to where they said it.',
      },
      {
        level: 'must',
        text: 'Set quotes in Inter Regular at --ml-text-lead (Alata only for a single display quote of 28 px or more), with curly quotation marks and a hanging opening mark.',
      },
      { level: 'should', text: 'Show one quote at a time; cut with an ellipsis (…) rather than paraphrasing.' },
      {
        level: 'avoid',
        text: 'Invented or composite quotes, quotes without a source link, and pull quotes that repeat the text beside them.',
      },
    ],
  },
  {
    id: 'notes',
    title: 'Notes and callouts',
    summary:
      'Callouts lift one piece of information out of the flow. There are six kinds, each with its own icon, label and colour: Note, Tip, Important and Warning for documentation and guides, and Error and Success for what happened after an action. The first five match GitHub’s Markdown alerts, so the docs and the site read the same.',
    rules: [
      {
        level: 'must',
        text: 'Use the Callout component (src/components/site/Callout) with a kind: note, tip, important, warning, error or success. Never build one by hand or pick colours for it.',
      },
      {
        level: 'must',
        text: 'Pick the kind by what the reader must do: Note to know, Tip to do better, Important to not miss, Warning to avoid harm (data loss, a breaking change, a security risk), Error for something that failed, Success for something that worked.',
      },
      {
        level: 'must',
        text: 'Every callout has its icon and a label (the kind’s name or a short title such as “Requires PostGIS 3”), so it reads without colour. The title is Semibold --ml-fg and the text --ml-fg-secondary, at --ml-text-small; the colour lives in the icon chip.',
      },
      {
        level: 'must',
        text: 'Layout: the card takes the kind’s colour softly (a 9 % fill over --ml-callout-base and a 1 px edge at 28 %), --ml-radius-md, 14 × 16 px padding, up to --ml-measure wide. The icon sits in a 28 px chip, the kind’s colour at 18 % with the icon in the colour itself; the title is Semibold --ml-fg and the text --ml-fg-secondary.',
      },
      {
        level: 'must',
        text: 'Static callouts are role="note". A callout that appears after an action uses live: errors are role="alert", the rest role="status". An error says what failed and what to do next (“Style failed to load. Check the URL, then retry.”).',
      },
      {
        level: 'should',
        text: 'Keep a callout to one to three sentences, place it right after the text it qualifies, and use at most one per screen; a link inside it is underlined in the callout’s text colour.',
      },
      {
        level: 'should',
        text: 'In Markdown (docs, READMEs) write the same kinds as GitHub alerts: > [!NOTE], > [!TIP], > [!IMPORTANT], > [!WARNING] and > [!CAUTION] for Error.',
      },
      {
        level: 'avoid',
        text: 'Callouts for marketing, stacked callouts, Warning for things that are only important, Error for validation the visitor can fix inline (show it on the field), and toasts for anything that needs a decision.',
      },
    ],
    table: {
      title: 'Callout kinds',
      head: ['Kind', 'Icon', 'Colour (light / dark)', 'Use for', 'Markdown'],
      rows: [
        ['Note', 'i in a circle', 'blue-500 / blue-300', 'Context the reader should know', '> [!NOTE]'],
        ['Tip', 'Light bulb', 'green-700 / green-300', 'A better or faster way', '> [!TIP]'],
        ['Important', 'Speech bubble with !', 'violet-700 / violet-300', 'A requirement that is easy to miss', '> [!IMPORTANT]'],
        ['Warning', 'Triangle with !', 'amber-700 / amber-300', 'Risk: data loss, breaking change, security', '> [!WARNING]'],
        ['Error', 'Octagon with ×', 'red-600 / red-300', 'Something failed, and how to recover', '> [!CAUTION]'],
        ['Success', 'Circle with ✓', 'green-700 / green-300', 'An action worked (live, after the action)', 'none'],
      ],
    },
  },
  {
    id: 'heroes',
    title: 'Heroes',
    summary:
      'Every page opens with one hero, and the site has five kinds: the home hero, the overview hero for the four sections, the product hero, the page hero for everything else, and the not-found hero. Pick by page, never by taste.',
    rules: [
      {
        level: 'must',
        text: 'Use the hero for the page: Hero on the home page only; OverviewHero on Products, Developers, Community and About; ProductHero on each product page; PageHero on every other page (brand, guidelines, news, roadmap, mission, imported content); the Null Island hero on the not-found page.',
      },
      {
        level: 'must',
        text: 'The hero holds the page’s only H1. Copy is an eyebrow (the section, two or three words), a headline that is a short statement ending in a full stop (a product hero uses the product name instead), and a lead of one or two sentences within --ml-measure.',
      },
      {
        level: 'must',
        text: 'At most three actions, one of them the main one (Buttons). Overview and product heroes carry two (“Get started”, “Docs”); page heroes carry one to three only when the page has a clear next step (a download, a sponsor link).',
      },
      {
        level: 'must',
        text: 'The hero sets the tone of the top menu: it carries data-theme and data-nav-theme. Home, overview and product heroes are dark; page heroes are light unless the page itself is dark (a decorative live map behind it).',
      },
      {
        level: 'must',
        text: 'A map in a hero is a real MapLibre map. Decorative maps are not interactive (interactive: false), say so in their label, keep their attribution, and stop moving under reduced motion. The home hero’s map tour carries a footnote that says it is live.',
      },
      {
        level: 'must',
        text: 'Text never sits on a busy part of a map or image: keep the copy over its quiet part, or give it a solid or darkened area behind, and hold 4.5:1 for every line.',
      },
      {
        level: 'should',
        text: 'Size: the home hero fills the first screen (100svh) with a scroll cue; overview and product heroes leave the top of their stage or visual in view, so the page reads as continuing; a page hero is compact, with the page’s content starting within the first screen.',
      },
      {
        level: 'should',
        text: 'Motion: the home hero is one continuous camera shot; an overview stage grows into place as it scrolls in; a product hero keeps its copy in place while its visual grows under it to fill the screen. All of it is scroll- or time-based, and static where scroll-driven animation or motion is not available.',
      },
      {
        level: 'should',
        text: 'Give a page hero a visual on the right only when it explains the page: the brand mark on Brand assets, the type specimen on the guidelines, the journey on About. Otherwise the hero is text only.',
      },
      {
        level: 'avoid',
        text: 'Carousels or video in heroes, stock or AI imagery, two heroes on a page, headlines that are slogans without a fact behind them, and more than three actions.',
      },
    ],
    table: {
      title: 'Hero types',
      head: ['Hero', 'Component', 'Used on', 'Layout', 'Tone', 'Visual', 'Motion'],
      rows: [
        [
          'Home',
          'Hero',
          'The home page',
          'Statement over a full-screen live map, scroll cue',
          'Dark',
          'Live globe camera tour (footnoted)',
          'One continuous shot; still under reduced motion',
        ],
        [
          'Overview',
          'OverviewHero',
          'Products, Developers, Community, About',
          'Centred statement and two actions over a wide stage',
          'Dark',
          'The section’s own live visual on the stage',
          'The stage grows into place on scroll',
        ],
        [
          'Product',
          'ProductHero',
          'Each product page',
          'Eyebrow, product name, tagline, two actions, visual below',
          'Dark',
          'The product’s art or live demo',
          'Copy stays; visual grows under it',
        ],
        [
          'Page',
          'PageHero',
          'Every other page',
          'Left-aligned title, lead and actions; optional visual right',
          'Light (or dark over a map)',
          'Only when it explains the page',
          'A short rise on load',
        ],
        [
          'Not found',
          'NullIsland',
          'The 404 page',
          'Message, search and popular pages over a globe',
          'Dark',
          'A live globe at Null Island, with a popup',
          'The camera lands once',
        ],
      ],
    },
  },
  {
    id: 'headers',
    title: 'Section headers',
    summary:
      'Every page opens with a page hero (PageHero) and every section with a section header (SectionHeader): an eyebrow, a heading and, where it helps, one lead sentence.',
    rules: [
      {
        level: 'must',
        text: 'Open the page with its hero (Heroes; PageHero sets the title in Alata, --ml-text-title) and each section with SectionHeader (an H2 in Alata, --ml-text-h2). The eyebrow above is Inter Semibold --ml-text-caption in --ml-accent, two or three words in sentence case.',
      },
      {
        level: 'must',
        text: 'A heading is a short statement that ends in a full stop (“Who we are and how we work.”); the lead below is one or two sentences in --ml-text-lead, --ml-fg-secondary, within --ml-measure.',
      },
      {
        level: 'should',
        text: 'Give a hero at most three buttons (one main action), and a visual on the right only when it explains the page. A scroll cue (ScrollCue) is only for full-screen heroes, hidden as soon as the page scrolls.',
      },
      {
        level: 'avoid',
        text: 'Two H1s, eyebrows that repeat the heading, headings in all caps, and hero images with no meaning.',
      },
    ],
  },
  {
    id: 'link-rows',
    title: 'Link rows',
    summary:
      'Link rows (LinkRows) list pages to go to: a title, one line of description and an arrow, in rows separated by hairlines. They are for lists of destinations, not for actions.',
    rules: [
      {
        level: 'must',
        text: 'The whole row is the link. The title is Inter Semibold --ml-text-h5, the description --ml-fg-secondary --ml-text-small, and the arrow (→, or ↗ when it leaves the site) moves 3 px on hover.',
      },
      {
        level: 'should',
        text: 'Use link rows for three to ten destinations; use cards for two or three that need art, and a plain list for more than ten. A repository line (RepoLine) adds live GitHub facts (stars, latest release, licence) under a product.',
      },
      { level: 'avoid', text: 'Buttons inside rows, rows without a description, and mixing rows and cards in one list.' },
    ],
  },
  {
    id: 'switches',
    title: 'Switches',
    summary: 'A switch turns one setting on or off at once, with no Save button: 3D buildings, labels, terrain.',
    rules: [
      {
        level: 'must',
        text: 'Build it as a <button role="switch" aria-checked>, with a visible label beside it that names the setting, not the state (“Labels”, not “Show labels”).',
      },
      {
        level: 'must',
        text: 'Use .ml-toggle: a 22 × 38 px track, --ml-radius-pill, with a white 18 px knob. Off is the --ml-tint-strong track with the knob to the left; on is the --ml-accent track with the knob to the right, and the label beside it reads the state. It moves in --ml-duration-fast and is 40 % opacity when unavailable.',
      },
      { level: 'should', text: 'Use a switch when the change applies at once; use a checkbox inside forms that are submitted.' },
      {
        level: 'avoid',
        text: 'Switches that need confirmation, two switches for one setting, and on and off labels inside the track.',
      },
    ],
  },
  {
    id: 'accordion',
    title: 'Accordion',
    summary:
      'An accordion shows a list of headings and opens the details of one of them in place, like the Live examples on the home page. It keeps long lists scannable.',
    rules: [
      {
        level: 'must',
        text: 'Each heading is a <button aria-expanded aria-controls> that opens its panel (role="region", labelled by the button). Enter and Space toggle it; Tab moves between headings; the panel content is reachable by keyboard when open.',
      },
      {
        level: 'must',
        text: 'Rows are 48 px tall at least: an optional number in JetBrains Mono --ml-fg-muted, the title in Inter Medium, an optional tag, and a 14 px chevron on the right that turns over when the row is open. The open row sits on --ml-bg-subtle.',
      },
      {
        level: 'should',
        text: 'Open one row at a time when the open row drives something else (the Live examples map); allow several in FAQs and settings. Open the first row by default only when it is the most useful.',
      },
      {
        level: 'avoid',
        text: 'Hiding the only important content in a closed row, nesting accordions, and accordions for two items (show both).',
      },
    ],
  },
  {
    id: 'breadcrumbs',
    title: 'Breadcrumbs',
    summary:
      'Breadcrumbs show where a page sits, on every page two or more levels deep: About / Roadmap / MapLibre GL JS. They take the place of the eyebrow, so they cost no height.',
    rules: [
      {
        level: 'must',
        text: 'Use the Breadcrumbs component: <nav aria-label="Breadcrumb"> with an ordered list, “/” separators drawn in CSS, Inter --ml-text-caption in --ml-fg-muted. Parent links are --ml-fg-secondary and turn --ml-accent on hover; the current page ends the trail in --ml-accent, with aria-current="page".',
      },
      {
        level: 'must',
        text: 'Start at the top-level section (About, Developers, Community) and list every level down to this page. On a news post the trail ends at the post’s category, because the title follows directly below.',
      },
      { level: 'should', text: 'Put breadcrumbs where the eyebrow would be, directly above the page title.' },
      {
        level: 'avoid',
        text: 'Breadcrumbs on top-level pages, chevron icons as separators, and an eyebrow as well as breadcrumbs.',
      },
    ],
  },
  {
    id: 'footer',
    title: 'Footer',
    summary:
      'The footer closes every page: five groups of links (Products, Developers, Community, Sponsor, About), the logo with the social links, and the licence line.',
    rules: [
      {
        level: 'must',
        text: 'The footer is the same on every page (Footer). It continues the last section above it: dark after a dark section, Paper grey after a Paper one, White after a White one, with the matching logo. The footnotes strip takes the same tone, so footnotes and footer read as one block.',
      },
      {
        level: 'must',
        text: 'Every page appears once, in the group of its section; social channels sit on the logo line rather than in a group of their own. Group titles are Inter Semibold, links Inter Regular in --ml-fg-secondary, each at least 24 px tall.',
      },
      {
        level: 'must',
        text: 'It ends with the licence line (each project’s own licence, the Charter) and the data credits the site needs; footnotes, when a page has them, sit directly above it.',
      },
      {
        level: 'avoid',
        text: 'Page-specific links in the footer, the same page under two groups, and a second navigation that differs from the top menu.',
      },
    ],
  },
  {
    id: 'people',
    title: 'Avatars and people',
    summary: 'People appear as round avatars with their name, in people grids (the board, the team) and on news posts.',
    rules: [
      {
        level: 'must',
        text: 'Avatars (Avatar) are round, 32, 40, 48 or 96 px, with alt="" when the name is shown beside them. Without a photo they show the person’s initials on --ml-bg-subtle, never a stock silhouette.',
      },
      {
        level: 'must',
        text: 'Show real people only, with their name and role as they gave them, and link to their own page or profile.',
      },
      { level: 'avoid', text: 'Square or cut-out avatars, borders in colour, and photos used without permission.' },
    ],
  },
  {
    id: 'logo-walls',
    title: 'Logo walls',
    summary: 'Logo walls show sponsors and users: the official logos, in one neutral colour, at equal weight, in tiers.',
    rules: [
      {
        level: 'must',
        text: 'Use each organisation’s official logo in a single neutral grey that turns to full colour on hover or focus, in cells of equal size, with written permission for any logo wall.',
      },
      {
        level: 'must',
        text: 'Tiers (Gold, Silver) are labelled like a section: the tier in Inter Semibold --ml-text-small, the count in --ml-fg-muted, and a hairline. Gold logos get larger cells; never more decoration.',
      },
      {
        level: 'should',
        text: 'Shuffle the order within a tier on each visit, so no sponsor is always first, and link each logo to the sponsor with rel="sponsored".',
      },
      { level: 'avoid', text: 'Recoloured or redrawn logos, logos of different visual weight, and logo carousels.' },
    ],
  },
  {
    id: 'stats',
    title: 'Stats',
    summary:
      'A stat strip (StatStrip) gives a few key figures at a glance, each with a short label and, where possible, a link to its source.',
    rules: [
      {
        level: 'must',
        text: 'Every figure is real and sourced: counted from the site’s data, fetched live (and marked live), or linked to where it comes from. Never round up or invent a number.',
      },
      {
        level: 'must',
        text: 'The figure is Alata at --ml-text-h2 (it is display type), the label Inter Regular --ml-text-small in --ml-fg-secondary, three to six items in one row.',
      },
      { level: 'avoid', text: 'Animated counters, figures without labels, and decimals that suggest false precision.' },
    ],
  },
  {
    id: 'progress',
    title: 'Steps and progress',
    summary:
      'Progress shows how far something has come: a stacked status bar (the roadmap), numbered steps (a quickstart), or a determinate loader while something builds.',
    rules: [
      {
        level: 'must',
        text: 'A status bar stacks one segment per status in proportion, with a legend that gives each status a word, its count and its share. The status colours are the palette’s; colour is never the only signal.',
      },
      {
        level: 'must',
        text: 'Numbered steps use an <ol>: done steps show a check, the current one is Semibold --ml-fg, the rest --ml-fg-muted. Keep the step labels to verbs: “Install the package”.',
      },
      {
        level: 'should',
        text: 'Use a determinate bar only when the share is known (MapLoader progress); otherwise show the loader alone.',
      },
      { level: 'avoid', text: 'Progress bars that jump backwards, percentages without a total, and more than seven steps.' },
    ],
  },
  {
    id: 'timeline',
    title: 'Timeline',
    summary: 'A timeline lists dated events in order, like the milestones on the mission page.',
    rules: [
      {
        level: 'must',
        text: 'Use an <ol> with a <time> for each date (JetBrains Mono --ml-text-caption, --ml-fg-muted), a heading for the event (Inter Semibold) and one sentence below. A 2 px --ml-border line joins the events, with a 12 px dot at each.',
      },
      { level: 'should', text: 'Order from oldest to newest, and link an event to its announcement when there is one.' },
      {
        level: 'avoid',
        text: 'Events without dates, future plans in a history timeline (use the roadmap), and horizontal timelines on phones.',
      },
    ],
  },
  {
    id: 'carousels',
    title: 'Carousels and marquees',
    summary:
      'A carousel shows one item at a time from a short set, like the quotes from teams who switched; a marquee scrolls a row of logos or chips slowly.',
    rules: [
      {
        level: 'must',
        text: 'A carousel has visible previous and next buttons and dots (each a button with a label), pauses on hover and focus, and does not move under reduced motion. While it auto-advances it uses aria-live="off".',
      },
      {
        level: 'must',
        text: 'A marquee is decoration on top of content that is also available as a list: it pauses on hover, stops under reduced motion and is hidden from screen readers (aria-hidden), with the list given once.',
      },
      { level: 'should', text: 'Advance a carousel every 6 to 8 s, and show three to six items.' },
      { level: 'avoid', text: 'Carousels for content people must read, carousels of carousels, and fast marquees.' },
    ],
  },
  {
    id: 'footnotes',
    title: 'Footnotes',
    summary:
      'Footnotes give the source of a claim without breaking the sentence: a small number that links to the note at the foot of the page.',
    rules: [
      {
        level: 'must',
        text: 'Mark the claim with FootnoteRef (a superscript number, Inter Semibold 0.75 em, --ml-accent, with an aria-label “Note n: sources and details”); list the notes with Footnotes, numbered in the order they appear, directly above the footer.',
      },
      {
        level: 'must',
        text: 'A note names the source and links to it; data credits and live sources (“fetched from GitHub when the page loads”) are notes too.',
      },
      {
        level: 'avoid',
        text: 'Footnotes that hold important information, more than one marker on a sentence, and notes without a source.',
      },
    ],
  },
];
