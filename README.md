# ParthSpace

Parth Goyal's software engineering and product portfolio at https://www.parthspace.in. Next.js 16 App Router, React 19, TypeScript, Tailwind 4, and Vercel Analytics.

## Develop and check

```sh
npm install
npm run dev
npm run typecheck
npm run lint
npm test
npm run build
npm start
```

Typography uses upright Satoshi Black (900) for the hero and PG wordmark, Satoshi Bold (700) for headings, Geist Sans for interface/body copy, and Geist Mono for technical labels. `next/font` self-hosts the fonts with swap rendering, preload hints, and fallback metrics. The 42.6 KB Satoshi variable WOFF2 covers both display weights without separate downloads. The hero scales within its existing text column, capped at 140px (72px on mobile).

`npm run dev` and `npm run build` first run `fonts:prepare`, which downloads and verifies the unmodified Satoshi WOFF2 directly from Fontshare only if it is absent or invalid. The binary is intentionally Git-ignored because its ITF Free Font License permits own-site self-hosting but restricts repository redistribution. Every other user must obtain their own licensed copy from [Fontshare](https://www.fontshare.com/fonts/satoshi). Full notices are retained in `app/fonts/Satoshi-LICENSE.txt` and `app/fonts/Geist-LICENSE.txt`; Geist is supplied through Next's Google Fonts integration. No runtime third-party font requests are needed.

Direction A is the approved visual identity: a real red-chair portrait, oversized identity, dark/red palette, technology marks, combined experience/about section, and contact finale. The scroll correction replaces the standalone letter banner and oval gallery with a continuous hero-to-project story. Initial HTML contains the identity, all three project details and real images, experience, and contact content. Static case studies live at `/work/[slug]`.

`app/components/cinematic/` isolates one pinned GSAP master timeline, its normalized progress controller, the accessible project UI, a dynamically imported R3F scene, and section-specific choreography. The same playhead drives the real hero layers and Three camera/project surfaces. Large media shares a 65/35 desktop composition with adjacent project information. Kuru, Newora Jewels, and RecoverAI have stable scroll stops; every gallery control moves document scroll to a stop, never an independent scene animation. Wheel/touch cancel control-driven scrolling. Rendering is on demand. Mobile and unavailable-WebGL paths animate the same real screenshots without a canvas. Reduced-motion and short landscape viewports use all three project stories in natural flow, with no pin. There is no Lenis or scroll lock.

- `app/lib/portfolio.ts`: typed profile, four selected projects, additional work, experience, capabilities, and page copy.
- `app/lib/data.ts`: retained profile/social/statistics settings and legacy-compatible exports.
- `app/lib/contact-copy.ts`: shared form limits and messages.
- `app/lib/motion.ts`: reusable motion tokens and legacy variants.
- `app/components/sections/PortfolioSections.tsx`: selected/supporting work and the experience/about composition.

## Contact configuration

Set `RESEND_API_KEY` in `.env.local` or the hosting environment. Optionally set `RESEND_FROM_EMAIL` to a sender on a domain verified in Resend. Without a configured sender, the previous `Portfolio Contact <onboarding@resend.dev>` fallback remains; Resend restricts that sender to approved test recipients. The recipient remains the verified profile email. Never expose the key through `NEXT_PUBLIC_` variables.

Contact validation, provider success/failure, timeouts, retry idempotency, and statistics failures have automated tests. Tests mock external email transport; passing tests do not prove actual inbox delivery. Verify live delivery separately with the intended Resend sender and recipient.

## Browser QA

Typography comparisons: `node scripts/verify-typography.cjs http://localhost:3101 before` captures a baseline before editing, then the same command with `after` verifies the new families/weights, upright style, line height, local WOFF2 loading, hero column fit, and overflow at six widths. Evidence is saved in `artifacts/typography-refresh/`.

Start the local application, then run `npm run test:browser -- http://localhost:3000` (the QA script defaults to port 3101). It uses a local Playwright installation and Edge. On another machine, set `PLAYWRIGHT_MODULE` to a resolvable Playwright module/path and `BROWSER_EXECUTABLE` to the browser executable. The existing workstation fallback is only for local QA; it is not required by the application.

The regression suite covers 320, 390, 768, 1024, 1440, and 1920px widths, loaded images, WebGL pixel checks, gallery navigation, horizontal overflow, mobile navigation/focus, mocked contact success/retry, real invalid-input rejection, case-study routes, SEO endpoints, reduced motion, and White Neko interactions. Run `node scripts/verify-cinematic.cjs` for scroll checkpoints, canvas coverage, reverse travel, controls/scroll synchronization, touch, resize, mid-page refresh, and fallback checks. Evidence is generated under `artifacts/scroll-correction/`. Contact browser requests are intercepted; no test mail is sent. Open Get in touch in the finale to reveal the preserved contact form.

`scripts/capture-projects.cjs` captures the verified public project pages and converts them to WebP. Newora public storefront screenshot/link approval was given in this task. It never modifies the source projects.

## White Neko

White Kitten uses 62 original runtime frames from `cursorfollow_project`. Artwork is credited to Last tick. Only idle and baseline walking preload after the opening; other directions/actions load on demand. The companion supports roaming, cursor following, sleep, the original yawn on waking, pet reactions, pointer dragging, pause, and hide/show. Compact settings keep its controls out of the content. Reduced motion shows a static character. The isolated demonstration remains in the Kuru case study.

Only the runtime frames used by this integration are included, not source atlases or an asset pack. No deployment or public repository publication is performed. See [asset provenance](docs/asset-provenance.md).

No Kuru, Shopify, payment, production, deployment, or installer systems are modified by this portfolio.
