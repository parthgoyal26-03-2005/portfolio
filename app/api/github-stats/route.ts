import { NextResponse } from "next/server";
import { SITE } from "@/app/lib/data";
import { activityYear, githubCalendar } from "@/app/lib/activity";

function record(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown> : null;
}

function count(value: unknown): number | null {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0 ? value : null;
}

async function fetchJson(url: string, revalidate: number): Promise<unknown> {
  try {
    const response = await fetch(url, {
      headers: { Accept: "application/json" },
      next: { revalidate },
      signal: AbortSignal.timeout(8_000),
    });
    return response.ok ? await response.json() as unknown : null;
  } catch {
    return null;
  }
}

export async function GET(request?: Request) {
  const selectedYear = activityYear(request?.url);
  const currentYear = new Date().getFullYear();
  const years = Array.from({ length: currentYear - 2020 + 1 }, (_, index) => 2020 + index);
  const username = encodeURIComponent(SITE.github);
  const [profileData, ...contributionData] = await Promise.all([
    fetchJson(`https://api.github.com/users/${username}`, 3600),
    ...years.map((year) => fetchJson(
      `https://github-contributions-api.jogruber.de/v4/${username}?y=${year}`,
      year < currentYear ? 86400 : 3600,
    )),
  ]);
  const profile = record(profileData);
  const repos = count(profile?.public_repos);
  const followers = count(profile?.followers);
  const allYears = years.map((year, index) => ({
    year,
    count: count(record(record(contributionData[index])?.total)?.[year]),
  }));
  // Never report a partial sum as the complete contribution total.
  const contributions = allYears.reduce<number | null>((total, entry) =>
    total !== null && entry.count !== null ? count(total + entry.count) : null, 0);
  const available = repos !== null || followers !== null || contributions !== null;

  return NextResponse.json({
    available,
    repos,
    followers,
    contributions,
    contributionsSince: 2020,
    byYear: allYears.slice(-4),
    calendar: githubCalendar(record(contributionData[selectedYear - 2020])?.contributions, selectedYear),
    year: selectedYear,
    ...(!available ? { error: "GitHub stats are unavailable." } : {}),
  }, { status: available ? 200 : 503, headers: { "Cache-Control": "no-store" } });
}
