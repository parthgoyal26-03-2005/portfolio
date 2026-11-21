export type ActivityDay = { date: string; count: number };
export type ActivityCalendar = { year: number; days: ActivityDay[] };

export function activityYear(url?: string) {
  const current = new Date().getUTCFullYear();
  const requested = url ? Number(new URL(url).searchParams.get("year")) : current;
  return Number.isInteger(requested) && requested >= 2020 && requested <= current ? requested : current;
}

function datesInYear(year: number) {
  const dates: string[] = [];
  for (let time = Date.UTC(year, 0, 1); time < Date.UTC(year + 1, 0, 1); time += 86400000) dates.push(new Date(time).toISOString().slice(0, 10));
  return dates;
}

export function githubCalendar(value: unknown, year: number): ActivityCalendar | null {
  if (!Array.isArray(value) || !Number.isInteger(year) || year < 1970 || year > 9999) return null;
  const days = new Map<string, number>();
  for (const entry of value) {
    if (!entry || typeof entry !== "object" || typeof entry.date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(entry.date) || !entry.date.startsWith(`${year}-`) || !Number.isFinite(Date.parse(entry.date)) || new Date(entry.date).toISOString().slice(0, 10) !== entry.date || !Number.isSafeInteger(entry.count) || entry.count < 0 || days.has(entry.date)) return null;
    days.set(entry.date, entry.count);
  }
  const dates = datesInYear(year);
  if (!dates.every(date => days.has(date))) return null;
  return { year, days: dates.map(date => ({ date, count: days.get(date)! })) };
}

export function leetcodeCalendar(value: unknown, year: number): ActivityCalendar | null {
  if (typeof value !== "string" || !Number.isInteger(year) || year < 1970 || year > 9999) return null;
  try {
    const parsed: unknown = JSON.parse(value);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return null;
    const counts = new Map<string, number>();
    for (const [timestamp, count] of Object.entries(parsed)) {
      const seconds = Number(timestamp);
      if (!Number.isSafeInteger(seconds) || seconds < 0 || !Number.isSafeInteger(count) || (count as number) < 0) return null;
      const date = new Date(seconds * 1000);
      if (!Number.isFinite(date.getTime())) return null;
      if (date.getUTCFullYear() !== year) continue;
      const key = date.toISOString().slice(0, 10);
      counts.set(key, (counts.get(key) || 0) + (count as number));
    }
    // LeetCode's calendar is sparse: omitted dates are actual zero-submission days.
    return { year, days: datesInYear(year).map(date => ({ date, count: counts.get(date) || 0 })) };
  } catch { return null; }
}

export function activityWeeks(calendar: ActivityCalendar) {
  const padding = new Date(`${calendar.year}-01-01T00:00:00Z`).getUTCDay();
  const cells: (ActivityDay | null)[] = [...Array<null>(padding).fill(null), ...calendar.days];
  while (cells.length % 7) cells.push(null);
  return Array.from({ length: cells.length / 7 }, (_, index) => cells.slice(index * 7, index * 7 + 7));
}
