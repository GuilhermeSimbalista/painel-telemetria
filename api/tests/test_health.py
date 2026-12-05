def test_health_ok_when_database_online(client):
    response = client.get("/api/health")
    assert response.status_code == 200
    assert response.json() == {"api": "ok", "database": "ok"}


def test_health_503_when_database_offline(client, database):
    database.online = False
    response = client.get("/api/health")
    assert response.status_code == 503
    assert response.json()["database"] == "unavailable"


def test_sensors_catalog_includes_rules(client):
    response = client.get("/api/sensors")
    assert response.status_code == 200
    s01 = next(s for s in response.json() if s["id"] == "S01")
    assert s01["unit"] == "°C"
    assert {r["level"] for r in s01["rules"]} == {"ATENCAO", "CRITICO"}
