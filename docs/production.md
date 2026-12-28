# ParthSpace production

- Workspace: `D:\saved web codes\portfolio\stitch_cinematic_3d_developer_portfolio\portfolio`
- Repository: [parthgoyal26-03-2005/portfolio](https://github.com/parthgoyal26-03-2005/portfolio), branch `main`.
- Vercel project: `portfolio`. Domain: [www.parthspace.in](https://www.parthspace.in/). Match the active production deployment's Git SHA with `git ls-remote origin refs/heads/main`.
- Pre-PRESS rollback: Git `05d89915af5b315dd69643bbd2379125271252d1`, Vercel `dpl_E5Uw8QCLNMxqboyqW5LLAUXZcPLA`.
- Pre-branding-polish rollback: Git `9f6947b3813ee48ec6d551daf4054c49ff337333`, Vercel `dpl_CmrhattQBoDxMJoEczuDSFM1RR45`.
- Local evidence and archived designs: workspace-level `Portfolio_Design_Review`. Do not copy into `public` or deploy old review routes.

## Source map

| Area | Source |
| --- | --- |
| Homepage, metadata, structured data | `app/page.tsx`, `app/layout.tsx` |
| Projects, professional copy, social links | `app/lib/portfolio.ts`, `app/lib/data.ts`, `app/work/[slug]/page.tsx` |
| Motion and mechanical keyboard | `app/components/press/motion.ts`, `mechanism.ts`, `keys.ts` |
| Project demos | `app/components/press/Showcase.tsx`, `Artwork.tsx`, `public/work/demos` |
| Neko | `app/components/press/Companion.tsx`, `app/lib/neko.ts`, `public/neko` |
| Resume | `app/components/press/Resume.tsx`, `resume-scene.ts`, `public/branding/resume-cover.webp` |
| PG artwork | `app/components/press/brand-ink.svg`, `brand-ivory.svg`, `public/branding`; rebuild derivatives using `scripts/prepare-press-assets.cjs` |
| Enquiry | `app/components/press/Enquiry.tsx`, `inquiry.ts`, `app/api/contact/route.ts` |
| SEO and icons | `app/robots.ts`, `app/sitemap.ts`, `app/opengraph-image.png`, `app/icon.png`, `app/apple-icon.png` |

## Release and rollback

1. Use a current supported Node LTS and `npm ci`. Run `npm run lint`, `npm test`, `npm run typecheck`, `npm run build`, and `git diff --check`.
2. For local production verification: `node node_modules/next/dist/bin/next start --hostname 127.0.0.1 --port 3181`. Set `PLAYWRIGHT_MODULE` to a local Playwright package and run `node scripts/verify-production.cjs`. Optional `PLAYWRIGHT_ENGINE`, `PLAYWRIGHT_EXE`, `PORTFOLIO_URL`, and `PORTFOLIO_EVIDENCE` select the engine, binary, site and output. `record-press.cjs` takes `--mobile` or `--neko`.
3. Fetch `origin/main`, review the complete diff and integrate via the existing Git-connected Vercel production workflow. Check the production alias and SHA in Vercel; then repeat browser and metadata checks on the canonical domain. Avoid deploying separate copies.
4. For a critical regression, use Vercel's production rollback to the last verified deployment, then revert the offending commit on GitHub. Verify the domain and restore automatic production assignment as appropriate. Do not rewrite main.

## Enquiry delivery

1. Local only: start the loopback server with `PORTFOLIO_TEST_INBOX=1` to capture sample submissions in a short-lived in-memory inbox. Remove that flag outside QA. Local receipts explicitly say no email was sent.
2. Use a portfolio-owned [Resend Free account](https://resend.com/pricing). In [Resend Domains](https://resend.com/docs/dashboard/domains/introduction), add `mail.parthspace.in`. In the portfolio domain's DNS provider, add the exact DKIM TXT and sending MX and SPF TXT records shown by Resend. Leave existing root DNS and Kuru DNS untouched. Click Verify in Resend and wait for Verified. No inbound mail setup or new domain purchase is needed to send to the existing inbox.
3. In the `portfolio` Vercel project's **Production** environment, set `RESEND_FROM_EMAIL=ParthSpace <hello@mail.parthspace.in>`. An API key already exists; confirm it belongs to the verified domain's Resend account. If replacement is necessary, create a **Sending access** API key scoped to the portfolio domain and set `RESEND_API_KEY` as a sensitive environment variable. Do not paste keys into chat or client-side variables. The fixed recipient is `SITE.email`; the submitter is Reply-To.
4. The portfolio's active [Vercel Firewall rule](https://vercel.com/docs/vercel-firewall/vercel-waf/rate-limiting) `Portfolio enquiry rate limit` already covers POST `/api/contact` on the canonical host: 8 requests per IP per 60-second fixed window, then HTTP 429. It uses the included Hobby rule and is shared across instances within each Vercel region, not a global counter. The existing process limiter is a second layer.
5. With the verified sender and key in place, set `PRESS_ENABLE_DELIVERY=yes` for Production and redeploy once to load the environment. Until then the modal offers direct and copy-email without inviting a submission it cannot deliver. Obtain approval before sending a real test. Check Resend's Delivered event and the recipient inbox; an accepted API request alone is not delivery confirmation.

## Search Console after launch

1. Verify the existing Domain or HTTPS URL-prefix property. Do not overwrite existing verification DNS records. For HTML meta verification only, set the Search Console-issued value as `GOOGLE_SITE_VERIFICATION` in Vercel and rebuild.
2. Submit `https://www.parthspace.in/sitemap.xml`. Inspect `/` and the six published `/work/` pages with the live URL test. Confirm canonical URL, crawl allowance, rendered headings and links, and valid HTTPS.
3. Request indexing of the homepage and priority pages once. Watch Pages and Core Web Vitals over time; local Lighthouse and browser readings are lab results, not field data.
4. Review Search Console queries and qualified enquiries monthly. Improve the project pages with accurate problem, constraints and outcomes, and link relevant case studies from each service. Prioritize clear descriptions of React/Next.js, Shopify, and backend work over extra landing pages or repeated keywords.
