import argparse
import logging
import os
import time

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
    return args


def main() -> None:
    args = parse_args()
    logger.info("Simulador iniciado | cenários=%s | intervalo=%.1fs", args.scenario or "normal", args.interval)
    while True:
        time.sleep(args.interval)


if __name__ == "__main__":
    main()
