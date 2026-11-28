"use client";

import { useState } from "react";
import { CalendarDays, Radio } from "lucide-react";
import MatchCard from "../cards/Matchcard";
import { isFavorite, useScoreboard, type Match } from "@/lib/scoreboard";

const PER_DAY = 6;

function dayLabel(date: string) {
  const d = new Date(date);
  const today = new Date();
  const diff = Math.round(
    (new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime() -
      new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime()) / 86_400_000
  );
  if (diff === 0) return "Today";
  if (diff === 1) return "Tomorrow";
  return d.toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "short" });
}

function Grid({ matches }: { matches: Match[] }) {
  return (
    <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
      {matches.map((m) => (
        <MatchCard key={`${m.league}-${m.id}`} match={m} />
      ))}
    </div>
  );
}

function DayGroup({ label, matches }: { label: string; matches: Match[] }) {
  const [open, setOpen] = useState(false);
  const visible = open ? matches : matches.slice(0, PER_DAY);
  return (
    <div>
      <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-300">
        {label}
        <span className="text-xs font-normal text-slate-500">{matches.length} matches</span>
      </h3>
      <Grid matches={visible} />
      {matches.length > PER_DAY && (
        <button onClick={() => setOpen((v) => !v)} className="mt-3 text-sm text-blue-400 hover:text-blue-300">
          {open ? "Show less" : `Show ${matches.length - PER_DAY} more`}
        </button>
      )}
    </div>
  );
}

function Skeletons() {
  return (
    <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
      {Array.from({ length: 3 }).map((_, i) => (
        <div key={i} className="h-44 animate-pulse rounded-2xl bg-slate-900" />
      ))}
    </div>
  );
}

export default function LiveMatches() {
  const { error, loading, refresh, filtered, favorites, query, league } = useScoreboard();

  // Favourites float to the top within each group; otherwise keep the API's time order
  const byFav = (a: Match, b: Match) => Number(isFavorite(b, favorites)) - Number(isFavorite(a, favorites));
  const live = filtered.filter((m) => m.state === "in").sort(byFav);
  const upcoming = filtered.filter((m) => m.state === "pre");

  const days = new Map<string, Match[]>();
  for (const m of upcoming) {
    const label = dayLabel(m.date);
    days.set(label, [...(days.get(label) ?? []), m]);
  }
  for (const [label, ms] of days) days.set(label, ms.sort(byFav));

  return (
    <div className="space-y-10">
      {error && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-900 bg-red-950/40 p-4 text-sm text-red-300">
          <span>Couldn’t load scores ({error}). Is the backend running on port 8000?</span>
          <button onClick={refresh} className="rounded-lg bg-red-600 px-3 py-1 text-white hover:bg-red-500">
            Retry
          </button>
        </div>
      )}

      {loading ? (
        <Skeletons />
      ) : (
        <>
          {live.length > 0 && (
            <section>
              <h2 className="mb-4 flex items-center gap-2 text-2xl font-bold text-white">
                <Radio className="h-6 w-6 text-red-500" /> Live now
              </h2>
              <Grid matches={live} />
            </section>
          )}

          <section>
            <h2 className="mb-4 flex items-center gap-2 text-2xl font-bold text-white">
              <CalendarDays className="h-6 w-6 text-blue-400" /> Upcoming
            </h2>
            {days.size === 0 ? (
              !error && (
                <p className="rounded-2xl border border-dashed border-slate-800 p-8 text-center text-slate-400">
                  {query
                    ? `No upcoming matches match “${query}”.`
                    : league === "favorites"
                      ? favorites.size
                        ? "None of your favourite teams play in the next few days."
                        : "No favourites yet. Tap the star next to any team on a match card."
                      : "No upcoming matches in the next few days."}
                </p>
              )
            ) : (
              <div className="space-y-8">
                {[...days.entries()].map(([label, ms]) => (
                  <DayGroup key={label} label={label} matches={ms} />
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
