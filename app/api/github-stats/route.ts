import { NextResponse } from "next/server";
import { parse } from "node-html-parser";
import { SITE } from "@/app/lib/data";
import { activityRange, activityYear, completeRange, type ActivityDay } from "@/app/lib/activity";

const TTL = 600;
const MAX_STALE_MS = 60 * 60 * 1000;
const snapshots = new Map<string, { days: ActivityDay[]; fetchedAt: number }>();

function count(value:unknown): number|null {
  return typeof value==="number"&&Number.isSafeInteger(value)&&value>=0 ? value : null;
}

async function upstream(url: string, options: RequestInit = {}) {
  try {
    const request = { ...options, next: { revalidate: TTL }, signal: AbortSignal.timeout(7000) };
    const response = await fetch(url, request);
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

const QUERY = `query PublicCalendarCheck($login:String!,$from:DateTime!,$to:DateTime!){
  user(login:$login){contributionsCollection(from:$from,to:$to){
    contributionCalendar{weeks{contributionDays{date contributionCount}}}
  }}
}`;

async function graphqlDays(token: string, from: string, to: string) {
  try {
    const response = await upstream("https://api.github.com/graphql", {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ query: QUERY, variables: { login: SITE.github, from: `${from}T00:00:00Z`, to: `${to}T00:00:00Z` } }),
    });
    const json = await response?.json();
    const weeks = json?.data?.user?.contributionsCollection?.contributionCalendar?.weeks;
    if (json?.errors?.length || !Array.isArray(weeks)) return null;
    return completeRange(weeks.flatMap(week => week.contributionDays.map((day: { date: string; contributionCount: number }) =>
      ({date:day.date,count:day.contributionCount}))),from,to);
  } catch {
    return null;
  }
}

export async function GET(request?: Request) {
  const url = request ? new URL(request.url) : null;
  const date = new Date();
  const year = url?.searchParams.has("year") ? activityYear(request?.url) : undefined;
  const {from,to}=activityRange(date,year);
  const key = `${from}:${to}`;
  const username = encodeURIComponent(SITE.github);
  const token = process.env.GITHUB_ACTIVITY_TOKEN?.trim();
  const fragment = new URL(`https://github.com/users/${username}/contributions`);
  // GitHub treats a dated fragment as a calendar-year view, even across years.
  // Its undated signed-out fragment is the actual rolling profile view.
  if(year!==undefined){
    fragment.searchParams.set("from",from);
    fragment.searchParams.set("to",to);
  }
  const [profile, publicCalendar, graphql] = await Promise.all([
    upstream(`https://api.github.com/users/${username}`, { headers: { Accept:"application/vnd.github+json" } })
      .then(response => response?.json()).catch(() => null),
    upstream(fragment.href, { headers: { Accept:"text/html", "Accept-Language":"en-US" } })
      .then(async response => response ? publicDays(await response.text(),from,to) : null).catch(() => null),
    token ? graphqlDays(token,from,to) : null,
  ]);
  const now = date.getTime();
  if (publicCalendar) {
    if (snapshots.size >= 12 && !snapshots.has(key)) snapshots.delete(snapshots.keys().next().value!);
    snapshots.set(key, { days:publicCalendar, fetchedAt:now });
  }
  const cached = snapshots.get(key);
  const days = publicCalendar ?? (cached && now-cached.fetchedAt <= MAX_STALE_MS ? cached.days : null);
  // Never expose extra restricted days or counts from an authenticated viewer.
  const verified = !!(publicCalendar && graphql?.every((day,index) => day.date === publicCalendar[index]?.date && day.count === publicCalendar[index]?.count));
  const repos = count(profile?.public_repos), followers = count(profile?.followers);
  const available = repos !== null || followers !== null || days !== null;
  return NextResponse.json({
    available, repos, followers,
    contributions: days ? days.reduce((sum,day) => sum + day.count,0) : null,
    calendar:days ? {year:year??date.getUTCFullYear(),days} : null,
    from,to,stale:!!days&&!publicCalendar,
    source:days ? verified ? "github-graphql-verified" : "github-public-profile" : null,
  }, { status: available ? 200 : 503, headers: { "Cache-Control": "no-store" } });
}
