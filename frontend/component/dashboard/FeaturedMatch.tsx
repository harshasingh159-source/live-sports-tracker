"use client";

import { MapPin, Radio, Tv } from "lucide-react";
import { countdown, isFavorite, startsIn, teamColor, useNow, useScoreboard, type Match, type Team } from "@/lib/scoreboard";

/** Live match first (favourites preferred), otherwise the next kick-off. */
function pickFeatured(matches: Match[], favorites: Set<string>) {
  const fav = (m: Match) => (isFavorite(m, favorites) ? 0 : 1);
  const live = matches.filter((m) => m.state === "in").sort((a, b) => fav(a) - fav(b));
  if (live.length) return live[0];
  const next = matches
    .filter((m) => m.state === "pre")
    .sort((a, b) => fav(a) - fav(b) || a.date.localeCompare(b.date));
  return next[0] ?? null;
}

function Side({ team, color, align }: { team: Team; color: string; align: "left" | "right" }) {
  return (
    <div className={`flex min-w-0 flex-1 flex-col items-center gap-3 sm:flex-row ${align === "right" ? "sm:flex-row-reverse sm:text-right" : ""}`}>
      <div
        className="relative flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-white/5 ring-1 ring-white/10 sm:h-20 sm:w-20"
        style={{ boxShadow: `0 0 40px -8px ${color}` }}
      >
        {team.logo ? (
          // eslint-disable-next-line @next/next/no-img-element -- remote ESPN crest
          <img src={team.logo} alt="" className="h-11 w-11 object-contain drop-shadow-lg sm:h-14 sm:w-14" />
        ) : (
          <span className="text-lg font-black text-white/70">{team.short.slice(0, 3)}</span>
        )}
      </div>
      <div className="min-w-0 max-w-full text-center sm:text-[inherit]">
        <p className="truncate text-base font-bold text-white sm:text-2xl">{team.name}</p>
        {team.record && <p className="text-xs text-white/50">{team.record}</p>}
      </div>
    </div>
  );
}

function Digit({ value, label }: { value: number; label: string }) {
  return (
    <div className="flex flex-col items-center">
      <span className="min-w-[2.6ch] rounded-lg bg-black/30 px-2 py-1 text-center text-xl font-bold tabular-nums text-white ring-1 ring-white/10 sm:text-3xl">
        {String(value).padStart(2, "0")}
      </span>
      <span className="mt-1 text-[10px] uppercase tracking-widest text-white/40">{label}</span>
    </div>
  );
}

export default function FeaturedMatch() {
  const { filtered, favorites, loading } = useScoreboard();
  const now = useNow(1000);
  const match = pickFeatured(filtered, favorites);

  if (loading) return <div className="h-56 animate-pulse rounded-3xl bg-slate-900" />;
  if (!match) return null;

  const home = teamColor(match.home, "#2563eb");
  const away = teamColor(match.away, "#7c3aed");
  const live = match.state === "in";
  const c = countdown(match.date, now);
  const kickoff = new Date(match.date).toLocaleString(undefined, {
    weekday: "short", hour: "2-digit", minute: "2-digit",
  });

  return (
    <section
      className="relative overflow-hidden rounded-3xl border border-white/10 p-6 sm:p-8 animate-in fade-in slide-in-from-bottom-2 duration-500"
      style={{
        background: `radial-gradient(120% 140% at 0% 0%, ${home}55 0%, transparent 55%),
                     radial-gradient(120% 140% at 100% 100%, ${away}55 0%, transparent 55%),
                     linear-gradient(135deg, #0b1222, #0f172a)`,
      }}
    >
      {/* faint pitch lines for texture */}
      <div aria-hidden className="pointer-events-none absolute inset-0 opacity-[0.06]">
        <div className="absolute left-1/2 top-0 h-full w-px bg-white" />
        <div className="absolute left-1/2 top-1/2 h-40 w-40 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white" />
      </div>

      <div className="relative mb-6 flex flex-wrap items-center justify-between gap-2">
        <span className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-white/60">
          {live ? (
            <span className="flex items-center gap-1.5 rounded-full bg-red-500 px-2.5 py-1 text-white shadow-lg shadow-red-500/40">
              <Radio className="h-3.5 w-3.5 animate-pulse" /> Live
            </span>
          ) : (
            <span className="rounded-full bg-white/10 px-2.5 py-1 text-white">Up next</span>
          )}
          {match.leagueName}
        </span>
        <span className="text-xs text-white/50">{live ? match.detail : kickoff}</span>
      </div>

      <div className="relative flex items-center gap-4 sm:gap-8">
        <Side team={match.home} color={home} align="left" />

        <div className="flex shrink-0 flex-col items-center gap-2">
          {live ? (
            <p className="text-4xl font-black tabular-nums text-white sm:text-6xl">
              {match.home.score ?? 0}
              <span className="mx-2 text-white/30">:</span>
              {match.away.score ?? 0}
            </p>
          ) : (
            <>
              <div className="flex items-start gap-1.5 sm:gap-2">
                {c.d > 0 && <Digit value={c.d} label="days" />}
                <Digit value={c.h} label="hrs" />
                <Digit value={c.m} label="min" />
                {c.d === 0 && <Digit value={c.s} label="sec" />}
              </div>
              <p className="text-xs text-white/50">Kick-off {startsIn(match.date, now)}</p>
            </>
          )}
        </div>

        <Side team={match.away} color={away} align="right" />
      </div>

      {(match.venue || match.broadcast) && (
        <div className="relative mt-6 flex flex-wrap items-center justify-center gap-x-6 gap-y-1 text-xs text-white/50">
          {match.venue && (
            <span className="flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5" /> {match.venue}
            </span>
          )}
          {match.broadcast && (
            <span className="flex items-center gap-1.5">
              <Tv className="h-3.5 w-3.5" /> {match.broadcast}
            </span>
          )}
        </div>
      )}
    </section>
  );
}
