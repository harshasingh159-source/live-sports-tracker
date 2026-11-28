"use client";

import { useEffect, useRef, useState } from "react";
import { Clock, MapPin, Star, Tv } from "lucide-react";
import { startsIn, teamColor, useNow, useScoreboard, type Match, type Team } from "@/lib/scoreboard";

function kickoffTime(date: string) {
  return new Date(date).toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" });
}

function StatusBadge({ match }: { match: Match }) {
  if (match.state === "in") {
    return (
      <span className="flex items-center gap-1.5 rounded-full bg-red-500/10 px-2.5 py-1 text-xs font-semibold text-red-400">
        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-red-500" />
        {match.detail || "LIVE"}
      </span>
    );
  }
  if (match.state === "post") {
    return <span className="rounded-full bg-slate-800 px-2.5 py-1 text-xs text-slate-300">{match.detail || "Final"}</span>;
  }
  return (
    <span className="rounded-full bg-blue-500/10 px-2.5 py-1 text-xs font-medium tabular-nums text-blue-300">
      {kickoffTime(match.date)}
    </span>
  );
}

/** True for ~1.5 s after `value` changes (not on first render). */
function useFlash(value: number | null) {
  const prev = useRef(value);
  const [flash, setFlash] = useState(false);
  useEffect(() => {
    if (prev.current === value) return;
    prev.current = value;
    const on = setTimeout(() => setFlash(true), 0);
    const off = setTimeout(() => setFlash(false), 1500);
    return () => {
      clearTimeout(on);
      clearTimeout(off);
    };
  }, [value]);
  return flash;
}

function TeamRow({ team, showScore, dim, leading }: { team: Team; showScore: boolean; dim: boolean; leading: boolean }) {
  const { favorites, toggleFavorite } = useScoreboard();
  const flash = useFlash(team.score);
  const color = teamColor(team);
  const fav = favorites.has(team.name);
  return (
    <div className={`flex items-center justify-between gap-3 ${dim ? "text-slate-500" : "text-white"}`}>
      <span className="flex min-w-0 items-center gap-3">
        {team.logo ? (
          <span
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ring-1 ring-white/5 transition group-hover:scale-105"
            style={{ background: `${color}22` }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- remote ESPN logos, tiny and already sized */}
            <img src={team.logo} alt="" width={28} height={28} loading="lazy" className="h-7 w-7 object-contain" />
          </span>
        ) : (
          <span
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-[11px] font-bold text-white/80"
            style={{ background: `${color}33` }}
          >
            {team.short.slice(0, 3)}
          </span>
        )}
        <span className="min-w-0">
          <span className="block truncate font-medium">{team.name}</span>
          {team.record && <span className="block text-xs text-slate-500">{team.record}</span>}
        </span>
        <button
          onClick={() => toggleFavorite(team.name)}
          aria-label={fav ? `Remove ${team.name} from favorites` : `Add ${team.name} to favorites`}
          aria-pressed={fav}
          className={`shrink-0 rounded p-0.5 transition ${
            fav ? "text-amber-400" : "text-slate-700 group-hover:text-slate-500 hover:text-amber-300!"
          }`}
        >
          <Star className={`h-3.5 w-3.5 ${fav ? "fill-amber-400" : ""}`} />
        </button>
      </span>
      {showScore && (
        <span
          className={`rounded-lg px-1.5 text-2xl tabular-nums transition-colors duration-700 ${
            leading ? "font-bold" : "font-semibold text-slate-400"
          } ${flash ? "bg-amber-400/25 text-amber-200" : ""}`}
        >
          {team.score ?? "-"}
        </span>
      )}
    </div>
  );
}

export default function MatchCard({ match }: { match: Match }) {
  const showScore = match.state !== "pre";
  const finished = match.state === "post";
  const live = match.state === "in";
  const h = match.home.score ?? 0;
  const a = match.away.score ?? 0;
  const now = useNow(30_000);
  const homeC = teamColor(match.home, "#2563eb");
  const awayC = teamColor(match.away, "#7c3aed");
  const soon = match.state === "pre" && new Date(match.date).getTime() - now < 24 * 3600_000;

  return (
    <div
      className={`group relative overflow-hidden rounded-2xl border bg-slate-900/80 p-5 pt-6 transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl animate-in fade-in slide-in-from-bottom-1 duration-500 ${
        live
          ? "border-red-500/40 shadow-lg shadow-red-500/10 hover:border-red-500/70"
          : "border-slate-800 hover:border-slate-600 hover:shadow-black/40"
      }`}
    >
      {/* team-colour accent: bar on top, soft glow behind */}
      <div aria-hidden className="absolute inset-x-0 top-0 h-1" style={{ background: `linear-gradient(90deg, ${homeC}, ${awayC})` }} />
      <div
        aria-hidden
        className="pointer-events-none absolute -right-16 -top-16 h-40 w-40 rounded-full opacity-20 blur-3xl transition-opacity group-hover:opacity-40"
        style={{ background: awayC }}
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -bottom-16 -left-16 h-40 w-40 rounded-full opacity-10 blur-3xl transition-opacity group-hover:opacity-30"
        style={{ background: homeC }}
      />

      <div className="relative mb-4 flex items-center justify-between gap-2">
        <span className="truncate text-xs font-medium uppercase tracking-wide text-slate-500">{match.leagueName}</span>
        <StatusBadge match={match} />
      </div>

      <div className="relative space-y-3">
        <TeamRow team={match.home} showScore={showScore} dim={finished && match.away.winner} leading={h >= a} />
        <TeamRow team={match.away} showScore={showScore} dim={finished && match.home.winner} leading={a >= h} />
      </div>

      {soon && (
        <p className="relative mt-4 flex items-center gap-1.5 text-xs font-medium text-blue-300/80">
          <Clock className="h-3.5 w-3.5" /> Kick-off {startsIn(match.date, now)}
        </p>
      )}

      {(match.venue || match.broadcast) && (
        <div className="relative mt-4 flex items-center gap-4 border-t border-slate-800 pt-3 text-xs text-slate-500">
          {match.venue && (
            <span className="flex min-w-0 items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{match.venue}</span>
            </span>
          )}
          {match.broadcast && (
            <span className="ml-auto flex shrink-0 items-center gap-1.5">
              <Tv className="h-3.5 w-3.5" />
              {match.broadcast}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
