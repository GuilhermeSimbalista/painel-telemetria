from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Response, status
from fastapi.security import OAuth2PasswordRequestForm
from pydantic import BaseModel

from .. import config
from ..auth import COOKIE_NAME, CurrentUser, authenticate, create_token

router = APIRouter(prefix="/auth", tags=["auth"])


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"


class User(BaseModel):
    username: str


@router.post("/login", response_model=Token, summary="Entra com usuário e senha e recebe o token JWT")
async def login(form: Annotated[OAuth2PasswordRequestForm, Depends()], response: Response) -> Token:
    if not authenticate(form.username, form.password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Usuário ou senha inválidos.",
            headers={"WWW-Authenticate": "Bearer"},
        )
    token = create_token(form.username)
    response.set_cookie(COOKIE_NAME, token, max_age=config.JWT_EXPIRE_MINUTES * 60, httponly=True, samesite="lax")
    return Token(access_token=token)


@router.post("/logout", status_code=status.HTTP_204_NO_CONTENT, summary="Sai: apaga o cookie do token")
async def logout(response: Response) -> None:
    response.delete_cookie(COOKIE_NAME)


@router.get("/me", response_model=User, summary="Usuário logado")
async def me(user: CurrentUser) -> User:
    return User(username=user)
