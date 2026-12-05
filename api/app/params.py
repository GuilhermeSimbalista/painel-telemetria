"""Parâmetros de consulta compartilhados pelas rotas."""

from datetime import UTC, datetime
from enum import StrEnum
from typing import Annotated

from fastapi import Depends, HTTPException, Query
from pymongo.asynchronous.database import AsyncDatabase

from telemetry_core import SENSORS, Level

from .db import get_database

DEFAULT_LIMIT = 100
MAX_LIMIT = 1000

# Gerados a partir do core para o Swagger listar as opções válidas.
SensorId = StrEnum("SensorId", {sensor_id: sensor_id for sensor_id in SENSORS})
AlertLevel = StrEnum("AlertLevel", {level.value: level.value for level in (Level.ATENCAO, Level.CRITICO)})

Database = Annotated[AsyncDatabase, Depends(get_database)]
Limit = Annotated[int, Query(ge=1, le=MAX_LIMIT, description="Máximo de leituras retornadas")]


def as_utc(moment: datetime | None) -> datetime | None:
    if moment is None or moment.tzinfo:
        return moment
    return moment.replace(tzinfo=UTC)


def period_filter(
    start: Annotated[datetime | None, Query(alias="from", description="Início do período (ISO 8601)")] = None,
    end: Annotated[datetime | None, Query(alias="to", description="Fim do período (ISO 8601)")] = None,
) -> dict:
    """Filtro de período sobre o timestamp. Datas sem fuso horário são tratadas como UTC."""
    start, end = as_utc(start), as_utc(end)
    if start and end and start > end:
        raise HTTPException(status_code=422, detail="O início do período ('from') deve ser anterior ao fim ('to').")

    period = {}
    if start:
        period["$gte"] = start
    if end:
        period["$lte"] = end
    return {"timestamp": period} if period else {}


Period = Annotated[dict, Depends(period_filter)]
