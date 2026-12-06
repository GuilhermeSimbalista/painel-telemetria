from pymongo import DESCENDING
from pymongo.asynchronous.database import AsyncDatabase

from telemetry_core import READINGS_COLLECTION, Level

HIDE_ID = {"_id": 0}

LEVELS_BY_SEVERITY = [Level.NORMAL, Level.ATENCAO, Level.CRITICO]
SEVERITY = {
    "$switch": {
        "branches": [
            {"case": {"$eq": ["$level", Level.CRITICO]}, "then": 2},
            {"case": {"$eq": ["$level", Level.ATENCAO]}, "then": 1},
        ],
        "default": 0,
    }
}
# Vibração (lista) vira a média dos eixos; texto e booleano não têm valor numérico.
NUMERIC_VALUE = {
    "$cond": [
        {"$isArray": "$value"},
        {"$avg": "$value"},
        {"$cond": [{"$isNumber": "$value"}, "$value", None]},
    ]
}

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


def summary_pipeline(query: dict, bucket_seconds: int) -> list[dict]:
    bucket = {"$dateTrunc": {"date": "$timestamp", "unit": "second", "binSize": bucket_seconds}}
    return [
        {"$match": query},
        {"$sort": {"timestamp": 1}},
        {
            "$group": {
                "_id": {"sensor_id": "$sensor_id", "t": bucket},
                "avg": {"$avg": NUMERIC_VALUE},
                "max": {"$max": NUMERIC_VALUE},
                "severity": {"$max": SEVERITY},
                "last": {"$last": "$value"},
            }
        },
        {"$sort": {"_id.t": 1}},
    ]


async def readings_summary(database: AsyncDatabase, query: dict, bucket_seconds: int) -> dict[str, list[dict]]:
    """Agrupa as leituras em intervalos fixos: média, máximo, pior nível e último valor de cada sensor."""
    cursor = await database[READINGS_COLLECTION].aggregate(summary_pipeline(query, bucket_seconds))
    series: dict[str, list[dict]] = {}
    for row in await cursor.to_list():
        series.setdefault(row["_id"]["sensor_id"], []).append(
            {
                "t": row["_id"]["t"],
                "avg": None if row["avg"] is None else round(row["avg"], 2),
                "max": None if row["max"] is None else round(row["max"], 2),
                "level": LEVELS_BY_SEVERITY[row["severity"]],
                "last": row["last"],
            }
        )
    return series
