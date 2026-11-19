The Tech Marketer is a technology and marketing news publication with a library of white papers. It should read like a serious publisher: dense, calm, fast, and clear about who wrote what. Design for a reader on a phone first, then widen.

## Brand

- Call it **The Tech Marketer** in running text. Its tagline is "Bridging worlds. Your ally in digital excellence."
- Build every page from flat fills, hairline rules and type. Use no gradients, glows, glass blur, drop shadows (except `shadow-menu`), emoji, illustrations of people, or decorative shapes.
- The brand blue is `brand-blue`. Use it for fills, section rules and large marks. Use `action` for anything the reader reads or taps, because `brand-blue` is only 3.9:1 against white.
- The lime of the wordmark outline is `highlight`. Use it in one place: the small Breaking or New tag, with `on-highlight` text. Never let it become a second brand colour.
- Dark mode is neutral. `paper` is a near-black with no blue cast. Blue appears only in `action`, `brand-blue` and `blue-tint`.

## Logo

- Use `assets/Logos/ttm-main-logo.png` (437 × 114, transparent). Keep clear space of one tagline height on all sides and never recolour, stretch, outline or add effects.
- Height: 38px in the mobile header, 44px at 960px and up. Never below 32px.
- In dark mode the wordmark's black tagline disappears. Place the logo on a white plate: `background:#ffffff`, `padding:3px 8px`, `radius-md`. A true dark-mode logo is an open item.
- Colours were sampled from the files: the wordmark blue is about `#2a8acc` and its outline `#deea36`; the Market Wavegen mark's blue is about `#0086d2`, and its purple `#302478` is not used here.

## Colour

- Page: `paper`. Raised blocks: `surface`. Hover fills: `surface-2`. Between stories and sections: a 1px `rule`.
- Text: `ink` for headlines and body, `ink-muted` for bylines, dates and captions.
- Links, kickers and the primary button: `action`, hover `action-hover`, text on the fill `on-action`.
- Control outlines (inputs, checkboxes, secondary buttons): `border-strong`, never `rule`.
- Key takeaways box: `blue-tint` background with `ink` text.
- Breaking tag: `breaking` fill with `on-breaking` text. This colour is an addition to the logo palette.
- Meet 4.5:1 for all text in both themes and 3:1 for icons, outlines and focus rings. The focus ring is a 2px solid `action` with a 2px offset.

## Typography

- Headlines and article body: **Source Serif 4**, in `headline-*`, `dek`, `article-body`, `article-h2` and `pull-quote`.
- Menus, kickers, bylines, dates, buttons and forms: **Libre Franklin**, in `nav`, `kicker`, `byline`, `meta`, `button` and `ui-body`.
- This pairing follows how large publishers work: a serif for reading and a neutral grotesque for the interface. Licensed faces such as Cheltenham or Guardian Egyptian are not available, so these are the closest free equivalents. Both load from Google Fonts.
- Mobile scale: lead and article headline `headline-md`, rows `headline-xs`, body `article-body` at 18px. Desktop scale: lead `headline-xl`, article `headline-lg`, cards `headline-sm`.
- Set kickers in capitals with `action`. Use sentence case for headlines and never all caps. Keep article text to 680px (`reading-width`).

## Layout and structure

- Mobile first. One column, a 16px gutter (`space-4`), a 24px gutter (`space-5`) from 700px, and a maximum width of `content-max`.
- Home page order: header, lead story with Top headlines at 960px and up, Latest rows, topic sections, White Papers strip, newsletter, footer. At 960px the page becomes a main column plus a `sidebar-width` rail.
- Separate stories with a 1px `rule`, not with boxes. Put a 2px `ink` rule above each section title.
- Story rows: text left, a 104px (mobile) or 160px (desktop) thumbnail right, 16:10.
- Article order: breadcrumb, kicker, headline, dek, byline, hero image with caption, key takeaways, text with table of contents, FAQ, author box, newsletter, related stories.
- Corners are square (`radius-none`) except buttons and inputs (`radius-md`) and author photos (`radius-round`).

## Components

Header, MobileMenu, LeadStory, StoryRow, ArticleHeader and Button have live previews. Each has a guideline file; read it before building that part. Menu items mirror the live site: Home, Technology, Entertainment (Memes, Quiz), Marketing, Politics, Visionary Vault (Whitepaper).

## White papers and forms

- White-paper posts carry a MetForm lead form that only works on WordPress, so a white-paper card links to the WordPress page. Its button reads "Get the white paper".
- Do not draw a lead form in this design system. Link to the WordPress page that holds it.

## Imagery

- Story images are 16:9 photographs or the publisher's own cover art, cropped square-cornered, with `object-fit: cover`.
- Never place text over a photo. Captions go below in `meta`.
- Provide alt text for every informative image; decorative images get `alt=""`.

## Do not

- Do not use gradients, shadows on cards, rounded pill chips, emoji, stock handshake photos or Inter, Poppins and similar generic UI faces.
- Do not use `brand-blue` for small text on white, or `highlight` as text.
- Do not centre long headlines or body text.
