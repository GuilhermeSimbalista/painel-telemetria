import asyncio
from collections.abc import AsyncIterator, Awaitable, Callable

from fastapi import APIRouter, Request
from fastapi.responses import StreamingResponse
from pydantic import TypeAdapter
from pymongo.asynchronous.database import AsyncDatabase
from pymongo.errors import PyMongoError

from ..params import Database
from ..queries import latest_readings
from ..schemas import Reading

router = APIRouter(tags=["stream"])

INTERVAL_SECONDS = 1.0
READINGS = TypeAdapter(list[Reading])


async def live_events(
    database: AsyncDatabase, disconnected: Callable[[], Awaitable[bool]], interval: float = INTERVAL_SECONDS
) -> AsyncIterator[str]:
    """Envia a última leitura de cada sensor sempre que chega uma nova; senão, um ping mantém a conexão."""
    last_sent = None
    while not await disconnected():
        try:
            readings = await latest_readings(database)
        except PyMongoError:
            readings = []  # banco fora: o painel mostra o aviso pela rota /health

        newest = max((r["timestamp"] for r in readings), default=None)
        if newest is not None and newest != last_sent:
            last_sent = newest
            data = READINGS.dump_json(READINGS.validate_python(readings)).decode()
            yield f"event: readings\ndata: {data}\n\n"
        else:
            yield ": ping\n\n"
        await asyncio.sleep(interval)


@router.get("/stream", summary="Últimas leituras em tempo real (Server-Sent Events)")
async def stream(request: Request, database: Database) -> StreamingResponse:
    return StreamingResponse(
        live_events(database, request.is_disconnected),
        media_type="text/event-stream",
        # X-Accel-Buffering desliga o buffer do nginx só nesta rota.
        headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"},
    )
