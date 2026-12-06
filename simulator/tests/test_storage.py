from pymongo.errors import ServerSelectionTimeoutError

from simulator.storage import ReadingStore


class FakeCollection:
    def __init__(self):
        self.online = True
        self.saved: list[dict] = []

    def create_index(self, keys):
        self._check()

    def insert_many(self, documents):
        self._check()
        self.saved.extend(documents)

    def _check(self):
        if not self.online:
            raise ServerSelectionTimeoutError("mongo fora do ar")


def test_save_survives_database_outage_and_recovers():
    collection = FakeCollection()
    store = ReadingStore(collection)

    collection.online = False
    assert store.save([{"sensor_id": "S01"}]) is False

    collection.online = True
    assert store.save([{"sensor_id": "S02"}]) is True
    assert collection.saved == [{"sensor_id": "S02"}]
