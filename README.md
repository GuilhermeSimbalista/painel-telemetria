# Painel Web de Monitoramento de Telemetria

Simulador de sensores do chão de fábrica, API e painel Web para acompanhar a
telemetria de uma linha de produção e identificar condições de alerta.

> Em construção. Este README é completado a cada fase.

## Arquitetura

```mermaid
flowchart LR
    SIM[Simulador<br/>Python] -->|grava leituras| DB[(MongoDB)]
    API[API<br/>FastAPI] -->|lê| DB
    WEB[Painel<br/>React + nginx] -->|/api via proxy| API
```

O frontend nunca acessa o banco: tudo passa pela API.

## Estrutura do repositório

```
core/        Regras compartilhadas: catálogo de sensores e regras de alerta
simulator/   Gera as leituras e grava no MongoDB
api/         FastAPI: expõe leituras, alertas e saúde do sistema
frontend/    React (Vite + TypeScript): painel com componentes reutilizáveis
```

### Regras compartilhadas (`core/`)

| Arquivo | O que define |
|---|---|
| `telemetry_core/sensors.py` | Quais sensores existem (id, nome, tipo, unidade, faixa) |
| `telemetry_core/alerts.py` | Tabela `RULES` com as regras de alerta e a função `evaluate()` |

O simulador e a API usam o mesmo pacote, e o frontend recebe o catálogo pela
rota `GET /api/sensors`. Para criar uma regra nova basta adicionar uma linha em `RULES`.

## Pré-requisitos

- Docker com Docker Compose v2

## Como executar

```bash
docker compose up --build
```

| Serviço | Endereço |
|---|---|
| Painel | http://localhost:3000 |
| API (Swagger) | http://localhost:8000/docs |
| MongoDB | localhost:27017 |

## Testes

```bash
python -m venv .venv
# Windows: .venv\Scripts\activate | Linux/macOS: source .venv/bin/activate
pip install -e ./core -r api/requirements-dev.txt -r simulator/requirements-dev.txt
pytest core
cd api && pytest
```

## Decisões

- **Níveis de alerta:** o enunciado define um limite por sensor. Para ter os níveis
  ATENÇÃO e CRÍTICO foi adicionado um limite de atenção abaixo de cada limite original:

  | Sensor | ATENÇÃO | CRÍTICO |
  |---|---|---|
  | S01 Temperatura | > 750 °C | > 850 °C |
  | S02 Pressão | > 170 bar | > 200 bar |
  | S04 Status | MANUTENÇÃO | FALHA |
  | S06 Barreira | — | desligada (false) |
  | S09 Rotação | > 3200 RPM | > 3400 RPM |
  | S03 Vibração | informativo, sem alerta | — |

- Os níveis são enviados pela API sem acento (`ATENCAO`, `CRITICO`) para facilitar
  o uso em filtros de URL; o painel exibe os rótulos acentuados.

## Limitações conhecidas

_A preencher._
