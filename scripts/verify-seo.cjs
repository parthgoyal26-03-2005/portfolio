const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const path = require("node:path");
const base = process.env.PORTFOLIO_URL || "http://127.0.0.1:3181";
const canonical = "https://www.parthspace.in";
const output = path.resolve(process.env.PORTFOLIO_EVIDENCE || "artifacts/final");
const projects = ["kuru","newora-jewels","darkcomms","recoverai","planora","melody"];
const checks = {};
async function get(route, expected=200) {
  const response = await fetch(base+route,{signal:AbortSignal.timeout(15000)});
  assert.equal(response.status,expected,route);
  checks[route]=response.status;
  return response;
}
async function run() {
  const html=await (await get("/")).text();
  assert.match(html,/<title>Parth Goyal \| Freelance Full-Stack Developer in New Delhi<\/title>/);
  const href=html.match(/rel="canonical" href="([^"]+)"/)?.[1];
  assert.equal(new URL(href).href,`${canonical}/`);
  assert.doesNotMatch(html,/<meta name="robots" content="[^"]*noindex/i);
  assert.match(html,/property="og:image" content="https:\/\/www\.parthspace\.in\/opengraph-image\.png/);
  assert.match(html,/name="twitter:card" content="summary_large_image"/);
  assert.match(html,/"@type":"Person","name":"Parth Goyal"/);
  for(const text of ["Selected work","Freelance services","Shopify", "AI integrations"])assert.ok(html.includes(text),text);
  assert.doesNotMatch(html,/(?:https?|ws):\/\/(?:127\.0\.0\.1|localhost)(?::\d+)?/);
  const sitemap=await (await get("/sitemap.xml")).text();
  assert.ok(sitemap.includes(`<loc>${canonical}/</loc>`));
  assert.doesNotMatch(sitemap,/\/design\/|localhost|127\.0\.0\.1/);
  const robots=await (await get("/robots.txt")).text();
  assert.match(robots,/Allow: \//);
  assert.ok(robots.includes(`Sitemap: ${canonical}/sitemap.xml`));
  for(const slug of projects) {
    const route="/work/"+slug;
    assert.ok(sitemap.includes(`<loc>${canonical}${route}</loc>`));
    const page=await (await get(route)).text();
    assert.ok(page.includes(`rel="canonical" href="${canonical}${route}"`));
    assert.match(page,/<h1\b/);
  }
  const retired=await get("/design/press-v2",404);
  assert.match(retired.headers.get("x-robots-tag")||"",/noindex/);
  await get("/apple-icon.png");await get("/icon.png");await get("/favicon.ico");
  const image=Buffer.from(await (await get("/opengraph-image.png")).arrayBuffer());
  assert.equal(image.readUInt32BE(16),1200);
  assert.equal(image.readUInt32BE(20),630);
  await fs.mkdir(output,{recursive:true});
  await fs.writeFile(path.join(output,base===canonical?"seo-live.json":"seo-local.json"),JSON.stringify({base,checks,ogSize:[1200,630],googleMetaPresent:html.includes('name="google-site-verification"')},null,2));
  console.log("Canonical, indexability, six case studies, sitemap, robots, OG dimensions and icons passed.");
}
run().catch(error=>{console.error(error);process.exitCode=1;});
