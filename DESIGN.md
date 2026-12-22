---
name: Longtime
description: Học tiếng Nhật bền bỉ, từ N5 đến N1. Indigo ink and a vermilion seal on warm paper.
colors:
  ai-indigo: "oklch(0.42 0.13 265)"
  ai-indigo-mist: "oklch(0.95 0.015 265)"
  ai-indigo-mist-ink: "oklch(0.32 0.1 265)"
  shu-seal: "oklch(0.55 0.19 35)"
  shu-blush: "oklch(0.95 0.03 40)"
  shu-blush-ink: "oklch(0.45 0.15 35)"
  washi-paper: "oklch(0.985 0.006 85)"
  sumi-ink: "oklch(0.22 0.03 265)"
  card-white: "oklch(1 0 0)"
  paper-shade: "oklch(0.955 0.008 85)"
  faded-ink: "oklch(0.48 0.025 265)"
  paper-edge: "oklch(0.91 0.01 85)"
  field-edge: "oklch(0.9 0.012 85)"
  paper-white-on-indigo: "oklch(0.985 0.005 265)"
  matcha-success: "oklch(0.48 0.13 155)"
  amber-warning: "oklch(0.7 0.15 75)"
  amber-warning-ink: "oklch(0.5 0.11 65)"
  beni-destructive: "oklch(0.51 0.2 27)"
  level-n5: "oklch(0.47 0.12 155)"
  level-n4: "oklch(0.47 0.1 200)"
  level-n3: "oklch(0.47 0.14 255)"
  level-n2: "oklch(0.48 0.17 300)"
  level-n1: "oklch(0.5 0.19 30)"
typography:
  display:
    fontFamily: "Be Vietnam Pro, ui-sans-serif, system-ui, sans-serif"
    fontSize: "3rem"
    fontWeight: 700
    lineHeight: 1.25
    letterSpacing: "-0.025em"
  headline:
    fontFamily: "Be Vietnam Pro, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.875rem"
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: "-0.025em"
  title:
    fontFamily: "Be Vietnam Pro, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.5rem"
    fontWeight: 600
    lineHeight: 1.33
    letterSpacing: "-0.025em"
  body:
    fontFamily: "Be Vietnam Pro, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "Be Vietnam Pro, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 500
    lineHeight: 1.43
  han-viet:
    fontFamily: "Be Vietnam Pro, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 600
    letterSpacing: "0.025em"
  japanese-display:
    fontFamily: "Noto Sans JP, Hiragino Sans, Yu Gothic, sans-serif"
    fontSize: "3.75rem"
    fontWeight: 500
    lineHeight: 1
  kanji-hero:
    fontFamily: "Noto Sans JP, Hiragino Sans, Yu Gothic, sans-serif"
    fontSize: "6rem"
    fontWeight: 400
    lineHeight: 1
rounded:
  sm: "0.45rem"
  md: "0.6rem"
  lg: "0.75rem"
  xl: "1.05rem"
  2xl: "1.35rem"
  3xl: "1.65rem"
  full: "9999px"
spacing:
  "1": "4px"
  "2": "8px"
  "3": "12px"
  "4": "16px"
  "5": "20px"
  "6": "24px"
  "8": "32px"
  "14": "56px"
  "16": "64px"
components:
  button-primary:
    backgroundColor: "{colors.ai-indigo}"
    textColor: "{colors.paper-white-on-indigo}"
    rounded: "{rounded.lg}"
    padding: "0 10px"
    height: "32px"
  button-primary-xl:
    backgroundColor: "{colors.ai-indigo}"
    textColor: "{colors.paper-white-on-indigo}"
    rounded: "{rounded.lg}"
    padding: "0 20px"
    height: "44px"
  button-outline:
    backgroundColor: "{colors.washi-paper}"
    textColor: "{colors.sumi-ink}"
    rounded: "{rounded.lg}"
    padding: "0 10px"
    height: "32px"
  button-ghost:
    textColor: "{colors.sumi-ink}"
    rounded: "{rounded.lg}"
    padding: "0 10px"
    height: "32px"
  button-secondary:
    backgroundColor: "{colors.ai-indigo-mist}"
    textColor: "{colors.ai-indigo-mist-ink}"
    rounded: "{rounded.lg}"
    padding: "0 20px"
    height: "44px"
  input:
    textColor: "{colors.sumi-ink}"
    rounded: "{rounded.lg}"
    padding: "4px 12px"
    height: "40px"
  card:
    backgroundColor: "{colors.card-white}"
    textColor: "{colors.sumi-ink}"
    rounded: "{rounded.xl}"
    padding: "16px"
  tile:
    backgroundColor: "{colors.card-white}"
    textColor: "{colors.sumi-ink}"
    rounded: "{rounded.2xl}"
    padding: "20px"
  level-badge:
    textColor: "{colors.card-white}"
    rounded: "{rounded.xl}"
    size: "40px"
  nav-link:
    textColor: "{colors.faded-ink}"
    typography: "{typography.label}"
    rounded: "{rounded.md}"
    padding: "8px 12px"
  nav-link-active:
    backgroundColor: "{colors.shu-blush}"
    textColor: "{colors.sumi-ink}"
    rounded: "{rounded.md}"
    padding: "8px 12px"
---

# Design System: Longtime

## Overview

**Creative North Star: "The Daily Brushstroke"**

Longtime is built like a calligraphy practice: one small, even stroke every day. Each screen asks for a single, calm gesture (review a card, read a passage, sign in) and then gets out of the way. Indigo ink on warm paper carries the work; the vermilion seal appears only where something deserves to be stamped: the brand mark, a Hán Việt reading, a word worth remembering.

Density is low to moderate. Layouts breathe, components are soft-cornered and nearly flat, and Japanese text is always the largest, most deliberate thing on the screen. Motion is rare and brush-like: things settle or are inked in once, never bounce. The system is bilingual by nature: Vietnamese UI in Be Vietnam Pro, Japanese content in Noto Sans JP with furigana, and the two never borrow each other's typeface.

The proverbs 継続は力なり and 千里の道も一歩から are part of the identity, not decoration: they appear set in Japanese with a Vietnamese gloss, at the moments a learner starts or returns.

**Key Characteristics:**
- Warm washi ground, sumi-indigo text, one indigo action colour, vermilion used sparingly as a seal.
- Japanese content is the hero: large Noto Sans JP, ruby furigana, Hán Việt in vermilion beneath.
- Soft, generous radii (0.75rem base) and hairline borders instead of shadows.
- Full light and dark themes from the same tokens; every text colour is checked to WCAG 2.1 AA.
- Motion is one authored moment per surface, always disabled under reduced motion.

## Colors

Indigo ink and a vermilion seal on warm paper: a restrained palette with one action colour and one stamp colour.

### Primary
- **Ai Indigo** (藍, ai-iro): every primary action (buttons, links, focus rings, the active tab), the first chart series and the indigo sequential ramp. In dark mode it lifts to a pale indigo (oklch(0.72 0.11 265)) on a night-indigo ground.
- **Ai Indigo Mist**: the secondary button and quiet indigo-tinted fills; its ink partner is **Ai Indigo Mist Ink**.

### Secondary
- **Shu Seal** (朱): the logo seal, Hán Việt readings, the emphasised word in a headline, the AI-help callout tint (at 5–10% alpha). Text-safe at 4.5:1 on card and page and on its own 10–15% tints. Dark mode: oklch(0.7 0.17 35).
- **Shu Blush**: hover and active background of navigation links and other accent surfaces; its ink partner is **Shu Blush Ink**.

### Tertiary
- **JLPT level colours** (N5 matcha green → N4 teal → N3 blue → N2 violet → N1 red): only for level badges, level chips and level-coded progress. Each is a solid fill with white text in light mode and lifts to a pale tone with dark text in dark mode.

### Neutral
- **Washi Paper**: the page ground, a barely warm off-white (dark: night indigo oklch(0.17 0.025 265)).
- **Sumi Ink**: body and heading text, a deep indigo-black rather than neutral grey.
- **Card White**: cards, popovers and inputs that need to sit above the paper.
- **Paper Shade**: muted fills, example-sentence wells, skeletons.
- **Faded Ink**: secondary text, hints, inactive navigation; tinted toward indigo, never neutral grey.
- **Paper Edge / Field Edge**: hairline borders and input strokes.

### Semantic
- **Matcha Success**, **Amber Warning** (with **Amber Warning Ink** for text, because amber is too light to read on paper), **Beni Destructive**. Grade buttons use them as 10–15% tints with the full colour as text.

### Named Rules
**The Seal Rule.** Shu Seal marks things; it never carries an action. Buttons, links and focus are always Ai Indigo. If a screen has more than a handful of vermilion marks, one of them is wrong.

**The Tinted Ink Rule.** Secondary text and borders are tinted from indigo (text) or paper (borders). Pure neutral greys do not exist in this system.

**The Level Code Rule.** The five level colours mean JLPT levels and nothing else. Never borrow one as a decorative accent.

## Typography

**Display Font:** Be Vietnam Pro (with ui-sans-serif, system-ui)
**Body Font:** Be Vietnam Pro
**Japanese Font:** Noto Sans JP (with Hiragino Sans, Yu Gothic), loaded on demand by unicode range

**Character:** A friendly, sturdy Vietnamese sans with full diacritic support, paired with a clean Japanese gothic. The pairing stays quiet so the Japanese glyphs carry the visual weight.

### Hierarchy
- **Display** (700, 3rem at sm+ / 2.25rem mobile, line-height 1.25, tracking -0.025em): the landing hero headline only.
- **Headline** (700, 1.875rem, tracking -0.025em): page titles on focused task pages such as sign-in.
- **Title** (600, 1.5rem, tracking -0.025em): section headings (h2) and standard page titles.
- **Body** (400, 1rem, line-height 1.5): prose and descriptions; lesson prose runs at 15px with relaxed leading. Keep measure at max-w-prose (65ch).
- **Label** (500, 0.875rem): form labels, navigation, buttons.
- **Hán Việt** (600, 0.875rem–1.125rem, tracking 0.025em, Shu Seal): the Sino-Vietnamese reading under a word or kanji, in capitals as authored.
- **Japanese Display** (Noto Sans JP 500, 3–3.75rem): headwords on flashcards and in the hero card.
- **Kanji Hero** (Noto Sans JP 400, 6rem): single kanji on review cards.

### Named Rules
**The lang="ja" Rule.** Every run of Japanese is wrapped with lang="ja" (or the .jp class) so it renders in Noto Sans JP with strict line breaking. Vietnamese is never set in the Japanese face.

**The Furigana Rule.** Readings are real ruby (`<ruby>` / `<rt>`) at 0.5em in Faded Ink, never parentheses, and can be hidden globally by the learner.

## Layout

Single-column, centred content on a 4px spacing grid (Tailwind's scale). The marketing and app shell use a max-w-6xl (72rem) container with 16px (24px at sm) gutters; reading and lesson pages narrow to max-w-3xl (48rem); focused forms narrow to 25rem. Sections are separated by 56–64px of vertical space (py-14 / py-16), with more space above a heading than below it.

Breakpoints are Tailwind defaults (sm 640, md 768, lg 1024, xl 1280). Desktop navigation appears at lg; below lg a five-tab bottom navigation (Hôm nay, Trò chơi, Ôn tập, Từ vựng, Thêm) takes over. Grids step from one column to two at sm and three to five at lg. The auth pages split into a photo panel and a form column at lg, collapsing to a 176–256px photo band above the form on smaller screens.

## The Festival

The game street (`/games`), the landing hero, the player card on Hôm nay and the lantern strip on Hồ sơ are a second world: a Japanese night festival (縁日). It is where the learner plays; every study page keeps the calm paper above.

- **Scope:** `.festival-sky` with `.dark`, night indigo in both themes. Festival colours (`lantern`, `glow`, `paper`, `ink`, `wood`, `night-deep`) never appear outside it, except on a stall front.
- **Type:** Dela Gothic One (`--font-festival`) for Vietnamese titles only. Kanji on lanterns, signs and cards stay in Noto Sans JP, where small strokes are legible.
- **Shapes:** wooden signs and stall fronts have thick `wood` borders and tight corners, unlike the soft cards of the study pages.
- **Actions:** `glow` for the main action on the sky, `lantern` red on a paper sign. This is the one exception to the Seal Rule.
- **Motion:** answers and wins may bounce, shake or burst; nothing else does, and all of it stops under reduced motion.

## Elevation & Depth

Flat by default. Depth comes from tonal layering (card white on washi paper, paper shade wells inside cards) and hairline borders or a 1px ring at 10% ink. Shadows are rare and soft: a small shadow under the logo seal and on resting cards that must lift, a large one only on the landing hero card. The sticky site header uses a translucent paper ground with a backdrop blur so content scrolls beneath it.

### Shadow Vocabulary
- **Seal lift** (`box-shadow: 0 1px 3px 0 rgb(0 0 0 / 0.1), 0 1px 2px -1px rgb(0 0 0 / 0.1)`; Tailwind shadow-sm): the logo seal and occasional resting cards.
- **Hero lift** (`box-shadow: 0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1)`; Tailwind shadow-lg): the review flashcard on the landing page only.

### Named Rules
**The Hairline Rule.** Separate with a 1px border or a tonal step before reaching for a shadow. A shadow is for an object that sits on the page, never for a section.

## Shapes

Soft and generous. The base radius is 0.75rem; buttons and inputs use it, cards step up to 1.05rem, tiles and feature blocks to 1.35rem, and showcase surfaces (the hero card, the call-to-action band, the auth photo print) to 1.65–2rem. Pills (full radius) are reserved for level and status badges and for avatars. The one square-ish shape is the logo seal (0.6rem), which reads as a hanko stamp. No sharp corners, no clipped or angled silhouettes.

## Components

Soft and calm: wide radii, thin borders, nearly flat, with the action colour doing all the talking.

### Buttons
- **Shape:** gently rounded (0.75rem).
- **Primary:** Ai Indigo fill with paper-white text. Default height 32px with 10px padding; the `xl` size (44px tall, 20px padding, 16px text) is the standard for page-level and form actions.
- **Hover / Focus:** fill drops to 80% on hover; focus shows an indigo border plus a 3px ring at 50% alpha; pressed buttons nudge down 1px. Disabled sits at 50% opacity.
- **Touch:** on coarse pointers every size below `xl` gets an invisible hit area of about 44px, so compact toolbars keep their look and stay easy to tap. Any other tappable element (chips, tabs, list cards) is at least 40px tall.
- **Outline:** paper ground, hairline border, muted fill on hover. Used for Google sign-in and secondary actions.
- **Ghost:** no fill until hover; the theme toggle and header sign-in link.
- **Secondary:** Ai Indigo Mist fill, used on the indigo call-to-action band.
- **Destructive:** a 10% Beni tint with Beni text, never a solid red block.

### Chips / Badges
- **Style:** full-radius pills, 20px tall, 12px medium text.
- **Level chips:** the level colour at 15% with the level colour as text; solid level squares (40px, 1.05rem radius, white text) on the levels overview.

### Cards / Containers
- **Corner Style:** 1.05rem for cards, 1.35rem for tiles.
- **Background:** Card White on Washi Paper; inner wells in Paper Shade.
- **Shadow Strategy:** none at rest; see Elevation.
- **Border:** 1px Paper Edge, or a 1px ring of Sumi Ink at 10%.
- **Internal Padding:** 16px (cards), 20–24px (tiles and feature blocks).

### Inputs / Fields
- **Style:** 40px tall, 0.75rem radius, 1px Field Edge stroke, transparent ground (a 30% field tint in dark mode); 16px text on mobile, 14px from md to avoid iOS zoom.
- **Focus:** indigo border plus 3px indigo ring at 50%.
- **Error / Disabled:** Beni border with a 20% Beni ring; disabled at 50% opacity on a field tint.
- **Field pattern:** label (14px medium) above, optional aside link on the right of the label row (e.g. "Quên mật khẩu?"), hint in 12px Faded Ink below.

### Navigation
- **Desktop (lg+):** text links in 14px medium Faded Ink, 8px × 12px padding, 0.6rem radius; hover and the current page take a Shu Blush fill with Sumi Ink text.
- **Mobile:** fixed bottom bar of five icon-over-label tabs (12px labels, 56px tall); the current tab's icon sits in an Ai Indigo Mist pill and its label turns Ai Indigo, so the state never rests on colour alone. "Thêm" opens a sheet with the remaining sections and is marked current while one of them is open. The bar is hidden while a mock test is being taken.
- **Header:** sticky, 64px, translucent paper with backdrop blur and a bottom hairline; logo left, theme toggle and account on the right.

### Flashcard (signature)
The review card is the product's centrepiece: a white card with the Japanese headword in Japanese Display (or a single kanji at Kanji Hero), its ruby reading, the Hán Việt line in Shu Seal capitals, the Vietnamese meaning at 1.5rem, and an example sentence in a Paper Shade well with its translation in Faded Ink. Four grade buttons sit below as tinted tiles: Quên (Beni), Khó (Amber), Nhớ (Matcha), Dễ (Indigo).

### Logo Seal (signature)
長 drawn from its own strokes in white on a 32px Shu Seal square (0.6rem radius, seal lift shadow), followed by the "Longtime" wordmark in 18px semibold. The stroke paths are the brand asset; never substitute a font glyph.

## Do's and Don'ts

### Do:
- **Do** use Ai Indigo for every action, link and focus ring, and Shu Seal only to mark (seal, Hán Việt, one emphasised word).
- **Do** wrap all Japanese in lang="ja" and give readings as ruby furigana at 0.5em.
- **Do** keep forms to a 25rem column with `xl` (44px) buttons spanning its width.
- **Do** separate surfaces with a hairline border or a tonal step (Card White on Washi Paper, Paper Shade wells) before adding any shadow.
- **Do** tint secondary text from indigo (Faded Ink) and use Amber Warning Ink, not Amber, for warning text.
- **Do** ship every screen in both light and dark themes from the same tokens, and disable entrance motion under prefers-reduced-motion.
- **Do** set the brand proverbs in Japanese with a Vietnamese gloss when they appear.

### Don't:
- **Don't** use Shu Seal for buttons or links, or scatter it as decoration.
- **Don't** use the JLPT level colours for anything except JLPT levels.
- **Don't** use neutral greys for text or borders; every neutral is tinted from indigo or paper.
- **Don't** set Vietnamese in Noto Sans JP or Japanese in Be Vietnam Pro.
- **Don't** put readings in parentheses instead of ruby.
- **Don't** use hard offset shadows, gradient text or sharp corners.
