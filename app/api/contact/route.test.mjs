import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import Module from "node:module";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, beforeEach, test } from "node:test";
import ts from "typescript";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

// Transpile in memory so Node 22 can test the actual routes without tsx or build output.
const root = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");
const modules = new Map();
function load(relativePath) {
  const filename = resolve(root, relativePath);
  if (modules.has(filename)) return modules.get(filename).exports;
  const loaded = new Module(filename);
  loaded.filename = filename;
  loaded.paths = Module._nodeModulePaths(dirname(filename));
  const originalRequire = loaded.require.bind(loaded);
  loaded.require = (id) => {
    if (id.startsWith("@/")) return load(`${id.slice(2)}.ts`);
    const local = resolve(dirname(filename), `${id}.ts`);
    return id.startsWith(".") && existsSync(local) ? load(local) : originalRequire(id);
  };
  modules.set(filename, loaded);
  const { outputText } = ts.transpileModule(readFileSync(filename, "utf8"), {
    fileName: filename,
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true },
  });
  loaded._compile(outputText, filename);
  return loaded.exports;
}

const { POST, GET: contactStatus } = load("app/api/contact/route.ts");
const githubPath = "app/api/github-stats/route.ts";
let github;
const { GET: leetcode } = load("app/api/leetcode-stats/route.ts");
const { SITE } = load("app/lib/data.ts");
const { CONTACT_COPY, CONTACT_LIMITS } = load("app/lib/contact-copy.ts");

test("featured projects are Kuru, Newora and DarkComms while RecoverAI keeps its case study", () => {
  const { FEATURED_WORK, SELECTED_WORK, PROFILE } = load("app/lib/portfolio.ts");
  assert.deepEqual(FEATURED_WORK.map(work => work.id), ["kuru", "newora-jewels", "darkcomms"]);
  assert.ok(SELECTED_WORK.find(work => work.id === "recoverai"));
  assert.equal(PROFILE.resume, "/resume.pdf");
  const resume = readFileSync(resolve(root, "public/resume.pdf"));
  assert.equal(createHash("sha256").update(resume).digest("hex"), "134aebb48e7b69ff0311e5aa992c94b4dc4a69afeae3c7bc3576edbb48a5e234");
  for (const work of FEATURED_WORK) assert.ok(existsSync(resolve(root, `public${work.image}`)));
});

test("toolkit studies include the resume skills and use local brand marks without fake concept logos", () => {
  const { RESUME_TOOLKIT, TOOLKIT_GROUPS, KINETIC_TOOLKIT } = load("app/lib/toolkit.ts");
  assert.equal(RESUME_TOOLKIT.length, 35);
  assert.equal(new Set(RESUME_TOOLKIT.map(item => item.id)).size, 35);
  assert.equal(RESUME_TOOLKIT.filter(item => item.logo).length, 25);
  assert.equal(KINETIC_TOOLKIT.length, 25);
  assert.ok(KINETIC_TOOLKIT.find(item => item.id === "websockets" && item.logo === "websockets" && item.light));
  assert.ok(KINETIC_TOOLKIT.every(item => item.logo && !item.concept));
  for (const item of RESUME_TOOLKIT) {
    assert.ok(TOOLKIT_GROUPS.includes(item.group));
    assert.ok(Boolean(item.logo) !== Boolean(item.concept));
    if (item.logo) assert.ok(existsSync(resolve(root, `public/tech/${item.logo}.svg`)));
  }
  assert.deepEqual(RESUME_TOOLKIT.filter(item => item.concept).map(item => item.id).sort(), ["agile", "auth", "embeddings", "llms", "pixijs", "rag", "react-flow", "responsive", "rest", "sql"]);
  assert.ok(!RESUME_TOOLKIT.some(item => ["docker", "aws", "kubernetes"].includes(item.id)));
});
const originalEnv = { RESEND_API_KEY: process.env.RESEND_API_KEY, RESEND_FROM_EMAIL: process.env.RESEND_FROM_EMAIL, PRESS_ENABLE_DELIVERY: process.env.PRESS_ENABLE_DELIVERY, PORTFOLIO_TEST_INBOX: process.env.PORTFOLIO_TEST_INBOX, GITHUB_ACTIVITY_TOKEN: process.env.GITHUB_ACTIVITY_TOKEN, GITHUB_ACTIVITY_INCLUDE_PRIVATE: process.env.GITHUB_ACTIVITY_INCLUDE_PRIVATE };
let networkCalls;

beforeEach((t) => {
  process.env.RESEND_API_KEY = "re_mock_not_a_real_key";
  process.env.RESEND_FROM_EMAIL = "Portfolio <hello@example.com>";
  process.env.PRESS_ENABLE_DELIVERY = "yes";
  delete process.env.PORTFOLIO_TEST_INBOX;
  delete process.env.GITHUB_ACTIVITY_TOKEN;
  delete process.env.GITHUB_ACTIVITY_INCLUDE_PRIVATE;
  modules.delete(resolve(root, githubPath));
  ({ GET: github } = load(githubPath));
  networkCalls = 0;
  t.mock.method(globalThis, "fetch", async () => {
    networkCalls++;
    throw new Error("All network access must be mocked in these tests");
  });
});
afterEach(() => {
  for (const [name, value] of Object.entries(originalEnv)) {
    if (value === undefined) delete process.env[name];
    else process.env[name] = value;
  }
});

const valid = { name: "Test Person", email: "person+portfolio@example.com", message: "A project inquiry." };
const key = "a8ef3710-960a-4e7a-9e16-6408fa67b1cd";
function request(body = valid, headers = {}) {
  return new Request("http://localhost/api/contact", {
    method: "POST",
    headers: { "Content-Type": "application/json", Origin: "http://localhost", ...headers },
    body: JSON.stringify(body),
  });
}
function json(value, status = 200) {
  return Response.json(value, { status });
}

test("contact rejects malformed JSON and wrong content type without sending", async () => {
  const malformed = await POST(new Request("http://localhost/api/contact", {
    method: "POST", headers: { "Content-Type": "application/json", Origin: "http://localhost" }, body: "{",
  }));
  assert.equal(malformed.status, 400);
  assert.deepEqual(await malformed.json(), { error: CONTACT_COPY.errors.malformed });
  assert.equal((await POST(request(valid, { "Content-Type": "text/plain" }))).status, 415);
  assert.equal(networkCalls, 0);
});

test("contact enforces object and string types, required values, and safe headers", async () => {
  const invalid = [null, [], "text", {}, { ...valid, name: 1 }, { ...valid, email: {} },
    { ...valid, message: ["text"] }, { ...valid, name: "   " }, { ...valid, message: "\n\t" },
    { ...valid, name: "Test\r\nBcc: victim@example.com" }, { ...valid, message: "bad\u0000message" }];
  for (const body of invalid) assert.equal((await POST(request(body))).status, 400);
  assert.equal(networkCalls, 0);
});

test("contact rejects invalid emails including dot, domain, whitespace, and local length errors", async () => {
  const emails = ["bad", "person@example", "a@@example.com", ".a@example.com", "a.@example.com",
    "a..b@example.com", "a@-example.com", "a@example-.com", "a@exam ple.com", "a\r\nb@example.com",
    `${"a".repeat(65)}@example.com`, `a@${"a".repeat(64)}.com`];
  for (const email of emails) assert.equal((await POST(request({ ...valid, email }))).status, 400, email);
  assert.equal(networkCalls, 0);
});

test("contact enforces all field length limits before trimming", async () => {
  for (const [field, limit] of Object.entries(CONTACT_LIMITS)) {
    assert.equal((await POST(request({ ...valid, [field]: "x".repeat(limit + 1) }))).status, 400);
  }
  assert.equal(networkCalls, 0);
});

test("contact bounds actual streamed bytes without trusting content-length", async () => {
  const response = await POST(new Request("http://localhost/api/contact", {
    method: "POST", headers: { "Content-Type": "application/json", "Content-Length": "1", Origin: "http://localhost" },
    body: "x".repeat(32_769),
  }));
  assert.equal(response.status, 413);
  assert.equal(networkCalls, 0);
});

test("contact rejects invalid UTF-8", async () => {
  const response = await POST(new Request("http://localhost/api/contact", {
    method: "POST", headers: { "Content-Type": "application/json", Origin: "http://localhost" }, body: new Uint8Array([0xff]),
  }));
  assert.equal(response.status, 400);
  assert.equal(networkCalls, 0);
});

test("contact reports missing configuration with a sanitized 503", async () => {
  delete process.env.RESEND_API_KEY;
  const response = await POST(request());
  assert.equal(response.status, 503);
  assert.deepEqual(await response.json(), { error: CONTACT_COPY.errors.unavailable });
  assert.equal(networkCalls, 0);
});

test("contact status advertises only availability and never sends a message", async () => {
  const status = () => contactStatus(new Request("http://localhost/api/contact"));
  assert.deepEqual(await (await status()).json(), { available: true });
  delete process.env.RESEND_FROM_EMAIL;
  const unavailable = await status();
  assert.deepEqual(await unavailable.json(), { available: false });
  assert.equal(unavailable.headers.get("cache-control"), "no-store");
  assert.equal(networkCalls, 0);
});

test("contact uses the real Resend SDK with mocked transport, safe HTML, reply-to, and existing sender", async (t) => {
  let email;
  let options;
  t.mock.method(globalThis, "fetch", async (url, init) => {
    assert.equal(url, "https://api.resend.com/emails");
    email = JSON.parse(init.body);
    options = init;
    return json({ id: "mock-email-id" });
  });
  const response = await POST(request({ ...valid, name: "  A & <B>  ", message: "<script>\"quoted\" & 'text'</script>\nNext line" }, { "Idempotency-Key": key }));
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { success: true });
  assert.equal(response.headers.get("cache-control"), "no-store");
  assert.equal(email.from, "Portfolio <hello@example.com>");
  assert.deepEqual(email.to, [SITE.email]);
  assert.equal(email.reply_to, valid.email);
  assert.equal(email.subject, "Portfolio inquiry from A & <B>");
  assert.match(email.html, /A &amp; &lt;B&gt;/);
  assert.match(email.html, /&lt;script&gt;&quot;quoted&quot; &amp; &#39;text&#39;&lt;\/script&gt;/);
  assert.doesNotMatch(email.html, /<script>/);
  assert.match(email.text, /Next line/);
  assert.equal(options.headers.get("Idempotency-Key"), `contact/${key}`);
  assert.ok(options.signal instanceof AbortSignal);
});

test("contact honors a configured sender and accepts maximum-length name and message", async (t) => {
  process.env.RESEND_FROM_EMAIL = "  Portfolio <hello@example.com>  ";
  t.mock.method(globalThis, "fetch", async (_, init) => {
    assert.equal(JSON.parse(init.body).from, "Portfolio <hello@example.com>");
    return json({ id: "mock-id" });
  });
  assert.equal((await POST(request({ ...valid, name: "N".repeat(100), message: "M".repeat(5000) }))).status, 200);
});

test("contact rejects malformed idempotency keys without sending", async () => {
  assert.equal((await POST(request(valid, { "Idempotency-Key": "bad-key" }))).status, 400);
  assert.equal(networkCalls, 0);
});

test("project enquiries reject other origins, spam and missing request keys", async () => {
  const project = { ...valid, category: "Website development", description: "Build a responsive website." };
  assert.equal((await POST(request(project, { Origin: "https://example.com" }))).status, 403);
  assert.equal((await POST(request(project))).status, 400);
  assert.equal((await POST(request({ ...project, company: "bot" }, { "Idempotency-Key": key }))).status, 400);
  assert.equal(networkCalls, 0);
});

test("local enquiry inbox returns explicit local receipts and rate limits without sending", async () => {
  process.env.PORTFOLIO_TEST_INBOX = "1";
  delete process.env.PRESS_ENABLE_DELIVERY;
  const project = { ...valid, category: "Other", description: "A sample project." };
  for(let i=0;i<8;i++) {
    const response = await POST(request(project, { "Idempotency-Key": key }));
    assert.deepEqual(await response.json(), { detail: "local" });
  }
  const limited = await POST(request(project, { "Idempotency-Key": key }));
  assert.equal(limited.status, 429);
  assert.equal(limited.headers.get("retry-after"), "60");
  assert.equal(networkCalls, 0);
});

test("contact preserves a retry key across attempts", async (t) => {
  const keys = [];
  t.mock.method(globalThis, "fetch", async (_, init) => {
    keys.push(init.headers.get("Idempotency-Key"));
    return keys.length === 1 ? json({ message: "private provider details" }, 500) : json({ id: "mock-id" });
  });
  assert.equal((await POST(request(valid, { "Idempotency-Key": key }))).status, 502);
  assert.equal((await POST(request(valid, { "Idempotency-Key": key }))).status, 200);
  assert.deepEqual(keys, [`contact/${key}`, `contact/${key}`]);
});

test("contact sanitizes provider failures, missing IDs, malformed responses, and network errors", async (t) => {
  for (const result of [json({ message: "private provider details", name: "validation_error" }, 403), json({}), new Response("not JSON")]) {
    t.mock.method(globalThis, "fetch", async () => result);
    const response = await POST(request());
    assert.equal(response.status, 502);
    assert.deepEqual(await response.json(), { error: CONTACT_COPY.errors.failed });
  }
  t.mock.method(globalThis, "fetch", async () => { throw new Error("private network details"); });
  assert.deepEqual(await (await POST(request())).json(), { error: CONTACT_COPY.errors.failed });
});

test("contact times out and aborts a stalled SDK send", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  let signal;
  let started;
  const ready = new Promise((resolve) => { started = resolve; });
  t.mock.method(globalThis, "fetch", (_, init) => {
    signal = init.signal;
    started();
    return new Promise(() => {});
  });
  const pending = POST(request());
  await ready;
  t.mock.timers.tick(10_000);
  const response = await pending;
  assert.equal(response.status, 504);
  assert.equal(signal.aborted, true);
  assert.deepEqual(await response.json(), { error: CONTACT_COPY.errors.timeout });
});

function calendarHtml(from,to,{skipLast=false,dayCount=3,total}={}) {
  const cells = [];
  const labels = [];
  for (let time=Date.parse(from), index=0; time<=Date.parse(to)-(skipLast?86400000:0); time+=86400000,index++) {
    const date = new Date(time).toISOString().slice(0,10);
    cells.push(`<td id="day-${index}" data-date="${date}" data-level="${index===1?2:0}"></td>`);
    labels.push(`<tool-tip for="day-${index}">${index===1?dayCount:"No"} contributions on January 2nd.</tool-tip>`);
  }
  return new Response(`<h2 id="js-contribution-activity-description">${total ?? (cells.length > 1 ? dayCount : 0)} contributions</h2><table class="ContributionCalendar-grid"><tr>${cells.join("")}</tr></table>${labels.join("")}`);
}

function githubTransport(url, options) {
  if (url.startsWith("https://api.github.com/")) return json({ public_repos: 0, followers: 7 });
  const params = new URL(url).searchParams;
  const rolling=load("app/lib/activity.ts").activityRange(new Date());
  return calendarHtml(params.get("from")??rolling.from,params.get("to")??rolling.to,options);
}

test("GitHub returns genuine zeros and matches the public rolling window and levels", async (t) => {
  t.mock.timers.enable({ apis:["Date"], now:new Date("2026-12-30T12:00:00Z") });
  const ranges = [];
  t.mock.method(globalThis, "fetch", async (url, init) => {
    assert.ok(init.signal instanceof AbortSignal);
    assert.equal(init.cache,"no-store");
    assert.equal(init.headers.get("Cache-Control"),"no-cache");
    if (url.startsWith("https://api.github.com/")) return githubTransport(url);
    const { searchParams: params } = new URL(url);
    ranges.push([params.get("from"),params.get("to")]);
    return githubTransport(url, { dayCount: params.get("from").startsWith("2026") ? 3 : 0 });
  });
  const response = await github();
  const data = await response.json();
  assert.equal(response.status, 200);
  assert.equal(data.available, true);
  assert.equal(data.repos, 0);
  assert.equal(data.followers, 7);
  assert.equal(data.contributions, 3);
  assert.equal(data.calendar.days[3].level,2);
  assert.equal(data.calendar.days[0].date,data.from);
  assert.equal(data.calendar.days.at(-1).date,data.to);
  assert.equal(data.source,"github-public-profile");
  assert.deepEqual(ranges,[["2025-12-30","2025-12-31"],["2026-01-01","2026-12-30"]]);
});

test("GitHub does not present a partial contribution sum as a complete total", async (t) => {
  t.mock.method(globalThis, "fetch", async (url) => githubTransport(url,{skipLast:true}));
  const data = await (await github(new Request("https://portfolio.test/api/github-stats?year=2020"))).json();
  assert.equal(data.available, true);
  assert.equal(data.contributions, null);
  assert.equal(data.followers, 7);
});

test("GitHub preserves contribution data when the profile fails", async (t) => {
  t.mock.method(globalThis, "fetch", async (url) => url.startsWith("https://api.github.com/") ? json({}, 403) : githubTransport(url));
  const data = await (await github()).json();
  assert.equal(data.available, true);
  assert.equal(data.repos, null);
  assert.equal(data.followers, null);
  assert.ok(data.contributions > 0);
});

test("GitHub reports total upstream failure as unavailable, not zero", async () => {
  const response = await github(new Request("https://portfolio.test/api/github-stats?year=2021"));
  const data = await response.json();
  assert.equal(response.status, 503);
  assert.equal(data.available, false);
  assert.equal(data.repos, null);
  assert.equal(data.followers, null);
  assert.equal(data.contributions, null);
  assert.equal(data.calendar,null);
});

test("GitHub rejects malformed and negative upstream counts", async (t) => {
  t.mock.method(globalThis, "fetch", async () => json({ public_repos: -1, followers: "7", total: {} }));
  assert.equal((await github(new Request("https://portfolio.test/api/github-stats?year=2022"))).status, 503);
});

function leetcodeData() {
  return { data: {
    allQuestionsCount: [{ difficulty: "All", count: 4200 }],
    matchedUser: { submitStats: { acSubmissionNum: [
      { difficulty: "All", count: 60 }, { difficulty: "Easy", count: 20 },
      { difficulty: "Medium", count: 30 }, { difficulty: "Hard", count: 10 },
    ] }, profile: { ranking: 12345 } },
  } };
}

test("LeetCode returns only validated upstream numbers and uses SITE", async (t) => {
  t.mock.method(globalThis, "fetch", async (url, init) => {
    assert.equal(url, "https://leetcode.com/graphql");
    assert.equal(JSON.parse(init.body).variables.username, SITE.leetcode);
    assert.equal(init.next.revalidate, 3600);
    assert.ok(init.signal instanceof AbortSignal);
    return json(leetcodeData());
  });
  const response = await leetcode();
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { available: true, solved: 60, total: 4200, easy: 20, medium: 30, hard: 10, ranking: 12345, calendar: null, year: new Date().getUTCFullYear() });
});

test("LeetCode keeps real zero submissions and unranked profiles", async (t) => {
  const body = leetcodeData();
  body.data.matchedUser.submitStats.acSubmissionNum.forEach((entry) => { entry.count = 0; });
  body.data.matchedUser.profile.ranking = 0;
  t.mock.method(globalThis, "fetch", async () => json(body));
  const data = await (await leetcode()).json();
  assert.equal(data.available, true);
  assert.equal(data.solved, 0);
  assert.equal(data.ranking, 0);
});

test("activity calendars validate complete GitHub data and sparse LeetCode UTC days", () => {
  const { githubCalendar, leetcodeCalendar, activityWeeks, activityYear } = load("app/lib/activity.ts");
  const days = Array.from({ length: 366 }, (_, index) => ({ date: new Date(Date.UTC(2024, 0, index + 1)).toISOString().slice(0, 10), count: index === 0 ? 4 : 0 }));
  const calendar = githubCalendar(days, 2024);
  assert.equal(calendar.days.length, 366);
  assert.equal(activityWeeks(calendar).flat().filter(Boolean).length, 366);
  assert.equal(githubCalendar(days.slice(1), 2024), null);
  assert.equal(githubCalendar([...days, days[0]], 2024), null);
  assert.equal(githubCalendar([{ date: "2024-02-30", count: 0 }], 2024), null);
  assert.equal(githubCalendar([{ date: "2024-01-01", count: -1 }], 2024), null);
  assert.equal(githubCalendar(days, NaN), null);
  const lc = leetcodeCalendar(JSON.stringify({ [Date.UTC(2024, 0, 1) / 1000]: 6 }), 2024);
  assert.equal(lc.days[0].count, 6);
  assert.equal(lc.days[1].count, 0);
  for (const value of [null, "broken", "[]", '{"bad":2}', '{"1704067200":-2}']) assert.equal(leetcodeCalendar(value, 2024), null);
  assert.equal(activityYear("https://example.test?year=2024"), 2024);
  assert.equal(activityYear("https://example.test?year=99999"), new Date().getUTCFullYear());
});

test("LeetCode forwards selected year and returns only actual submission calendar counts", async (t) => {
  const body = leetcodeData();
  body.data.matchedUser.userCalendar = { submissionCalendar: JSON.stringify({ [Date.UTC(2025, 0, 1) / 1000]: 9 }) };
  t.mock.method(globalThis, "fetch", async (_, init) => { assert.equal(JSON.parse(init.body).variables.year, 2025); return json(body); });
  const result = await (await leetcode(new Request("https://portfolio.test/api/leetcode-stats?year=2025"))).json();
  assert.equal(result.year, 2025);
  assert.equal(result.calendar.days[0].count, 9);
  assert.equal(result.calendar.days.length, 365);
  body.data.matchedUser.userCalendar.submissionCalendar = "invalid";
  assert.equal((await (await leetcode(new Request("https://portfolio.test?year=2025"))).json()).calendar, null);
});

test("GitHub exposes the selected year and explicitly marks a verified cached fallback", async (t) => {
  let partial=false;
  t.mock.method(globalThis, "fetch", async url => githubTransport(url,{skipLast:partial}));
  const data = await (await github(new Request("https://portfolio.test/api/github-stats?year=2025"))).json();
  assert.equal(data.calendar.year, 2025);
  assert.equal(data.calendar.days[1].count, 3);
  partial=true;
  const stale=await (await github(new Request("https://portfolio.test/api/github-stats?year=2025&refresh=1"))).json();
  assert.equal(stale.contributions,3);
  assert.equal(stale.stale,true);
});

function graphResponse(from,{daily=4,total=daily,viewer=SITE.github}={}) {
  const days=Array.from({length:365},(_,i)=>({
    date:new Date(Date.parse(from)+i*86400000).toISOString().slice(0,10),
    contributionCount:i===1?daily:0,
    repository:{name:"not-for-publication"},
  }));
  return json({data:{viewer:{login:viewer},user:{login:SITE.github,contributionsCollection:{
    contributionCalendar:{totalContributions:total,weeks:[{contributionDays:days}]},
  }}}});
}

test("GitHub publishes only opted-in, owner-authenticated aggregate calendar data", async (t) => {
  process.env.GITHUB_ACTIVITY_TOKEN="mock-only";
  let queries=0;
  t.mock.method(globalThis,"fetch",async (url,init)=>{
    if(url!=="https://api.github.com/graphql"){
      assert.equal(init.headers.get("Authorization"),null);
      return githubTransport(url);
    }
    queries++;
    assert.equal(init.headers.get("Authorization"),"Bearer mock-only");
    assert.equal(init.cache,"no-store");
    const { query,variables }=JSON.parse(init.body);
    assert.doesNotMatch(query,/repository|commitContributions|issueContributions|restrictedContributionsCount/i);
    assert.equal(variables.from,"2023-01-01T00:00:00Z");
    assert.equal(variables.to,"2023-12-31T23:59:59.999Z");
    return graphResponse(variables.from);
  });
  const request=new Request("https://portfolio.test/api/github-stats?year=2023");
  const visible=await (await github(request)).json();
  assert.equal(visible.contributions,3);
  assert.equal(visible.source,"github-public-profile");
  assert.equal(queries,0);
  process.env.GITHUB_ACTIVITY_INCLUDE_PRIVATE="yes";
  const auth=await (await github(request)).json();
  assert.equal(auth.contributions,4);
  assert.equal(auth.source,"github-graphql");
  assert.deepEqual(auth.calendar.days[1],{date:"2023-01-02",count:4});
  assert.equal(queries,1);
  delete process.env.GITHUB_ACTIVITY_INCLUDE_PRIVATE;
  assert.equal((await (await github(request)).json()).contributions,3);
});

test("GitHub falls back when the credential is not the owner or totals disagree", async (t) => {
  process.env.GITHUB_ACTIVITY_TOKEN="mock-only";
  process.env.GITHUB_ACTIVITY_INCLUDE_PRIVATE="yes";
  let viewer="other-account", total=4;
  t.mock.method(globalThis,"fetch",async (url,init)=>url==="https://api.github.com/graphql"
    ? graphResponse(JSON.parse(init.body).variables.from,{viewer,total})
    : githubTransport(url));
  for (const [path,expectedViewer,expectedTotal] of [["",viewer,4],["&refresh=1",SITE.github,99]]) {
    viewer=expectedViewer;total=expectedTotal;
    const data=await (await github(new Request("https://portfolio.test/api/github-stats?year=2023"+path))).json();
    assert.equal(data.source,"github-public-profile");
    assert.equal(data.contributions,3);
  }
});

test("GitHub refresh bypasses the latest result and coalesces rapid repeats", async (t) => {
  t.mock.timers.enable({ apis:["Date"], now:new Date("2026-12-30T12:00:00Z") });
  let dayCount=3, upstreamCalls=0;
  t.mock.method(globalThis,"fetch",async url=>{
    upstreamCalls++;
    return url.startsWith("https://api.github.com/")
      ? json({public_repos:dayCount,followers:10+dayCount})
      : githubTransport(url,{dayCount});
  });
  const url="https://portfolio.test/api/github-stats?year=2025";
  const loadStats=async (query="")=>(await github(new Request(url+query))).json();
  assert.equal((await loadStats()).contributions,3);
  dayCount=9;
  assert.equal((await loadStats()).contributions,3);
  const refreshed=await Promise.all([loadStats("&refresh=1"),loadStats("&refresh=1")]);
  for(const stats of refreshed) assert.deepEqual([stats.contributions,stats.repos,stats.followers],[9,9,19]);
  assert.equal(upstreamCalls,4);
  dayCount=12;
  assert.equal((await loadStats("&refresh=1")).contributions,9);
  t.mock.timers.tick(10_001);
  assert.equal((await loadStats("&refresh=1")).contributions,12);
  assert.equal(upstreamCalls,6);
});

test("LeetCode rejects GraphQL errors, missing users, missing counts, and inconsistent totals", async (t) => {
  const missingCount = leetcodeData();
  missingCount.data.matchedUser.submitStats.acSubmissionNum.pop();
  const inconsistent = leetcodeData();
  inconsistent.data.matchedUser.submitStats.acSubmissionNum[0].count = 59;
  for (const body of [{ errors: [{ message: "private details" }] }, { data: { matchedUser: null } }, {}, missingCount, inconsistent]) {
    t.mock.method(globalThis, "fetch", async () => json(body));
    const response = await leetcode();
    assert.equal(response.status, 503);
    assert.deepEqual(await response.json(), { available: false, error: "LeetCode stats are unavailable." });
  }
});

test("LeetCode handles HTTP, malformed JSON, and transport failures without fake totals", async (t) => {
  for (const response of [json({}, 429), new Response("not JSON")]) {
    t.mock.method(globalThis, "fetch", async () => response);
    assert.equal((await leetcode()).status, 503);
  }
  t.mock.method(globalThis, "fetch", async () => { throw new Error("private transport details"); });
  assert.deepEqual(await (await leetcode()).json(), { available: false, error: "LeetCode stats are unavailable." });
});

test("stats endpoints pass bounded abort signals and tolerate timeout failures", async (t) => {
  const timeouts = [];
  t.mock.method(AbortSignal, "timeout", (ms) => { timeouts.push(ms); return AbortSignal.abort(); });
  t.mock.method(globalThis, "fetch", async (_, init) => { init.signal.throwIfAborted(); });
  assert.equal((await github(new Request("https://portfolio.test/api/github-stats?year=2024"))).status, 503);
  assert.equal((await leetcode()).status, 503);
  assert.deepEqual(timeouts.sort(),[7000,7000,8000]);
});

test("contact initial markup has semantic labels, native limits, and the redesign class contract", () => {
  const { ContactSection } = load("app/components/sections/ContactSection.tsx");
  const html = renderToStaticMarkup(createElement(ContactSection));
  assert.match(html, /<section id="contact" class="section-band contact-section"/);
  assert.match(html, /class="section-shell"/);
  assert.match(html, /<form class="contact-form"/);
  assert.match(html, /<label for="contact-email">Email<\/label>/);
  assert.match(html, /type="email"/);
  assert.match(html, /maxLength="5000"/);
  assert.match(html, /role="status"/);
  assert.doesNotMatch(html, /glass-card/);
});

test("LiveStats initially shows loading rather than fabricated numbers", () => {
  const { LiveStats } = load("app/components/sections/LiveStats.tsx");
  const html = renderToStaticMarkup(createElement(LiveStats));
  assert.equal((html.match(/Loading\.\.\./g) ?? []).length, 2);
  assert.doesNotMatch(html, /3500|>0<|<dd>/);
  assert.match(html, /GitHub profile/);
  assert.match(html, /LeetCode profile/);
});
