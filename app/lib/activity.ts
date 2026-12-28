export type ActivityDay = { date: string; count: number; level?: number };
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
      if (!/^\d+$/.test(timestamp)) return null;
      const seconds = Number(timestamp);
      if (!Number.isSafeInteger(seconds) || seconds < 0 || !Number.isSafeInteger(count) || (count as number) < 0) return null;
      const date = new Date(seconds * 1000);
      if (!Number.isFinite(date.getTime())) return null;
      if (date.getUTCFullYear() !== year) continue;
      const key = date.toISOString().slice(0, 10);
      const sum = (counts.get(key) || 0) + (count as number);
      if (!Number.isSafeInteger(sum)) return null;
      counts.set(key, sum);
    }
    // LeetCode's calendar is sparse: omitted dates are actual zero-submission days.
    return { year, days: datesInYear(year).map(date => ({ date, count: counts.get(date) || 0 })) };
  } catch { return null; }
}

export function activityWeeks(calendar: ActivityCalendar) {
  const padding = new Date(calendar.days[0]?.date ?? `${calendar.year}-01-01`).getUTCDay();
  const cells: (ActivityDay | null)[] = [...Array<null>(padding).fill(null), ...calendar.days];
  while (cells.length % 7) cells.push(null);
  return Array.from({ length: cells.length / 7 }, (_, index) => cells.slice(index * 7, index * 7 + 7));
}

export function activityRange(date: Date, year?: number) {
  const day = (value: Date) => value.toISOString().slice(0, 10);
  const current = date.getUTCFullYear();
  const previous = current - 1;
  const month = date.getUTCMonth();
  const lastDay = new Date(Date.UTC(previous, month + 1, 0)).getUTCDate();
  return year === undefined
    ? { from: day(new Date(Date.UTC(previous, month, Math.min(lastDay, date.getUTCDate())))), to: day(date) }
    : { from: `${year}-01-01`, to: year === current ? day(date) : `${year}-12-31` };
}

export function completeRange(value: unknown, from: string, to: string): ActivityDay[] | null {
  if (!Array.isArray(value)) return null;
  const start = Date.parse(from), end = Date.parse(to);
  if (!Number.isFinite(start) || !Number.isFinite(end) || end < start || end - start > 366 * 86400000) return null;
  const days = new Map<string, ActivityDay>();
  for (const day of value) {
    if (!day || typeof day.date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(day.date) || !Number.isFinite(Date.parse(day.date)) ||
      new Date(day.date).toISOString().slice(0, 10) !== day.date || !Number.isSafeInteger(day.count) || day.count < 0 ||
      (day.level !== undefined && (!Number.isInteger(day.level) || day.level < 0 || day.level > 4)) || days.has(day.date)) return null;
    days.set(day.date, {date:day.date,count:day.count,...(day.level!==undefined&&{level:day.level})});
  }
  const result: ActivityDay[] = [];
  for (let time = start; time <= end; time += 86400000) {
    const date = new Date(time).toISOString().slice(0, 10);
    const entry = days.get(date);
    if (!entry) return null;
    result.push(entry);
  }
  return result;
}
