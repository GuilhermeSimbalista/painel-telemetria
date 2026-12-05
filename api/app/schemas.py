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
