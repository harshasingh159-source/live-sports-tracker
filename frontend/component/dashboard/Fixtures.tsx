"use client";

import { useState } from "react";
import { CheckCircle2 } from "lucide-react";
import { useScoreboard, type Team } from "@/lib/scoreboard";

const PAGE = 10;

function Crest({ team }: { team: Team }) {
  return team.logo ? (
    // eslint-disable-next-line @next/next/no-img-element -- remote ESPN logos
    <img src={team.logo} alt="" width={22} height={22} loading="lazy" className="h-[22px] w-[22px] shrink-0 object-contain" />
  ) : (
    <span className="h-[22px] w-[22px] shrink-0 rounded-full bg-slate-800" />
  );
}

/** Recent results: finished matches, most recent first. */
export default function Fixtures() {
  const { filtered, loading } = useScoreboard();
  const [showAll, setShowAll] = useState(false);
  const results = filtered.filter((m) => m.state === "post").sort((a, b) => b.date.localeCompare(a.date));
  const visible = showAll ? results : results.slice(0, PAGE);

  if (loading || results.length === 0) return null;

  return (
    <section>
      <h2 className="mb-4 flex items-center gap-2 text-2xl font-bold text-white">
        <CheckCircle2 className="h-6 w-6 text-emerald-400" /> Recent results
      </h2>
      <div className="divide-y divide-slate-800 overflow-hidden rounded-2xl border border-slate-800 bg-slate-900">
        {visible.map((m) => (
          <div key={`${m.league}-${m.id}`} className="px-4 py-3 sm:px-6">
            <div className="mb-1 flex justify-between text-[11px] uppercase tracking-wide text-slate-500">
              <span>{m.leagueName}</span>
              <span>
                {new Date(m.date).toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" })}
              </span>
            </div>
            <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 text-sm text-white sm:text-base">
              <span className={`flex min-w-0 items-center justify-end gap-2 ${m.away.winner ? "text-slate-500" : ""}`}>
                <span className="truncate">{m.home.name}</span>
                <Crest team={m.home} />
              </span>
              <span className="rounded-lg bg-slate-800 px-3 py-1 font-bold tabular-nums">
                {m.home.score ?? "-"} – {m.away.score ?? "-"}
              </span>
              <span className={`flex min-w-0 items-center gap-2 ${m.home.winner ? "text-slate-500" : ""}`}>
                <Crest team={m.away} />
                <span className="truncate">{m.away.name}</span>
              </span>
            </div>
          </div>
        ))}
      </div>
      {results.length > PAGE && (
        <button onClick={() => setShowAll((v) => !v)} className="mt-3 text-sm text-blue-400 hover:text-blue-300">
          {showAll ? "Show less" : `Show all ${results.length} results`}
        </button>
      )}
    </section>
  );
}
