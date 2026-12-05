from datetime import UTC, datetime

from telemetry_core import make_reading


def test_make_reading_includes_unit_and_level():
    now = datetime.now(UTC)
    reading = make_reading("S01", 900.0, now)
    assert reading == {
        "sensor_id": "S01",
        "value": 900.0,
        "unit": "°C",
        "timestamp": now,
        "level": "CRITICO",
        "messages": ["Temperatura elevada (> 750 °C)", "Temperatura em alarme (> 850 °C)"],
    }
