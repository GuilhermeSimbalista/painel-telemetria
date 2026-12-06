import os
import secrets

MONGO_URI = os.getenv("MONGO_URI", "mongodb://localhost:27017")
MONGO_DB = os.getenv("MONGO_DB", "telemetry")

# Tempo máximo para descobrir que o banco caiu. Curto de propósito:
# com o padrão do driver (30 s) a API ficaria "pendurada" antes de responder 503.
MONGO_TIMEOUT_MS = int(os.getenv("MONGO_TIMEOUT_MS", "2000"))

# Login de demonstração: um único usuário; a senha só fica guardada como hash (ver auth.py).
AUTH_USER = os.getenv("AUTH_USER", "operador")
AUTH_PASSWORD = os.getenv("AUTH_PASSWORD", "teste123")
# Sem chave definida, gera uma aleatória a cada início: nada fica no repositório, e reiniciar a API desloga todos.
JWT_SECRET = os.getenv("JWT_SECRET") or secrets.token_hex(32)
JWT_EXPIRE_MINUTES = int(os.getenv("JWT_EXPIRE_MINUTES", "480"))  # um turno
