# DESIGN.md - Nicholas Rios · Portfolio

Design direction and token reference for the portfolio site. Implementation
lives in `src/styles/globals.css` (Tailwind v4 + OKLCH tokens) and
`src/components/`; see `README.md` for the file map and where content lives.

---

## 1. Direction

Clean and minimal, with some flair. It should read as a frontend engineer's
site, not a template. Every page opens on a full-width hero band with a
live ASCII field; below it, flat zinc surfaces, one typeface, rounded cards
and pill buttons. Blue is the brand. Amber shows up only in the hero.

The site used to be maximalist (graph-paper grid, floating geometric
shapes, marker highlights, a swappable accent, yellow CTAs, monospace
labels). All of that is gone. Don't bring it back.

Primary goal: sell frontend engineering - web apps, component libraries,
developer tools, and agentic AI tooling (agents, tools, MCPs, chat). Voice:
confident, plain-spoken, dry wit allowed.

## 2. Copy rules

- Headlines are plain sentences. No highlighted or marked-up words.
- Numbers: show them when real. Don't invent metrics. The seeded
  `CaseStudy` highlights and `Endorsement` quotes are real (see README.md
  "Content & admin").
- No gerunds as sentence-starting nouns ("Building", "Shipping"). Lead with
  a verb or a statement.
- Avoid clichés: "passionate", "drives results", "craft at scale". Don't
  describe the work as "UI platforms" in the hero.
- "resume", no accents.
- Emphasis in running text is plain italic (`<em>`); key terms can carry
  `font-semibold text-ink` against muted surrounding text (see the Status
  cell).

## 3. Tokens (`src/styles/globals.css`)

All colors are OKLCH. Nothing invents a color: every value is a Tailwind
swatch or a `color-mix` of two tokens. Three layers, each referencing only
the one below it:

1. **Primitives** - Tailwind's own scales (`--color-zinc-*`,
   `--color-blue-*`, `--color-amber-*`).
2. **Mode scale** - numbered steps that pick a swatch per theme
   (`--neutral-1` page … `--neutral-12` strongest text, plus `--blue-*` and
   `--amber-*` roles). Dark mode only redefines this layer.
3. **Semantic** - names a job and points at a step. Components use only
   these, through utilities registered in `@theme inline`.

| Semantic token     | Utility                | Light                | Dark                          |
|--------------------|------------------------|----------------------|-------------------------------|
| `--ground`         | `bg-ground`            | zinc-50              | zinc-950                      |
| `--surface`        | `bg-surface`           | zinc-100             | zinc-900                      |
| `--surface-hover`  | `bg-surface-hover`     | zinc-200             | zinc-800                      |
| `--surface-raised` | `bg-surface-raised`    | white                | zinc-800                      |
| `--ink`            | `text-ink`             | zinc-950             | zinc-100                      |
| `--ink-muted`      | `text-ink-muted`       | zinc-600             | zinc-400                      |
| `--brand`          | `bg-brand`             | blue-600             | blue-500                      |
| `--brand-hover`    | `bg-brand-hover`       | blue-700             | blue-400                      |
| `--brand-strong`   | `text-brand-strong`    | blue-700             | blue-300                      |
| `--brand-soft`     | `bg-brand-soft`        | blue-100             | blue-950                      |
| `--on-brand`       | `text-on-brand`        | white                | white                         |
| `--hero`           | `bg-hero`              | blue-700             | zinc-950 → 900, 25% mix       |
| `--hero-ink`       | `text-hero-ink`        | white                | zinc-100                      |
| `--hero-muted`     | `text-hero-muted`      | blue-100             | zinc-400                      |
| `--hero-subtle`    | `text-hero-subtle`     | blue-200             | slate-400                     |
| `--hero-glyph`     | (canvas only)          | blue-300             | blue-400                      |
| `--pop`            | `bg-pop` / `text-pop`  | amber-300            | amber-300                     |
| `--pop-hover`      | `bg-pop-hover`         | amber-200            | amber-200                     |
| `--pop-ink`        | `text-pop-ink`         | zinc-950             | zinc-950                      |
| `--focus`          | (focus ring)           | blue-600             | blue-500                      |

**Color roles** - blue is the brand mark and anything interactive. Amber
(`pop`) is the hero's rotating phrase, its button, and the ASCII pointer
lens, nowhere else. In dark mode the hero is charcoal barely lifted off the
page, not a blue slab; the blue lives in the glyphs.

**Legacy aliases** - `--paper*`, `--ink-2/3/4`, `--accent*`, `--cta-*`,
`--frosted*`, `--border*` and `--shadow-*` still exist, mapped onto the
semantic tokens, for the login page, the OG image and shadcn
primitives. Don't use them in public pages.

**Type** - one typeface: Schibsted Grotesk (`next/font`, `--font-schibsted`)
for display, headings and body. Mono is the system stack, rarely used.
Public pages use Tailwind's native sizes, one per role, with no custom
scale. Only `text-display` is custom. Admin follows the same scale.

| Role                        | Classes                                      |
|-----------------------------|----------------------------------------------|
| Home H1                     | `text-display` (the one fluid size, capped at 10svh) |
| Inner page H1               | `text-2xl tracking-tight md:text-4xl lg:text-5xl` |
| Section H2                  | `text-2xl tracking-tight md:text-3xl lg:text-4xl` |
| Card title and statement    | `text-xl tracking-tight md:text-2xl`         |
| Sub-heading                 | `text-lg`                                    |
| Lead                        | `text-base md:text-lg`                       |
| Body, buttons, nav          | `text-base`                                  |
| Meta, labels, tags          | `text-sm`                                    |

Headlines are `font-semibold`; headings add `tracking-tight`.

**Radii** - cards and media are `rounded-3xl`; buttons, chips and avatars
are `rounded-full`. The `--r-*` vars are legacy.

**Shadows** - none on public pages. Depth comes from surface steps and a
small `hover:-translate-y-1` on cards.

**Layout** - `.shell` is the page container: max 1440px, gutter
`clamp(20px, 4vw, 64px)`. Sections are spaced with `pt-24 md:pt-40` (or
`pt-32 md:pt-48` for endorsements and contact). Two-column layouts use a
12-col grid at `lg` (5 + 7 or 6 + 6). Mobile first, always.

**Density scale** - `card` (`--spacing-card`, 1.25-2rem) is the base unit.
`band` is 2x card and `section` is 3x card. Use `py-band`, `mt-card`,
`gap-card` and the like instead of raw values.

**Sizing to a card** - when something on phones has to fill its card, size
it with container query units (`cqw`) off a `@container` parent, not with
`vw` guesses or fixed pixels. Bento cells are containers for this reason.
Derive related values from one variable instead of repeating numbers.

**Theme** - follows OS `prefers-color-scheme` on first load, toggled via
`src/components/theme/theme-toggle.tsx`, persisted to `localStorage`.
`ThemeInitScript` sets `data-theme` and `data-motion` on `<html>` before
paint so there's no flash of the wrong theme. The `dark:` variant keys off
`[data-theme="dark"]`.

## 4. Motion

`useAnimationsEnabled()` (`src/lib/use-animations-enabled.ts`) is the
single gate for all `motion`-driven animation - `false` when OS
`prefers-reduced-motion: reduce` is set or `data-motion="low"` is on
`<html>`. Every animated component must render a complete, non-animated
resting state when it's `false` - see
`.claude/instructions/animation-accessibility.md` for the pattern.

- **Reveal** (`ui/reveal.tsx`) - fade + 18px rise on scroll, only for
  elements that start below the fold. Server HTML always ships visible.
- **Word rise** (`.word-rise`, `RisingWords`) - pure-CSS word-by-word
  entrance on hero headlines, staggered 90ms. Off under reduced motion.
- **Rotating phrase** - swaps every 2.4s (last phrase holds 3.6s); frozen
  on a complete phrase under reduced motion.
- **Motion fallback** (`.motion-fallback`) - content that only shows when
  motion is reduced, e.g. the hero description that stands in for the
  rotating line.
- **Marquee** - CSS keyframes (`animate-marquee-vertical`), not `motion`,
  so it can pause and resume in place. Degrades to a static, scrollable
  list when motion is off.

Plain CSS animations are throttled via `:root[data-motion="low"] *` and the
`prefers-reduced-motion` block in `globals.css`. Easing is
`cubic-bezier(0.2, 0.7, 0.2, 1)` throughout.

## 5. Signature components

- **Hero field** (`layout/hero-field.tsx` + `ui/ascii-field.tsx`) - the
  full-width band every page opens on. A canvas draws a drifting ASCII wave
  (` .·:-=+*#%@`) in `--hero-glyph`, with an amber lens that follows the
  pointer. 30fps from a pre-rendered glyph atlas, paused off-screen; one
  still frame under reduced motion. Inner pages share `pageHeroClass`: the band
  hugs its content, with a smaller H1 and a lead-sized muted subtitle, so only
  the home hero takes the big display type.
- **Home hero** (`HeroSection`) - one sentence across four lines:
  *Software Engineer / building / [rotating phrase] / @JPMorganChase.* The
  phrase is amber, the employer line is `hero-subtle`, and the only button
  is a `pop` "See my experience" linking to About.
- **At a glance** (`BentoGrid`) - 6-col grid of `bg-surface` cards that
  share one label/value rhythm (muted label on top, value in
  `text-xl md:text-2xl` below). Cells: Based in (with a `cobe` globe peeking off
  the corner), Experience (`NumberTicker`), Status, Skills (vertical
  marquee), Favorite tools and gear (pill chips on `surface-raised`), Currently,
  Languages. Skills, tools and languages come from the database, edited via
  `/admin`. On phones it's 2 columns: Based in takes the first row, then
  Experience and Status sit side by side, then one cell per row. The globe
  keeps the desktop framing at every size (centered on the card's corner,
  `--globe` sets the size). The Experience number scales with its card
  (`cqw`) at every width. On phones the Status sentence drops to `text-base` to keep that row
  short, while the Skills marquee gets extra height.
- **Endorsements** (`Endorsements` + `TestimonialCard`) - up to three
  static cards: quote first, then avatar, name (links to LinkedIn) and
  role. A three-column grid at `lg`; below that, a swipeable snap row with
  the next card peeking in.
- **Case studies** (`CaseStudy` + `CaseStudyIndex`) - on `/projects`, a
  3 + 9 split at `lg`. The index is a sticky rail of titles and dates that
  highlights the study in view; below `lg` it's a wrapping row of pills
  above the list. Each study is a `bg-surface` card: title (an external link
  with an up-right arrow when the project has a URL) with dates on the right,
  role, organization and context (whichever are set), then the description
  beside the optional highlight figure, and the tags as pill chips on
  `surface-raised`. Past the first 8, a bordered "+N" pill shows the rest
  and turns into "Show less". The optional Preview image closes the card: a
  140px phone or 200px desktop crop with rounded top corners that runs off the card's
  bottom edge, so the card cuts it off as a peek. It opens the full screenshot in a
  dialog.
- **CV** (`AboutBio`) - on `/about`, each section (Summary, Experience,
  Education, Awards, Activities, Certifications) is a stacked band inside the
  `.shell` column, so its right edge lines up with the hero button. Summary
  is capped at `max-w-prose`. At `lg` the heading sits in a 3 + 9 sticky rail like
  the projects index; below `lg` it sits above the content. Empty sections
  are hidden. Rows keep the right-aligned date column on wide layouts, with
  location and note under the date.
  Certificates are grouped under their `organization` (the issuer), in order of the
  newest certificate. Each group shows three, then a native `<details>`
  "Show all N" text link that switches to "Show fewer" (`group-open:`). The
  rest stay in the HTML.
- **Buttons** (`ui/button-link.tsx`) - the site's one button, `rounded-full`
  and `h-12`. Variants: `primary` (brand), `secondary` (surface), `pop`
  (amber, hero only), `on-hero` (translucent white). External links get an
  up-right arrow that nudges on hover. Inline links use `textLinkClass`: a
  2px brand-colored underline.
- **Nav** (`SiteNav`) - wordmark with a small blue square that rotates on
  hover, then **About · Projects** and the theme toggle. The current page
  gets a brand underline.
- **Contact + footer** (`ContactCta`, `SiteFooter`) - "Let's build
  something good." with LinkedIn and email; the footer is one centered
  muted line: © 2026 Nicholas Rios · New York City Metropolitan Area.
- **Admin** (`components/admin/`) - same tokens as the public site. A row of
  section pills on every page. Each section opens on its list; adding or
  editing opens `AdminEditor`: grouped fields, a save bar pinned to the
  bottom, and, for projects, CV entries and endorsements, a live preview
  built from the public component. Store one fact per field.
- **Custom cursor** (`CustomCursor`) - dot + spring-follow ring, states for
  link/text/photo hover. Only takes over (`data-custom-cursor="on"`) once
  it confirms a real pointer device and has mounted.

## 6. Don'ts

- Don't bring back the old system: no graph-paper grid, geometric shapes,
  marker highlights, swappable accents, yellow CTAs or monospace labels.
- Don't use amber outside the hero, and don't add a third accent color.
- Don't hard-code colors or reach for Tailwind palette classes in
  components - use the semantic utilities.
- Don't add type sizes outside the type scale in the section above on public pages.
- Don't add gradients or drop shadows. The only gradients are the fade masks
  on the skills marquee and on capped LinkedIn embeds in the Writing feed.
- Don't add a profile photo. The site stays about the work.
- Don't add stand-in images. `src/lib/media.ts` stays empty until there's a
  real photo or screenshot.
- Don't add more than ~24 skills to the reel - past that it's decoration,
  not communication.
- Don't use emoji.
- Don't duplicate links or accents within a section.
- Don't ship placeholder endorsements or invented metrics as if they were
  real.
