from dataclasses import dataclass
from enum import StrEnum


class Kind(StrEnum):
    FLOAT = "float"
    INTEGER = "integer"
    FLOAT_LIST = "float_list"
    TEXT = "text"
    BOOLEAN = "boolean"


class MachineStatus(StrEnum):
    OPERANDO = "OPERANDO"
    AGUARDANDO = "AGUARDANDO"
    MANUTENCAO = "MANUTENÇÃO"
    FALHA = "FALHA"


@dataclass(frozen=True)
class Sensor:
    id: str
    name: str
    kind: Kind
    unit: str
    min: float | None = None
    max: float | None = None
    options: tuple[str, ...] = ()
    complementary: bool = False


SENSORS: dict[str, Sensor] = {
    s.id: s
    for s in [
        Sensor("S01", "Temperatura", Kind.FLOAT, "°C", 20.0, 1000.0),
        Sensor("S02", "Pressão", Kind.FLOAT, "bar", 0.0, 250.0),
        Sensor("S03", "Vibração", Kind.FLOAT_LIST, "RMS"),
        Sensor("S04", "Status da máquina", Kind.TEXT, "texto", options=tuple(MachineStatus)),
        Sensor("S06", "Barreira de segurança", Kind.BOOLEAN, "bool"),
        Sensor("S09", "Rotação", Kind.INTEGER, "RPM", 0, 3600),
        Sensor("S05", "Contador de peças", Kind.INTEGER, "peças", complementary=True),
        Sensor("S07", "Consumo de energia", Kind.FLOAT, "kW", 10.0, 150.0, complementary=True),
        Sensor("S08", "Umidade", Kind.FLOAT, "%", 30.0, 90.0, complementary=True),
        Sensor("S10", "Nível do reservatório", Kind.FLOAT, "%", 0.0, 100.0, complementary=True),
    ]
}
