from fastapi.testclient import TestClient
from pymongo.errors import ServerSelectionTimeoutError

from app.db import get_database
from app.main import app


class FakeDatabase:
    def __init__(self, online: bool):
        self.online = online

    async def command(self, name: str):
        if not self.online:
            raise ServerSelectionTimeoutError("mongo fora do ar")
        return {"ok": 1}


def client_with(database) -> TestClient:
    app.dependency_overrides[get_database] = lambda: database
    return TestClient(app)


def test_health_ok_when_database_online():
    response = client_with(FakeDatabase(online=True)).get("/api/health")
    assert response.status_code == 200
    assert response.json() == {"api": "ok", "database": "ok"}


def test_health_503_when_database_offline():
    response = client_with(FakeDatabase(online=False)).get("/api/health")
    assert response.status_code == 503
    assert response.json()["database"] == "unavailable"


def test_sensors_catalog_includes_rules():
    response = TestClient(app).get("/api/sensors")
    assert response.status_code == 200
    s01 = next(s for s in response.json() if s["id"] == "S01")
    assert s01["unit"] == "°C"
    assert {r["level"] for r in s01["rules"]} == {"ATENCAO", "CRITICO"}
