import pytest

from telemetry_core import RULES, SENSORS, Level, MachineStatus, evaluate


@pytest.mark.parametrize(
    ("sensor_id", "value", "expected"),
    [
        ("S01", 500.0, Level.NORMAL),
        ("S01", 800.0, Level.ATENCAO),
        ("S01", 900.0, Level.CRITICO),
        ("S02", 100.0, Level.NORMAL),
        ("S02", 180.0, Level.ATENCAO),
        ("S02", 210.0, Level.CRITICO),
        ("S04", MachineStatus.OPERANDO, Level.NORMAL),
        ("S04", MachineStatus.MANUTENCAO, Level.ATENCAO),
        ("S04", MachineStatus.FALHA, Level.CRITICO),
        ("S06", True, Level.NORMAL),
        ("S06", False, Level.CRITICO),
        ("S09", 1500, Level.NORMAL),
        ("S09", 3300, Level.ATENCAO),
        ("S09", 3500, Level.CRITICO),
        ("S10", 30.0, Level.NORMAL),
        ("S10", 20.0, Level.ATENCAO),
        ("S10", 14.9, Level.CRITICO),
        ("S10", 15.0, Level.ATENCAO),
        ("S03", [0.12, 0.45, 0.08], Level.NORMAL),
    ],
)
def test_evaluate_levels(sensor_id, value, expected):
    assert evaluate(sensor_id, value).level == expected


def test_limit_is_exclusive():
    assert evaluate("S01", 850.0).level == Level.ATENCAO


def test_most_severe_wins_and_keeps_all_messages():
    result = evaluate("S01", 900.0)
    assert result.level == Level.CRITICO
    assert len(result.messages) == 2


def test_every_rule_points_to_a_known_sensor():
    assert all(rule.sensor_id in SENSORS for rule in RULES)
