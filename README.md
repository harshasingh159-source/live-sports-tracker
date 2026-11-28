# Live Sports Tracker

A real-time sports dashboard: live scores, upcoming fixtures and recent results across six
leagues, refreshed every 30 seconds. The same FastAPI backend also runs a WebSocket group
tracker for sharing live locations with friends.

## Features

- **Overview**: counts of live, upcoming and finished matches across every tracked league.
- **Live & upcoming matches**: a live section, then fixtures for the next 3 days grouped by
  day, with crests, team records, kick-off in your local time, venue and TV broadcast.
- **Filter & search**: pick a league in the sidebar (chips on mobile) and search teams,
  leagues or venues from the top bar.
- **Favorites**: star any team to pin its games to the top and filter to just your teams
  (stored in your browser).
- **Recent results**: finished matches from yesterday and today, with the winner highlighted.
- **Auto-refresh**: polls every 15 s while games are live and every 60 s otherwise, pauses
  while the tab is hidden, and shows when data was last updated. The backend fetches each
  league a day at a time (yesterday to +3 days), caches today for 30 s and other days for
  10 min, and serves stale data rather than nothing if the upstream feed hiccups.
- **Group tracker API**: create a 6-digit group code, then stream position, battery and chat
  between members over a WebSocket, with a group-midpoint calculator.

Leagues: Premier League, La Liga, Champions League, NBA, NFL and NHL (edit `LEAGUES` in
`backend/sports.py` to add more).

## Stack

| Part | Tech |
|---|---|
| Frontend | Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, lucide-react |
| Backend | FastAPI, httpx (async), WebSockets |
| Data | ESPN public scoreboard feeds (no API key) |

## Run locally

Requires Python 3.11+ and Node 20+.

```bash
# 1. Backend (http://localhost:8000)
cd backend
python -m venv venv
venv\Scripts\activate          # macOS/Linux: source venv/bin/activate
pip install -r requirements.txt
uvicorn main:app --reload --port 8000

# 2. Frontend (new terminal, http://localhost:3000)
cd frontend
npm install
npm run dev
```

The frontend proxies `/api/*` to the backend (see `next.config.ts`). In production set
`BACKEND_URL` to wherever the backend is deployed.

## API

| Endpoint | Description |
|---|---|
| `GET /api/scoreboard` | All matches (live, upcoming, finished) plus a summary |
| `GET /api/scoreboard?league=nba` | One league (`epl`, `laliga`, `ucl`, `nba`, `nfl`, `nhl`) |
| `GET /api/leagues` | Tracked leagues |
| `POST /api/groups/create` | Create a tracker group, returns a 6-digit code |
| `WS /ws/track/{group_code}/{user_id}` | Live location, battery, chat and midpoint messages |

Interactive docs at http://localhost:8000/docs.

## Roadmap

- League standings and team pages (sidebar links)
- Map UI for the group tracker
