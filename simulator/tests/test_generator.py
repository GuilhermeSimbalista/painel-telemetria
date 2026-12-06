import random

from telemetry_core import SENSORS
from telemetry_core import MachineStatus as Status

from simulator.generator import STOPPED, TRANSITIONS, Simulator


def run(steps: int, scenarios: list[str] | None = None, seed: int = 42) -> list[dict[str, dict]]:
    """Executa o simulador e devolve, por passo, as leituras indexadas pelo sensor."""
    simulator = Simulator(scenarios, rng=random.Random(seed))
    return [{r["sensor_id"]: r for r in simulator.step()} for _ in range(steps)]


def test_each_step_reads_all_sensors():
    step = run(1)[0]
    assert set(step) == set(SENSORS)
    assert isinstance(step["S03"]["value"], list) and len(step["S03"]["value"]) == 3
    assert isinstance(step["S06"]["value"], bool)
    assert isinstance(step["S09"]["value"], int)


def test_values_stay_inside_sensor_ranges():
    for step in run(2000):
        for sensor_id in ("S01", "S02", "S07", "S08", "S09", "S10"):
            sensor = SENSORS[sensor_id]
            assert sensor.min <= step[sensor_id]["value"] <= sensor.max


def test_temperature_varies_smoothly():
    temperatures = [step["S01"]["value"] for step in run(500)]
    biggest_jump = max(abs(b - a) for a, b in zip(temperatures, temperatures[1:]))
    assert biggest_jump < 30


def test_status_only_makes_valid_transitions():
    statuses = [Status(step["S04"]["value"]) for step in run(5000, seed=7)]
    changes = {(a, b) for a, b in zip(statuses, statuses[1:]) if a != b}
    assert changes, "nenhuma transição ocorreu"
    assert all(b in TRANSITIONS[a] for a, b in changes)


def test_failure_or_maintenance_stops_rotation():
    stopped = [step for step in run(5000, seed=7) if step["S04"]["value"] in STOPPED]
    assert stopped
    assert all(step["S09"]["value"] == 0 for step in stopped)


def test_overheat_scenario_reaches_critical_temperature():
    steps = run(100, scenarios=["overheat"])
    assert any(step["S01"]["level"] == "CRITICO" for step in steps)


def test_combined_scenarios_keep_both_alerts():
    last = run(100, scenarios=["overheat", "safety-breach"])[-1]
    assert last["S01"]["level"] == "CRITICO"
    assert last["S06"]["level"] == "CRITICO"


def test_safety_breach_turns_barrier_off_and_stops_machine():
    last = run(5, scenarios=["safety-breach"])[-1]
    assert last["S06"]["value"] is False
    assert last["S06"]["level"] == "CRITICO"
    assert last["S04"]["value"] != Status.OPERANDO


def test_piece_counter_never_decreases():
    counts = [step["S05"]["value"] for step in run(2000)]
    assert all(b >= a for a, b in zip(counts, counts[1:]))


def test_low_level_raises_critical_alert():
    simulator = Simulator(rng=random.Random(1))
    simulator.level = 12.0
    reading = {r["sensor_id"]: r for r in simulator.step()}["S10"]
    assert reading["level"] == "CRITICO"
