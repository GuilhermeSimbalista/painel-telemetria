"""Regras de alerta: cada Rule diz "se o sensor X <operador> <valor>, a leitura tem nível Y"."""

import operator
from dataclasses import dataclass
from enum import StrEnum
from typing import Any

from .sensors import MachineStatus


class Level(StrEnum):
    NORMAL = "NORMAL"
    ATENCAO = "ATENCAO"
    CRITICO = "CRITICO"


SEVERITY = {Level.NORMAL: 0, Level.ATENCAO: 1, Level.CRITICO: 2}

OPERATORS = {
    ">": operator.gt,
    ">=": operator.ge,
    "<": operator.lt,
    "<=": operator.le,
    "==": operator.eq,
}


@dataclass(frozen=True)
class Rule:
    sensor_id: str
    op: str
    value: Any
    level: Level
    message: str

    def matches(self, reading_value: Any) -> bool:
        return OPERATORS[self.op](reading_value, self.value)


RULES: list[Rule] = [
    # S01 Temperatura
    Rule("S01", ">", 750.0, Level.ATENCAO, "Temperatura elevada (> 750 °C)"),
    Rule("S01", ">", 850.0, Level.CRITICO, "Temperatura em alarme (> 850 °C)"),
    # S02 Pressão
    Rule("S02", ">", 170.0, Level.ATENCAO, "Pressão elevada (> 170 bar)"),
    Rule("S02", ">", 200.0, Level.CRITICO, "Pressão crítica (> 200 bar)"),
    # S04 Status da máquina
    Rule("S04", "==", MachineStatus.MANUTENCAO, Level.ATENCAO, "Máquina em manutenção"),
    Rule("S04", "==", MachineStatus.FALHA, Level.CRITICO, "Máquina em falha"),
    # S06 Barreira de segurança
    Rule("S06", "==", False, Level.CRITICO, "Barreira de segurança desligada"),
    # S09 Rotação
    Rule("S09", ">", 3200, Level.ATENCAO, "Rotação elevada (> 3200 RPM)"),
    Rule("S09", ">", 3400, Level.CRITICO, "Rotação crítica (> 3400 RPM)"),
    # S10 Nível do reservatório
    Rule("S10", "<", 25.0, Level.ATENCAO, "Nível baixo (< 25 %)"),
    Rule("S10", "<", 15.0, Level.CRITICO, "Nível crítico (< 15 %)"),
]


@dataclass(frozen=True)
class Evaluation:
    level: Level
    messages: list[str]


def evaluate(sensor_id: str, value: Any) -> Evaluation:
    """Devolve o nível mais grave entre as regras violadas."""
    violated = [r for r in RULES if r.sensor_id == sensor_id and r.matches(value)]
    if not violated:
        return Evaluation(Level.NORMAL, [])
    worst = max(violated, key=lambda r: SEVERITY[r.level])
    return Evaluation(worst.level, [r.message for r in violated])
