"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";

export type Team = {
  name: string;
  short: string;
  logo: string | null;
  score: number | null;
  winner: boolean;
  record: string | null;
  color?: string | null;
  altColor?: string | null;
};

export type Match = {
  id: string;
  league: string;
  leagueName: string;
  sport: string;
  date: string;
  state: "pre" | "in" | "post";
  detail: string;
  home: Team;
  away: Team;
  venue: string | null;
  broadcast: string | null;
};

export type Scoreboard = {
  updated: number;
  summary: { live: number; upcoming: number; finished: number; leagues: number };
  matches: Match[];
};

/** "all", "favorites", or a league id such as "epl". */
export type LeagueFilter = string;

type State = {
  data: Scoreboard | null;
  error: string | null;
  loading: boolean;
  refreshing: boolean;
  lastUpdated: number | null;
  refresh: () => void;

  league: LeagueFilter;
  setLeague: (l: LeagueFilter) => void;
  query: string;
  setQuery: (q: string) => void;
  favorites: Set<string>;
  toggleFavorite: (teamName: string) => void;

  /** Matches after the league / favorites / search filters are applied. */
  filtered: Match[];
};

const LIVE_REFRESH_MS = 15_000;
const IDLE_REFRESH_MS = 60_000;
const FAVORITES_KEY = "lst:favorites";
const ScoreboardContext = createContext<State | null>(null);

function loadFavorites(): Set<string> {
  try {
    return new Set(JSON.parse(localStorage.getItem(FAVORITES_KEY) ?? "[]"));
  } catch {
    return new Set();
  }
}

export function isFavorite(m: Match, favorites: Set<string>) {
  return favorites.has(m.home.name) || favorites.has(m.away.name);
}

/**
 * Fetches /api/scoreboard once for the whole page. Polls every 15 s while games are live and
 * every 60 s otherwise, pauses while the tab is hidden and refreshes as soon as it is shown.
 */
export function ScoreboardProvider({ children }: { children: React.ReactNode }) {
  const [data, setData] = useState<Scoreboard | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<number | null>(null);
  const [league, setLeague] = useState<LeagueFilter>("all");
  const [query, setQuery] = useState("");
  const [favorites, setFavorites] = useState<Set<string>>(() => new Set());
  const inFlight = useRef(false);

  useEffect(() => {
    const id = setTimeout(() => setFavorites(loadFavorites()), 0);
    return () => clearTimeout(id);
  }, []);

  const toggleFavorite = useCallback((team: string) => {
    setFavorites((prev) => {
      const next = new Set(prev);
      if (next.has(team)) next.delete(team);
      else next.add(team);
      try {
        localStorage.setItem(FAVORITES_KEY, JSON.stringify([...next]));
      } catch {
        /* storage unavailable: favourites just won't persist */
      }
      return next;
    });
  }, []);

  const refresh = useCallback(async () => {
    if (inFlight.current) return;
    inFlight.current = true;
    setRefreshing(true);
    try {
      const res = await fetch("/api/scoreboard", { cache: "no-store" });
      if (!res.ok) throw new Error(`API returned ${res.status}`);
      setData(await res.json());
      setLastUpdated(Date.now());
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not reach the scores API");
    } finally {
      inFlight.current = false;
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  const hasLive = (data?.summary.live ?? 0) > 0;

  useEffect(() => {
    const first = setTimeout(refresh, 0);
    const id = setInterval(() => {
      if (document.visibilityState === "visible") refresh();
    }, hasLive ? LIVE_REFRESH_MS : IDLE_REFRESH_MS);
    const onVisible = () => {
      if (document.visibilityState === "visible") refresh();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearTimeout(first);
      clearInterval(id);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [refresh, hasLive]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (data?.matches ?? []).filter((m) => {
      if (league === "favorites" ? !isFavorite(m, favorites) : league !== "all" && m.league !== league) {
        return false;
      }
      if (!q) return true;
      return [m.home.name, m.away.name, m.home.short, m.away.short, m.leagueName, m.venue ?? ""]
        .some((s) => s.toLowerCase().includes(q));
    });
  }, [data, league, query, favorites]);

  return (
    <ScoreboardContext.Provider
      value={{
        data, error, loading, refreshing, lastUpdated, refresh,
        league, setLeague, query, setQuery, favorites, toggleFavorite, filtered,
      }}
    >
      {children}
    </ScoreboardContext.Provider>
  );
}

export function useScoreboard() {
  const ctx = useContext(ScoreboardContext);
  if (!ctx) throw new Error("useScoreboard must be used inside <ScoreboardProvider>");
  return ctx;
}

/** League id → display name, in the order leagues first appear in the feed. */
export function useLeagues() {
  const { data } = useScoreboard();
  return useMemo(() => {
    const map = new Map<string, { name: string; sport: string; live: number }>();
    for (const m of data?.matches ?? []) {
      const entry = map.get(m.league) ?? { name: m.leagueName, sport: m.sport, live: 0 };
      if (m.state === "in") entry.live += 1;
      map.set(m.league, entry);
    }
    return [...map.entries()].map(([id, v]) => ({ id, ...v }));
  }, [data]);
}

/* ---------- presentation helpers ---------- */

/** A hex colour usable on a dark background, or null if it is too close to white/black. */
function usable(hex?: string | null) {
  if (!hex || !/^[0-9a-f]{6}$/i.test(hex)) return null;
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return lum > 0.85 || lum < 0.07 ? null : `#${hex}`;
}

/** The team's brand colour, falling back to its alternate colour, then blue. */
export function teamColor(t: Team, fallback = "#3b82f6") {
  return usable(t.color) ?? usable(t.altColor) ?? fallback;
}

/** Current time, re-rendering every `ms`. */
export function useNow(ms = 1000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), ms);
    return () => clearInterval(id);
  }, [ms]);
  return now;
}

/** Time left until `date`, split into parts (all zero once it has passed). */
export function countdown(date: string, now: number) {
  const left = Math.max(0, new Date(date).getTime() - now);
  const s = Math.floor(left / 1000);
  return { left, d: Math.floor(s / 86400), h: Math.floor((s % 86400) / 3600), m: Math.floor((s % 3600) / 60), s: s % 60 };
}

/** "in 2h 14m", "in 35m", "starting" — short relative kickoff label. */
export function startsIn(date: string, now: number) {
  const { left, d, h, m } = countdown(date, now);
  if (left === 0) return "starting";
  if (d > 0) return `in ${d}d ${h}h`;
  if (h > 0) return `in ${h}h ${m}m`;
  return `in ${Math.max(1, m)}m`;
}
