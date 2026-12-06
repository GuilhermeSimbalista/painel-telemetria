import random
from datetime import UTC, datetime

from telemetry_core import SENSORS, make_reading
from telemetry_core import MachineStatus as Status

# Próximos status permitidos e a chance de cada transição a cada leitura.
TRANSITIONS: dict[Status, dict[Status, float]] = {
    Status.OPERANDO: {Status.AGUARDANDO: 0.02, Status.FALHA: 0.004},
    Status.AGUARDANDO: {Status.OPERANDO: 0.15},
    Status.FALHA: {Status.MANUTENCAO: 0.2},
    Status.MANUTENCAO: {Status.AGUARDANDO: 0.1},
}

STOPPED = {Status.FALHA, Status.MANUTENCAO}
IDLE_RPM = 600


def walk(current: float, target: float, rng: random.Random, pull: float, noise: float) -> float:
    """Random walk: aproxima o valor do alvo (pull) e soma um ruído pequeno."""
    return current + (target - current) * pull + rng.gauss(0, noise)


def clamp(sensor_id: str, value: float) -> float:
    sensor = SENSORS[sensor_id]
    return min(max(value, sensor.min), sensor.max)


class Simulator:
    def __init__(self, scenarios: list[str] | None = None, rng: random.Random | None = None):
        self.scenarios = set(scenarios or [])
        self.rng = rng or random.Random()
        self.status = Status.OPERANDO
        self.barrier = True
        # Começa em regime normal; os cenários atuam a partir das próximas leituras.
        self.setpoint = 2400.0
        self.rpm = self.setpoint
        self.temperature = 600.0
        self.pressure = 130.0
        self.vibration = [0.3, 0.3, 0.3]
        self.pieces = 0
        self.power = 90.0
        self.humidity = 55.0
        self.level = 80.0

    def step(self) -> list[dict]:
        self._update_barrier()
        self._update_status()
        self._update_physics()
        return self._readings()

    # Cadeia de correlação: rotação -> temperatura -> pressão; rotação -> vibração.
    def _temperature_target(self) -> float:
        if "overheat" in self.scenarios:
            return 980  # falha de refrigeração: aquece mesmo com a máquina parada
        return 80 + 0.22 * self.rpm

    def _pressure_target(self) -> float:
        return 40 + 0.15 * self.temperature

    def _vibration_target(self) -> float:
        return 0.05 + 0.4 * self.rpm / 3600

    def _update_barrier(self) -> None:
        if "safety-breach" in self.scenarios:
            self.barrier = False
        elif self.barrier:
            self.barrier = self.rng.random() > 0.01
        else:
            self.barrier = self.rng.random() < 0.3

    def _update_status(self) -> None:
        options = dict(TRANSITIONS[self.status])
        if self.status == Status.OPERANDO and self.temperature > 850:
            options[Status.FALHA] = 0.01  # superaquecimento aumenta a chance de falha

        # Intertravamento: com a barreira desligada a máquina não opera.
        if not self.barrier:
            if self.status == Status.OPERANDO:
                self.status = Status.AGUARDANDO
                return
            options.pop(Status.OPERANDO, None)

        draw, cumulative = self.rng.random(), 0.0
        for next_status, chance in options.items():
            cumulative += chance
            if draw < cumulative:
                self.status = next_status
                return

    def _update_physics(self) -> None:
        self._update_rotation()
        self._update_temperature()
        self._update_pressure()
        self._update_vibration()
        self._update_pieces()
        self._update_power()
        self._update_humidity()
        self._update_level()

    def _update_rotation(self) -> None:
        if self.rng.random() < 0.01:  # operador muda a velocidade da linha
            self.setpoint = self.rng.uniform(1800, 3300)
        if self.status in STOPPED:
            self.rpm = 0
        else:
            target = self.setpoint if self.status == Status.OPERANDO else IDLE_RPM
            self.rpm = clamp("S09", walk(self.rpm, target, self.rng, pull=0.2, noise=60))

    def _update_temperature(self) -> None:
        self.temperature = clamp("S01", walk(self.temperature, self._temperature_target(), self.rng, pull=0.05, noise=4))

    def _update_pressure(self) -> None:
        self.pressure = clamp("S02", walk(self.pressure, self._pressure_target(), self.rng, pull=0.1, noise=1.5))

    def _update_vibration(self) -> None:
        self.vibration = [max(0.0, walk(v, self._vibration_target(), self.rng, pull=0.3, noise=0.02)) for v in self.vibration]

    def _update_pieces(self) -> None:
        if self.status == Status.OPERANDO and self.rng.random() < self.rpm / 3600:
            self.pieces += 1  # quanto mais rápido, mais peças

    def _update_power(self) -> None:
        self.power = clamp("S07", walk(self.power, 12 + 0.035 * self.rpm, self.rng, pull=0.2, noise=1.5))

    def _update_humidity(self) -> None:
        self.humidity = clamp("S08", walk(self.humidity, 55, self.rng, pull=0.02, noise=0.5))

    def _update_level(self) -> None:
        if self.status == Status.OPERANDO:
            self.level -= 0.15  # o reservatório esvazia com a máquina operando
        if self.level < 10 and self.rng.random() < 0.05:
            self.level = 100.0  # reabastecimento
        self.level = clamp("S10", self.level)

    def _readings(self) -> list[dict]:
        now = datetime.now(UTC)
        values = {
            "S01": round(self.temperature, 1),
            "S02": round(self.pressure, 1),
            "S03": [round(v, 3) for v in self.vibration],
            "S04": self.status.value,
            "S06": self.barrier,
            "S09": round(self.rpm),
            "S05": self.pieces,
            "S07": round(self.power, 1),
            "S08": round(self.humidity, 1),
            "S10": round(self.level, 1),
        }
        return [make_reading(sensor_id, value, now) for sensor_id, value in values.items()]
