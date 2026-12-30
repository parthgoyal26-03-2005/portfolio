"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Code2, Github, RefreshCw } from "lucide-react";
import { SITE, SOCIAL_LINKS } from "@/app/lib/data";
import { activityWeeks, completeRange, githubCalendar, type ActivityCalendar } from "@/app/lib/activity";

type Count = number | null;
type GitHubStats = {
  repos: Count;
  followers: Count;
  contributions: Count;
  from: string;
  to: string;
  stale: boolean;
  calendar: ActivityCalendar | null;
};
type LeetCodeStats = {
  solved: number;
  total: number;
  easy: number;
  medium: number;
  hard: number;
  ranking: Count;
  calendar: ActivityCalendar | null;
};
type Remote<T> =
  | { status: "loading" }
  | { status: "ready"; data: T }
  | { status: "unavailable" };

function record(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function isCount(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
}

function parseGitHub(value: unknown): GitHubStats | null {
  const data = record(value);
  if (!data || data.available !== true || typeof data.from !== "string" || typeof data.to !== "string")
    return null;
  const { repos, followers, contributions, from, to } = data;
  if (
    ![repos, followers, contributions].every(
      (value) => value === null || isCount(value),
    ) ||
    [repos, followers, contributions].every((value) => value === null)
  )
    return null;
  const raw = record(data.calendar);
  const days = completeRange(raw?.days, from, to);
  const calendar = days && isCount(raw?.year) && days.reduce((sum,day)=>sum+day.count,0) === contributions
    ? {year:raw.year,days} : null;
  return {
    repos: repos as Count,
    followers: followers as Count,
    contributions: calendar ? contributions as Count : null,
    from,to,stale:data.stale === true,calendar,
  };
}

function parseLeetCode(value: unknown): LeetCodeStats | null {
  const data = record(value);
  if (!data || data.available !== true) return null;
  const { solved, total, easy, medium, hard, ranking } = data;
  if (
    !isCount(solved) ||
    !isCount(total) ||
    !isCount(easy) ||
    !isCount(medium) ||
    !isCount(hard) ||
    total === 0 ||
    solved > total ||
    easy + medium + hard !== solved ||
    !(ranking === null || isCount(ranking))
  )
    return null;
  return { solved, total, easy, medium, hard, ranking, calendar: parseCalendar(data.calendar) };
}

function parseCalendar(value: unknown) {
  const data = record(value);
  return data && isCount(data.year) && data.year >= 2020 && data.year <= new Date().getUTCFullYear() ? githubCalendar(data.days, data.year) : null;
}

function useLiveStats<T>(url: string, parse: (value: unknown) => T | null, refreshUpstream = false) {
  const [snapshot, setSnapshot] = useState<{ url: string; state: Remote<T> }>({ url, state: { status: "loading" } });
  const state: Remote<T> = snapshot.url === url ? snapshot.state : { status: "loading" };
  const [attempt, setAttempt] = useState(0);
  const refreshFor = useRef<string | null>(null);
  useEffect(() => {
    const requestUrl = refreshFor.current === url
      ? url + (url.includes("?") ? "&" : "?") + "refresh=1"
      : url;
    refreshFor.current = null;
    const controller = new AbortController();
    let active = true;
    const timer = setTimeout(() => controller.abort(), 12_000);
    async function load() {
      try {
        const response = await fetch(requestUrl, {
          signal: controller.signal,
          cache: "no-store",
        });
        if (!response.ok) throw new Error("Unavailable");
        const json: unknown = await response.json();
        const data = parse(json);
        if (!data) throw new Error("Invalid stats");
        if (active) setSnapshot({ url, state: { status: "ready", data } });
      } catch {
        if (active) setSnapshot({ url, state: { status: "unavailable" } });
      } finally {
        clearTimeout(timer);
      }
    }
    // Start as soon as the activity panel or a selected period is displayed.
    void load();
    return () => {
      active = false;
      clearTimeout(timer);
      controller.abort();
    };
  }, [url, parse, attempt]);

  function retry() {
    if (refreshUpstream) refreshFor.current = url;
    setSnapshot({ url, state: { status: "loading" } });
    setAttempt((value) => value + 1);
  }
  return { state, retry };
}

function metric(value: Count) {
  return value === null ? "Unavailable" : value.toLocaleString("en-US");
}

function SourceStatus({
  status,
  retry,
}: {
  status: Remote<unknown>["status"];
  retry: () => void;
}) {
  if (status === "loading") return <p role="status">Loading...</p>;
  return (
    <div className="stats-status">
      <p role="status">Unavailable</p>
      <button type="button" className="button" onClick={retry}>
        <RefreshCw size={16} aria-hidden="true" /> Retry
      </button>
    </div>
  );
}

function Stat({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="stat">
      <dt className="stat-label">{label}</dt>
      <dd className="stat-value">{children}</dd>
    </div>
  );
}

function ActivityGraph({ source, calendar, year, setYear, retry, period }: { source: "GitHub" | "LeetCode"; calendar: ActivityCalendar | null; year?: number; setYear: (year: number) => void; retry: () => void; period?: string }) {
  const currentYear = new Date().getUTCFullYear();
  const weeks = calendar ? activityWeeks(calendar) : [];
  const peak = calendar ? Math.max(1, ...calendar.days.map(day => day.count)) : 1;
  const today = new Date().toISOString().slice(0, 10);
  const total = calendar?.days.reduce((sum, day) => day.date <= today ? sum + day.count : sum, 0);
  const months = weeks.flatMap((week,index)=>{
    const first = week.find(day=>day?.date.endsWith("-01"));
    return first ? [{date:first.date,position:index+1}] : [];
  });
  return <div className={`activity-graph ${source === "GitHub" ? "activity-github" : "activity-leetcode"}`}>
    <div className="activity-graph-heading"><span>{period??`${year} activity`}</span><strong>{total === undefined ? "Unavailable" : `${total.toLocaleString("en-US")} ${source === "GitHub" ? "contributions" : "submissions"}`}</strong></div>
    {calendar ? <>
      <div className="calendar-scroll" tabIndex={0} aria-label={`${source} contribution calendar`}>
        <div className="calendar-months" style={{display:"grid",gridTemplateColumns:`repeat(${weeks.length},minmax(0,1fr))`}} aria-hidden="true">{months.map(month=><span key={month.date} style={{gridColumn:month.position}}>{new Intl.DateTimeFormat("en",{month:"short",timeZone:"UTC"}).format(new Date(month.date))}</span>)}</div>
        <div className="activity-calendar" role="img" aria-label={`${source}, ${period??year}: ${total} ${source === "GitHub" ? "contributions" : "submissions"}. Daily values available on hover.`}>
          {weeks.map((week, index) => <div className="activity-week" key={index}>{week.map((day, dayIndex) => {
            const level = day?.level ?? (!day || day.count === 0 ? 0 : Math.min(4, Math.max(1, Math.ceil(day.count / peak * 4))));
            return <span className="activity-day" key={day?.date || `blank-${dayIndex}`} data-level={level} data-empty={!day || day.date > today} title={day && day.date <= today ? `${day.date}: ${day.count} ${source === "GitHub" ? "contributions" : "submissions"}` : undefined} />;
          })}</div>)}
        </div>
      </div>
      <div className="calendar-legend"><span>Less</span>{[0, 1, 2, 3, 4].map(level => <i key={level} className="activity-day" data-level={level} />)}<span>More</span></div>
    </> : <div className="calendar-unavailable"><span>Activity calendar unavailable</span><button className="text-link" type="button" onClick={retry}><RefreshCw size={14} /> Retry</button></div>}
    {year!==undefined&&<label className="activity-year-control"><span>{source} year <output>{year}</output></span><input type="range" min={2020} max={currentYear} step={1} value={year} aria-label={`${source} activity year`} aria-valuetext={String(year)} onChange={event => setYear(Number(event.target.value))} /><span className="year-limits"><span>2020</span><span>{currentYear}</span></span></label>}
  </div>;
}

export function LiveStats() {
  const [githubYear, setGithubYear] = useState(() => new Date().getUTCFullYear());
  const [yearMode,setYearMode]=useState(false);
  const [leetcodeYear, setLeetcodeYear] = useState(() => new Date().getUTCFullYear());
  const github = useLiveStats(yearMode?`/api/github-stats?year=${githubYear}`:"/api/github-stats", parseGitHub, true);
  const leetcode = useLiveStats(`/api/leetcode-stats?year=${leetcodeYear}`, parseLeetCode);
  const gh = github.state.status === "ready" ? github.state.data : null;
  const lc = leetcode.state.status === "ready" ? leetcode.state.data : null;
  const githubLink =
    SOCIAL_LINKS.find((link) => link.label === "GitHub")?.href ??
    `https://github.com/${SITE.github}`;

  return (
    <div className="live-stats" aria-label="Coding activity">
      <section
        className="stats-source"
        aria-labelledby="github-stats-heading"
        aria-busy={github.state.status === "loading"}
      >
        <h3 id="github-stats-heading">
          <Github size={20} aria-hidden="true" /> GitHub
        </h3>
        <div className="activity-period">
          <button type="button" aria-pressed={!yearMode} onClick={()=>setYearMode(false)}>Last year</button>
          <button type="button" aria-pressed={yearMode} onClick={()=>setYearMode(true)}>Calendar year</button>
          <button type="button" aria-label="Refresh GitHub activity" title="Refresh GitHub activity" disabled={github.state.status === "loading"} onClick={github.retry}><RefreshCw size={16}/></button>
        </div>
        {gh ? (
          <>
            <dl className="stats-grid">
              <Stat label="Public repositories">{metric(gh.repos)}</Stat>
              <Stat label="Followers">{metric(gh.followers)}</Stat>
              <Stat label="Contributions in view">
                {metric(gh.contributions)}
              </Stat>
            </dl>
            {gh.stale&&<p role="status">Showing the last verified public calendar. GitHub is temporarily unavailable.</p>}
            <ActivityGraph source="GitHub" calendar={gh.calendar} year={yearMode?githubYear:undefined} setYear={setGithubYear} retry={github.retry} period={`${gh.from} to ${gh.to}`} />
            {[gh.repos, gh.followers, gh.contributions].some(
              (value) => value === null,
            ) && (
              <button type="button" className="button" onClick={github.retry}>
                <RefreshCw size={16} aria-hidden="true" /> Retry unavailable
                stats
              </button>
            )}
          </>
        ) : (
          <SourceStatus status={github.state.status} retry={github.retry} />
        )}
        <a
          className="text-link"
          href={githubLink}
          target="_blank"
          rel="noopener noreferrer"
        >
          GitHub profile
        </a>
      </section>
      <section
        className="stats-source"
        aria-labelledby="leetcode-stats-heading"
        aria-busy={leetcode.state.status === "loading"}
      >
        <h3 id="leetcode-stats-heading">
          <Code2 size={20} aria-hidden="true" /> LeetCode
        </h3>
        {lc ? <>
          <dl className="stats-grid">
            <Stat label="Problems solved">
              {metric(lc.solved)} / {metric(lc.total)}
            </Stat>
            <Stat label="Easy">{metric(lc.easy)}</Stat>
            <Stat label="Medium">{metric(lc.medium)}</Stat>
            <Stat label="Hard">{metric(lc.hard)}</Stat>
            <Stat label="Global ranking">
              {lc.ranking === 0
                ? "Unranked"
                : lc.ranking === null
                  ? "Unavailable"
                  : `#${metric(lc.ranking)}`}
            </Stat>
          </dl>
          <div className="difficulty-bars">{[["Easy", lc.easy], ["Medium", lc.medium], ["Hard", lc.hard]].map(([label, value]) => <label key={label} className={`difficulty-${String(label).toLowerCase()}`}><span>{label}<strong>{metric(Number(value))}</strong></span><meter min={0} max={Math.max(1, lc.solved)} value={Number(value)} aria-label={`${label} problems solved`} /></label>)}</div>
          <ActivityGraph source="LeetCode" calendar={lc.calendar} year={leetcodeYear} setYear={setLeetcodeYear} retry={leetcode.retry} />
        </> : (
          <SourceStatus status={leetcode.state.status} retry={leetcode.retry} />
        )}
        <a
          className="text-link"
          href={`https://leetcode.com/u/${encodeURIComponent(SITE.leetcode)}/`}
          target="_blank"
          rel="noopener noreferrer"
        >
          LeetCode profile
        </a>
      </section>
    </div>
  );
}
