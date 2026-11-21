# Direction A: Approved Storyboard vs Implemented Portfolio

Historical review of the initial implementation. The user rejected its separate letter strip and oval gallery. Those components and their independent animation controllers have been replaced; see [the scroll correction review](scroll-correction-review.md) for the current architecture and evidence. The descriptions below are retained only as a record of the superseded version.

The Direction A image supplied in the conversation is the visual reference. Its presentation rail, section annotations, and Direction B are intentionally excluded from the website. This is a visual composition review, not an automated pixel-diff against a locally available reference bitmap.

## Section Comparison

| Approved Direction A | Actual implementation and captured evidence |
| --- | --- |
| Identity-first hero: large off-white PARTH GOYAL, real red chair, dark environment, red CTA | [Desktop hero](../artifacts/direction-a/hero-1440.png), [mobile hero](../artifacts/direction-a/hero-390.png). Original photograph, masked headline entrance, perspective portrait entrance, red/copper accents. No glass panels or substitute face. |
| Large spatial letterforms linking hero to work | [Live scroll transition](../artifacts/direction-a/scroll-transition-live.png). GSAP scrub coordinates headline scale, portrait depth, scene color, letter translation/rotation, and gallery arrival. Normal document flow; no scroll hijacking or pin spacer. |
| Center Kuru with Newora and RecoverAI on angled displays over a curved lit base | [1440px real WebGL gallery](../artifacts/direction-a/gallery-1440.png), [1920px gallery](../artifacts/direction-a/gallery-1920.png). Three.js meshes, screenshot textures, physical frames, camera, lights, and elliptical base. Scroll, arrow controls, keyboard tabs, and mesh selection are functional. |
| Restrained, recognizable Skills & Tools logo row | [Skills](../artifacts/direction-a/skills-desktop.png). Genuine locally stored technology marks, fine separators, depth hover, viewport reveals, and an expandable second group. No glowing logo cards. |
| Experience timeline next to formal portrait and About | [Experience and About](../artifacts/direction-a/experience-about-desktop.png). Verified roles and dates, one PayMeIndia/AstroSutra internship, properly labeled freelance work, actual color portrait, education, resume, and preserved coding-activity integration. |
| Bold LET'S BUILD / SOMETHING TOGETHER finale with red spatial accent | [Contact finale](../artifacts/direction-a/contact-desktop.png). Red geometric plane, email, verified social links, resume, and a Get in touch disclosure containing the existing working Resend form. |

## Actual Interactions

- Opening: masked headline stagger, perspective portrait entrance, sequenced supporting copy, usable CTAs, and header entrance. Initial server HTML remains meaningful.
- Scroll: continuous GSAP ScrollTrigger progress for hero depth/scale, lighting color, spatial letters, and gallery arrival. Responsive/reduced-motion media contexts revert their animations and triggers.
- Gallery: native wheel scrolling selects Kuru, Newora, and RecoverAI; reverse scrolling restores the matching project. GSAP interpolates the actual mesh positions, orientations, and camera. Manual navigation is protected from focus-induced scrolling. Selecting the foreground display opens its case study.
- Performance: the R3F module and textures load near the work section. Rendering is on demand, not a perpetual scene loop. Offscreen rendering stops. Mobile and reduced-motion paths use the same real project images and accessible navigation without a heavy scene.
- Companion: authentic White Kitten sprites, delayed unobtrusive entrance, independent viewport roaming, follow mode, pet reaction, sleep, original yawn when waking, drag interaction, pause/resume, hide/show, and compact controls. Direction/action frames load on use; listeners and animation loops clean up.

## Validation Evidence

- `npm run typecheck`, `npm run lint`, `npm test`, and `npm run build`.
- `npm run test:browser -- http://localhost:3101`: six viewport widths, image loading, horizontal overflow, real WebGL pixel samples, gallery keyboard/button navigation, toolkit expansion, contact error/retry/reset, case studies, SEO routes, reduced motion, mobile menu/focus, and Neko controls. No real email is sent.
- `node scripts/verify-cinematic.cjs http://localhost:3101`: forward/reverse GSAP state, native wheel gallery selection in both directions, manual-selection regression, actual foreground mesh navigation, touch interactions, and forced no-WebGL fallback.
- Machine-readable records: [responsive and interaction results](../artifacts/direction-a/results.json), [cinematic flow results](../artifacts/direction-a/cinematic-results.json).
- All four linked live project websites returned HTTP 200 during read-only verification on 17 November 2026. Source/asset details are in [asset provenance](asset-provenance.md).

## Intentional Differences and Limits

- The portrait uses the original-photo crop and CSS mask option allowed by the brief. It is not a generated transparent cutout. The face, expression, and source files are unchanged.
- The Kuru display shows the real local desktop build and its actual cream interface. The fictional purple UI and invented metrics from the storyboard are not reproduced.
- Mobile, reduced-motion, and WebGL-disabled visitors receive the lighter image-based gallery. Every featured project still has navigation and working actions.
- Dedicated sitting/drag/wake animation clips are not invented. Dragging repositions the actual sprite; the verified yawn clip is used when leaving sleep.
- Contact transport tests use mocks. Actual inbox delivery with the deployment's approved sender is a separate check.
- External Kuru/Shopify source projects, authentication, commerce, installers, and production deployments were not changed. Nothing was merged, committed, or deployed automatically.

Review branch: `review/direction-a-cinematic`.
