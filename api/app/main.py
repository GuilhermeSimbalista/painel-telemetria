from contextlib import asynccontextmanager
import logging

from fastapi import Depends, FastAPI, Request
from fastapi.responses import JSONResponse
from pymongo.errors import PyMongoError

from . import db
from .auth import current_user
from .routes import alerts, auth, health, readings, sensors, stream

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s: %(message)s")
logger = logging.getLogger("api")


@asynccontextmanager
async def lifespan(_: FastAPI):
    db.connect()
    yield
    await db.close()


app = FastAPI(
    title="Telemetria - API",
    description="Leituras dos sensores do chão de fábrica e alertas.",
    version="0.1.0",
    lifespan=lifespan,
)


@app.exception_handler(PyMongoError)
async def database_unavailable(_: Request, exc: PyMongoError) -> JSONResponse:
    logger.warning("MongoDB indisponível: %s", exc)
    return JSONResponse(
        status_code=503,
        content={"detail": "Banco de dados indisponível. Tente novamente em instantes."},
    )


protected = [Depends(current_user)]
app.include_router(health.router, prefix="/api")
app.include_router(auth.router, prefix="/api")
app.include_router(sensors.router, prefix="/api", dependencies=protected)
app.include_router(readings.router, prefix="/api", dependencies=protected)
app.include_router(alerts.router, prefix="/api", dependencies=protected)
app.include_router(stream.router, prefix="/api", dependencies=protected)
