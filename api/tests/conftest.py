import pytest
from fastapi.testclient import TestClient
from pymongo.errors import ServerSelectionTimeoutError

from app.auth import current_user
from app.db import get_database
from app.main import app


class FakeCursor:
    def __init__(self, database: "FakeDatabase"):
        self.database = database

    def sort(self, *args):
        self.database.calls["sort"] = args
        return self

    def limit(self, value: int):
        self.database.calls["limit"] = value
        return self

    async def to_list(self) -> list[dict]:
        self.database.check_online()
        return self.database.documents


class FakeDatabase:
    """Faz o papel do banco e da coleção de leituras; guarda as consultas recebidas."""

    def __init__(self):
        self.online = True
        self.documents: list[dict] = []
        self.calls: dict = {}

    def check_online(self) -> None:
        if not self.online:
            raise ServerSelectionTimeoutError("mongo fora do ar")

    def __getitem__(self, collection_name: str) -> "FakeDatabase":
        return self

    async def command(self, name: str) -> dict:
        self.check_online()
        return {"ok": 1}

    def find(self, query: dict, projection: dict) -> FakeCursor:
        self.calls["find"] = query
        return FakeCursor(self)

    async def aggregate(self, pipeline: list[dict]) -> FakeCursor:
        self.calls["aggregate"] = pipeline
        return FakeCursor(self)


@pytest.fixture
def database():
    fake = FakeDatabase()
    app.dependency_overrides[get_database] = lambda: fake
    yield fake
    app.dependency_overrides.clear()


@pytest.fixture
def client(database) -> TestClient:
    """Cliente já logado: os testes de dados não precisam passar pelo login."""
    app.dependency_overrides[current_user] = lambda: "operador"
    return TestClient(app)


@pytest.fixture
def anonymous_client(database) -> TestClient:
    return TestClient(app)
