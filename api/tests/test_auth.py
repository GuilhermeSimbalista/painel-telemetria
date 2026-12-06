from datetime import UTC, datetime, timedelta

import jwt

from app import config
from app.auth import ALGORITHM

LOGIN = {"username": "operador", "password": "teste123"}


def test_login_returns_token_and_sets_cookie(anonymous_client):
    response = anonymous_client.post("/api/auth/login", data=LOGIN)
    assert response.status_code == 200
    assert response.json()["token_type"] == "bearer"
    assert "access_token" in response.cookies


def test_login_rejects_wrong_password(anonymous_client):
    response = anonymous_client.post("/api/auth/login", data={**LOGIN, "password": "errada"})
    assert response.status_code == 401
    assert response.json()["detail"] == "Usuário ou senha inválidos."


def test_data_routes_require_login(anonymous_client):
    for path in ("/api/sensors", "/api/readings", "/api/readings/latest", "/api/alerts", "/api/stream"):
        assert anonymous_client.get(path).status_code == 401, path


def test_bearer_token_grants_access(anonymous_client):
    token = anonymous_client.post("/api/auth/login", data=LOGIN).json()["access_token"]
    anonymous_client.cookies.clear()
    response = anonymous_client.get("/api/sensors", headers={"Authorization": f"Bearer {token}"})
    assert response.status_code == 200


def test_cookie_grants_access_and_logout_removes_it(anonymous_client):
    anonymous_client.post("/api/auth/login", data=LOGIN)
    assert anonymous_client.get("/api/auth/me").json() == {"username": "operador"}

    anonymous_client.post("/api/auth/logout")
    assert anonymous_client.get("/api/auth/me").status_code == 401


def test_expired_token_is_rejected(anonymous_client):
    expired = jwt.encode({"sub": "operador", "exp": datetime.now(UTC) - timedelta(minutes=1)}, config.JWT_SECRET, ALGORITHM)
    response = anonymous_client.get("/api/sensors", headers={"Authorization": f"Bearer {expired}"})
    assert response.status_code == 401


def test_health_stays_public(anonymous_client):
    assert anonymous_client.get("/api/health").status_code == 200
