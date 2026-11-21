# Scroll Experience Correction

Review branch: `review/scroll-story-correction`. This corrects the rejected transition/gallery without replacing the Direction A identity or project content. Nothing is deployed or merged.

## Replaced

- Deleted `SpatialTransition` and all standalone banner/letter/horizon styles. The only PARTH/GOYAL text belongs to the actual hero.
- Replaced the three equally sized monitors, pedestal, torus rings, nested sticky track, independent gallery trigger, and manual-selection override.
- Retained the real photographs, verified screenshots/data, navigation, supporting projects, case studies, APIs, metadata, analytics, and original White Kitten assets.

## Architecture

`CinematicSequence.tsx` owns exactly one pinned master GSAP timeline. Its normalized progress feeds `story-progress.ts`; subscribers mutate DOM and Three refs. React only updates the selected project at project boundaries. There is no per-frame React state, wheel prevention, Lenis integration, or separate camera tween.

| Master progress | Composition |
| --- | --- |
| 0.00-0.09 | Original hero, restrained portrait parallax |
| 0.09-0.20 | Supporting copy moves before fading; name recedes in perspective |
| 0.14-0.33 | Project silhouette and camera emerge while the actual portrait recedes |
| 0.33-0.44 | Kuru arrives at a large, readable media-and-copy composition |
| 0.44-0.52 | Kuru reading interval |
| 0.52-0.66 | Reversible Kuru-to-Newora depth transition |
| 0.66-0.78 | Newora reading interval |
| 0.78-0.92 | Reversible Newora-to-RecoverAI depth transition |
| 0.92-1.00 | RecoverAI reading interval, followed by natural pin release |

The hero-to-work checkpoint range is master progress 0.00-0.44. The corresponding five captures show 0/25/50/75/100% of that journey.

`ProjectScene.tsx` uses screenshot-textured physical surfaces, perspective camera movement, gentle rotations, Z-depth, and scale. The media viewport occupies about 64% of the desktop layout; information occupies the adjacent column. The scene renders on demand and stops rendering offscreen. Incoming surfaces approach the current surface instead of presenting three equal thumbnails. No oval/platform geometry remains.

Previous/next, tab labels, keyboard arrows/Home/End, horizontal touch swipes, and Work anchors all seek document scroll to the same project stops. Native wheel/touch cancels a pending control-driven scroll. Browser scroll remains the state source. Vertical touch gestures retain native page scrolling. Project links remain real DOM anchors.

`gsap.matchMedia()` owns responsive lifecycle and cleanup. Reduced-motion and short landscape views remove pinning and expose all three image-and-text stories in document flow. Mobile uses lighter, scroll-driven screenshot layers; unavailable WebGL uses those layers on desktop too. Asset/font/layout refreshes republish the restored playhead after ScrollTrigger's temporary rewind, avoiding stale shared state.

## Other Sections

- Skills: masked title, restrained logo-group depth, scroll-focused categories, scene color shift.
- Experience: progressively drawn timeline, active-entry highlight, lateral entry motion; earlier content stays readable.
- About: original formal portrait, scrubbed image mask/perspective, independent image and background parallax.
- Contact: masked/depth closing headline, lateral CTA arrival, existing hover response and working form.
- Neko stays outside the pin and keeps its controller instance. Its original assets, controls, dragging, reactions, pause, and hide/show are preserved. A small obstruction check makes it non-interactive and transparent while crossing text or controls instead of blocking them.

## Files

- `app/page.tsx`
- `app/globals.css`
- `app/components/cinematic/CinematicSequence.tsx`
- `app/components/cinematic/ProjectGallery.tsx`
- `app/components/cinematic/ProjectScene.tsx`
- `app/components/cinematic/story-progress.ts` and its focused tests
- `app/components/cinematic/SectionChoreography.tsx`
- `app/components/cinematic/SkillsSection.tsx`
- `app/components/sections/PortfolioSections.tsx`
- `app/components/neko/NekoDemo.tsx` (obstruction coordination only)
- `scripts/verify-cinematic.cjs`, `scripts/verify-browser.cjs`, `scripts/record-scroll.cjs`, `package.json`
- `README.md`, this review, and a superseded-version notice in `direction-a-review.md`

## Evidence

Generated screenshots and machine-readable reports live under `artifacts/scroll-correction/`; regression evidence is in its `regression/` directory. These generated artifacts are ignored by Git and remain available locally.

- [Desktop hero](../artifacts/scroll-correction/hero-work-1440-0.png)
- [Desktop Kuru](../artifacts/scroll-correction/project-1440-kuru.png)
- [Desktop card transition](../artifacts/scroll-correction/project-1440-kuru-newora.png)
- [Tablet Kuru](../artifacts/scroll-correction/project-768-kuru.png)
- [Mobile hero](../artifacts/scroll-correction/hero-work-390-0.png)
- [Mobile Kuru](../artifacts/scroll-correction/project-390-kuru.png)
- [Full recorded QA tour](../artifacts/scroll-correction/scroll-story.webm)
- [Short scroll preview](../artifacts/scroll-correction/scroll-preview.webm)
- [Cinematic results](../artifacts/scroll-correction/cinematic-results.json)
- [Regression results](../artifacts/scroll-correction/regression/results.json)

The reload path saves only a short-lived, tab-local normalized story position on `pagehide`. On a genuine reload it restores that position after pin initialization, then returns scroll restoration to the browser. This prevents native scroll anchoring from jumping to the bottom when server-rendered project stories become the pinned composition. No visitor identity or project content is stored.

### Validation Results

- `npm run lint`: passed, no warnings/errors.
- `npm run typecheck`: passed.
- `npm test`: 40 passed, 0 failed, including bounded/reversible story progress and subscriber cleanup.
- `npm run build`: passed, including all four verified project case studies.
- `npm run test:browser`: passed at 320, 390, 768, 1024, 1440, and 1920px widths. Loaded images, no horizontal document overflow, actual canvas pixel checks, gallery controls, toolkit expansion, mobile menu/focus, contact error/retry/reset, real API invalid-input rejection, case-study/SEO routes, Neko controls/dragging, and reduced motion. Zero page errors.
- `node scripts/verify-cinematic.cjs`: passed all four mandated viewports and all hero/project checkpoints, forward/reverse wheel travel, small deltas, rapid scrolling, controls/scroll synchronization, touch taps/swipes/native touch scroll, resize, mid-page reload, no-WebGL fallback, and live reduced-motion switching. One pin in the animated path, zero in the natural-flow path. Zero page errors.
- Canvas sampling: about 92% of the desktop media canvas contained painted pixels, with 750 quantized color buckets. Desktop media occupies 63.6% of the layout; tablet/mobile media spans the content width.
- Additional browser instrumentation: zero WebGL draw calls during a 600ms settled idle interval; 84 additional draw calls during a project transition. The header Work anchor lands on Kuru. Native wheel input cancels a pending control-driven seek without continuing toward its old target. [Performance evidence](../artifacts/scroll-correction/performance-results.json).
- Preview server error log: empty after validation.
- Short recording: `scroll-preview.webm`, 22.8 seconds, 1440x900 at 25fps. The recording was decoded successfully and a captured video frame was visually inspected.

## Limits

- Browser QA uses local Edge/Playwright, including emulated touch, not a physical iOS/Android device.
- The real Kuru capture retains its actual application layout and theme; no fictional purple dashboard or invented metrics were substituted.
- Reduced-motion and short landscape intentionally favor readable natural flow over pinned 3D.
- Contact transport checks mock delivery. No real test email is sent; actual inbox delivery still requires the approved Resend sender/recipient configuration.
- White Kitten asset rights/provenance restrictions remain unchanged. No external Kuru/Shopify repository or production system was modified.

## References

The implementation follows the official [ScrollTrigger lifecycle, scrub, pin and refresh documentation](https://gsap.com/docs/v3/Plugins/ScrollTrigger/). The [Flip documentation](https://gsap.com/docs/v3/Plugins/Flip/) was reviewed for shared-element transitions. Flip is deliberately not added to this sequence: the original hero remains in the same DOM tree and one reversible transform timeline avoids reparenting or a second animation owner.
