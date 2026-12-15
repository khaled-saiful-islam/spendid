---
name: Spendid
description: Safe to spend today, at a glance. Grouped white cards on a quiet grey ground, one blue, real numbers.
colors:
  ground: "#f2f2f7"
  surface: "#ffffff"
  surface-2: "#f0f0f4"
  ink: "#0b0b0f"
  ink-soft: "#55555f"
  ink-faint: "#68686f"
  line: "#e5e5ea"
  accent: "#2563eb"
  accent-deep: "#1d4ed8"
  accent-soft: "#eef3ff"
  safe: "#13703a"
  warn: "#8f5206"
  over: "#c4242d"
  chart-1: "#2563eb"
  chart-2: "#6890ec"
  chart-grid: "#ececf1"
  coin: "#f5b53d"
  coin-ink: "#2a1a05"
  dark-ground: "#000000"
  dark-surface: "#1c1c1e"
  dark-surface-2: "#2c2c2e"
  dark-ink: "#f5f5f7"
  dark-ink-soft: "#b0b0b7"
  dark-ink-faint: "#98989f"
  dark-line: "#2f2f33"
  dark-accent: "#4c8dff"
  dark-accent-soft: "#14254a"
  dark-safe: "#30d158"
  dark-warn: "#ffb340"
  dark-over: "#ff6961"
typography:
  display:
    fontFamily: "-apple-system, BlinkMacSystemFont, SF Pro Display, Segoe UI, Roboto, Helvetica Neue, Arial, sans-serif"
    fontSize: "clamp(2.6rem, 12vw, 3.3rem)"
    fontWeight: 700
    lineHeight: 1.05
    letterSpacing: "-0.03em"
    fontFeature: "tnum"
  headline:
    fontFamily: "-apple-system, BlinkMacSystemFont, SF Pro Display, Segoe UI, Roboto, Helvetica Neue, Arial, sans-serif"
    fontSize: "1.85rem"
    fontWeight: 700
    lineHeight: 1.25
    letterSpacing: "-0.022em"
  title:
    fontFamily: "-apple-system, BlinkMacSystemFont, SF Pro Display, Segoe UI, Roboto, Helvetica Neue, Arial, sans-serif"
    fontSize: "1.2rem"
    fontWeight: 600
    lineHeight: 1.25
    letterSpacing: "-0.01em"
  card-title:
    fontFamily: "-apple-system, BlinkMacSystemFont, SF Pro Text, Segoe UI, Roboto, Helvetica Neue, Arial, sans-serif"
    fontSize: "1.05rem"
    fontWeight: 600
  body:
    fontFamily: "-apple-system, BlinkMacSystemFont, SF Pro Text, Segoe UI, Roboto, Helvetica Neue, Arial, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.5
  body-secondary:
    fontFamily: "-apple-system, BlinkMacSystemFont, SF Pro Text, Segoe UI, Roboto, Helvetica Neue, Arial, sans-serif"
    fontSize: "0.92rem"
    fontWeight: 400
    lineHeight: 1.375
  meta:
    fontFamily: "-apple-system, BlinkMacSystemFont, SF Pro Text, Segoe UI, Roboto, Helvetica Neue, Arial, sans-serif"
    fontSize: "0.84rem"
    fontWeight: 400
  label:
    fontFamily: "-apple-system, BlinkMacSystemFont, SF Pro Text, Segoe UI, Roboto, Helvetica Neue, Arial, sans-serif"
    fontSize: "0.78rem"
    fontWeight: 500
rounded:
  panel: "20px"
  tile: "14px"
  full: "9999px"
spacing:
  row-x: "16px"
  row-y: "12px"
  card: "20px"
  stack-tight: "10px"
  stack: "16px"
  section: "24px"
components:
  button-primary:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.surface}"
    rounded: "{rounded.full}"
    padding: "0 20px"
    height: "44px"
  button-primary-hover:
    backgroundColor: "{colors.accent-deep}"
  button-ink:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.ground}"
    rounded: "{rounded.full}"
    padding: "0 20px"
    height: "44px"
  button-ghost:
    textColor: "{colors.ink}"
    rounded: "{rounded.full}"
    padding: "0 20px"
    height: "44px"
  button-ghost-hover:
    backgroundColor: "{colors.surface-2}"
  link-action:
    textColor: "{colors.accent}"
    rounded: "{rounded.full}"
    height: "40px"
  card:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.panel}"
    padding: "20px"
  list-row:
    backgroundColor: "{colors.surface}"
    padding: "12px 16px"
  input:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.tile}"
    padding: "0 16px"
    height: "52px"
  category-icon:
    rounded: "{rounded.full}"
    size: "40px"
  badge-trouble:
    textColor: "{colors.over}"
    rounded: "{rounded.full}"
    padding: "4px 10px"
    typography: "{typography.label}"
---

# Design System: Spendid

## Overview

**Creative North Star: "The Category Standard, Played Straight"**

Spendid looks like the money apps people already trust (Copilot Money, Revolut, Apple Wallet / Apple Card) and does not try to subvert them. Every screen is a stack of grouped white cards on a quiet grey ground, read top to bottom: one big number, then how the period flows, then where money went, then what comes next. Density is phone-first at 390px, in short bursts; nothing on screen needs learning because every surface reuses the same grouped-list grammar.

Colour is nearly absent. One brand blue does all the work for actions, links and data; green, amber and red speak only about status; category colour is confined to small marks. Depth is a whisper (a 1px shadow in light, a hairline ring in dark). Type is the platform's own sans with tabular figures, set large and tight for amounts.

The rebuild deliberately left behind the previous look's purple gradient hero, pastel gradient tiles, glowing coin button, scale texture and decorative emoji badges.

**Key Characteristics:**
- Grouped white cards (20px corners) on #f2f2f7, true black in dark.
- One blue for actions, links and charts.
- Status colours mean status, and badges appear only when something is wrong.
- System sans, tabular digits, tight-tracked large amounts.
- Every amount can be blurred in place by Hide money.

## Colors

A neutral grey-and-white system with a single blue voice and three reserved status hues; both themes are first-class and flip through `data-theme="dark"`.

### Primary
- **Brand Blue** (accent; lifted to dark-accent in dark): primary buttons, the tab-bar +, text links and inline actions ("See your plan", "Change", "Insights"), the active tab, focus rings, caret, selection, and every chart mark (chart-1). Hover deepens to accent-deep.
- **Blue Wash** (accent-soft): hover fill behind text actions, the circle behind empty-state and "New category" icons.

### Status (reserved)
- **Safe Green** (safe): on-pace dots, confirmations, valid-field ticks.
- **Warn Amber** (warn): "ahead of pace" and "over today" only.
- **Over Red** (over): over-budget amounts, errors, invalid field borders, the over-pace line on charts.

### Neutral
- **Grouped Grey** (ground): the page ground behind every card; also the sticky day headers in Activity.
- **Card White** (surface): cards, sheets, the desktop sidebar, inputs.
- **Recessed Grey** (surface-2): track behind progress bars, hover/pressed rows, ghost-button hover, the "left" segment of the flow bar.
- **Ink** (ink), **Secondary Ink** (ink-soft), **Faint Ink** (ink-faint): primary text, supporting lines, and tertiary meta (dates, axis labels, percentages, inactive tabs). Faint ink was raised to pass WCAG AA on both card and ground in both themes.
- **Hairline** (line): dividers between list rows, field borders, sidebar and tab-bar edges.

### Category palette
Fifteen palette keys (`--tint-orange` through `--tint-slate`), each with a light and a dark value in `app.css`. A category's colour is set as `--tint` on the element; see Components.

### Brand
- **Coin Gold** (coin, coin-ink): worn only by the logo and the app icon.

### Named Rules
**The One Blue Rule.** Accent is the only hue for actions, links and data. If a new screen needs a second "brand" colour, it doesn't.

**The Status Is Sacred Rule.** safe / warn / over never decorate. A green, amber or red mark must mean on pace, ahead of pace, or over.

**The Small Marks Rule.** Category colour appears only as a 14% tinted circle behind a line icon (`tint-wash`) or as a small solid dot (8–10px). Bars, fills and chart marks use chart-1 / chart-2.

## Typography

**Display Font:** the platform system sans (SF Pro Display on Apple, Segoe UI / Roboto elsewhere)
**Body Font:** the platform system sans (SF Pro Text on Apple)

**Character:** Native, neutral, invisible. Weight and size do the hierarchy; amounts are the loudest thing on any screen.

### Hierarchy
- **Display** (700, clamp(2.6rem, 12vw, 3.3rem), 1.05, -0.03em, tabular): the hero amount only. Rendered with `CountUp quietCurrency`, so the currency sign sits at 0.48em, raised. Sheet hero figures use the same treatment at 2.2rem.
- **Headline** (700, 1.85rem → 2.1rem from `sm`, -0.022em): the page title, only via `PageHeader`.
- **Title** (600, 1.2rem, -0.01em): section headings, only via `SectionHeader`. Sheet titles are 1.35rem / 600.
- **Card title** (600, 1.05–1.15rem): the heading inside a card.
- **Body** (400, 1rem / 1.5): row names (500), field values.
- **Body secondary** (0.92–0.95rem, ink-soft): the sentence under a number, page subtitles, text actions (500, accent).
- **Meta** (0.84rem, ink-soft): the second line of a list row.
- **Label** (500, 0.78rem, ink-faint): progress captions, percentages, chart axes. Tab labels are 0.7rem.

### Named Rules
**The Tabular Money Rule.** Every amount carries `num` (system display face, tabular figures, -0.01em) and `data-money`. No exceptions, including amounts inside sentences.

**The One Header Rule.** Page titles come from `PageHeader` and section titles from `SectionHeader`. Never hand-size an h1 or h2.

**The Sentence Case Rule.** No uppercase, no letter-spaced labels. `t()` keys are the English text; Malay runs about 20% longer, so labels wrap (`break-words`, `min-w-0`) and never truncate the important word.

## Layout

Single column at phone width inside `main` (max 768px, 16px side padding, 24px top). From `md` the bottom tab bar becomes a 16rem white sidebar; Home pairs cards two-up from `lg`. Ask widens to 1152px.

Rhythm: sections stack 24px apart; a SectionHeader sits 10px above its card; paired cards gap 16px; card padding is 20px (16px for compact cards); list rows are 16px × 12px with a 12px gap between icon and text. Touch targets are at least 44px (`size-11`, `h-11`, `min-h-11`); inline text actions in headers are 40px.

## Elevation & Depth

Nearly flat. Depth comes from white-on-grey tonal layering; shadows only confirm it.

### Shadow Vocabulary
- **Lift** (`0 1px 2px rgb(16 16 24 / 0.04), 0 1px 1px rgb(16 16 24 / 0.02)`; dark: `0 0 0 1px rgb(255 255 255 / 0.04)`): every resting card.
- **Float** (`0 12px 32px -12px rgb(16 16 24 / 0.25), 0 2px 6px rgb(16 16 24 / 0.06)`; dark adds a 6% white ring): sheets, dialogs, toasts. Anything that sits over the page.

The tab bar is the one translucent surface: white at 85% with `backdrop-blur-xl`.

### Named Rules
**The No-Border Card Rule.** Cards have no border in light mode; the lift shadow and the grey ground separate them. Dark mode swaps the shadow for a hairline ring.

## Shapes

Three radii: panel (20px) for cards and sheets (top corners only on phone sheets), tile (14px) for inputs, full for buttons, chips, badges, icon circles, progress bars and the coin. Icons are Lucide line icons at stroke 2, 16–24px. Progress and share bars are 6–12px tall with fully rounded ends.

## Components

### Buttons
Pill-shaped, confident, quiet on hover.
- **Shape:** full pill. Sizes sm 40px / md 44px / lg 56px tall, semibold.
- **Primary (`variant="coin"`):** accent fill, white text; hover accent-deep. The name is legacy; it is the blue button.
- **Ink:** ink fill, inverted in dark. For a neutral strong action.
- **Ghost:** transparent; hover surface-2.
- **Text action:** accent text, 40–44px tall pill, hover accent-soft. Used for "Change", "See all", "Add".
- **Press:** `active:scale-[0.97]`, 200ms. Disabled at 50% opacity.
- **Focus:** global 2px accent outline, 2px offset.

### Cards / Containers
- **Corner Style:** panel (20px).
- **Background:** surface on ground. Inside a sheet (already white), nested lists use surface-2 at 60%.
- **Shadow Strategy:** Lift (see Elevation).
- **Internal Padding:** 20px.

### Grouped list (signature)
The grammar every screen reuses: `SectionHeader` above a card that is a `ul` with `divide-y divide-line overflow-hidden rounded-panel bg-surface shadow-lift`. Rows are full-width buttons or links, 16px × 12px, `CategoryIcon` (40px) left, name (500) over a meta line (0.84rem ink-soft), amount right (`num`, 600, `data-money`), optional chevron in ink-faint. Hover surface-2 at 60%, pressed surface-2. `TransactionRow` is the reference row.

### Category icon
A line icon in a full circle on a 14% wash of the category's colour, icon in the full colour (`tint-wash` with `--tint` set by `tintStyle()`). Sizes 32 / 40 / 48px.

### Inputs / Fields
- **Style:** 52px tall, tile radius, 1px hairline border, surface fill, 1.02rem text; semibold label above.
- **Focus:** border turns accent plus a 4px accent ring at 15%.
- **Error:** border over; message below in over (0.9rem, 500). Hint in ink-soft. Valid shows a safe-green tick inside the field.

### Sheets, Drawer, Toast
- **Sheet:** a bottom sheet on phones (top-rounded panel, grab handle, sticky title row with a 44px close), a centred dialog from `sm`. Backdrop black at 40%; Float shadow.
- **Toast:** an inverse pill (ink on ground, flipped in dark) above the tab bar; an optional accent action such as Undo stays for 6s.

### Navigation
- **Phone:** a top bar (coin logo, then Ask, bell, hide-money, theme, avatar as 44px icon buttons). A bottom tab bar: icon over 0.7rem label, inactive ink-faint, active accent, with a 52px accent + raised in the centre.
- **Desktop:** a white sidebar with the logo, a full-width + button, and nav rows (44px, 12px radius, active surface-2).

### Hero number
A card with a label (0.95rem ink-soft), the Display amount via `CountUp` (counts up over 0.9s, instantly under reduced motion), one sentence of context, and a thin day-of-period progress bar in ink. Over states turn the amount over-red and add the only badge on the card.

### Badges
Pill, 0.78rem semibold, 12–14% wash of a status colour with the colour as text. Only for trouble ("Over budget", "Over today").

### Charts
SVG. Bars in chart-2 with the selected day in chart-1; the running total as a dashed chart-1 line over a 7% area; grid in chart-grid; over-pace as a dotted over line. Labelled for screen readers.

### Logo
The round gold coin with an "S" stroke and a dotted inner ring, plus the bold "Spendid" wordmark; the wordmark hides under 400px wide.

### Hide money
`[data-hide-money]` on the root blurs every `.num` and `[data-money]` element by 0.42em in place (no layout jump), with a 0.25s fade that is removed under reduced motion. Sentences that contain amounts carry `data-money` on the whole line.

### Motion
Smooth ease-out, no bounce: `--ease-spring` (`cubic-bezier(0.22, 1, 0.36, 1)`) for count-ups and entrances, `--ease-out-expo` (`cubic-bezier(0.16, 1, 0.3, 1)`) for bars and chart growth. Sheets use a near-critically damped spring (stiffness 420, damping 38–40). `MotionConfig reducedMotion="user"` wraps the app, and components that animate values check `useReducedMotion()`.

## Do's and Don'ts

### Do:
- **Do** build every new screen from `PageHeader`, then `SectionHeader` plus grouped-list cards (`rounded-panel bg-surface shadow-lift`, `divide-y divide-line`, rows `px-4 py-3`).
- **Do** mark every amount with `num` and `data-money`.
- **Do** use the semantic tokens (accent, surface, surface-2, ink, ink-soft, ink-faint, line, safe, warn, over) for new code; they flip with the theme.
- **Do** keep touch targets at 44px and wrap text for Malay.
- **Do** write every string as `t("English text")`.
- **Do** use chart-1 / chart-2 for bars and charts, with the selected or current value in chart-1.

### Don't:
- **Don't** fill bars, segments or chart marks with a category colour; category colour is a tinted circle or a dot.
- **Don't** use safe, warn or over for anything but status, and don't add a badge unless something is wrong.
- **Don't** add gradients, glows, textures or emoji as decoration.
- **Don't** introduce a second accent hue or a web font; the system sans is the type.
- **Don't** use uppercase or letter-spaced eyebrow labels above titles.
- **Don't** reach for the legacy scale names (`plum-*`, `marigold`, `jade`, `coral`) in new code; they are aliases kept for older markup.
- **Don't** use bouncing (underdamped) springs; motion eases out and settles.
