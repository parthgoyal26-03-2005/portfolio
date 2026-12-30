import { NextResponse } from "next/server";
import { parse } from "node-html-parser";
import { SITE } from "@/app/lib/data";
import { activityRange, activityYear, completeRange, type ActivityDay } from "@/app/lib/activity";

const TTL_MS = 2 * 60 * 1000;
const REFRESH_COOLDOWN_MS = 10 * 1000;
const MAX_STALE_MS = 60 * 60 * 1000;
type Range = { from: string; to: string };
type Activity = {
  repos: number | null;
  followers: number | null;
  publicCalendar: ActivityDay[] | null;
  ownerCalendar: ActivityDay[] | null;
};
type CacheEntry = {
  latest?: { activity: Activity; at: number };
  publicSnapshot?: { days: ActivityDay[]; at: number };
  pending?: Promise<Activity>;
  manualAt?: number;
};
const cache = new Map<string, CacheEntry>();

function count(value:unknown): number|null {
  return typeof value==="number"&&Number.isSafeInteger(value)&&value>=0 ? value : null;
}

async function upstream(url: string, options: RequestInit = {}) {
  try {
    const headers = new Headers(options.headers);
    headers.set("Cache-Control", "no-cache");
    const response = await fetch(url, { ...options, headers, cache: "no-store", signal: AbortSignal.timeout(7000) });
    return response.ok ? response : null;
  } catch {
    return null;
  }
}

function publicDays(html: string, from: string, to: string) {
  const markup = parse(html);
  const calendar = markup.querySelector("table.ContributionCalendar-grid");
  const heading = markup.querySelector("#js-contribution-activity-description")?.text.trim();
  const headline = heading?.match(/^([\d,]+)\s+contributions?\b/i);
  if (!calendar || !headline) return null;
  const labels = new Map(markup.querySelectorAll("tool-tip[for]").map(tip => [tip.getAttribute("for"), tip.text.trim()]));
  const entries = calendar.querySelectorAll("td[data-date]").map(cell => {
    const label = labels.get(cell.id);
    const match = label?.match(/^(No|[\d,]+)\s+contributions?\s+on\b/i);
    return {
      date: cell.getAttribute("data-date"),
      count: match ? match[1].toLowerCase() === "no" ? 0 : Number(match[1].replace(/,/g, "")) : NaN,
      level: Number(cell.getAttribute("data-level")),
    };
  });
  // The public headline and every visible day must agree; missing data is never zero.
  const total = entries.reduce((sum, day) => sum + day.count, 0);
  if (total !== Number(headline[1].replace(/,/g, ""))) return null;
  return completeRange(entries, from, to);
}

// GitHub's dated profile fragment serves a single calendar year. Request each
// year separately, then keep only the dates in the selected rolling window.
async function publicRange(username: string, {from,to}: Range) {
  const year = to.slice(0,4);
  const segments = from.startsWith(year)
    ? [{from,to}]
    : [{from,to:`${from.slice(0,4)}-12-31`},{from:`${year}-01-01`,to}];
  const parts = await Promise.all(segments.map(async range => {
    const url = new URL(`https://github.com/users/${username}/contributions`);
    url.search = new URLSearchParams(range).toString();
    try {
      const response = await upstream(url.href, { headers: { Accept:"text/html", "Accept-Language":"en-US" } });
      return response ? publicDays(await response.text(),range.from,range.to) : null;
    } catch {
      return null;
    }
  }));
  return parts.every(part => part !== null) ? parts.flat() : null;
}

const QUERY = `query OwnerContributionCalendar($login:String!,$from:DateTime!,$to:DateTime!){
  viewer{login}
  user(login:$login){login contributionsCollection(from:$from,to:$to){
    contributionCalendar{totalContributions weeks{contributionDays{date contributionCount}}}
  }}
}`;

function owner(login: unknown) {
  return typeof login === "string" && login.toLowerCase() === SITE.github.toLowerCase();
}

async function graphqlDays(token: string, {from,to}: Range, date: Date) {
  try {
    const response = await upstream("https://api.github.com/graphql", {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ query: QUERY, variables: {
        login: SITE.github,
        from: `${from}T00:00:00Z`,
        to: to === date.toISOString().slice(0,10) ? date.toISOString() : `${to}T23:59:59.999Z`,
      } }),
    });
    const json = await response?.json();
    const user = json?.data?.user;
    const calendar = user?.contributionsCollection?.contributionCalendar;
    if (json?.errors?.length || !owner(json?.data?.viewer?.login) || !owner(user?.login) || !Array.isArray(calendar?.weeks)) return null;
    const weeks: { contributionDays: { date: string; contributionCount: number }[] }[] = calendar.weeks;
    const days = completeRange(weeks.flatMap(week => week.contributionDays.map(day =>
      ({date:day.date,count:day.contributionCount}))),from,to);
    return days && days.reduce((sum,day) => sum + day.count,0) === count(calendar.totalContributions) ? days : null;
  } catch {
    return null;
  }
}

async function fetchActivity(range: Range, date: Date, token?: string): Promise<Activity> {
  const username = encodeURIComponent(SITE.github);
  const [profile, publicCalendar, ownerCalendar] = await Promise.all([
    upstream(`https://api.github.com/users/${username}`, { headers: { Accept:"application/vnd.github+json" } })
      .then(response => response?.json()).catch(() => null),
    publicRange(username,range),
    token ? graphqlDays(token,range,date) : null,
  ]);
  return { repos: count(profile?.public_repos), followers: count(profile?.followers), publicCalendar, ownerCalendar };
}

export async function GET(request?: Request) {
  const url = request ? new URL(request.url) : null;
  const date = new Date();
  const now = date.getTime();
  const year = url?.searchParams.has("year") ? activityYear(request?.url) : undefined;
  const {from,to} = activityRange(date,year);
  const refresh = url?.searchParams.get("refresh") === "1";
  // The owner calendar is opt-in, and must never enter Next.js's shared data cache.
  const token = process.env.GITHUB_ACTIVITY_INCLUDE_PRIVATE === "yes" ? process.env.GITHUB_ACTIVITY_TOKEN?.trim() : undefined;
  const key = `${token?"owner":"public"}:${from}:${to}`;
  let state = cache.get(key);
  if (!state) {
    if (cache.size >= 12) cache.delete(cache.keys().next().value!);
    state = {};
    cache.set(key, state);
  }
  const entry = state;
  const needsFetch = !entry.latest || (refresh
    ? now - (entry.manualAt ?? -Infinity) >= REFRESH_COOLDOWN_MS
    : now - entry.latest.at >= TTL_MS);
  if (!entry.pending && needsFetch) {
    entry.pending = fetchActivity({from,to},date,token || undefined).then(activity => {
      const at = Date.now();
      entry.latest = { activity, at };
      if (activity.publicCalendar) entry.publicSnapshot = { days:activity.publicCalendar, at };
      return activity;
    }).finally(() => { entry.pending = undefined; });
    if (refresh) entry.manualAt = now;
  }
  const { repos, followers, ownerCalendar, publicCalendar } = entry.pending ? await entry.pending : entry.latest!.activity;
  const snapshot = entry.publicSnapshot;
  const days = ownerCalendar ?? publicCalendar ?? (snapshot && now - snapshot.at <= MAX_STALE_MS ? snapshot.days : null);
  const available = repos !== null || followers !== null || days !== null;
  return NextResponse.json({
    available, repos, followers,
    contributions: days ? days.reduce((sum,day) => sum + day.count,0) : null,
    calendar:days ? {year:year??date.getUTCFullYear(),days} : null,
    from,to,stale:!!days&&!ownerCalendar&&!publicCalendar,
    source:ownerCalendar ? "github-graphql" : days ? "github-public-profile" : null,
  }, { status: available ? 200 : 503, headers: { "Cache-Control": "no-store" } });
}
