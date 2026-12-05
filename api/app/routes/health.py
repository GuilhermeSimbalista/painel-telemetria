from fastapi import APIRouter, Depends
from fastapi.responses import JSONResponse
from pymongo.asynchronous.database import AsyncDatabase
from pymongo.errors import PyMongoError

from ..db import get_database

router = APIRouter(tags=["health"])


@router.get("/health", summary="Estado da API e da conexão com o banco")
async def health(database: AsyncDatabase = Depends(get_database)) -> JSONResponse:
    try:
        await database.command("ping")
        db_status = "ok"
    except PyMongoError:
        db_status = "unavailable"

    status_code = 200 if db_status == "ok" else 503
    return JSONResponse(status_code=status_code, content={"api": "ok", "database": db_status})
