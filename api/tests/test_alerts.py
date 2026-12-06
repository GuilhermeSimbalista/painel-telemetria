from datetime import UTC, datetime

from telemetry_core import make_reading

NOW = datetime(2026, 12, 5, 12, 0, tzinfo=UTC)


def test_alerts_without_level_return_attention_and_critical(client, database):
    database.documents = [make_reading("S06", False, NOW)]
    response = client.get("/api/alerts")
    assert response.status_code == 200
    assert database.calls["find"] == {"level": {"$in": ["ATENCAO", "CRITICO"]}}
    assert response.json()[0]["level"] == "CRITICO"


def test_alerts_filter_by_level_sensor_and_period(client, database):
    client.get("/api/alerts", params={"level": "ATENCAO", "sensor": "S09", "to": "2026-12-05T12:00:00Z"})
    assert database.calls["find"] == {
        "level": "ATENCAO",
        "sensor_id": "S09",
        "timestamp": {"$lte": NOW},
    }


def test_alerts_reject_normal_level(client, database):
    assert client.get("/api/alerts", params={"level": "NORMAL"}).status_code == 422
    assert "find" not in database.calls
