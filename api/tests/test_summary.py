from datetime import UTC, datetime

import pytest

T0 = datetime(2026, 12, 5, 12, 0, tzinfo=UTC)


def test_summary_groups_by_sensor_and_maps_severity_to_level(client, database):
    database.documents = [
        {"_id": {"sensor_id": "S01", "t": T0}, "avg": 861.234, "max": 870.0, "severity": 2, "last": 868.1},
        {"_id": {"sensor_id": "S04", "t": T0}, "avg": None, "max": None, "severity": 0, "last": "AGUARDANDO"},
    ]

    response = client.get("/api/readings/summary", params={"minutes": 60, "buckets": 120})

    assert response.status_code == 200
    body = response.json()
    assert body["bucket_seconds"] == 30
    assert body["series"]["S01"] == [
        {"t": "2026-12-05T12:00:00Z", "avg": 861.23, "max": 870.0, "level": "CRITICO", "last": 868.1}
    ]
    assert body["series"]["S04"][0] == {"t": "2026-12-05T12:00:00Z", "avg": None, "max": None, "level": "NORMAL", "last": "AGUARDANDO"}


def test_summary_filters_window_and_sensor(client, database):
    client.get("/api/readings/summary", params={"minutes": 15, "sensor": "S02"})

    match = database.calls["aggregate"][0]["$match"]
    assert match["sensor_id"] == "S02"
    window = match["timestamp"]["$lte"] - match["timestamp"]["$gte"]
    assert window.total_seconds() == 15 * 60


@pytest.mark.parametrize("params", [{"minutes": 0}, {"minutes": 1441}, {"buckets": 5}, {"buckets": 501}, {"sensor": "S99"}])
def test_summary_rejects_invalid_parameters(client, database, params):
    assert client.get("/api/readings/summary", params=params).status_code == 422
    assert "aggregate" not in database.calls
