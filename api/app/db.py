from pymongo import AsyncMongoClient
from pymongo.asynchronous.database import AsyncDatabase

from . import config

_client: AsyncMongoClient | None = None


def connect() -> None:
    global _client
    _client = AsyncMongoClient(
        config.MONGO_URI,
        serverSelectionTimeoutMS=config.MONGO_TIMEOUT_MS,
        connectTimeoutMS=config.MONGO_TIMEOUT_MS,
        tz_aware=True,
    )


async def close() -> None:
    if _client is not None:
        await _client.close()


def get_database() -> AsyncDatabase:
    assert _client is not None, "connect() não foi chamado"
    return _client[config.MONGO_DB]
