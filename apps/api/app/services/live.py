from collections import defaultdict

from fastapi import WebSocket


class LiveHub:
    """In-memory per-match websocket fan-out (single instance; see roadmap for Redis)."""

    def __init__(self) -> None:
        self.rooms: dict[str, set[WebSocket]] = defaultdict(set)

    async def connect(self, public_id: str, ws: WebSocket) -> None:
        await ws.accept()
        self.rooms[public_id].add(ws)

    def disconnect(self, public_id: str, ws: WebSocket) -> None:
        self.rooms[public_id].discard(ws)
        if not self.rooms[public_id]:
            self.rooms.pop(public_id, None)

    async def broadcast(self, public_id: str, payload: dict) -> None:
        for ws in list(self.rooms.get(public_id, ())):
            try:
                await ws.send_json(payload)
            except Exception:
                self.disconnect(public_id, ws)


hub = LiveHub()
