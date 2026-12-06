from datetime import datetime

from pydantic import BaseModel

from telemetry_core import Level


class Reading(BaseModel):
    sensor_id: str
    value: bool | int | float | str | list[float]
    unit: str
    timestamp: datetime
    level: Level
    messages: list[str]


class SummaryPoint(BaseModel):
    t: datetime
    avg: float | None
    max: float | None
    level: Level
    last: bool | int | float | str | list[float] | None


class Summary(BaseModel):
    start: datetime
    end: datetime
    bucket_seconds: int
    series: dict[str, list[SummaryPoint]]
