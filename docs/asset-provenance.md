# Portfolio media and character provenance

Reviewed 17 November 2026. Related project checkouts were read-only. Only the portfolio was edited. No installers, customer accounts, payment actions, or private source files were published.

## Product previews

The seven files under `public/work/` are real application/storefront captures, converted to WebP with Sharp. They are not generated interfaces. Original captures remain in local `artifacts/`; the public directory contains only the derivatives used by the site.

| File | Source | Scope |
| --- | --- | --- |
| `kuru.webp` | `https://kuru-website.vercel.app/` | Public marketing website. This is explicitly not Windows application footage. Its featured Raiko is not substituted for White Neko. No individual character assets were extracted. |
| `newora-jewels.webp` | `https://www.neworajewels.com/` | Public Shopify storefront at 1440x960. The user explicitly approved public screenshots and a storefront link in this task. |
| `newora-jewels-mobile.webp` | Same public storefront | Public 390x844 mobile view under the same approval. No client source, internal captures, orders, or customer accounts were accessed. |
| `recoverai.webp` | `https://recoverai-revenue-agent.vercel.app/` | Public test-mode dashboard. Its scenario figures are not claimed as real recovered customer revenue. |
| `darkcomms.webp` | `D:/saved web codes/chatapp/screenshots/chatareaui.png` | Genuine screenshot matching the personal project's public `screenshots/chatareaui.png`. |
| `financial-dashboard.webp` | `https://financialui-dashboard.vercel.app/` | Actual browser dashboard. Roles are client-side simulation, not secure server authorization. |
| `lendsqr.webp` | `https://lendsqr-fe-test-gold-ten.vercel.app/dashboard` | Assessment interface with synthetic records. The documented localStorage sign-in simulation was used locally for capture; no real credentials or server authentication were bypassed. |

The current portrait is the user's supplied `00311503123_Parthgoyal.jpeg`, copied unchanged to `public/parth-goyal-latest.jpeg` and displayed in full color. The existing Google Drive resume was verified accessible as a PDF viewer with a download action. Financial Dashboard and Lendsqr have been removed from the displayed portfolio and case-study routes at the user's request; their earlier capture records below are historical only.

The Lendsqr capture is delivered directly through `next/image`'s unoptimized option: the local Next optimizer's WebP-negotiated 1080px request stalled, while the original 80 KB WebP and a standalone Sharp conversion both succeeded. This narrow data-driven exception avoids a blank preview without disabling optimization for other images.

`scripts/capture-projects.cjs` reproduces public captures. It requires Playwright, the existing Sharp dependency, and a local browser. Set `PLAYWRIGHT_MODULE` and `BROWSER_EXECUTABLE` when using another installation. Capture outputs can change as the source projects evolve.

### Current SHA-256 fingerprints

```text
kuru.webp A25598BC881EB47F009E4A77212CC31EC8CA76DCC7D3B36A0EB62B3B7A60EDD1
newora-jewels.webp 74BE94F9C33BD3AE0590BC8D0721ECC21CF8A64A4B76F66782A31743E3C4CDAA
newora-jewels-mobile.webp 997D6D98518390C5CD27F7B36CD95C7240236B5A7F96E31F61C8CAA6D5B561D2
recoverai.webp 00E20FBE45A89579E422E99EC154FA2D90A8BCE210D9D17764240BDC6986F4BE
darkcomms.webp D751100B9130E4C5056139A7412BA13A2C3642E8BA1822753DE07372C8AE6A40
financial-dashboard.webp 2ABB3E3EF9BC80D5CEB9BE911564CE7B7D9AA37463FF12589427795742DCF625
lendsqr.webp 379BE2E8B51BD926740F2D861D0AB242F776D1A8EE52ADB01C5E02589732024C
```

## White Kitten: local portfolio integration

Identity: `kitten-white`, White Kitten. Artist: **Last tick**, [Pixel kittens](https://last-tick.itch.io/animated-pixel-kittens-cats-32x32). This is third-party artwork, not original Kuru art.

Verified locations:

- `D:/Downloads_Ddrive/cursorfollow/kitten-white/manifest.json` and its asset/animation directories.
- `D:/Downloads_Ddrive/cursorfollow/Kitten.zip` and the free-pack source atlases.
- `D:/saved web codes/cursorfollow_project/characters/kitten-white/manifest.json` and `animations/`.
- `D:/saved web codes/cursorfollow_project/docs/verified-assets/PROVENANCE.md` and `THIRD_PARTY_NOTICES.md`.
- `D:/saved web codes/kuru-website/docs/character-assets.md`, which expressly records Gray-only website approval and excludes White from that promotion.

The active runtime manifest describes 128x128 frames derived from native 32x32 pixel cells, an anchor at (64,112), and `flipWithDirection: false`. It provides idle (1 FPS), directional walking (8 FPS), sleep (2 FPS), left-click reaction (6 FPS), and yawn/groom/eat/paw clips (8 FPS). These are desktop runtime rates. Source Aseprite inspection found one 100ms atlas frame without animation tags, so original authored clip timing was not established. Blinking, running, sitting, waking, drag, and double-click clips must not be invented from missing source states.

The user explicitly requested incorporation of White Kitten from `cursorfollow_project` on 17 November 2026. The integration now uses 62 existing runtime frames: idle, eight-direction walking, sleep, left-click reaction, and the original eight-frame yawn. Waking from sleep uses that yawn; it is not represented as a separate artist-authored waking clip. `public/neko/manifest.json` records exact source paths and runtime FPS. Only baseline frames preload; remaining directions/actions load on use. No archives or source atlases are included. User authorization to integrate locally is not represented as new artist permission for standalone redistribution. No deployment or public-repository publication was performed.

`app/lib/neko.ts` contains the isolated controller and enabled local integration metadata. The controller implements bounded following, eight-direction selection, roaming, reactions/rest, pause, and reduced-motion behavior. The React adapter pauses when hidden/offscreen, cleans up listeners/RAF, and warms the selected small frames to avoid disappearing during turns.

The homepage mounts a roaming companion with follow, roam, rest, reaction, pause/resume, and hide/show controls. The sprite supports pointer dragging and pet/tap reactions; keyboard activation uses Enter or Space. A separate Kuru demo uses its own isolated controller and includes the artist credit. Reduced motion keeps a static companion. No invented animation states, audio, desktop control, or spring-physics claims are added.

## Content evidence

Personal project features were checked against their public repositories and current reachable demos. Newora's `develop` branch attributes contributions to Parth across 21 August-16 November 2026; the delivery/replacement panel was verified in development, not assumed deployed. Client source is deliberately absent from public portfolio links. Internship, education, and leadership use the supplied resume and existing verified profile data. Unverified awards, latency claims, and unsupported music controls were removed.

## Approved Direction A assets

- Hero: `public/parth-red-chair.jpeg`, unchanged copy of the user's supplied `WhatsApp Image 2026-08-01 at 12.00.21.jpeg`. CSS framing/masks only. No generated face, background replacement, retouch, or altered expression. Original source is untouched.
- About: `public/parth-goyal-latest.jpeg`, the user's formal color portrait, framed through CSS only.
- Kuru gallery/case study: `public/work/kuru-desktop.webp` is the actual `cursorfollow_project/artifacts/desktop-identity-qa-20261113/forced-100-final/main.png` desktop capture. Sharp resized it with contain padding to 1440x960; no UI was invented. It shows the actual cream desktop theme, not the fictional purple interface in the storyboard. The older public marketing screenshot is retained but no longer used as the flagship app image.
- Newora and RecoverAI retain their authorized/verified real captures. Planora and Melody use the existing genuine portfolio screenshots. No Financial Dashboard or Lendsqr pages are displayed.
- Technology SVGs: React, Next.js, TypeScript, Node.js, Python, PostgreSQL, MongoDB, Git, Electron, and GitHub are from [Devicon](https://github.com/devicons/devicon). Its MIT notice is retained in `public/tech/LICENSE.txt`. Shopify is from [Simple Icons](https://simpleicons.org/), with its license retained alongside the files. These identify technologies used in the portfolio; they do not imply brand endorsement or trademark ownership.
- Last tick's [current license page](https://last-tick.itch.io/animated-pixel-kittens-cats-32x32) was reviewed again. It permits project use but prohibits standalone file redistribution and ownership claims. Existing local public-repository restrictions are preserved. Artist credit is visible in the Kuru demo.

On 17 November 2026, read-only HTTP requests to Kuru's product website, Newora Jewels, RecoverAI, and DarkComms each returned 200. No external source project, account, checkout, installer, or deployment was modified.

## Typography and preview update: 21 November 2026

The user's eight font archives were inspected as data, including their license files. Osaka Sans Serif was selected for display headings; its supplied FFC license explicitly permits web embedding and is retained at `app/fonts/Osaka-LICENSE.txt`. Manrope supplies navigation, body text, and labels. Font review specimens remain local under `artifacts/font-review/`.

The Kuru gallery and case study now use a fresh, read-only capture of the current public Kuru website, showing Raiko. This supersedes the desktop control-panel image described above. Newora's approved images are unchanged. `scripts/create-project-covers.cjs` composes genuine screenshots into browser-rendered covers for Kuru, RecoverAI, DarkComms, Planora, and Melody. WebP covers and PNG share previews live under `public/work/covers/`; no product UI or results were invented. Kuru's installer remains in preparation, and RecoverAI remains test mode. Project Open Graph and Twitter metadata use the matching images.

The global White Neko remains visible when crossing text or controls, with pointer passthrough to keep those controls usable. Its existing source sleep and yawn frames are preloaded. Automatic roaming alternates 24 seconds of activity with an 8-second nap, then yawns; manual Rest stays asleep until changed. Reduced motion and pause stop the animation clock.

GitHub charts use actual daily contribution counts from the existing public contributions provider; LeetCode charts use actual daily submissions from its public profile calendar. These are distinct measures, not interchangeable totals. Numbered year sliders request 2020 through the current year. Missing or malformed calendars show an unavailable/retry state, not fabricated history. GitHub calendars must be complete; LeetCode's verified sparse calendar is normalized to UTC days. No account credentials or private activity are published.

Validation includes 44 automated tests, production build, type checking, lint, responsive browser checks, actual calendar requests, and observed walk/sleep/yawn behavior. Local screenshot evidence is under `artifacts/typography-polish/`. No external project was edited and nothing was deployed or merged.

## Gallery and resume follow-up

At the user's request, the header CTA now opens the existing `PROFILE.resume` Google Drive viewer in a separate tab; Contact remains in the section navigation. Featured work is Kuru, Newora Jewels, and DarkComms, in that order. RecoverAI moves to More projects and retains its case study, source link, test-mode disclosures, and share image. `FEATURED_WORK` is shared by the enhanced and reduced-motion gallery so their order cannot diverge.

The gallery now displays original captures instead of the padded share-image compositions. `public/work/kuru-current.webp` preserves the current website capture's 2880x1920 resolution (quality-96 WebP). `public/work/darkcomms-full.webp` is a lossless WebP conversion of the existing 1918x927 local project screenshot. Neither was resized, cropped, retouched, or given fictional UI. Newora's original authorized capture is unchanged. The 3D image planes preserve natural aspect ratios and use a device pixel ratio capped at 2. Neighboring surfaces only appear during transitions, not as cropped slivers at rest.

Each featured screenshot has a keyboard-accessible native modal preview with the original image, 100-200% zoom, reset, Escape dismissal, native focus containment, and scroll/focus restoration. Static reduced-motion views offer the same preview. Touch swipes navigate without accidentally opening it. Automated preview evidence is saved locally under `artifacts/project-preview/`; the regression suite now includes 45 tests.

## Supplied DarkComms homepage and toolkit studies

The user supplied the DarkComms homepage screenshot visible in the conversation. The matching local file is `C:/Users/pg962/Pictures/Screenshots/Screenshot 2026-11-21 143044.png` (1897x925). It is now displayed as `public/work/darkcomms-home.webp`, a lossless, uncropped conversion. The case-study share image is a contained 1200x630 derivative of that same capture. The screenshot's visible counters and marketing text are not added as independently verified portfolio metrics or encryption claims. This supersedes the earlier chatroom capture for the gallery and case study.

The user requested previews before approving a replacement toolkit. The homepage's existing `SkillsSection` is intentionally unchanged. Three isolated interactive studies live at `/design/toolkit#rails`, `#library`, and `#shelves`; the review route is marked noindex and is not in the sitemap. No deployment or design approval is implied.

The toolkit data was checked against the current linked resume's local `parthgoyal_resume2026.pdf`: all 29 Technical Skills items plus Clerk from the DarkComms project stack. ReactJS is displayed as React and Django REST Framework as Django REST; these are naming abbreviations, not additional skills. There are 24 technology logos and six neutral Lucide symbols for WebSockets, LLMs, RAG pipelines, Embeddings, Agile, and REST APIs. Concepts are not given invented brand logos, proficiency percentages, or usage claims. Existing project-specific Shopify and Electron logos remain available but are not added to these resume-only studies.

Added local logo files come from [Devicon](https://github.com/devicons/devicon) (JavaScript, HTML5, CSS3, Tailwind CSS, Sass, Express, Django REST, C++, Prisma, Ollama, Postman, Vercel) and [Simple Icons](https://github.com/simple-icons/simple-icons) (Clerk, Qdrant, LangChain). The existing MIT and CC0 notices in `public/tech/` are retained. Dark-theme contrast uses CSS; the Django REST plain wordmark additionally has a light root fill without changing its geometry. The previews require no runtime icon CDN.

Preview QA artifacts are saved under `artifacts/toolkit-review/`. The automated suite now contains 46 tests, including the resume-only toolkit's identifiers, grouping, real asset availability, and concept/brand distinction.

## Approved Kinetic Rails integration

The user approved direction A and requested the supplied WebSockets symbol inside the rails, with the extra material underneath removed. The homepage now mounts the shared `KineticRails` component through `SkillsSection`; the direction-A review uses the same component. It presents 25 local technology logos in two counter-moving rows. The five remaining resume concepts stay in the source data and the older comparison studies, but are not displayed beneath the approved rails. The selected-item footer and More/Less controls are also absent from the homepage toolkit.

`public/tech/websockets.svg` is the matching original vector from [gilbarbara/logos](https://github.com/gilbarbara/logos/blob/main/logos/websocket.svg); the matching [Commons record](https://commons.wikimedia.org/wiki/File:Websocket_logo.svg) identifies CC0 licensing. Its geometry is unchanged and it is inverted with CSS for dark-background contrast. `public/tech/WEBSOCKETS-NOTICE.txt` records this provenance. It is the WebSocket symbol supplied by the user, not a substituted Socket.IO logo.

Animation uses CSS transforms without a frame-by-frame React update. Hover, keyboard focus, the pause control, and offscreen visibility pause the loops. Reduced motion displays a static responsive grid with every logo visible and no inactive animation control. Duplicate loop groups are hidden from assistive technology. Evidence for the approved homepage is saved under `artifacts/kinetic-rails/`.

## Typography-only refresh

The active display family is now upright [Satoshi from Indian Type Foundry's official Fontshare distribution](https://www.fontshare.com/fonts/satoshi): Black 900 for the hero/PG wordmark and Bold 700 for section headings and project titles. This supersedes the earlier Osaka selection without deleting the user's original font files. The official upright variable WOFF2 (42,588 bytes) is used unchanged, without subsetting, conversion, or metadata changes. Its SHA-256 is `e739aff9b4d02c264341d6d4872edcda28e79373aeda936f659566a1cd3eb47f`.

The complete archive was obtained directly from `https://api.fontshare.com/v2/fonts/download/satoshi`. Its ITF Free Font License, version 2.0, is retained verbatim at `app/fonts/Satoshi-LICENSE.txt`. The license permits the portfolio owner's own-site self-hosting but restricts redistribution through repositories and to third parties. Accordingly, the font binary and temporary downloads are ignored by Git. `scripts/prepare-fonts.cjs` obtains and verifies the exact original font directly from the official CDN for each independent checkout before development/build. The Fontshare family page and bundled license remain the authority for other uses.

[Geist Sans and Geist Mono](https://github.com/vercel/geist-font) are loaded through `next/font/google` as Latin-subset variable fonts. The official [SIL OFL 1.1 notice](https://github.com/vercel/geist-font/blob/main/LICENSE.txt) is retained at `app/fonts/Geist-LICENSE.txt`. All browser font requests are same-origin WOFF2 files generated by Next, with swap rendering and preloads. No runtime font CDN dependency is introduced.

Only font configuration and typographic CSS changed. Hero size follows its text container (72-140px), with 0.90 line height and upright native glyphs. Tracking remains zero. Portraits, layouts, assets, colors, animation timelines, 3D logic, Neko, project order, and feature controls are unchanged. Matched before/after screenshots and computed-font checks are captured under `artifacts/typography-refresh/`.

## Toolkit cleanup

At the user's follow-up request, the toolkit background now matches the work section above (`#0b0a10`). The toolkit-only GSAP background-color tween was removed so scrolling cannot change that match. All other section entrance animations remain. The pause/count control cluster is removed; hover, keyboard focus, offscreen pausing, and the static reduced-motion layout remain.

Both logo rows use non-scrollable clipping rather than changing to `overflow-x: auto` on focus. Logo clicks and keyboard focus therefore cannot add a horizontal scrollbar or shift row height. All 25 logos and the original two moving rows are retained. Desktop/mobile comparison captures and click/focus/row-height checks are saved under `artifacts/toolkit-cleanup/`.
