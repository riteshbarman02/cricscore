"""End-to-end API flow on in-memory SQLite (no Postgres needed)."""
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app import db as dbmod
from app.db import Base
from app.main import app


@pytest.fixture()
def client(monkeypatch):
    engine = create_engine("sqlite://", connect_args={"check_same_thread": False},
                           poolclass=StaticPool)
    Base.metadata.create_all(engine)
    monkeypatch.setattr(dbmod, "SessionLocal", sessionmaker(bind=engine, expire_on_commit=False))
    return TestClient(app)


def auth(client, email="a@x.com"):
    r = client.post("/auth/register", json={"email": email, "password": "secret1",
                                            "full_name": "Scorer"})
    assert r.status_code == 200, r.text
    return {"Authorization": f"Bearer {r.json()['token']}"}


def test_health(client):
    assert client.get("/health").json() == {"status": "ok"}


def test_full_match_flow(client):
    h = auth(client)
    ids = {}
    for team, n in (("Lions", 3), ("Tigers", 3)):
        t = client.post("/teams", json={"name": team, "short_name": team[:3]}, headers=h).json()
        ids[team] = {"id": t["id"], "players": []}
        for i in range(n):
            p = client.post("/players", json={"name": f"{team}{i}"}, headers=h).json()
            ids[team]["players"].append(p["id"])
    L, T = ids["Lions"], ids["Tigers"]

    m = client.post("/matches", headers=h, json={
        "title": "Test", "overs_per_innings": 1, "players_per_side": 3,
        "team_a_id": L["id"], "team_b_id": T["id"],
        "team_a_players": L["players"], "team_b_players": T["players"]})
    assert m.status_code == 200, m.text
    pid = m.json()["public_id"]
    assert len(pid) == 8
    assert client.get(f"/matches/{pid}/qr.png").headers["content-type"] == "image/png"

    r = client.post(f"/matches/{pid}/start", headers=h, json={
        "toss_winner_id": L["id"], "toss_decision": "bat", "striker_id": L["players"][0],
        "non_striker_id": L["players"][1], "bowler_id": T["players"][0]})
    assert r.status_code == 200, r.text

    # 1st innings: 6 legal balls of 1 run each => 6 runs, strike swaps each ball
    for _ in range(6):
        r = client.post(f"/matches/{pid}/balls", headers=h, json={"runs_bat": 1})
        assert r.status_code == 200, r.text
    v = r.json()
    assert v["status"] == "innings_break"
    assert v["innings"][0]["runs"] == 6

    # undo restores the 6th ball
    v = client.delete(f"/matches/{pid}/balls/last", headers=h).json()
    assert v["status"] == "live" and v["innings"][0]["runs"] == 5
    v = client.post(f"/matches/{pid}/balls", headers=h, json={"runs_bat": 1}).json()
    assert v["status"] == "innings_break"

    r = client.post(f"/matches/{pid}/next-innings", headers=h, json={
        "striker_id": T["players"][0], "non_striker_id": T["players"][1],
        "bowler_id": L["players"][0]})
    assert r.status_code == 200, r.text
    assert r.json()["innings"][1]["target"] == 7

    # 2nd innings: a six, then a four -> 10 >= 7 wins by 2 wickets
    client.post(f"/matches/{pid}/balls", headers=h, json={"runs_bat": 6})
    v = client.post(f"/matches/{pid}/balls", headers=h, json={"runs_bat": 4}).json()
    assert v["status"] == "completed"
    assert v["result_text"] == "Tigers won by 2 wickets"

    # public player profile has derived stats
    prof = client.get(f"/players/{T['players'][0]}").json()
    assert prof["stats"]["batting"]["runs"] >= 10


def test_non_owner_cannot_score(client):
    h = auth(client)
    other = auth(client, "b@x.com")
    mk = {}
    for name in ("A", "B"):
        t = client.post("/teams", json={"name": name, "short_name": name}, headers=h).json()
        ps = [client.post("/players", json={"name": f"{name}{i}"}, headers=h).json()["id"]
              for i in range(2)]
        mk[name] = (t["id"], ps)
    m = client.post("/matches", headers=h, json={
        "title": "t", "overs_per_innings": 1, "players_per_side": 2,
        "team_a_id": mk["A"][0], "team_b_id": mk["B"][0],
        "team_a_players": mk["A"][1], "team_b_players": mk["B"][1]}).json()
    r = client.post(f"/matches/{m['public_id']}/balls", headers=other, json={"runs_bat": 1})
    assert r.status_code == 403
