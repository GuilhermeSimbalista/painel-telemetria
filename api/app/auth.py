"""Login com JWT: gera o token e valida quem chama as rotas protegidas."""

from datetime import UTC, datetime, timedelta
from typing import Annotated

import jwt
from fastapi import Depends, HTTPException, Request, status
from fastapi.security import OAuth2PasswordBearer
from pwdlib import PasswordHash

from . import config

ALGORITHM = "HS256"
COOKIE_NAME = "access_token"

password_hash = PasswordHash.recommended()
USER_PASSWORD_HASH = password_hash.hash(config.AUTH_PASSWORD)

bearer = OAuth2PasswordBearer(tokenUrl="/api/auth/login", auto_error=False)


def authenticate(username: str, password: str) -> bool:
    password_ok = password_hash.verify(password, USER_PASSWORD_HASH)
    return password_ok and username == config.AUTH_USER


def create_token(username: str) -> str:
    expires = datetime.now(UTC) + timedelta(minutes=config.JWT_EXPIRE_MINUTES)
    return jwt.encode({"sub": username, "exp": expires}, config.JWT_SECRET, algorithm=ALGORITHM)


def current_user(request: Request, header_token: Annotated[str | None, Depends(bearer)]) -> str:
    token = header_token or request.cookies.get(COOKIE_NAME)
    try:
        username = jwt.decode(token or "", config.JWT_SECRET, algorithms=[ALGORITHM]).get("sub")
    except jwt.InvalidTokenError:
        username = None
    if not username:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Login necessário.",
            headers={"WWW-Authenticate": "Bearer"},
        )
    return username


CurrentUser = Annotated[str, Depends(current_user)]
