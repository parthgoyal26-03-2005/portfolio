# ParthSpace production

- Workspace: `D:\saved web codes\portfolio\stitch_cinematic_3d_developer_portfolio\portfolio`
- Repository: [parthgoyal26-03-2005/portfolio](https://github.com/parthgoyal26-03-2005/portfolio), branch `main`.
- Vercel project: `portfolio`. Domain: [www.parthspace.in](https://www.parthspace.in/). Match the active production deployment's Git SHA with `git ls-remote origin refs/heads/main`.
- Pre-PRESS rollback: Git `05d89915af5b315dd69643bbd2379125271252d1`, Vercel `dpl_E5Uw8QCLNMxqboyqW5LLAUXZcPLA`.
- Local evidence and archived designs: workspace-level `Portfolio_Design_Review`. Do not copy into `public` or deploy old review routes.

## Source map

| Area | Source |
| --- | --- |
| Homepage, metadata, structured data | `app/page.tsx`, `app/layout.tsx` |
| Projects, professional copy, social links | `app/lib/portfolio.ts`, `app/lib/data.ts`, `app/work/[slug]/page.tsx` |
| Motion and mechanical keyboard | `app/components/press/motion.ts`, `mechanism.ts`, `keys.ts` |
| Project demos | `app/components/press/Showcase.tsx`, `Artwork.tsx`, `public/work/demos` |
| Neko | `app/components/press/Companion.tsx`, `app/lib/neko.ts`, `public/neko` |
| Enquiry | `app/components/press/Enquiry.tsx`, `inquiry.ts`, `app/api/contact/route.ts` |
| SEO and icons | `app/robots.ts`, `app/sitemap.ts`, `app/opengraph-image.png`, `app/icon.png`, `app/apple-icon.png` |

## Release and rollback

1. Use a current supported Node LTS and `npm ci`. Run `npm run lint`, `npm test`, `npm run typecheck`, `npm run build`, and `git diff --check`.
2. For local production verification: `node node_modules/next/dist/bin/next start --hostname 127.0.0.1 --port 3181`. Set `PLAYWRIGHT_MODULE` to a local Playwright package and run `node scripts/verify-production.cjs`. Optional `PLAYWRIGHT_ENGINE`, `PLAYWRIGHT_EXE`, `PORTFOLIO_URL`, and `PORTFOLIO_EVIDENCE` select the engine, binary, site and output. `record-press.cjs` takes `--mobile` or `--neko`.
3. Fetch `origin/main`, review the complete diff and integrate via the existing Git-connected Vercel production workflow. Check the production alias and SHA in Vercel; then repeat browser and metadata checks on the canonical domain. Avoid deploying separate copies.
4. For a critical regression, use Vercel's production rollback to the last verified deployment, then revert the offending commit on GitHub. Verify the domain and restore automatic production assignment as appropriate. Do not rewrite main.

## Enquiry delivery

1. Local only: start the loopback server with `PORTFOLIO_TEST_INBOX=1` to capture sample submissions in a short-lived in-memory inbox. Remove that flag outside QA. Local receipts explicitly say no email was sent.
2. In [Resend Domains](https://resend.com/docs/dashboard/domains/introduction), add a portfolio-owned sender domain or subdomain. Install the DNS records Resend gives you and wait until its sender verification is complete. Do not change Kuru DNS.
3. In the existing Vercel project's **Production** environment, confirm the server-only `RESEND_API_KEY` can send from the domain and add `RESEND_FROM_EMAIL` such as `ParthSpace <hello@your-verified-domain>`. The fixed recipient is in `SITE.email`; the submitter is Reply-To.
4. Before enabling sending, configure a [shared Vercel Firewall rate limit](https://vercel.com/docs/vercel-firewall/vercel-waf/rate-limiting) for POST to `/api/contact` (8 requests per 60 seconds per IP; deny excess with 429). The in-process limiter alone is not a shared quota.
5. With both in place, set `PRESS_ENABLE_DELIVERY=yes` for Production and redeploy. Get permission before sending a real test. Check Resend's delivered event and the recipient inbox. An accepted API request alone is not delivery confirmation. Direct and copy-email affordances remain available.

## Search Console after launch

1. Verify the existing Domain or HTTPS URL-prefix property. Do not overwrite existing verification DNS records. For HTML meta verification only, set the Search Console-issued value as `GOOGLE_SITE_VERIFICATION` in Vercel and rebuild.
2. Submit `https://www.parthspace.in/sitemap.xml`. Inspect `/` and the six published `/work/` pages with the live URL test. Confirm canonical URL, crawl allowance, rendered headings and links, and valid HTTPS.
3. Request indexing of the homepage and priority pages once. Watch Pages and Core Web Vitals over time; local Lighthouse and browser readings are lab results, not field data.
