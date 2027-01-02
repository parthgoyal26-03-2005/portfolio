# ParthSpace production

- Workspace: `D:\saved web codes\portfolio\stitch_cinematic_3d_developer_portfolio\portfolio`
- Repository: [parthgoyal26-03-2005/portfolio](https://github.com/parthgoyal26-03-2005/portfolio), branch `main`.
- Vercel project: `portfolio`. Domain: [www.parthspace.in](https://www.parthspace.in/). Match the active production deployment's Git SHA with `git ls-remote origin refs/heads/main`.
- Pre-PRESS rollback: Git `05d89915af5b315dd69643bbd2379125271252d1`, Vercel `dpl_E5Uw8QCLNMxqboyqW5LLAUXZcPLA`.
- Pre-branding-polish rollback: Git `9f6947b3813ee48ec6d551daf4054c49ff337333`, Vercel `dpl_CmrhattQBoDxMJoEczuDSFM1RR45`.
- Pre-startup-release rollback: Git `6f63ce300ad228ff223e92a0571c0839ff7f12bc`, Vercel `dpl_7ekZVscfwLiwbLmaqoCX8WgupX1U`.
- Local evidence and archived designs: workspace-level `Portfolio_Design_Review`. Do not copy into `public` or deploy old review routes.

## Source map

| Area | Source |
| --- | --- |
| Homepage, metadata, structured data | `app/page.tsx`, `app/layout.tsx` |
| Projects, professional copy, social links | `app/lib/portfolio.ts`, `app/lib/data.ts`, `app/work/[slug]/page.tsx` |
| Motion and mechanical keyboard | `app/components/press/Startup.tsx`, `motion.ts`, `mechanism.ts`, `keys.ts` |
| Project demos | `app/components/press/Showcase.tsx`, `Artwork.tsx`, `public/work/demos` |
| Neko | `app/components/press/Companion.tsx`, `app/lib/neko.ts`, `public/neko` |
| Resume | `public/resume.pdf`, `app/components/press/Resume.tsx`, `resume-scene.ts`, `public/branding/resume-134aebb4.webp` |
| Public coding activity | `app/api/github-stats/route.ts`, `app/api/leetcode-stats/route.ts`, `app/lib/activity.ts`, `app/components/sections/LiveStats.tsx` |
| PG artwork | `app/components/press/brand-ink.svg`, `brand-ivory.svg`, `public/branding`; rebuild derivatives using `scripts/prepare-press-assets.cjs` |
| Enquiry | `app/components/press/Enquiry.tsx`, `inquiry.ts`, `app/api/contact/route.ts` |
| SEO and icons | `app/robots.ts`, `app/sitemap.ts`, `app/opengraph-image.png`, `app/icon.png`, `app/apple-icon.png` |

## Release and rollback

1. Use a current supported Node LTS and `npm ci`. Run `npm run lint`, `npm test`, `npm run typecheck`, `npm run build`, and `git diff --check`.
2. For local production verification: `node node_modules/next/dist/bin/next start --hostname 127.0.0.1 --port 3181`. Set `PLAYWRIGHT_MODULE` to a local Playwright package and run `node scripts/verify-production.cjs`. Optional `PLAYWRIGHT_ENGINE`, `PLAYWRIGHT_EXE`, `PORTFOLIO_URL`, and `PORTFOLIO_EVIDENCE` select the engine, binary, site and output. `record-press.cjs` takes `--mobile` or `--neko`.
3. Fetch `origin/main`, review the complete diff and integrate via the existing Git-connected Vercel production workflow. Check the production alias and SHA in Vercel; then repeat browser and metadata checks on the canonical domain. Avoid deploying separate copies.
4. For a critical regression, use Vercel's production rollback to the last verified deployment, then revert the offending commit on GitHub. Verify the domain and restore automatic production assignment as appropriate. Do not rewrite main.

## Neko browser checks

- Roaming keeps the slow obstacle-aware waypoint planner and the original resting clips. Cursor follow uses a separate viewport-based motion profile and only requests frames while chasing or reacting.
- After building, run `node scripts/verify-neko-follow.cjs --record` and again with `--compact`. The test exercises mouse input at both sizes, including slow tracking, corner-to-corner pursuit, scroll, pointer capture, and release. It writes timings and an optional recording to `PORTFOLIO_EVIDENCE`; keep recordings out of the deployment.

## Mobile 3D checks

- At widths up to 768px, native scrolling drives the separate 34-degree hero camera. The resting pose fits between the actual headline and summary rectangles. It blends back to the authored portrait path as the intro leaves. The orange cap still covers the live viewport before the Kuru spread enters. The desktop layouts and camera path are unchanged.
- Mobile navigation uses a native modal, so the rest of the page is inert while the shutter is open. Escape and dismissal return focus and scroll to the opener; section links focus and scroll to their target. A section-menu control is available after the cinematic hero has cleared.
- On normal home entry, the mechanical loader releases on the first successful hero frame. Reduced motion, no WebGL, a skip, or the 11-second mobile watchdog keep the content and section links available in a readable static flow.
- Scene readiness means a successful draw, not a loaded module. Warm the toolkit icon artwork after the hero, and initialize and paint upcoming scenes within a 1,000px observer margin. Healthy scenes retain geometry, textures and camera state while hidden; rendering is demand-driven. Context loss uses the branded recovery state without exposing the poster. Loading and recovery deadlines only run in the foreground, near the scene, and while mobile navigation is closed. Failed recovery falls back to the accessible static content; the resume keeps its PDF links.
- Run `node scripts/verify-mobile-press.cjs` against loopback for the viewport matrix. Use `--short` to vary heights, `--composition --landscape` to check the rotated opening, `--fallback 320` and `--reduced 390` for static paths, or `PLAYWRIGHT_ENGINE=webkit` with its matching browser binary. The test checks the rendered heading and copy clearance, the cap's projected corners, screenshot pixels and touch. Contact is opened, never submitted.
- Run `node scripts/verify-press-lifecycle.cjs` for menu focus, scroll locking, predictive readiness, real `WEBGL_lose_context` recovery on all four canvases, and simulated rotation. It also holds the toolkit in recovery behind the menu for longer than the foreground timeout, then closes the menu and verifies recovery. Use `--long` for elapsed 5s, 30s, 2m and 5m background holds. The report identifies native tab visibility versus simulated visibility events; neither proves physical-device behavior.
- Run `node scripts/record-mobile-cinema.cjs` for all three rendered directions, exact phase PNGs, projection JSON, and loading, transition, and full walkthrough recordings. Local review accepts `?portrait=macro`, `?portrait=story`, and `?portrait=orange`. Use `--frames-only` to skip recordings. For matched comparison images, place desktop references at 0, 0.65, and 0.82 in `PORTFOLIO_EVIDENCE` as `desktop-reference-0.jpg`, `desktop-reference-0.65.jpg`, and `desktop-reference-0.82.jpg`.
- Keep artifacts outside production. Browser-emulated WebKit is not an iPhone. Do not deploy the mobile candidate until the physical-phone review is approved.

## Enquiry delivery

1. Local only: start the loopback server with `PORTFOLIO_TEST_INBOX=1` to capture sample submissions in a short-lived in-memory inbox. Remove that flag outside QA. Local receipts explicitly say no email was sent.
2. Use a portfolio-owned [Resend Free account](https://resend.com/pricing). In [Resend Domains](https://resend.com/docs/dashboard/domains/introduction), add `mail.parthspace.in`. In the portfolio domain's DNS provider, add the exact DKIM TXT and sending MX and SPF TXT records shown by Resend. Leave existing root DNS and Kuru DNS untouched. Click Verify in Resend and wait for Verified. No inbound mail setup or new domain purchase is needed to send to the existing inbox.
3. The `portfolio` project's Production settings use `RESEND_FROM_EMAIL=ParthSpace <hello@mail.parthspace.in>`, `PRESS_ENABLE_DELIVERY=yes`, and a sensitive `RESEND_API_KEY`. If rotation is necessary, create a **Sending access** key scoped to the verified sender domain. Do not pull or print the key for deployment verification. The fixed recipient is `SITE.email`; the submitter is Reply-To.
4. The portfolio's active [Vercel Firewall rule](https://vercel.com/docs/vercel-firewall/vercel-waf/rate-limiting) `Portfolio enquiry rate limit` already covers POST `/api/contact` on the canonical host: 8 requests per IP per 60-second fixed window, then HTTP 429. It uses the included Hobby rule and is shared across instances within each Vercel region, not a global counter. The existing process limiter is a second layer.
5. After configuration changes, redeploy the existing Git-connected Production project once. Check `GET /api/contact` on the canonical host for `{"available":true}` without sending mail. If delivery is off, the modal offers direct and copy-email instead.
6. Run `node scripts/verify-enquiry.cjs` on the canonical host to exercise desktop and mobile validation, loading, error, retry and acceptance without sending email. The script intercepts every contact POST. Use `--mock-status` against a local build without delivery credentials. Probe the live firewall only with invalid payloads, and allow the one-minute window to clear before sending.
7. Obtain explicit approval for one real test through the live form. Use a unique name/subject so the message can be found without inspecting unrelated mail. Verify the actual inbox or Resend's Delivered event, and check From, Reply-To, subject, and plain-text/HTML formatting. The browser's accepted receipt is not an inbox confirmation. Do not retry a live test automatically.

## Resume and public activity

- Publish the PDF at the stable canonical path `/resume.pdf`. Render page one of that exact PDF for the 3D texture, give the texture a new hash-based filename, update the view/download check and digest test, and verify SHA-256 from the live HTTP response. The legacy cover path redirects to the current texture. The old Google Drive URL is externally hosted and cannot be redirected by this repo.
- The current file has SHA-256 `134aebb48e7b69ff0311e5aa992c94b4dc4a69afeae3c7bc3576edbb48a5e234`. The PDF URL revalidates against the deployment, and both the legacy cover URL and immediately previous texture URL redirect to the hash-versioned preview.
- The signed-out fallback requests each calendar year explicitly and combines only the requested dates for Last year. Each fragment must have complete daily data and match GitHub's own headline. Public repository and follower counts use the public GitHub REST profile. Results are held in a bounded two-minute per-instance cache, not Next.js's persistent fetch cache. The GitHub refresh button requests fresh upstream data for the selected period; concurrent calls and repeat clicks within ten seconds on the same instance are coalesced. On a calendar failure, the route can show the last validated public snapshot for up to an hour and labels it stale.
- To opt in to the authenticated aggregate, set server-only `GITHUB_ACTIVITY_INCLUDE_PRIVATE=yes` and sensitive `GITHUB_ACTIVITY_TOKEN` in Portfolio > Settings > Environment Variables > Production, then redeploy. Use an expiring token owned by `SITE.github`. [GitHub's ContributionsCollection reference](https://docs.github.com/en/graphql/reference/users#contributionscollection) documents `read:user` for private contribution data; select that scope first for a classic token and do not grant broad `repo` or organization scopes just to make counts match. Never put a token in Git, `NEXT_PUBLIC_` variables, or chat.
- Owner GraphQL is authoritative only when the authenticated viewer is the profile owner and the aggregate matches the full requested daily calendar. Only dates and counts are queried for activity; no private repository names, organization names, commit details, or raw provider errors are published. Remove the opt-in and redeploy to return to signed-out data only. The opt-in is independent of [GitHub's private contribution visibility setting](https://docs.github.com/en/account-and-profile/how-tos/contribution-settings/manage-visibility-settings-for-private-contributions-and-achievements), which controls which anonymized counts signed-out visitors can already see on GitHub.

## Search Console after launch

1. Verify the existing Domain or HTTPS URL-prefix property. Do not overwrite existing verification DNS records. For HTML meta verification only, set the Search Console-issued value as `GOOGLE_SITE_VERIFICATION` in Vercel and rebuild.
2. Submit `https://www.parthspace.in/sitemap.xml`. Inspect `/` and the six published `/work/` pages with the live URL test. Confirm canonical URL, crawl allowance, rendered headings and links, and valid HTTPS.
3. Request indexing of the homepage and priority pages once. Watch Pages and Core Web Vitals over time; local Lighthouse and browser readings are lab results, not field data.
4. Review Search Console queries and qualified enquiries monthly. Improve the project pages with accurate problem, constraints and outcomes, and link relevant case studies from each service. Prioritize clear descriptions of React/Next.js, Shopify, and backend work over extra landing pages or repeated keywords.
