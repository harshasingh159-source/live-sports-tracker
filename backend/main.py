# backend/main.py
import secrets
from datetime import datetime
from typing import Dict, List
from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from sports import router as sports_router

app = FastAPI(title="Live Sports Tracker API")
app.include_router(sports_router)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

active_groups: Dict[str, Dict[str, dict]] = {}


class GroupCreate(BaseModel):
    user_id: str


@app.post("/api/groups/create")
async def create_group(data: GroupCreate):
    # Cryptographically random and never collides with a live group
    while True:
        group_code = f"{secrets.randbelow(1_000_000):06d}"
        if group_code not in active_groups:
            break
    active_groups[group_code] = {}
    return {"group_code": group_code, "status": "success"}


async def broadcast(group_code: str, payload: dict, exclude: str | None = None) -> None:
    """Send to every member; one dead socket must not break the sender's loop."""
    for member_id, member in list(active_groups.get(group_code, {}).items()):
        if member_id == exclude:
            continue
        try:
            await member["socket"].send_json(payload)
        except Exception:
            active_groups.get(group_code, {}).pop(member_id, None)


@app.websocket("/ws/track/{group_code}/{user_id}")
async def websocket_endpoint(websocket: WebSocket, group_code: str, user_id: str):
    await websocket.accept()
    group = active_groups.setdefault(group_code, {})
    me = group[user_id] = {
        "socket": websocket,
        "lat": 27.7172,
        "lng": 85.3240,
        "name": user_id,
        "battery": 100,
        "is_charging": False,
    }

    try:
        while True:
            data = await websocket.receive_json()
            action = data.get("action")

            # Location + telemetry updates
            if action == "update_location" and "lat" in data and "lng" in data:
                me["lat"], me["lng"] = float(data["lat"]), float(data["lng"])
                me["battery"] = data.get("battery", me["battery"])
                me["is_charging"] = data.get("is_charging", me["is_charging"])
                await broadcast(group_code, {
                    "type": "location_update",
                    "sender_id": user_id,
                    "sender_name": me["name"],
                    "lat": me["lat"],
                    "lng": me["lng"],
                    "battery": me["battery"],
                    "is_charging": me["is_charging"],
                }, exclude=user_id)

            # Group centroid
            elif action == "calculate_midpoint":
                members = list(group.values())
                await broadcast(group_code, {
                    "type": "midpoint_calculated",
                    "lat": sum(m["lat"] for m in members) / len(members),
                    "lng": sum(m["lng"] for m in members) / len(members),
                })

            # Chat relay
            elif action == "send_message" and str(data.get("text", "")).strip():
                await broadcast(group_code, {
                    "type": "new_chat",
                    "sender_id": user_id,
                    "sender_name": me["name"],
                    "text": str(data["text"])[:1000],
                    "timestamp": datetime.now().strftime("%H:%M"),
                })

            # Display-name change
            elif action == "update_profile" and str(data.get("name", "")).strip():
                me["name"] = str(data["name"])[:40]
                await broadcast(group_code, {
                    "type": "profile_updated",
                    "user_id": user_id,
                    "name": me["name"],
                })
    except (WebSocketDisconnect, ValueError, TypeError):
        pass
    finally:
        # Only remove ourselves if a reconnect hasn't already replaced this entry
        if group.get(user_id) is me:
            del group[user_id]
        if not group:
            active_groups.pop(group_code, None)
