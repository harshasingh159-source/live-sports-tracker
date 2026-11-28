"""Live scores from ESPN's public scoreboard feeds, normalised and cached."""
import asyncio
import time
from datetime import date, timedelta

import httpx
from fastapi import APIRouter, HTTPException

router = APIRouter(prefix="/api")

ESPN = "https://site.api.espn.com/apis/site/v2/sports/{path}/scoreboard"

LEAGUES = {
    "epl": {"name": "Premier League", "sport": "soccer", "path": "soccer/eng.1"},
    "laliga": {"name": "La Liga", "sport": "soccer", "path": "soccer/esp.1"},
    "ucl": {"name": "Champions League", "sport": "soccer", "path": "soccer/uefa.champions"},
    "nba": {"name": "NBA", "sport": "basketball", "path": "basketball/nba"},
    "nfl": {"name": "NFL", "sport": "football", "path": "football/nfl"},
    "nhl": {"name": "NHL", "sport": "hockey", "path": "hockey/nhl"},
}

# ESPN only accepts one day per request (date ranges return 400), so we fetch a window of
# single days. Today changes constantly; other days barely change, so cache them longer.
DAYS_BACK = 1
DAYS_AHEAD = 3
TODAY_TTL = 30  # seconds
OTHER_DAY_TTL = 600

_cache: dict[tuple[str, str], tuple[float, list[dict]]] = {}
_client = httpx.AsyncClient(timeout=10, headers={"User-Agent": "live-sports-tracker"})


def _score(value) -> int | None:
    try:
        return int(float(value))
    except (TypeError, ValueError):
        return None


def _normalise(league_id: str, event: dict) -> dict:
    comp = event["competitions"][0]
    status = event["status"]["type"]
    teams = {c["homeAway"]: c for c in comp["competitors"]}

    def team(side: str) -> dict:
        c = teams.get(side, {})
        t = c.get("team", {})
        record = next((r.get("summary") for r in c.get("records", []) if r.get("summary")), None)
        return {
            "name": t.get("displayName") or t.get("name") or "TBD",
            "short": t.get("abbreviation") or "",
            "logo": t.get("logo"),
            "score": _score(c.get("score")),
            "winner": bool(c.get("winner")),
            "record": record,
            "color": t.get("color"),
            "altColor": t.get("alternateColor"),
        }

    broadcasts = [n for b in comp.get("broadcasts", []) for n in b.get("names", [])]
    return {
        "id": event["id"],
        "league": league_id,
        "leagueName": LEAGUES[league_id]["name"],
        "sport": LEAGUES[league_id]["sport"],
        "date": event["date"],
        "state": status["state"],  # pre | in | post
        "detail": status.get("shortDetail") or status.get("detail") or "",
        "home": team("home"),
        "away": team("away"),
        "venue": comp.get("venue", {}).get("fullName"),
        "broadcast": ", ".join(broadcasts[:2]) or None,
    }


async def _fetch_day(league_id: str, day: date, ttl: int) -> list[dict]:
    key = (league_id, day.isoformat())
    hit = _cache.get(key)
    if hit and time.time() - hit[0] < ttl:
        return hit[1]
    try:
        r = await _client.get(
            ESPN.format(path=LEAGUES[league_id]["path"]),
            params={"dates": day.strftime("%Y%m%d")},
        )
        r.raise_for_status()
        events = [_normalise(league_id, e) for e in r.json().get("events", [])]
    except (httpx.HTTPError, KeyError, ValueError, IndexError):
        # Serve stale data rather than nothing if ESPN hiccups
        return hit[1] if hit else []
    _cache[key] = (time.time(), events)
    return events


async def _fetch_league(league_id: str) -> list[dict]:
    today = date.today()
    days = [today + timedelta(days=d) for d in range(-DAYS_BACK, DAYS_AHEAD + 1)]
    results = await asyncio.gather(
        *(_fetch_day(league_id, d, TODAY_TTL if d == today else OTHER_DAY_TTL) for d in days)
    )
    # Days overlap across time zones (and NFL returns a whole week), so de-duplicate by id
    unique = {m["id"]: m for day in results for m in day}
    return list(unique.values())


# Drop cache entries for days that have scrolled out of the window
def _prune_cache() -> None:
    oldest = (date.today() - timedelta(days=DAYS_BACK)).isoformat()
    for key in [k for k in _cache if k[1] < oldest]:
        del _cache[key]


@router.get("/leagues")
async def leagues():
    return [{"id": k, "name": v["name"], "sport": v["sport"]} for k, v in LEAGUES.items()]


@router.get("/scoreboard")
async def scoreboard(league: str | None = None):
    """All matches (live, upcoming and finished) for one league or every league."""
    if league and league not in LEAGUES:
        raise HTTPException(404, f"Unknown league '{league}'. Try one of: {', '.join(LEAGUES)}")
    _prune_cache()
    ids = [league] if league else list(LEAGUES)
    results = await asyncio.gather(*(_fetch_league(i) for i in ids))
    matches = [m for group in results for m in group]
    order = {"in": 0, "pre": 1, "post": 2}
    matches.sort(key=lambda m: (order.get(m["state"], 3), m["date"]))
    return {
        "updated": time.time(),
        "summary": {
            "live": sum(m["state"] == "in" for m in matches),
            "upcoming": sum(m["state"] == "pre" for m in matches),
            "finished": sum(m["state"] == "post" for m in matches),
            "leagues": len(ids),
        },
        "matches": matches,
    }
