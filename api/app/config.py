import os

MONGO_URI = os.getenv("MONGO_URI", "mongodb://localhost:27017")
MONGO_DB = os.getenv("MONGO_DB", "telemetry")
READINGS_COLLECTION = "readings"

# Tempo máximo para descobrir que o banco caiu. Curto de propósito:
# com o padrão do driver (30 s) a API ficaria "pendurada" antes de responder 503.
MONGO_TIMEOUT_MS = int(os.getenv("MONGO_TIMEOUT_MS", "2000"))
