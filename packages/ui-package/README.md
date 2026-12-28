# Car Rentals UI

Package: `@car-rentals/ui` · used by `web-admin`, `web-customers` and `web-providers`.

This package is the single home of the theme (colors, type, spacing, shapes) and the shared
components. Every app imports it, so a change here shows up in all three apps.

**See everything live:** if you have the local-only `applications/ui-kit/` app (it is not in the
repo), run `pnpm --filter ui-kit dev` and open **http://localhost:3020**. It renders every class and component below,
has a light/dark toggle, and copies a class name when you click its label.

### Brand at a glance

| | Value | Where to change it |
|---|---|---|
| **Brand 1: blue** `#1d4ed8` | Role `primary`: main actions, links, focus, info | `styles.css` section 1 (`--brand-*`) |
| **Brand 2: pink** `#e21266` | Role `highlight`: promos, offers, emphasis | `styles.css` section 1 (`--pink-*`) |
| Name and tagline | `BRAND` object | `src/lib/brand.ts` |
| Logo | A road shaped like a C, from an open dot (pickup) to a full dot (drop) | `src/components/logo.tsx`, plus the icon files (see [Logo](#logo)) |
| Cars | Our own side views: hatchback, sedan, SUV, premium. No car maker's logo | `src/components/car-illustration.tsx` |
| Fonts | Geist (body), `font-display` for headings | each app's `layout.tsx` (`next/font`) |

**How the customer app looks:**

- Sections change between white and a band of brand color (`bg-sky`, `bg-primary-subtle`), with at most **one** dark section on a page, not counting the navy footer. Page titles stand on a `tone-sky` band.
- Blue is the only color for main buttons. Pink is only for offers.
- Cards are only for things people choose. Use space and dividers for the rest.
- Things move once, or because someone scrolls, points at them or presses them: cars drive in, roll forward and follow the page. No looping animations, `StarField`, `fx-bg-aurora` or gradient text. Only three things keep moving: the car on the map, the small car (`fx-float`) that stands in for a spinner while we look for a driver, and the cars in the footer (`FleetStreet`), which have a button to stop them. (Loading placeholders may pulse.)
- The main action is visible without scrolling at 1280×800 and 390×844.

**Each area has its own color**, and its header is filled with it, so people always see where they are. No header is navy, because the footer is. Main buttons on the pages stay blue everywhere.

| Area | Header | `area` |
|---|---|---|
| Customers | Blue to indigo | none |
| Drivers | Gold | `driver` |
| Partners | Indigo to plum | `partner` |
| Admins | Green | `admin` |
| Centre staff | Sky | `centre` |

Set it once on `ConsoleLayout` or `AppHeader`. It colors the header and the open menu item. Use `<Badge tone="area">`, `tone-area` or `tone-area-subtle`
for your own parts inside. Without an area these are brand blue.

Pages should only use the classes and components listed below. If you need something that
isn't here, add it to this package first; don't hard-code it in a page.

---

## 1. How it is wired

```
packages/ui-package/src/styles.css   ← all tokens + reusable classes (edit theme here)
          ▲
applications/<app>/app/globals.css   ← @import "tailwindcss"; @import "@car-rentals/ui/styles.css";
          ▲
applications/<app>/app/layout.tsx    ← imports globals.css, BRAND metadata, themeScript() in <head>
```

- **Theme:** visitors switch Light / Dark / Auto with `<ThemeToggle />`. The choice is remembered in their browser, and Auto follows the OS.
  The default for new visitors is `NEXT_PUBLIC_THEME` (`light`, `dark` or `system`; unset = `system`). `THEME=dark task dev` still works.
  Every app's `layout.tsx` needs `themeScript()` in `<head>` and `suppressHydrationWarning` on `<html>`.
- **Components:** `import { Button, Badge, Card, DataTable, Logo, ThemeToggle, ZoneLink, cn, BRAND } from "@car-rentals/ui";`

### Golden rules

1. Use **role** colors (`bg-primary`, `text-muted-foreground`), never palette colors (`bg-blue-600`, `#1d4ed8`).
2. Every background role has a matching `-foreground` text color. Use them together, or use the `tone-*` class that sets both.
3. Don't write `dark:` classes for colors. The role colors already switch in dark mode. Printed pages always use the light colors.
4. Use the type classes (`text-h1` … `text-caption`) instead of `text-3xl md:text-5xl`. They scale with the screen on their own.
5. Wrap pages in `page-container` (not Tailwind's `container`). Use `auto-grid` for card lists. Don't set fixed pixel widths on layout boxes.
6. Don't use Tailwind's built-in palette (`bg-gray-50`, `text-zinc-600`, `bg-sky-200`). Its greys and blues differ from the theme's.

---

## 2. Colors

All color classes work with any Tailwind color prefix: `bg-`, `text-`, `border-`, `outline-`, `ring-`, `fill-`, `stroke-`, `divide-`.

### Roles

| Role | Background class | Text on it | Use for |
|---|---|---|---|
| background | `bg-background` | `text-foreground` | Page background and main text |
| surface | `bg-surface` | `text-surface-foreground` | Cards, panels, dialogs, menus |
| muted | `bg-muted` | `text-muted-foreground` | Quiet sections, disabled areas, secondary text |
| primary (**brand 1, blue**) | `bg-primary` / `hover:bg-primary-hover` | `text-primary-foreground` | Main action, selected state, brand moments |
| primary-subtle | `bg-primary-subtle` | `text-primary-subtle-foreground` | Light brand tint: hover on light buttons, highlights |
| secondary | `bg-secondary` / `hover:bg-secondary-hover` | `text-secondary-foreground` | Less important actions |
| accent (gold) | `bg-accent` / `hover:bg-accent-hover` | `text-accent-foreground` | Offers, "Book now", premium cars. Use sparingly |
| success | `bg-success` | `text-success-foreground` | Confirmed, active, paid |
| success-subtle | `bg-success-subtle` | `text-success-subtle-foreground` | Success badges and banners |
| warning | `bg-warning` | `text-warning-foreground` | Needs attention, pending |
| warning-subtle | `bg-warning-subtle` | `text-warning-subtle-foreground` | Warning badges and banners |
| danger | `bg-danger` / `hover:bg-danger-hover` | `text-danger-foreground` | Delete, cancel booking, errors |
| danger-subtle | `bg-danger-subtle` | `text-danger-subtle-foreground` | Error badges and banners |
| highlight (**brand 2, pink**) | `bg-highlight` / `hover:bg-highlight-hover` | `text-highlight-foreground` | Promotions, "Hot deal", app download |
| highlight-subtle | `bg-highlight-subtle` | `text-highlight-subtle-foreground` | Promo badges and banners |
| strong (navy) | `bg-strong` | `text-strong-foreground` | Header bar, hero band |
| deep (indigo) | `bg-deep` / `hover:bg-deep-hover` | `text-deep-foreground` | Footer, secondary dark bands |
| info (brand blue) | `bg-info` | `text-info-foreground` | Info banners, "Free cancellation" |
| info-subtle | `bg-info-subtle` | `text-info-subtle-foreground` | Info badges and notes |
| callout (orange) | `bg-callout` | `text-callout-foreground` | Urgency: "Only 2 left", "Ends tonight" |
| callout-subtle | `bg-callout-subtle` | `text-callout-subtle-foreground` | Urgency badges |
| sky | `bg-sky` | `text-sky-foreground` | Soft section background, maps, illustrations |
| rating (gold) | `bg-rating` | `text-rating-foreground` | Stars and review scores |

Pink, indigo and sky come from GO Rentals (gorentals.co.nz); navy and orange come from
Booking.com cars. `info` and `rating` now reuse brand blue and gold, so there are fewer
near-identical shades. A few dark-mode shades are marked "derived" in `styles.css` because the
sites don't define them.

**Colored text:** only these roles are readable as a text color on the page background:
`text-primary` (light mode), `text-link`, `text-highlight` (light mode), `text-success`,
`text-danger`, and every `text-*-subtle-foreground`. Don't use `text-accent`, `text-warning`,
`text-rating` or `text-callout` for text. They are too light (under 3:1); use them only as backgrounds.

### Lines, focus and links

| Class | Use for |
|---|---|
| `border-border` | Card edges, dividers, table lines |
| `border-input` | Form field borders |
| `outline-ring` / `ring-ring` | Focus outline (already applied to all elements by default) |
| `text-link` | Links on their own. In a text, use the `link` class: it is always underlined, because color alone isn't enough |
| `bg-skeleton` | Loading placeholder color (or use the `skeleton` class) |
| `bg-table-header`, `bg-table-hover`, `bg-table-stripe`, `border-table-border` | Used by `DataTable`; reuse for table-like lists |

### Color pairs (one class = background + matching text)

| Class | Looks like |
|---|---|
| `tone-primary` | Blue background, white text |
| `tone-secondary` | Light grey background, dark text |
| `tone-accent` | Gold background, dark brown text |
| `tone-muted` | Light grey background, grey text |
| `tone-surface` | Card color with its text color |
| `tone-success` | Green background, white text |
| `tone-warning` | Amber background, dark brown text |
| `tone-danger` | Red background, white text |
| `tone-highlight` | Pink background, white text |
| `tone-strong` | Navy background, white text |
| `tone-deep` | Indigo background, white text |
| `tone-info` | Brand blue background, white text |
| `tone-callout` | Orange background, dark text |
| `tone-sky` | Sky background, navy text |
| `tone-rating` | Gold background, dark text |
| `tone-strong-subtle` | Light navy background, navy text |
| `tone-deep-subtle` | Light indigo background, indigo text |
| `tone-area` / `tone-area-subtle` | Color of the area (see the start of this page) |

```tsx
<div className="tone-accent rounded-card p-gutter">Weekend offer: 20% off SUVs</div>
```

---

## 3. Typography

Every size has **one job**, on every page of every app. Titles are **fluid**: they grow smoothly between phone and desktop
with no breakpoints.

| Class | Phone → desktop | Weight | Its job |
|---|---|---|---|
| `text-display` | 32 → 48px | 800 | Hero of a start page (customer home, partner start page) |
| `text-h1` | 24 → 32px | 700 | Page title, one per page |
| `text-h2` | 20 → 24px | 700 | Title of a section or of a large card. Large amounts |
| `text-h3` | 17 → 18px | 600 | Title of one item: a car, a step, an offer, a booking, a dialog. Prices of items |
| `text-body` | 16px | 400 | Everything people read: sentences, messages, intro lines |
| `text-small` | 14px | 400 | Facts about an item (place, date, type), tables, buttons, labels and help of form fields |
| `text-caption` | 12px | 400 | Badges, times in a list, charts and maps |

- Plain `<h1>`, `<h2>`, `<h3>` and `<body>` have these sizes already, so **headings need no class**. The heading level follows
  the order of the page. If an item's title must be an `<h2>`, give it `text-h3`, so it still looks like an item.
- `<Price size="sm">` takes the size of the text around it: use it in tables, lists and sentences.
- Don't use any other size: no Tailwind sizes such as `text-lg`, and no sizes in pixels. `text-sizes.test.mjs` checks this.

Fonts: `font-sans` (Geist, the default), `font-display` (headings; Geist until you pick a brand
heading font) and `font-mono` (Geist Mono, for booking IDs and codes).
Headings get `font-display` and `text-wrap: balance`, and paragraphs get `text-wrap: pretty`, automatically.

**To give headings their own font:** in each app's `layout.tsx`, load it with `next/font` using
`variable: "--font-brand-display"` and add its `.variable` to `<html className>`. Nothing else changes.

---

## 4. Layout and spacing

| Class | What it does |
|---|---|
| `page-container` | Full width up to 90rem (1440px), centered, side padding that grows with the screen. Put it on every page wrapper. (Tailwind's own `container` jumps between breakpoint widths, so don't use it.) |
| `section` | Vertical padding between big page sections (32 → 64px). |
| `stack` | Vertical flex column with `gap-gutter` between children. |
| `auto-grid` | Grid that fits as many 16rem (256px) columns as there is room for. One column on phones. Change the minimum with `[--auto-grid-min:20rem]`. |
| `p-gutter`, `px-gutter`, `gap-gutter`, `m-gutter` … | Fluid spacing step (16 → 32px). Use it for card padding and grid gaps. |
| `py-section`, `mt-section` … | Fluid spacing step (32 → 64px) between sections. |
| `xs:` `sm:` `md:` `lg:` `xl:` `2xl:` | Breakpoints at 480 / 640 / 768 / 1024 / 1280 / 1536px, mobile-first. |

Normal Tailwind spacing (`p-4`, `gap-2`, `mt-6` …) is fine for small, fixed gaps inside components.

```tsx
<main className="page-container section stack">
  <h1>Available cars</h1>
  <div className="auto-grid">
    <Card>…</Card>
    <Card>…</Card>
  </div>
</main>
```

**Rules that keep pages from breaking:**

- Give flex and grid children that hold text `min-w-0` (`Card` already has it).
- Wrap wide tables in `overflow-x-auto` (`DataTable` already does).
- Never use a fixed `w-[1200px]`. Use `w-full max-w-…` instead.
- Long emails and URLs wrap automatically (`overflow-wrap` is set on `<body>`).

---

## 5. Shape and elevation

| Class | Value | Use for |
|---|---|---|
| `rounded-control` | 8px | Buttons, inputs, small tiles |
| `rounded-card` | 12px | Cards, panels, tables, dialogs |
| `rounded-full` | pill | Badges, avatars |
| `shadow-card` | soft | Cards that sit on the page |
| `shadow-overlay` | strong | Dropdowns, popovers, dialogs |
| `ease-standard` | curve | Transitions: `transition-colors duration-200 ease-standard` |

---

## 6. Forms

| Class | Put it on |
|---|---|
| `field` | `<input>`, `<select>`, `<textarea>`. Covers the border, focus ring, disabled state, and a red border when `aria-invalid="true"`. Text is 16px so iPhones don't zoom in. |
| `label` | `<label>` above a field |
| `hint` | Helper text under a field |
| `error-text` | Error message under a field |

```tsx
<div>
  <label className="label" htmlFor="pickup">Pickup city</label>
  <input id="pickup" className="field" aria-invalid={!!error} aria-describedby="pickup-msg" />
  {error
    ? <p id="pickup-msg" className="error-text">{error}</p>
    : <p id="pickup-msg" className="hint">We'll show cars near this city.</p>}
</div>
```

---

## 7. Other utilities

| Class | What it does |
|---|---|
| `link` | Brand-colored inline link that underlines on hover |
| `skeleton` | Pulsing loading block: `<div className="skeleton h-4 w-40" />` |

### Effects (`fx-`)

Ready-made animations and text effects. You can see each one live in the **Effects** section of
the UI Kit app. They all stop automatically for users who turn on "reduce motion" in their OS.

**Buttons and surfaces**

| Class | What it does | Good for |
|---|---|---|
| `fx-glow` | Soft glow that pulses forever | The one main CTA on a page |
| `fx-glow-hover` | Glow only on hover or keyboard focus | Secondary CTAs |
| `fx-shine` | A light sweep crosses the element every 3s | Offer and premium buttons |
| `fx-shine-hover` | One light sweep when hovered | Buttons, cards |
| `fx-pulse-ring` | Ring expands outward, like a radar ping | Live dot, "new" indicator |
| `fx-press` | Shrinks slightly while pressed | Any button |
| `fx-lift` | Rises with a bigger shadow on hover | Clickable cards |
| `fx-gradient-border` | Moving brand-gradient border (add your own `rounded-*`) | Featured or premium card |
| `fx-float` | Gentle up-and-down movement | Car images, illustrations |

**Entrance and one-shot** (play once when the element appears)

| Class | What it does |
|---|---|
| `fx-fade-in` | Fades in |
| `fx-fade-up` | Fades in while moving up |
| `fx-scale-in` | Fades in while growing (dialogs, popovers) |
| `fx-shake` | Shakes once (wrong input). To play it again, re-render the element with a new `key`. |

**Text**

| Class | What it does |
|---|---|
| `fx-text-gradient` | Brand gradient text (primary → pink). Change the ends with `[--fx-from:var(--deep)] [--fx-to:var(--info)]` |
| `fx-text-shimmer` | A light band slides across the text (loading labels) |
| `fx-text-glow` | Colored glow around the text |
| `fx-underline` | Underline grows from the left on hover (nav links) |
| `fx-marker` | Highlighter stroke draws in behind the text (default gold) |

**Gradients** (a preset only picks colors; combine it with a class below)

| Class | What it does |
|---|---|
| `fx-grad-brand` `fx-grad-royal` `fx-grad-ocean` `fx-grad-sunset` `fx-grad-gold` `fx-grad-forest` | Color presets |
| `fx-grad-angle-<deg>` | Direction, e.g. `fx-grad-angle-180` (top → bottom) |
| `fx-text-gradient` | Gradient text |
| `fx-bg-gradient` | Gradient background. Set the text color yourself; white is readable on brand, royal and ocean. |
| `fx-gradient-animate` | Makes a gradient text or background flow back and forth |
| `fx-underline-gradient` | Gradient underline |

```tsx
<h1 className="fx-text-gradient fx-grad-sunset fx-gradient-animate">Weekend sale</h1>
<div className="fx-bg-gradient fx-grad-royal text-white rounded-card p-gutter">Members save 15%</div>
```

**Backgrounds and borders**

| Class | What it does |
|---|---|
| `fx-bg-aurora` | Soft moving color blobs (hero sections). Colors from a preset, if one is set. |
| `fx-bg-spotlight` | Glow from the top center |
| `fx-bg-dots` / `fx-bg-grid` | Dot or line pattern. Change spacing with `[--fx-size:24px]` |
| `fx-glass` | Frosted see-through panel (over images or gradients) |
| `fx-border-spin` | Gradient border that rotates (add `rounded-*`; works with presets) |
| `fx-border-beam` | A beam of light travels around the border |
| `fx-glow-border` | Static glowing border (uses `fx-color-*`) |

**More motion**

| Class | What it does |
|---|---|
| `fx-zoom-hover` | Zooms the image, video or SVG inside on hover. Put it on the wrapper. |
| `fx-tilt-hover` | Slight tilt and grow on hover |
| `fx-pop-hover` | Bold offset shadow on hover (uses `fx-color-*`) |
| `fx-wiggle` `fx-bounce` `fx-heartbeat` `fx-breathe` `fx-spin-slow` | Attention loops (bell, scroll hint, favourite, status dot, loader) |
| `fx-slide-in-left` `fx-slide-in-right` `fx-slide-down` `fx-zoom-in` `fx-blur-in` `fx-flip-in` `fx-pop-in` `fx-reveal` | More entrances (play once, work with `fx-delay-*`) |

**On scroll** (Chrome, Edge, Safari 26+; other browsers show the element normally)

| Class | What it does |
|---|---|
| `fx-scroll-reveal` | Fades up as it scrolls into view |
| `fx-scroll-scale` | Grows in as it scrolls into view |
| `fx-scroll-rise` | Moves up into place without fading, so its text can always be read. Distance: `[--fx-rise:4rem]` |
| `fx-scroll-progress` | Reading-progress bar pinned to the top: `<div className="fx-scroll-progress fx-grad-brand" />` |

**Cars** (for `CarIllustration`; the wheels turn as far as the car moves)

| Class | What it does |
|---|---|
| `fx-car-roll` | On a card or link: the car inside rolls forward a little on hover or focus |
| `fx-car-scroll` | The car drives from left to right while the page scrolls. Put it around one full-width element with the car at its right end, and set `[--fx-car-width:9rem]` |

`<CarScene drive>` drives the car in from the left once.

**More text**

| Class | What it does |
|---|---|
| `fx-typewriter fx-chars-<n>` | Types itself out with a blinking caret. `n` = number of characters. Use with `font-mono`. |
| `fx-text-neon` | Glowing neon sign with a flicker (best on dark backgrounds; uses `fx-color-*`) |
| `fx-text-stroke` | Outline-only text |
| `fx-text-3d` | Stacked 3D shadow (uses `fx-color-*`, default indigo) |
| `fx-text-on-image` | Shadow that keeps text readable over photos |
| `fx-text-fill-hover` | Text fills with color from left to right on hover |
| `fx-squiggle` | Wavy underline |

**SplitText component** (letter-by-letter or word-by-word animation)

```tsx
import { SplitText } from "@car-rentals/ui";

<SplitText as="h1" text="Drive away today" />                       // letters rise in
<SplitText effect="blur" text="Your car is ready" />                // rise | fade | blur | wave
<SplitText by="word" stagger={120} text="Free cancellation" />      // word by word
```

Screen readers hear the normal sentence, and words never break in the middle.
Don't combine it with `fx-text-gradient`, because the gradient may not show on the animated letters.

**Modifiers**

| Class | What it does |
|---|---|
| `fx-color-<role>` | Sets the effect's color: `fx-color-highlight`, `fx-color-success`, `fx-color-accent`, … (any theme color). Default is `primary` (`accent` for `fx-marker`). |
| `fx-delay-<ms>` | Delays an entrance effect: `fx-delay-100`, `fx-delay-250`. Use it to stagger list items. |

```tsx
<Button variant="highlight" size="lg" className="fx-glow fx-color-highlight fx-shine fx-press">
  Reserve now
</Button>

{cars.map((car, i) => (
  <Card key={car.id} className="fx-fade-up fx-lift" style={{ "--fx-delay": `${i * 80}ms` } as React.CSSProperties}>
    …
  </Card>
))}
```

**Rules:**

- **One animation per element.** Every looping, entrance, scroll and border animation (`fx-glow`,
  `fx-pulse-ring`, `fx-float`, `fx-wiggle`, `fx-bounce`, `fx-heartbeat`, `fx-breathe`, `fx-spin-slow`,
  every `fx-fade-*` / `fx-slide-*` / `fx-*-in` / `fx-reveal`, `fx-shake`, `fx-marker`,
  `fx-typewriter`, `fx-text-neon`, `fx-text-shimmer`, `fx-scroll-*`, `fx-border-spin`,
  `fx-border-beam`, `fx-gradient-animate`, `fx-bg-aurora`) replaces the others on the same element.
  Wrap the element in a `<div>` to stack two.
- **These combine freely** with any of the above: `fx-shine`, `fx-shine-hover`, `fx-glow-hover`,
  `fx-lift`, `fx-press`, `fx-tilt-hover`, `fx-zoom-hover`, `fx-pop-hover`, `fx-underline`,
  `fx-text-gradient`, `fx-text-glow`, `fx-text-3d`, `fx-text-stroke`, the `fx-grad-*` presets and
  `fx-color-*`.
- **Use them sparingly.** The customer app uses no looping effects, except the small car while we look for a driver and the cars in the footer. In the other apps: at most one looping effect (`fx-glow`, `fx-shine`, `fx-pulse-ring`,
  `fx-float`) per screen. Several moving things at once look busy and pull attention from each other.
- **Inline delays:** for a computed delay in a loop, set `--fx-delay` inline as shown above.
  Tailwind only generates classes it can find written out in your code, so a built class like
  `` `fx-delay-${i * 80}` `` won't work.

---

## 8. Components

### Button

```tsx
<Button>Book now</Button>                                  // primary, md
<Button variant="secondary">Cancel</Button>
<Button variant="accent" size="lg">Get 20% off</Button>
<Button variant="outline">View details</Button>
<Button variant="ghost">Skip</Button>
<Button variant="danger">Cancel booking</Button>
<Button variant="highlight">Get the app</Button>
<Button variant="deep">Contact us</Button>
<Button variant="link">Terms</Button>
<Button size="icon" aria-label="Close">×</Button>
<Button fullWidth type="submit">Pay ₹4,900</Button>
```

| Prop | Values | Default |
|---|---|---|
| `variant` | `primary` `secondary` `accent` `outline` `ghost` `danger` `highlight` `deep` `link` | `primary` |
| `size` | `sm` (32px) `md` (40px) `lg` (48px) `icon` (40×40) | `md` |
| `fullWidth` | `true` | — |
| `type` | `button` `submit` `reset` | `button` (so it never submits a form by accident) |
| `className` | extra classes. These override the button's own classes safely through `cn()`. | — |

Need a link that looks like a button? Use `buttonVariants`:
`<Link href="/cars" className={buttonVariants({ variant: "outline" })}>Browse cars</Link>`

### Badge

```tsx
<Badge tone="success">Active</Badge>
<Badge tone="warning">Pending</Badge>
<Badge tone="danger">Rejected</Badge>
<Badge tone="primary">New</Badge>
<Badge tone="highlight">Hot deal</Badge>
<Badge tone="info">Free cancellation</Badge>
<Badge tone="callout">Only 2 left</Badge>
<Badge tone="rating">★ 8.6</Badge>
<Badge>Draft</Badge>                      // neutral
```

### Card

```tsx
<Card>…</Card>                             // surface color, border, shadow-card, fluid padding
<Card className="p-0">…</Card>             // override anything with className
```

### DataTable

See the props documented in `src/components/data-table.tsx`. Main ones: `data`, `columns`,
`getRowId`, `onRowClick`, `variant` (`default` | `striped` | `bordered`), `rowHeight`,
`stickyHeader`.

### Logo

```tsx
<Logo />                          // mark and name, 32px tall
<Logo variant="compact" />        // the mark on phones, with the name from 640px. For headers with a badge
<Logo variant="mark" />           // the mark only
<Logo className="h-10" />         // a taller mark
```

It is drawn in the page, so it needs no image file. The name takes the text color around it and the mark uses `text-link`.
On a band that is dark in both themes, put `data-theme="dark"` on the band: everything inside then uses the colors of the dark
theme. The navy footer does this. For the logo alone, give the mark the same color as the text: `<LogoMark className="text-current" />`.

The icons are files in each app's `app/` folder: `icon.svg` (browser tab) and `apple-icon.png` (phone, 180×180). The customer app
also has `opengraph-image.png` (shared links, 1200×630). If the logo changes, change these too.

### RoadStory

Steps along a road. In the middle of the screen the page waits while people scroll down: the car follows the scrolling, and each step
appears when the car stops there. It never plays backwards. Once it has left the screen at the bottom, it is ready to play again.

```tsx
<RoadStory id="how-it-works" title="How it works" steps={[{ title: "Tell us the trip", body: "…" }]} car="HATCHBACK">
  {/* The rest of the page */}
</RoadStory>
```

Put everything that comes after it on the page inside. It waits below the story, so the story is only as high as its content and there is no gap.

Use it once on a page, with two to four short steps. It needs `<AppHeader sticky>` above it, and no parent with `overflow: hidden`. All steps
simply stand there with less motion, without JavaScript, for people who use the Tab key, and when the story is higher than the screen.

### FleetStreet

A city street over the whole width, for the end of a page. Rental cars drive by, wait at the red light, and go on when it is green.
They move only while the street is on the screen. A button stops them, because movement that goes on needs one (WCAG 2.2.2). With less
motion they stand still. Put it in a parent with `data-theme="dark"` for a street at night.

### LoadOnView

Content far down a page. It loads shortly before someone scrolls to it (400px), or as soon as someone uses the Tab key, and then stays.

```tsx
<LoadOnView placeholder={<div aria-hidden="true"><CarsSkeleton /></div>}>
  <Cars />
</LoadOnView>
```

Keep headings and fixed text outside, so search engines and screen readers always find them.

### CarIllustration, CarPicture and CarScene

Our own car drawings, in theme colors. `type` is `HATCHBACK`, `SEDAN`, `SUV` or `PREMIUM`.

```tsx
<CarIllustration type="SUV" />                       // side view, as wide as its box
<CarIllustration type="SUV" label="Grey SUV" />      // with a text for screen readers
<CarScene type="SEDAN" />                            // the car on a city street, fills its box like a photo
<CarScene type="SUV" place="home" />                 // in front of a house
<CarScene type="SEDAN" drive />                      // the car drives in once: for the main picture of a page
<CarPicture type="SUV" photo={car.photo} />          // 16:9 picture of a card: the photo, or the drawing without one
```

Leave out `label` when the name of the car is next to the drawing. Use `CarScene` where a photo is missing. The paint is set in
`styles.css` section 2 (`--car-*`, `--scene-*`).

### AppHeader

`variant="bar"` fills the header with the color of its `area`, or of the customer site without one. Links, buttons and badges inside take the colors of the bar by
themselves. With the other variants, `area` only adds a line of color at the top. `ConsoleLayout` with an `area` always uses the bar. `navAlign="start"` puts the links next to the logo, `"end"` (default) next to the buttons on the right.

### ThemeToggle

```tsx
<ThemeToggle />                   // cycles ☀ Light → ☾ Dark → ◐ Auto, remembered per browser
```

It needs `themeScript()` in the app's `<head>`, which every app layout already has.

### ZoneLink

Links to a page in **another app**. This does a full page load.

```tsx
<ZoneLink zone="admin" href="/partners/accounts">Admin</ZoneLink>
```

Inside the same app, use `next/link`.

### All other components

Import them from `@car-rentals/ui`. Each prop is described in the component's file in `src/components/`.

| Group | Components |
|---|---|
| Forms | `Input` `Textarea` `Select` `Combobox` `NumberInput` `Checkbox` `CheckboxGroup` `RadioGroup` `Switch` `FileUpload` `DateRangePicker` `DateTimePicker` `OtpInput` `RatingInput` `FormField` |
| Data | `Price` `PriceBreakdown` `Avatar` `Rating` `Tabs` `Accordion` `Stepper` `Timeline` `StatCard` `BarChart` `SplitBar` `ImageGallery` `MapView` `AvailabilityCalendar` |
| Feedback | `Alert` `toast` `Toaster` `Spinner` `Skeleton` `TableSkeleton` `EmptyState` `Tooltip` |
| Overlays | `Dialog` `ConfirmDialog` `Drawer` `Popover` `DropdownMenu`. Open them with a `TriggerButton`. If a focused button inside is disabled, the dialog takes the focus, so Esc keeps working. |
| Page frame | `AppHeader` `AppFooter` `MapLayout` `ConsoleLayout` `SideNav` `BottomNav` `Breadcrumbs` `Pagination` `UIProvider` |
| Pictures | `Logo` `LogoMark` `CarIllustration` `CarPicture` `CarScene` `RoadStory` `FleetStreet` |
| Other | icons such as `CalendarIcon`, `CabIcon` (side view, for menus) and `CarIcon` (from above, for maps), `SeatIcon`, `GearboxIcon` and `FuelIcon`, `StarField`, `formatPrice`, and date helpers such as `today` and `parseDate` |

### BottomNav

A bar with the main pages at the bottom of a phone, for pages that people use with one hand. Use up to 5 items with short labels. `ConsoleLayout` shows it when `smallScreenNav="bottom"`, instead of the menu button.

```tsx
<BottomNav items={[{ href: "/driver", label: "Home" }, { href: "/driver/trips", label: "Trips" }]} currentHref={pathname} />
```

It needs `<UIProvider navigate>`. Move toasts to the top in such an app: `<UIProvider toaster={{ position: "top-right" }}>`.

### DateTimePicker

One date plus a time from a list. The value has no time zone, and is `null` until both parts are chosen.

```tsx
<DateTimePicker label="Pick-up" value={start} onChange={setStart} minValue={earliest} minuteStep={30} />
```

> **Date pickers and `<Suspense>`:** `DateTimePicker`, `DateRangePicker` and `AvailabilityCalendar` read
> today's date. Render them inside `<Suspense>` with a skeleton, or the production build of the page fails.

### Combobox

A select that people can type in. It also finds words in the `description`, in any order: "29 gurugram" finds "Sector 29". The best
matches come first. It draws at most 50 rows, so thousands of items stay fast.

```tsx
<Combobox label="Pickup" items={places} selectedKey={value} onSelectionChange={setValue} menuTrigger="focus" />
```

### OtpInput

Login code or trip start code. Paste and phone autofill work.

```tsx
<OtpInput label="Start code" length={4} value={code} onChange={setCode} onComplete={startTrip} error={error} />
```

### RatingInput

Lets someone give stars. The value is `null` until they choose. To show a score, use `Rating`.

```tsx
<RatingInput label="How was your driver?" value={stars} onChange={setStars} error={error} required />
```

### PriceBreakdown

Amounts are in **rupees**. `total` is shown as given; the component never adds it up.

```tsx
<PriceBreakdown
  lines={[{ id: "rental", label: "Rental", detail: "2 days × ₹900", amount: 1800 }]}
  total={6800}
  note="₹4,900 of the deposit is refunded after the car is returned."
/>
```

### Timeline

What happened and when. `status` is `complete` (default), `current`, `upcoming` or `failed`.
For steps the user works through, use `Stepper`.

```tsx
<Timeline items={[{ id: "1", title: "Confirmed", time: "27 Dec, 10:00 am" }, { id: "2", title: "Driver assigned", status: "current" }]} />
```

### StatCard

One number for a dashboard. `trend.tone` (`good`, `bad`, `neutral`) says if the change is good.

```tsx
<StatCard label="Trips today" value="18" trend={{ direction: "up", label: "4 more than yesterday", tone: "good" }} />
```

### BarChart

Up to about 12 bars side by side, e.g. money for each week. Each bar can have parts. Pointing at a bar or tapping it shows the exact values in the line above. Screen readers get a table. `formatShort` is for the number on a bar.

```tsx
<BarChart
  label="Earned in the last 8 weeks"
  data={[{ id: "w1", label: "22 Dec", detail: "22 Dec – 28 Dec 2026", parts: { paid: 4200, pending: 800 } }]}
  series={[{ id: "paid", label: "Paid", tone: "primary" }, { id: "pending", label: "Pending", tone: "callout" }]}
  formatValue={formatRupees}
  formatShort={formatRupeesShort}
/>
```

### SplitBar

One amount split into up to 4 parts. Each part has its amount and share as text.

```tsx
<SplitBar label="Where the money goes" parts={[{ id: "keep", label: "You keep", value: 480, tone: "primary" }, { id: "fee", label: "Platform fee", value: 200, tone: "highlight" }]} formatValue={formatRupees} />
```

**Colors of charts:** use `primary`, `callout`, `highlight` and `neutral`, in this order. They are checked for color blindness and contrast in both themes. Gold is too weak on white. On money pages, `primary` is always the money of the person who looks at it.

### AvailabilityCalendar

Always-open calendar. Taken days are crossed out. Both ends of a range are included.

```tsx
<AvailabilityCalendar label="Availability of Honda City" blockedRanges={taken} value={range} onChange={setRange} minValue={today(getLocalTimeZone())} />
```

### ImageGallery

```tsx
<ImageGallery label="Photos of Honda City" images={[{ src: "/city-front.jpg", alt: "Front of the car" }]} />
<ImageGallery label="Photos of Honda City" images={[]} fallback={<CarScene type="SEDAN" />} />
```

Without images it shows the `fallback`, which fills the same box, or else a text.

### MapView

Places on a map, with their names as text below it. Marker `kind`: `place`, `pickup` or `drop`.

- **Without `styleUrl`:** a simple drawing with the markers, the `route` and the `car`.
- **With `styleUrl`:** a real street map (MapLibre), loaded only in the browser. It shows the markers, the `route` and the `car`.
  If it can't load within 15 seconds, or the browser has no WebGL2, the drawing appears with a message.
  The style may use normal map squares or one `.pmtiles` file (`pmtiles://https://…`).

`MapView` doesn't work out routes. Pass the points of the road. If you only have the two ends, set `isRouteApproximate`:
the line is dashed and a note says that it doesn't follow the roads.

Keep the `markers` and `route` lists stable between renders: a new list moves the real map back to them.

**A moving car:** pass `car` and change only its place. It slides to each new place, on a street map along the `route`, and the driven part
of the line fades. It jumps when the visitor prefers less motion. When someone moves the map, a "Centre on car" button appears; the map then
follows the car. Set `isStale` when the place is old. Say in text what the car does: the map is hidden from screen readers.

**Two themes:** `darkStyleUrl` is the same map for the dark theme. Without it, the map stays light.

**In `MapLayout`:** set `isFullSize`. The map then fills its box without a frame. The names lie on top of it on large screens; on phones only
screen readers get them, so show the places in the panel too, or set `hasNamesOnPhones` to list them below the map. Set `centre` for a map that has no `markers` yet, and keep that object stable.

Without `isFullSize`, the map is 16:9. For several places, use a taller shape on phones: `classNames={{ map: "aspect-square sm:aspect-video" }}`.

```tsx
<MapView label="Trip to the airport" markers={[{ id: "a", label: "Station", kind: "pickup", lat: 12.98, lng: 77.57 }]} route={points} />
<MapView label="Your trip" markers={places} route={road} car={{ label: "Your car", lat: 28.63, lng: 77.21, heading: 90 }} styleUrl={style} />
<MapView label="Our centres" markers={centres} styleUrl="https://tiles.openfreemap.org/styles/liberty" />
```

### MapLayout

A page around one map: panel on the left (420px) and a map as high as the screen, or on phones the map on top and the panel below.
`action` is the main button of the page. It stays at the bottom of the screen. The page scrolls, not the panel, so the footer can be reached.

```tsx
<MapLayout map={<MapView isFullSize label="Your trip" markers={places} route={road} />} action={<Button size="lg" fullWidth>Book Sedan</Button>}>
  <h1>Confirm your cab</h1>
</MapLayout>
```

It needs `<AppHeader sticky>` above it. If something else is above the header, the map ends below the screen: set `--map-bottom` to that
height, and the credit of the map moves up.

### ConsoleLayout and SideNav

Page frame for the partner and admin apps: a sidebar on large screens, a menu drawer on small ones.
Paths don't include the app's basePath; `UIProvider` adds it. `footer` is shown under every page, but not on phones with
`smallScreenNav="bottom"`: the bar is there.

```tsx
<ConsoleLayout area="admin" badge={<Badge tone="area">Admin</Badge>} sections={sections} currentHref={usePathname()}>
  {children}
</ConsoleLayout>
```

### cn()

Merges class names and resolves Tailwind conflicts (the last one wins):
`cn("px-4", isWide && "px-8")`.

---

## 9. Changing the theme

| Want to… | Edit |
|---|---|
| Rebrand (new blue, new pink) | `styles.css` → section **1. Palette** (hex values only). Also update `themeColor` in `src/lib/brand.ts`. |
| Change the name or tagline | `src/lib/brand.ts` (`BRAND`) |
| Change the logo, browser icon or share image | `src/components/logo.tsx` and the files in each app's `app/` folder |
| Change the default theme for new visitors | `NEXT_PUBLIC_THEME` = `light` / `dark` / `system` |
| Change what a role uses (for example primary uses a darker blue) | `styles.css` → section **2** (`:root` for light, `[data-theme="dark"]` for dark) |
| Change text sizes, spacing, radius, shadows | `styles.css` → section **3b** |
| Add a reusable class | `styles.css` → section **5** (`@utility my-class { … }`) |
| Add a component | `src/components/<name>.tsx`, then export it from `src/index.ts` |
| Change fonts | `next/font` imports in each app's `app/layout.tsx` (headings: `--font-brand-display`) |
| Add a custom text size, radius, shadow or spacing name | `styles.css` **and** the matching list in `src/lib/cn.ts` |
| Style one app differently | That app's `globals.css`, **below** the two imports (override `--primary` etc. in `:root` **and** `[data-theme="dark"]`) |

When you add a new background role, also add its `-foreground` pair. Check the pair's contrast
(at least 4.5:1 for normal text) in **both** themes before merging.

---

## 10. Don't / Do

| Don't | Do |
|---|---|
| `bg-blue-600 text-white` | `bg-primary text-primary-foreground` or `tone-primary` |
| `text-gray-500` | `text-muted-foreground` |
| `dark:bg-zinc-900` | `bg-surface` (it switches on its own) |
| `text-2xl md:text-4xl lg:text-5xl` | `text-h1` |
| `w-[1200px] mx-auto px-6` or `container` | `page-container` |
| `bg-gray-50`, `text-zinc-600` (Tailwind palette) | `bg-muted`, `text-muted-foreground` |
| `text-warning` / `text-accent` for text | `text-warning-subtle-foreground` / `bg-accent text-accent-foreground` |
| `grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4` for cards | `auto-grid` |
| Copy-pasting 10 Tailwind classes for every input | `field` |
| `<button className="…long list…">` | `<Button variant="…">` |
