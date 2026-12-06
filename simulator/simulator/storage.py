import logging

from pymongo import ASCENDING, DESCENDING, MongoClient
from pymongo.collection import Collection
from pymongo.errors import PyMongoError

from telemetry_core import READINGS_COLLECTION

logger = logging.getLogger("simulator.storage")


class ReadingStore:
    """Grava as leituras no MongoDB. Se o banco cair, registra o erro e segue tentando."""

    def __init__(self, collection: Collection):
        self.collection = collection
        self.online = True
        self.indexes_ready = False

    @classmethod
    def connect(cls, uri: str, database: str, timeout_ms: int) -> "ReadingStore":
        client = MongoClient(uri, serverSelectionTimeoutMS=timeout_ms, connectTimeoutMS=timeout_ms)
        return cls(client[database][READINGS_COLLECTION])

    def save(self, readings: list[dict]) -> bool:
        try:
            if not self.indexes_ready:
                self._create_indexes()
            self.collection.insert_many(readings)
        except PyMongoError as exc:
            if self.online:  # loga só a primeira falha de cada queda
                logger.error("MongoDB indisponível (%s). Tentando reconectar...", exc.__class__.__name__)
            self.online = False
            return False

        if not self.online:
            logger.info("Reconectado ao MongoDB")
        self.online = True
        return True

    def _create_indexes(self) -> None:
        self.collection.create_index([("sensor_id", ASCENDING), ("timestamp", DESCENDING)])
        self.collection.create_index([("level", ASCENDING), ("timestamp", DESCENDING)])
        self.collection.create_index([("timestamp", DESCENDING)])
        self.indexes_ready = True
