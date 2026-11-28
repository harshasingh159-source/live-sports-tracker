"use client";

import { LayoutGrid, Star } from "lucide-react";
import { useLeagues, useScoreboard } from "@/lib/scoreboard";
import { SportIcon } from "../cards/SportIcon";

function Item({
  active, onClick, icon, label, count, live,
}: {
  active: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  label: string;
  count?: number;
  live?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      aria-pressed={active}
      className={`flex w-full items-center gap-3 rounded-xl px-4 py-2.5 text-sm transition ${
        active ? "bg-blue-600/15 text-white ring-1 ring-blue-500/40" : "text-slate-400 hover:bg-slate-900 hover:text-white"
      }`}
    >
      {icon}
      <span className="flex-1 truncate text-left">{label}</span>
      {count !== undefined && count > 0 && (
        <span
          className={`rounded-full px-2 py-0.5 text-xs tabular-nums ${
            live ? "bg-red-500/15 text-red-400" : "bg-slate-800 text-slate-400"
          }`}
        >
          {count}
        </span>
      )}
    </button>
  );
}

export default function Sidebar() {
  const { league, setLeague, favorites, data } = useScoreboard();
  const leagues = useLeagues();

  return (
    <aside className="sticky top-16 hidden h-[calc(100vh-4rem)] w-64 shrink-0 overflow-y-auto border-r border-slate-800 bg-slate-950 lg:block">
      <nav className="space-y-6 p-4">
        <div className="space-y-1">
          <Item
            active={league === "all"}
            onClick={() => setLeague("all")}
            icon={<LayoutGrid size={18} />}
            label="All leagues"
            count={data?.summary.live}
            live
          />
          <Item
            active={league === "favorites"}
            onClick={() => setLeague("favorites")}
            icon={<Star size={18} className={favorites.size ? "fill-amber-400 text-amber-400" : ""} />}
            label="Favorites"
            count={favorites.size}
          />
        </div>

        <div>
          <p className="mb-2 px-4 text-xs uppercase tracking-widest text-slate-500">Leagues</p>
          <div className="space-y-1">
            {leagues.map((l) => (
              <Item
                key={l.id}
                active={league === l.id}
                onClick={() => setLeague(l.id)}
                icon={<SportIcon sport={l.sport} />}
                label={l.name}
                count={l.live}
                live
              />
            ))}
          </div>
        </div>

        <p className="px-4 text-xs leading-relaxed text-slate-600">
          Star a team on any match card to pin its games to the top and add it to Favorites.
        </p>
      </nav>
    </aside>
  );
}
