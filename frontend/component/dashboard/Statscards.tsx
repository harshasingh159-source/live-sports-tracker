"use client";

import { CalendarClock, CheckCircle2, Radio, Star, Trophy } from "lucide-react";
import { useEffect, useState } from "react";
import { useLeagues, useScoreboard } from "@/lib/scoreboard";

/** Animates from the previous value to `target` over ~700 ms. */
function CountUp({ target }: { target?: number }) {
  const [shown, setShown] = useState(0);
  useEffect(() => {
    if (target === undefined) return;
    if (document.visibilityState === "hidden") {
      const id = setTimeout(() => setShown(target), 0); // rAF doesn't run in hidden tabs
      return () => clearTimeout(id);
    }
    const from = shown;
    const start = performance.now();
    let raf = 0;
    const tick = (t: number) => {
      const p = Math.min(1, (t - start) / 700);
      setShown(Math.round(from + (target - from) * (1 - (1 - p) ** 3)));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- animate only when the target changes
  }, [target]);
  return <>{target === undefined ? "–" : shown}</>;
}

export default function Statscards() {
  const { data, league, setLeague, favorites } = useScoreboard();
  const leagues = useLeagues();
  const s = data?.summary;

  const stats = [
    { title: "Live now", value: s?.live, Icon: Radio, tint: "text-red-400 bg-red-500/10" },
    { title: "Upcoming", value: s?.upcoming, Icon: CalendarClock, tint: "text-blue-400 bg-blue-500/10" },
    { title: "Finished", value: s?.finished, Icon: CheckCircle2, tint: "text-emerald-400 bg-emerald-500/10" },
    { title: "Leagues", value: s?.leagues, Icon: Trophy, tint: "text-purple-400 bg-purple-500/10" },
  ];

  const chips: [string, string][] = [
    ["all", "All"],
    ["favorites", `★ Favorites${favorites.size ? ` (${favorites.size})` : ""}`],
    ...leagues.map((l): [string, string] => [l.id, l.live ? `${l.name} · ${l.live} live` : l.name]),
  ];

  return (
    <section className="space-y-4">
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {stats.map(({ title, value, Icon, tint }) => (
          <div
            key={title}
            className="group relative flex items-center gap-4 overflow-hidden rounded-2xl border border-slate-800 bg-gradient-to-br from-slate-900 to-slate-950 p-4 transition hover:-translate-y-0.5 hover:border-slate-700"
          >
            <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl transition group-hover:scale-110 ${tint}`}>
              <Icon className="h-5 w-5" />
            </div>
            <div>
              <p className="text-2xl font-bold tabular-nums text-white"><CountUp target={value} /></p>
              <p className="text-xs text-slate-400">{title}</p>
            </div>
          </div>
        ))}
      </div>

      {/* The sidebar is hidden below lg, so offer the same filters as chips */}
      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 lg:hidden">
        {chips.map(([id, name]) => (
          <button
            key={id}
            onClick={() => setLeague(id)}
            className={`shrink-0 rounded-full px-3 py-1.5 text-sm transition ${
              league === id ? "bg-blue-600 text-white" : "bg-slate-900 text-slate-400 hover:text-white"
            }`}
          >
            {id === "favorites" && <Star className="mr-1 inline h-3.5 w-3.5 -translate-y-px" />}
            {id === "favorites" ? name.replace("★ ", "") : name}
          </button>
        ))}
      </div>
    </section>
  );
}
