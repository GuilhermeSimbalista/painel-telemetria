from fastapi import APIRouter

from telemetry_core import Level

from ..params import DEFAULT_LIMIT, AlertLevel, Database, Limit, Period, SensorId
from ..queries import find_readings
from ..schemas import Reading

router = APIRouter(tags=["alerts"])


@router.get(
    "/alerts",
    response_model=list[Reading],
    summary="Leituras em ATENCAO ou CRITICO, da mais recente para a mais antiga",
)
async def list_alerts(
    database: Database,
    period: Period,
    level: AlertLevel | None = None,
    sensor: SensorId | None = None,
    limit: Limit = DEFAULT_LIMIT,
) -> list[dict]:
    query = {**period, "level": level or {"$in": [Level.ATENCAO, Level.CRITICO]}}
    if sensor:
        query["sensor_id"] = sensor
    return await find_readings(database, query, limit)
