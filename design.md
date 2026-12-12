# YieldToolkit — Design System & Foundation

**Version:** 1.0 (Step 1)  
**Brand:** YieldToolkit · yieldtoolkit.com  
**Product posture:** calm, transparent financial utility. Every visual choice should help an investor verify an assumption or read a number.

---

## 1. Design directions

### Direction A — **Measured Ledger** (selected)

- **Palette:** warm chalk (`#F6F7F2`), white paper (`#FFFFFF`), near-black pine ink (`#17221B`), deep portfolio green (`#145C41`), restrained ledger ochre (`#975818`). Dark mode is green-black (`#0F1512`) with mint-sage data accents (`#79CBA3`), never pure black or neon.
- **Typography:** **Newsreader Variable** for editorial display headings; **Inter Variable** for UI, forms, tables, and body copy. All numerals use lining, tabular figures.
- **Layout:** a 12-column, max-1200px editorial grid; asymmetric hero with a ruled “income statement” specimen; tool collections presented as a numbered directory rather than floating marketing cards. Fine horizontal rules, visible labels, generous reading widths.
- **Mood:** an analyst’s clean notebook crossed with a modern brokerage statement—quietly confident, exact, and durable.

### Direction B — **Civic Terminal**

- **Palette:** cool porcelain (`#F4F7F8`), deep navy (`#102331`), functional teal (`#007B72`), signal blue (`#246B8E`), crisp steel borders (`#C8D4D9`). Dark mode uses midnight navy (`#0B1720`) and pale cyan (`#72D5CB`).
- **Typography:** **IBM Plex Sans** for headings/body and **IBM Plex Mono** for figures, field suffixes, and formula annotations.
- **Layout:** compact data workspace, left-aligned tool rail, high-density tables, square 6px corners, sticky summary columns, compact overline metadata.
- **Mood:** precise, technical, institutional. Excellent for power users, but visually colder and more intimidating for first-time dividend investors.

### Direction C — **Household Field Guide**

- **Palette:** warm oat (`#FBF5E9`), espresso (`#302820`), terracotta (`#A94E32`), olive (`#657044`), pale sand panels (`#F0E5D2`). Dark mode uses cocoa (`#1D1916`) and muted apricot (`#E3A283`).
- **Typography:** **Lora** for friendly literary headings with **Source Sans 3** for readable body and form copy.
- **Layout:** wide worksheet sections, soft 16px corners, handout-like numbered steps, warm callouts, generous whitespace, simplified visual vocabulary.
- **Mood:** human, encouraging, and approachable. Strong for beginner education, but less suited to a dense 15-calculator utility where numerical authority matters most.

### Selected direction + 3-line rationale

**Measured Ledger** earns trust through statement-like hierarchy, explicit labels, and conservative financial color rather than promotional visual effects.  
Newsreader gives long-form headings a recognizable editorial voice while Inter and tabular figures keep dense inputs and results exceptionally readable.  
The ruled directory, income-statement hero specimen, and warm paper/pine palette avoid the familiar AI gradient-plus-floating-card template.

---

## 2. Design tokens

Tokens are implemented in `src/styles/tokens.css` and consumed semantically. Components must not hard-code palette values, except the static social-sharing image and favicon source artwork.

### 2.1 Primitive color scales

| Step | Pine | Warm neutral | Ochre |
|---|---|---|---|
| 50 | `#EFF7F2` | `#FAFBF8` | `#FCF5E9` |
| 100 | `#DCEEE4` | `#F6F7F2` | `#F4E3C4` |
| 200 | `#B9DCC9` | `#E9EDE5` | `#E5C28A` |
| 300 | `#8CC5A7` | `#D5DCD2` | `#CE974B` |
| 400 | `#57A780` | `#AAB8AC` | `#AD7228` |
| 500 | `#2D8460` | `#7B8A7E` | `#975818` |
| 600 | `#1B6D4C` | `#5E6D61` | `#7A4412` |
| 700 | `#145C41` | `#435247` | `#5D340F` |
| 800 | `#104632` | `#2C392F` | `#45270D` |
| 900 | `#0D3427` | `#17221B` | `#301C0B` |
| 950 | `#081F17` | `#0F1512` | `#1E1208` |

Additional functional primitives: slate blue `#356A80` (secondary series), brick `#A84438` (light error), soft red `#F2A398` (dark error), and positive green inherits Pine 700/300 by theme.

### 2.2 Semantic color tokens

| Token | Light | Dark | Intended use |
|---|---|---|---|
| `--color-bg` | `#F6F7F2` | `#0F1512` | Page canvas |
| `--color-surface` | `#FFFFFF` | `#151D18` | Forms, panels, dropdowns |
| `--color-surface-raised` | `#FFFFFF` | `#1B251F` | Elevated popovers |
| `--color-surface-subtle` | `#EEF1E9` | `#111A15` | Sunken wells, code/formula strips |
| `--color-text` | `#17221B` | `#EDF3ED` | Primary text |
| `--color-text-muted` | `#526057` | `#AAB8AD` | Supporting text (AA body contrast) |
| `--color-text-subtle` | `#647166` | `#8F9F93` | Metadata (AA on page canvas in both modes) |
| `--color-border` | `#D5DCD2` | `#303F35` | Default decorative 1px rules |
| `--color-border-strong` | `#AAB8AC` | `#506356` | Emphasized decorative rules and specimen framing |
| `--color-control-border` | `#748475` | `#718477` | Form control boundaries (≥3:1 on input surfaces) |
| `--color-accent` | `#145C41` | `#79CBA3` | Primary actions and active state |
| `--color-accent-hover` | `#0E4732` | `#9ADBBB` | Hover/active actions |
| `--color-accent-soft` | `#E2EFE7` | `#1D382A` | Selected backgrounds and badges |
| `--color-accent-ink` | `#104632` | `#92D7B4` | Accent text on neutral surfaces |
| `--color-on-accent` | `#FFFFFF` | `#0B2419` | Text/icon on primary accent fill |
| `--color-ochre` | `#875018` | `#E3AE68` | Secondary series, editorial annotation |
| `--color-focus` | `#9A5A16` | `#F0BD78` | 3px keyboard focus ring |
| `--color-error` | `#9E352B` | `#F2A398` | Validation and destructive states |
| `--color-error-soft` | `#FBEAE6` | `#3A211E` | Error message background |
| `--color-success` | `#145C41` | `#79CBA3` | Positive deltas (always paired with text/icon) |
| `--color-chart-1` | `#145C41` | `#79CBA3` | Primary chart series |
| `--color-chart-2` | `#975818` | `#E3AE68` | Secondary chart series |
| `--color-chart-3` | `#356A80` | `#86BCD0` | Tertiary chart series |
| `--color-chart-4` | `#725E50` | `#C3AA96` | Quaternary chart series |
| `--color-guide-bg` | `#123D2D` | `#182D23` | Editorial guide band |
| `--color-guide-text` | `#F6F7F2` | `#F0F5EF` | Text on guide band |
| `--color-guide-muted` | `#C6D8CD` | `#B9CEC0` | Supporting text on guide band |

**Contrast policy:** body text ≥4.5:1; large text and meaningful graphic boundaries ≥3:1; focus indicators ≥3:1 against adjacent colors. Muted text is never placed on accent-soft without a contrast check. Color never carries financial meaning alone.

### 2.3 Typography

| Token | Size / line height | Weight / face | Usage |
|---|---|---|---|
| `--text-xs` | `0.75rem / 1rem` | Inter 600 | Overlines, table metadata |
| `--text-sm` | `0.875rem / 1.25rem` | Inter 400–600 | Secondary nav, captions |
| `--text-base` | `1rem / 1.5rem` | Inter 400 | Body, inputs |
| `--text-lg` | `1.125rem / 1.75rem` | Inter 400 | Lead paragraphs |
| `--text-xl` | `1.25rem / 1.5rem` | Inter 600 | Card/tool titles |
| `--text-2xl` | `clamp(1.375rem, 2vw, 1.625rem) / 1.2` | Newsreader 550 | Subsection titles |
| `--text-3xl` | `clamp(1.75rem, 3vw, 2.25rem) / 1.12` | Newsreader 550 | Section headings |
| `--text-4xl` | `clamp(2.25rem, 4vw, 3.5rem) / 1.04` | Newsreader 550 | Inner-page hero |
| `--text-5xl` | `clamp(2.65rem, 5.2vw, 4.5rem) / 0.98` | Newsreader 550 | Homepage display |

- **Heading family:** `'Newsreader Variable', Georgia, 'Times New Roman', serif`; `font-optical-sizing: auto`; letter-spacing `-0.025em` at display sizes. No faux italic required.
- **Body/UI family:** `'Inter Variable', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif`.
- **All numbers:** `font-variant-numeric: tabular-nums lining-nums; font-feature-settings: 'tnum' 1, 'lnum' 1;` inherited from `body`, including dates, step indices, form values, chart labels, and currency.
- **Reading measure:** prose `max-width: 68ch`; calculator labels `max-width: 42ch`.
- **Self-hosting:** Fontsource npm packages bundled by Astro; WOFF2 served from same-origin `/_astro/`. No Google Fonts or CDN stylesheet.

### 2.4 Spacing, layout, radius, borders, shadows

| Group | Tokens |
|---|---|
| Spacing (4px base) | `--space-1: .25rem`; `--space-2: .5rem`; `--space-3: .75rem`; `--space-4: 1rem`; `--space-5: 1.25rem`; `--space-6: 1.5rem`; `--space-8: 2rem`; `--space-10: 2.5rem`; `--space-12: 3rem`; `--space-16: 4rem`; `--space-20: 5rem`; `--space-24: 6rem`; `--space-32: 8rem` |
| Layout | `--container: 75rem` (1200px); `--container-wide: 80rem`; `--gutter: clamp(1rem, 4vw, 2.5rem)`; 12 columns at ≥1024px |
| Radius | `--radius-xs: 4px` (tags); `--radius-sm: 6px` (inputs); `--radius-md: 10px` (buttons/panels); `--radius-lg: 14px` (major panels); `--radius-xl: 20px` (reserved); `--radius-pill: 999px` (status dots/pills only) |
| Border | `--border-thin: 1px`; `--border-strong: 2px`; default `--color-border`; inputs `--color-control-border` (3:1 minimum) |
| Shadow | `--shadow-sm: 0 1px 2px rgb(16 31 23 / .05)`; `--shadow-md: 0 12px 32px -16px rgb(16 31 23 / .18)`; `--shadow-lg: 0 24px 64px -24px rgb(8 31 23 / .28)`; dark mode uses stronger black alpha |
| Motion | `--duration-fast: 120ms`; `--duration-normal: 200ms`; easing `cubic-bezier(.2,0,0,1)`; disabled under `prefers-reduced-motion` |
| Z-index | base `0`; sticky header `40`; dropdown `50`; mobile menu `45`; skip link `100` |

**Responsive behavior:** mobile-first; key breakpoints 480px, 768px, 1024px, 1280px. Tested range 320–1920px. All grids use `minmax(0, 1fr)` and all grid/flex children can shrink. Minimum interactive target is 44×44 CSS px.

---

## 3. Component specifications

### Header / navigation

- Sticky 72px desktop / 64px mobile header with a solid/translucent semantic surface and bottom rule.
- Left: linked inline-SVG wordmark with accessible `aria-label="YieldToolkit home"`.
- Desktop ≥1024px: native `details` **Tools (15)** mega-menu in three five-item groups, **Guides** menu with both guide URLs, **About**, then theme toggle.
- Mobile <1024px: 44px menu button + theme toggle; full-height, scrollable navigation panel with collapsible tool/guide groups.
- Enhancement script closes menus on Escape/outside click, restores summary focus, resets mobile state at desktop breakpoint, and locks body scroll only while mobile navigation is open.
- Keyboard focus is always visible; navigation remains usable without hover.

### Tool form (specification for Steps 2–8; no logic in Step 1)

- Two-column desktop workspace: form column `minmax(0, 7fr)` and sticky result column `minmax(320px, 5fr)`; single column below 1024px with primary summary directly after the form.
- Form sections use `<fieldset>` + visible `<legend>` for initial position, contributions, growth, and timeline.
- Every input has a persistent `<label for>`, optional hint linked by `aria-describedby`, 48px minimum height, 16px font size on mobile, and an affixed unit (`$`, `%`, `years`) that is never the only label.
- Currency inputs default to USD and use plain decimal input modes; no currency conversion. Advanced assumptions live in a native disclosure element.
- Inline errors use text + icon, `role="alert"`, `aria-invalid="true"`, and focus moves to the first invalid field on submit. Never clear valid user input on error.
- Primary button is full-width on mobile; Reset is a lower-emphasis text/outline action with confirmation when inputs are non-default.

### Result panel

- Clear heading and “Illustrative estimate” label; primary answer is a large tabular currency figure with time basis (e.g. “estimated annual dividend income”).
- Key metrics use a two-column definition list with aligned labels and right-aligned tabular values; never rely on horizontal scrolling for the core answer.
- Breakdown table has `<caption>`, scoped column headers, right-aligned numeric cells, and an optional chart whose exact values remain available in the table.
- Assumption/formula note sits below results; chart colors meet 3:1 non-text contrast and always have a direct/ patterned alternative.
- Result updates have a polite live region; avoid announcing every keystroke. Empty state explains the next action, not a fake zero result.

### FAQ accordion

- Native `<details>` / `<summary>`; 52px minimum summary target, visible question text, 20px plus/minus SVG icon.
- Independent disclosures (no forced single-open behavior), keyboard native, content remains present in static HTML for SEO.
- 1px separators instead of individual floating cards; answer measure 68ch.

### Footer

- Full sitemap: all 15 tool links in two topical columns, both guides + FAQ, and Home/About/Contact/Privacy/Terms in Company.
- Brand column repeats the wordmark and one-sentence client-side privacy proposition.
- Bottom rule carries exactly: **Not financial advice · Educational only · © YieldToolkit**.
- 44px minimum link targets on touch layouts; linear DOM order matches visual reading order.

### Ad-slot placeholder (AdSense-ready)

- `AdSlot.astro` reserves dimensions with `min-height` and `contain` to prevent CLS; horizontal leaderboards collapse to a modest reserved block on mobile.
- Semantic `<aside aria-label="Advertisement">`; subtle 9px uppercase “Advertisement” disclosure; no fake ad creative.
- Slots never interrupt a form or separate a result heading from its value. No ad script, network call, or real AdSense ID in Step 1.

### Theme toggle

- 44×44px button with inline sun/moon SVG, dynamic accessible name (“Switch to dark/light theme”), and `aria-pressed` reflecting dark state.
- Pre-paint inline bootstrap reads `yieldtoolkit-theme` (`light` or `dark`) from `localStorage`; first visit resolves `prefers-color-scheme`.
- Manual choice persists. If no manual choice exists, a `matchMedia` listener follows OS theme changes. No flash-of-wrong-theme and no third “system” theme mode.

### Breadcrumbs

- `<nav aria-label="Breadcrumb">` with an ordered list, `/` separators hidden from assistive technology, and `aria-current="page"` on the final item.
- Home is always first; current page is plain text rather than a redundant link.
- Emits matching `BreadcrumbList` JSON-LD. Hidden on the homepage; shown below the header on tools, guides, and utility pages.

---

## 4. Brand assets

### Inline-SVG wordmark

The production component (`src/components/Logo.astro`) inlines this structure so colors inherit semantic theme tokens and no image request is required. The three ascending bars communicate growing distributions without using a leaf cliché.

```html
<svg viewBox="0 0 174 36" width="174" height="36" role="img" aria-label="YieldToolkit">
  <rect class="logo__badge" x="1" y="2" width="32" height="32" rx="8" />
  <path class="logo__bars" d="M10 25v-6m7 6V14m7 11V9" />
  <text class="logo__text" x="43" y="24.5" font-size="18.5" letter-spacing="-0.55">YieldToolkit</text>
</svg>
```

CSS: `.logo__badge { fill: var(--logo-mark-bg) }`, `.logo__bars { stroke: var(--logo-mark-ink); stroke-width: 3; stroke-linecap: round }`, `.logo__text { fill: var(--color-text); font-family: var(--font-sans); font-weight: 650 }`.

### Favicon set

All files live in `public/` and are linked in `BaseLayout.astro`:

- `favicon.svg` — scalable three-bar mark, prefers-color-scheme aware.
- `favicon-16x16.png`, `favicon-32x32.png` — browser fallbacks.
- `apple-touch-icon.png` — 180×180 with safe-area padding and opaque pine background.
- `icon-192.png`, `icon-512.png` — installable maskable-safe icons.
- `site.webmanifest` — name, short name, light/dark-compatible brand colors, `display: standalone`.

---

## 5. Homepage visual composition

1. **Hero:** left value proposition and two direct actions; right static quarterly-dividend “income snapshot” explicitly labelled illustrative (not a calculator). Ruled trust strip spans both columns.
2. **How it works:** three numbered columns separated by rules—choose a goal, enter assumptions, read the breakdown.
3. **Featured calculator index:** six frequently relevant tools in a two-column numbered directory, using shared rules rather than detached marketing cards.
4. **Method / privacy note:** compact statement of transparent formulas, browser-only execution, and USD defaults.
5. **Field guides:** deep-pine editorial band linking both guide URLs with descriptive summaries.
6. **Footer:** complete 23-URL sitemap and educational disclaimer.

No invented audience counts, testimonials, live market data, ticker prices, or calculator logic appear in this step.
