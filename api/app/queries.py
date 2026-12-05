from pymongo import DESCENDING
from pymongo.asynchronous.database import AsyncDatabase

from telemetry_core import READINGS_COLLECTION

HIDE_ID = {"_id": 0}

# Última leitura de cada sensor. Com o índice (sensor_id, timestamp) o MongoDB lê
# uma única entrada por sensor (DISTINCT_SCAN), sem percorrer o histórico.
LATEST_PIPELINE = [
    {"$sort": {"sensor_id": 1, "timestamp": -1}},
    {"$group": {"_id": "$sensor_id", "reading": {"$first": "$$ROOT"}}},
    {"$replaceRoot": {"newRoot": "$reading"}},
    {"$project": HIDE_ID},
    {"$sort": {"sensor_id": 1}},
]


async def find_readings(database: AsyncDatabase, query: dict, limit: int) -> list[dict]:
    """Leituras que atendem a consulta, da mais recente para a mais antiga."""
    cursor = database[READINGS_COLLECTION].find(query, HIDE_ID).sort("timestamp", DESCENDING).limit(limit)
    return await cursor.to_list()


async def latest_readings(database: AsyncDatabase) -> list[dict]:
    cursor = await database[READINGS_COLLECTION].aggregate(LATEST_PIPELINE)
    return await cursor.to_list()
