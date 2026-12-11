from fastapi import APIRouter, WebSocket, WebSocketDisconnect

from app import db as dbmod
from app.models import Match
from app.services.live import hub
from app.services.matchview import match_view

router = APIRouter()


@router.websocket("/ws/matches/{public_id}")
async def live_socket(ws: WebSocket, public_id: str):
    pid = public_id.upper()
    with dbmod.SessionLocal() as db:
        m = db.query(Match).filter(Match.public_id == pid).first()
        if m is None:
            await ws.close(code=4404)
            return
        snapshot = match_view(db, m)
    await hub.connect(pid, ws)
    try:
        await ws.send_json(snapshot)
        while True:
            await ws.receive_text()  # keep-alive pings from the client
    except WebSocketDisconnect:
        pass
    finally:
        hub.disconnect(pid, ws)
