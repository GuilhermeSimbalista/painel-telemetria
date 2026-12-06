from datetime import UTC, datetime, timedelta
from math import ceil

from fastapi import APIRouter, Query

from telemetry_core import Level

from ..params import DEFAULT_LIMIT, Database, Limit, Period, SensorId
from ..queries import find_readings, latest_readings, readings_summary
from ..schemas import Reading, Summary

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


@router.get(
    "/readings/summary",
    response_model=Summary,
    summary="Leituras dos últimos minutos agrupadas em intervalos (média, máximo e pior nível)",
)
async def summarize_readings(
    database: Database,
    minutes: int = Query(15, ge=1, le=1440, description="Janela até agora, em minutos"),
    buckets: int = Query(120, ge=10, le=500, description="Quantidade aproximada de intervalos"),
    sensor: SensorId | None = None,
) -> dict:
    end = datetime.now(UTC)
    start = end - timedelta(minutes=minutes)
    bucket_seconds = max(1, ceil(minutes * 60 / buckets))

    query: dict = {"timestamp": {"$gte": start, "$lte": end}}
    if sensor:
        query["sensor_id"] = sensor
    series = await readings_summary(database, query, bucket_seconds)
    return {"start": start, "end": end, "bucket_seconds": bucket_seconds, "series": series}
