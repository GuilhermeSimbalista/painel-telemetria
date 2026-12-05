from datetime import UTC, datetime

import pytest

from telemetry_core import make_reading

NOW = datetime(2026, 12, 5, 12, 0, tzinfo=UTC)
ONE_HOUR_AGO = datetime(2026, 12, 5, 11, 0, tzinfo=UTC)


def test_readings_applies_all_filters_newest_first(client, database):
    database.documents = [make_reading("S01", 900.0, NOW)]

    response = client.get(
        "/api/readings",
        params={
            "sensor": "S01",
            "level": "CRITICO",
            "from": "2026-12-05T11:00:00Z",
            "to": "2026-12-05T12:00:00Z",
            "limit": 50,
        },
    )

    assert response.status_code == 200
    assert database.calls["find"] == {
        "sensor_id": "S01",
        "level": "CRITICO",
        "timestamp": {"$gte": ONE_HOUR_AGO, "$lte": NOW},
    }
    assert database.calls["sort"] == ("timestamp", -1)
    assert database.calls["limit"] == 50
    assert response.json()[0]["messages"] == ["Temperatura elevada (> 750 °C)", "Temperatura em alarme (> 850 °C)"]


def test_readings_without_filters_uses_default_limit(client, database):
    client.get("/api/readings")
    assert database.calls["find"] == {}
    assert database.calls["limit"] == 100


def test_period_without_timezone_is_treated_as_utc(client, database):
    client.get("/api/readings", params={"from": "2026-12-05T11:00:00"})
    assert database.calls["find"]["timestamp"]["$gte"] == ONE_HOUR_AGO


def test_readings_keep_each_value_type(client, database):
    database.documents = [
        make_reading("S03", [0.1, 0.2, 0.3], NOW),
        make_reading("S04", "FALHA", NOW),
        make_reading("S06", False, NOW),
        make_reading("S09", 3300, NOW),
    ]
    values = [r["value"] for r in client.get("/api/readings").json()]
    assert values == [[0.1, 0.2, 0.3], "FALHA", False, 3300]
    assert type(values[2]) is bool and type(values[3]) is int


@pytest.mark.parametrize(
    "params",
    [
        {"sensor": "S99"},
        {"level": "ALTO"},
        {"limit": 0},
        {"limit": 1001},
        {"from": "ontem"},
        {"from": "2026-12-05T12:00:00Z", "to": "2026-12-05T11:00:00Z"},
    ],
)
def test_readings_rejects_invalid_parameters(client, database, params):
    assert client.get("/api/readings", params=params).status_code == 422
    assert "find" not in database.calls


def test_readings_return_503_when_database_is_down(client, database):
    database.online = False
    response = client.get("/api/readings")
    assert response.status_code == 503
    assert "indisponível" in response.json()["detail"]


def test_latest_returns_last_reading_of_each_sensor(client, database):
    database.documents = [make_reading("S01", 610.5, NOW), make_reading("S06", True, NOW)]
    response = client.get("/api/readings/latest")
    assert response.status_code == 200
    assert [(r["sensor_id"], r["value"]) for r in response.json()] == [("S01", 610.5), ("S06", True)]
    assert "aggregate" in database.calls
