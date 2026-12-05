from datetime import datetime
from typing import Any

from .alerts import evaluate
from .sensors import SENSORS

COLLECTION = "readings"


def make_reading(sensor_id: str, value: Any, timestamp: datetime) -> dict:
    """Documento gravado no MongoDB, já com o nível de alerta calculado."""
    result = evaluate(sensor_id, value)
    return {
        "sensor_id": sensor_id,
        "value": value,
        "unit": SENSORS[sensor_id].unit,
        "timestamp": timestamp,
        "level": result.level.value,
        "messages": result.messages,
    }
