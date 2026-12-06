import asyncio
import json
from datetime import UTC, datetime

from telemetry_core import make_reading

from app.routes.stream import live_events

NOW = datetime(2026, 12, 6, 12, 0, tzinfo=UTC)


def collect(database, iterations: int) -> list[str]:
    """Roda o stream por algumas iterações, como se o navegador desconectasse depois."""

    async def run():
        calls = 0

        async def disconnected():
            nonlocal calls
            calls += 1
            return calls > iterations

        return [event async for event in live_events(database, disconnected, interval=0)]

    return asyncio.run(run())


def test_stream_sends_readings_then_pings_until_new_data(database):
    database.documents = [make_reading("S01", 900.0, NOW), make_reading("S06", True, NOW)]

    first, second = collect(database, iterations=2)

    assert first.startswith("event: readings\ndata: ")
    payload = json.loads(first.split("data: ", 1)[1])
    assert [(r["sensor_id"], r["value"], r["level"]) for r in payload] == [("S01", 900.0, "CRITICO"), ("S06", True, "NORMAL")]
    assert second == ": ping\n\n"


def test_stream_keeps_running_when_database_is_down(database):
    database.online = False
    assert collect(database, iterations=2) == [": ping\n\n", ": ping\n\n"]
