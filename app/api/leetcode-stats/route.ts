import { NextResponse } from "next/server";
import { SITE } from "@/app/lib/data";
import { activityYear, leetcodeCalendar } from "@/app/lib/activity";

const LEETCODE_QUERY = `
  query getUserStats($username: String!, $year: Int!) {
    allQuestionsCount { difficulty count }
    matchedUser(username: $username) {
      submitStats { acSubmissionNum { difficulty count } }
      profile { ranking }
      userCalendar(year: $year) { submissionCalendar }
    }
  }
`;

function record(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown> : null;
}

function count(value: unknown): number | null {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0 ? value : null;
}

function difficultyCount(value: unknown, difficulty: string): number | null {
  if (!Array.isArray(value)) return null;
  const entry: unknown = value.find((entry: unknown) => record(entry)?.difficulty === difficulty);
  return count(record(entry)?.count);
}

function unavailable() {
  return NextResponse.json({ available: false, error: "LeetCode stats are unavailable." },
    { status: 503, headers: { "Cache-Control": "no-store" } });
}

export async function GET(request?: Request) {
  const year = activityYear(request?.url);
  if (!SITE.leetcode) return unavailable();
  try {
    const response = await fetch("https://leetcode.com/graphql", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Referer: "https://leetcode.com",
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
      },
      body: JSON.stringify({ query: LEETCODE_QUERY, variables: { username: SITE.leetcode, year } }),
      next: { revalidate: 3600 },
      signal: AbortSignal.timeout(8_000),
    });
    if (!response.ok) return unavailable();
    const json = record(await response.json() as unknown);
    if (!json || (json.errors !== undefined && (!Array.isArray(json.errors) || json.errors.length > 0))) return unavailable();
    const data = record(json.data);
    const user = record(data?.matchedUser);
    if (!user) return unavailable();
    const submissions = record(user.submitStats)?.acSubmissionNum;
    const solved = difficultyCount(submissions, "All");
    const total = difficultyCount(data?.allQuestionsCount, "All");
    const easy = difficultyCount(submissions, "Easy");
    const medium = difficultyCount(submissions, "Medium");
    const hard = difficultyCount(submissions, "Hard");
    const ranking = count(record(user.profile)?.ranking);
    if (solved === null || total === null || total === 0 || easy === null || medium === null || hard === null
      || solved > total || easy + medium + hard !== solved) return unavailable();

    const calendar = leetcodeCalendar(record(user.userCalendar)?.submissionCalendar, year);
    return NextResponse.json({ available: true, solved, total, easy, medium, hard, ranking, calendar, year },
      { headers: { "Cache-Control": "no-store" } });
  } catch {
    return unavailable();
  }
}
