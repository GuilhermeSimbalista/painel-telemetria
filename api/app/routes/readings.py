from fastapi import APIRouter

from telemetry_core import Level

from ..params import DEFAULT_LIMIT, Database, Limit, Period, SensorId
from ..queries import find_readings, latest_readings
from ..schemas import Reading

router = APIRouter(tags=["readings"])


@router.get(
    "/readings",
    response_model=list[Reading],
    summary="Histórico de leituras, da mais recente para a mais antiga",
)
async def list_readings(
    database: Database,
    period: Period,
    sensor: SensorId | None = None,
    level: Level | None = None,
    limit: Limit = DEFAULT_LIMIT,
) -> list[dict]:
    query = {**period}
    if sensor:
        query["sensor_id"] = sensor
    if level:
        query["level"] = level
    return await find_readings(database, query, limit)


@router.get("/readings/latest", response_model=list[Reading], summary="Última leitura de cada sensor")
async def list_latest_readings(database: Database) -> list[dict]:
    return await latest_readings(database)
