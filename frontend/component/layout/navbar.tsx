"use client";

import { useEffect, useState } from "react";
import { RefreshCw, Search, Trophy, X } from "lucide-react";
import { useScoreboard } from "@/lib/scoreboard";

function useAgo(ts: number | null) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 5_000);
    return () => clearInterval(id);
  }, []);
  if (!ts) return null;
  const s = Math.max(0, Math.round((now - ts) / 1000));
  return s < 10 ? "just now" : s < 60 ? `${s}s ago` : `${Math.floor(s / 60)}m ago`;
}

export default function Navbar() {
  const { query, setQuery, refresh, refreshing, lastUpdated, error, data } = useScoreboard();
  const ago = useAgo(lastUpdated);
  const live = data?.summary.live ?? 0;

  return (
    <header className="sticky top-0 z-50 border-b border-slate-800 bg-slate-950/80 backdrop-blur">
      <div className="flex h-16 items-center gap-4 px-4 sm:px-6 lg:px-8">
        <div className="flex shrink-0 items-center gap-3">
          <div className="rounded-xl bg-blue-600 p-2">
            <Trophy className="h-5 w-5 text-white" />
          </div>
          <div className="hidden sm:block">
            <h1 className="text-lg font-bold leading-tight text-white">Live Sports Tracker</h1>
            <p className="flex items-center gap-1.5 text-xs text-slate-400">
              {live > 0 && <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-red-500" />}
              {live > 0 ? `${live} live now` : "Scores across 6 leagues"}
            </p>
          </div>
        </div>

        <label className="mx-auto flex w-full max-w-md items-center gap-2 rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 focus-within:border-blue-500">
          <Search className="h-4 w-4 shrink-0 text-slate-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => e.key === "Escape" && setQuery("")}
            placeholder="Search teams, leagues, venues…"
            aria-label="Search matches"
            className="w-full min-w-0 bg-transparent text-sm text-white outline-none placeholder:text-slate-500"
          />
          {query && (
            <button onClick={() => setQuery("")} aria-label="Clear search" className="text-slate-400 hover:text-white">
              <X className="h-4 w-4" />
            </button>
          )}
        </label>

        <button
          onClick={refresh}
          disabled={refreshing}
          title="Refresh now"
          className="flex shrink-0 items-center gap-2 rounded-xl px-2 py-2 text-xs text-slate-400 transition hover:bg-slate-900 hover:text-white disabled:opacity-60"
        >
          <RefreshCw className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`} />
          <span className="hidden md:inline">
            {error ? <span className="text-red-400">Offline</span> : ago ? `Updated ${ago}` : "Loading…"}
          </span>
        </button>
      </div>
    </header>
  );
}
