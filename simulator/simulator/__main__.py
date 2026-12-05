import argparse
import logging
import os
import time

from .generator import Simulator
from .storage import ReadingStore

SCENARIOS = ["overheat", "safety-breach"]

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s: %(message)s")
logger = logging.getLogger("simulator")


def parse_args() -> argparse.Namespace:
    env_scenarios = [s for s in os.getenv("SCENARIO", "").split(",") if s]

    parser = argparse.ArgumentParser(description="Simulador de telemetria do chão de fábrica")
    parser.add_argument(
        "--scenario",
        action="append",
        choices=SCENARIOS,
        default=None,
        help="Força um cenário de alerta. Pode ser repetido.",
    )
    parser.add_argument(
        "--interval",
        type=float,
        default=float(os.getenv("INTERVAL_SECONDS", "1.5")),
        help="Segundos entre leituras (entre 1 e 2).",
    )
    args = parser.parse_args()
    args.scenario = args.scenario or env_scenarios
    if not 1.0 <= args.interval <= 2.0:
        parser.error("--interval deve estar entre 1 e 2 segundos")
    if unknown := set(args.scenario) - set(SCENARIOS):
        parser.error(f"cenário inválido: {', '.join(unknown)}")
    return args


def main() -> None:
    args = parse_args()
    store = ReadingStore.connect(
        uri=os.getenv("MONGO_URI", "mongodb://localhost:27017"),
        database=os.getenv("MONGO_DB", "telemetry"),
        timeout_ms=int(os.getenv("MONGO_TIMEOUT_MS", "2000")),
    )
    simulator = Simulator(scenarios=args.scenario)
    logger.info("Simulador iniciado | cenários=%s | intervalo=%.1fs", args.scenario or "normal", args.interval)

    while True:
        started = time.monotonic()
        store.save(simulator.step())
        time.sleep(max(0.0, args.interval - (time.monotonic() - started)))


if __name__ == "__main__":
    try:
        main()
    except KeyboardInterrupt:
        logger.info("Simulador encerrado")
