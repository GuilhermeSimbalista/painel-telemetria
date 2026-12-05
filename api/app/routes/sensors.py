from dataclasses import asdict

from fastapi import APIRouter

from telemetry_core import RULES, SENSORS

router = APIRouter(tags=["sensors"])


@router.get("/sensors", summary="Catálogo de sensores com suas regras de alerta")
async def list_sensors() -> list[dict]:
    return [
        {
            **asdict(sensor),
            "rules": [
                {"op": r.op, "value": r.value, "level": r.level, "message": r.message}
                for r in RULES
                if r.sensor_id == sensor.id
            ],
        }
        for sensor in SENSORS.values()
    ]
