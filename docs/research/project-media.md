# Project preview images in a card list

Question: how do well-made portfolios and product galleries show a site screenshot in a list of project cards without the image taking over the screen, especially on phones?

Researched 2026-12-10. Every size below was measured in headless Chromium (Playwright) at viewport widths 390 and 1280, unless marked "from markup". Class names are copied from the live HTML.

## Baseline: our card today

From `src/components/features/case-study.tsx` and a measurement of https://nrios.dev/projects:

| Width | Card outer | Card padding | Card height today |
| --- | --- | --- | --- |
| 390 | 350px | 20px (inner 310px) | 524-764px |
| 1280 | 876px | 28.8px (inner ~818px) | 378-498px |

- A phone card is already most of an 844px screen before any image is added.
- On desktop the right column already holds the highlight stat (`md:grid-cols-[minmax(0,1fr)_auto]`, `md:text-right`).
- Screenshots are 1440x900, which is 16:10. A 16:10 box shows the whole capture. Any wider box (16:9, 2:1, 1200:630) crops and needs `object-top`.

## What the guidance says

- **NN/g, list thumbnails on mobile.** "If the image is essential for choosing an item in the list, place it on the left. Otherwise, if the image is secondary to the text, position it on the right." Also: "If you cannot always include an image with each list item, place the thumbnails on the right to support text scanning." And "The less important the image, the smaller it can be", but "if the thumbnail is too small, it will no longer be recognizable." https://www.nngroup.com/articles/mobile-list-thumbnail/
- **NN/g, image vs list on mobile.** Images must "be presented at a large enough size to be recognizable", and "images presented as a tiny thumbnail within a list layout do not" work well. https://www.nngroup.com/articles/image-vs-list-mobile-navigation/
- **NN/g, cards.** "Card layouts are less scannable than lists", and a card collection should use "a consistent visual treatment of items that will be compared." https://www.nngroup.com/articles/cards-component/
- **Chrome card guidance.** Set `aspect-ratio` and `object-fit: cover` on the `<img>` itself. Size the layout to the card with container queries. In a narrow card, "stack the regions in source order". In a wide card, move media into a side column, only for cards that have media (`:has()`). "A card without media stays single-column at every width, and must not reserve an empty media column." https://developer.chrome.com/docs/modern-web-guidance/guides/ui-components/card.md.txt
- **GitHub social preview.** At least 640x320, 1280x640 for best display. That is 2:1. https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/customizing-your-repositorys-social-media-preview

## Patterns

### 1. Small fixed thumbnail: beside the text on desktop, under the tags on phones

- **Who.** Brittany Chiang, Projects section. https://brittanychiang.com/
- **Markup.** Each project is `grid gap-4 sm:grid-cols-8`. Text is `sm:order-2 sm:col-span-6`. The image comes last in source order (after description, stat and tags) and is `aspect-video object-cover rounded border-2 border-slate-200/10 sm:order-1 sm:col-span-2`, with `width="200" height="48"` attributes.
- **Phones.** Single column, so the image renders **under the tag chips, left-aligned, at 200x113**. It does not stretch to the column width.
- **Desktop.** It moves to a left column: 140x79 at 1280.
- **Size.** 16:9. Roughly 200px wide on phones, 140px on desktop.
- **Trade-offs.** It costs only ~130px of height on a phone, and the text is read first. The image is too small to read any text in it, so it works as a "this is what it looks like" cue. Brittany puts it on the left on desktop, but every one of her projects has an image. NN/g says to use the right side when some items have none. No shadow, only a 2px border.

### 2. Image on top, fixed height

- **Who.** Magic UI portfolio template, "My Projects". https://portfolio-magicui.vercel.app/
- **Markup.** Card `flex flex-col border rounded-xl overflow-hidden`. The media is `w-full h-48 object-cover` above `p-6` content: title, `<time>` date range, description, then tag chips pinned with `mt-auto`. Grid `grid-cols-1 sm:grid-cols-2 max-w-[800px]`. Content-wise this is the closest match to our card.
- **Phones.** Full card width, 340x192.
- **Desktop.** Two columns, 304x192.
- **Size.** Same 192px height at every width, so the ratio changes (1.8:1 on a phone, 1.6:1 in the two-column grid).
- **Trade-offs.** It reads as a banner without growing with the card. The assets are composed for the slot: the Chat Collect media shows a framed screenshot on a solid red backdrop, so a 192px crop still reads as a picture rather than a sliver of a page. In a single wide column like ours (818px inner), 192px would be a 4.3:1 strip, close to the slim banner that felt cramped.

### 3. Image on top, fixed aspect ratio, cropped from the top

- **Who.** Vercel templates gallery. https://vercel.com/templates
- **Markup.** Card is a link, `flex h-full flex-col rounded-xs`. The image box is `relative aspect-[1200/630] overflow-hidden bg-background-200`, the image `object-cover object-top`. Content sits below in `flex flex-col gap-3 p-6`, with the description `line-clamp-2`. The grid is `grid-cols-1 @md:grid-cols-2 @4xl:grid-cols-3` (container queries).
- **Phones.** 342x180.
- **Desktop.** 395x207 in a three-column grid.
- **Size.** 1.9:1, the Open Graph ratio.
- **Trade-offs.** Consistent and simple. It only stays small because the cards share a multi-column grid. In one full-width column the same ratio would be ~430px tall at 818px. `object-top` keeps the site header, which is usually the most recognizable part of a capture.

### 4. Full-width figure between the title and the body

- **Who.** Linear changelog. https://linear.app/changelog
- **Markup.** Each entry is a grid with the date in a left column on desktop, stacked on phones (`--grid-areas-mobile`). Inside: an `h2` link, then a `<figure>` with a zoomable image (`border-radius:8px`, intrinsic 3840x2160), then prose.
- **Phones.** 342x192. **Desktop.** 582x327.
- **Size.** 16:9 at the full text column width.
- **Trade-offs.** It is an article feed, not a card list, so the image is the main content. This is the "too much screen" option we already tried.

### 5. Image-led grid (archive)

- **Who.** Lynn Fisher, site archive. https://lynnandtonic.com/archive/
- **Markup.** One `<img>` per year, intrinsic 1150x700, with descriptive alt text.
- **Phones.** 350x213. **Desktop.** 434x264.
- **Size.** About 1.64:1, close to 16:10.
- **Trade-offs.** Right when the visual is the point (NN/g's "image is essential" case). Wrong for us, because our cards are text-led.

### 6. No image in the list at all

- **Who.** Rauno Freiberg (https://rauno.me/projects: title, leader, year), Paco Coursey (https://paco.me/: name plus one line), Emil Kowalski (https://emilkowal.ski/: name plus description), Lee Robinson (https://leerob.com/). The fetched home page HTML of Josh Comeau (https://www.joshwcomeau.com/), Cassie Evans (https://cassie.codes/) and Jhey Tompkins (https://jhey.dev/) also has no project images.
- **Trade-offs.** Most of the developer portfolios named in the brief keep the list text-only. Where they show visuals, those live on a separate page (Rauno's `/craft` is a grid of autoplay videos). This is a legitimate end state for cards without a screenshot.

### Named in the brief but not observed in the sampled sites

Browser-framed thumbnails, device mockups, hover-reveal previews and an image peeking from the card's bottom edge did not show up in any sampled site's markup. Magic UI's media shows a framed screenshot on a colored plate, but the frame is baked into the asset, not built in CSS. Hover-reveal also does nothing on touch, so it cannot be the phone solution.

### Sources that could not be read

- Material 3 cards guidelines render client-side, and the fetch returned only the title. Nothing here is cited from M3.
- Read.cv returns `402 DEPLOYMENT_DISABLED` (the service is shut down).
- Dribbble's shot-size help article returns 404.
- LinkedIn's Projects media UI needs a login. Only third-party how-to guides were found, so nothing is claimed about its layout.
- The Apple HIG has no card component guidance to compare against.

## Verdict: a centered image under the tag chips

- **Is it used?** Partly. Brittany Chiang puts the image under the tag chips on phones. It is **left-aligned at a fixed 200px**, not centered. No sampled site centers a screenshot under the content.
- **Does it read well?** Putting the image last works. The title, dates and description are read first, the image costs no height above the fold of each card, and a card without an image just ends at its chips, so mixed lists stay consistent (it acts like NN/g's right-side advice).
- **Centering does not.** Everything in our card hangs off the left text edge. A narrower centered image floats on its own axis and reads as a stray element rather than part of the card. Either left-align it at a fixed width (Brittany) or run it to the full inner width (then centering is moot).

## Recommendation for nrios.dev, ranked

Constraints: no shadows or gradients, mobile first, some projects have no image, a single column of cards 310px inner at 390 and ~818px inner at 1280.

### 1. Thumbnail under the tags on phones, right column on desktop (adapted from Brittany Chiang)

- **390.** After the tag chips, `mt-4`, left-aligned, 200x125 at 16:10 (the whole capture, no crop). `rounded-xl`, a 1px border in a neutral line token, `bg-surface-raised` while loading. Adds ~141px.
- **1280.** A right column of 240x150 (16:10), top-aligned with the title row, via a `md:grid-cols-[minmax(0,1fr)_15rem]` grid that applies only when the card has an image.
- **Stat conflict.** The highlight stat currently owns that right column. Move it into the text column on desktop, for example as one line beside the dates or under the role line, as it already sits on phones.
- **No image.** The grid falls back to one column, with no empty slot (Chrome guidance).
- **Why first.** The smallest height cost on phones, the text stays first, mixed lists stay even, and it fits a flat, bordered style.

### 2. Short top banner with the screenshot inset on a plate (the banner feel at a fixed cost)

- **Shape.** A full-bleed band at the top of the card in `bg-surface-raised`: **160px tall at 390, 224px at 1280**. The screenshot sits inside, inset 20px from the top and sides (the card padding), 16:10, `rounded-t-lg` with a 1px border, and the band's bottom edge cuts it off. At 390 the inset image is 310 wide, so about 140px of its top shows. At 1280, cap the inset image at ~560px wide and center it, so about 200px of the header and hero shows.
- **Why it is not the cramped slim banner.** The band frames the crop, so it reads as a window onto the site rather than a thin strip of one. This is the composition of the Magic UI media, built in CSS so the 1440x900 captures work as they are.
- **No image.** Drop the band. The card starts at the title, like today.
- **Trade-off.** It still costs 160px on a phone above the text. Only use it if the banner look is worth that.

### 3. Fixed-height top image with `object-top` (Magic UI)

- **Sizes.** **h-44 (176px) at 390, h-56 (224px) at 1280**, full bleed, `object-cover object-top`, flat bottom edge, 1px divider line.
- **What it shows.** At 390 (350 wide) that is the top 724px of the 1440 capture, close to a full first screen. At 1280 (876 wide) it is only the top 368px, so it reads as a header strip.
- **Trade-off.** It is the simplest change to the current component (the existing `h-18 md:h-30` wrapper with taller values). It is still the same idea as the slim banner, just taller, so the desktop crop may again feel cramped.

## Sources

- https://brittanychiang.com/
- https://portfolio-magicui.vercel.app/
- https://vercel.com/templates
- https://linear.app/changelog
- https://lynnandtonic.com/archive/
- https://rauno.me/projects
- https://paco.me/
- https://emilkowal.ski/
- https://leerob.com/
- https://www.joshwcomeau.com/
- https://cassie.codes/
- https://jhey.dev/
- https://www.nngroup.com/articles/mobile-list-thumbnail/
- https://www.nngroup.com/articles/image-vs-list-mobile-navigation/
- https://www.nngroup.com/articles/cards-component/
- https://developer.chrome.com/docs/modern-web-guidance/guides/ui-components/card.md.txt
- https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/customizing-your-repositorys-social-media-preview
