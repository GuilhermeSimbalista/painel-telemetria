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
| `telemetry_core/readings.py` | Formato do documento gravado no MongoDB (`make_reading()`) |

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

## Simulador

Grava uma leitura de cada sensor a cada 1,5 s (configurável entre 1 e 2 s), já com o
nível de alerta calculado pelo `core`.

| Regra | Como foi implementada |
|---|---|
| Variação suave | Random walk: a cada leitura o valor se aproxima de um alvo e recebe um ruído pequeno |
| Status (S04) | Só transições válidas: OPERANDO ⇄ AGUARDANDO e OPERANDO → FALHA → MANUTENÇÃO → AGUARDANDO |
| Correlação | Rotação → temperatura → pressão; rotação → vibração. FALHA e MANUTENÇÃO zeram a rotação |
| Intertravamento | Barreira de segurança desligada impede a máquina de operar |
| Superaquecimento | Temperatura acima de 850 °C aumenta a chance de FALHA |
| Queda do banco | Registra o erro no log, continua gerando e reconecta sozinho |

### Forçar cenários

| Cenário | Efeito |
|---|---|
| `overheat` | Falha de refrigeração: a temperatura sobe até ~980 °C (crítico em ~30 s) |
| `safety-breach` | Barreira de segurança desligada (alerta crítico) e máquina parada |

Bash:

```bash
SCENARIO=overheat docker compose up -d simulator
SCENARIO=overheat,safety-breach docker compose up -d simulator
SCENARIO= docker compose up -d simulator   # volta ao normal
```

PowerShell:

```powershell
$env:SCENARIO="overheat"; docker compose up -d simulator
$env:SCENARIO=""; docker compose up -d simulator   # volta ao normal
```

Fora do Docker: `python -m simulator --scenario overheat --scenario safety-breach`.

## API

Documentação interativa (Swagger): http://localhost:8000/docs

| Rota | Retorna | Filtros |
|---|---|---|
| `GET /api/readings` | Histórico, da leitura mais recente para a mais antiga | `sensor`, `level`, `from`, `to`, `limit` (1–1000, padrão 100) |
| `GET /api/readings/latest` | Última leitura de cada sensor | — |
| `GET /api/alerts` | Leituras em ATENÇÃO ou CRÍTICO | `level` (`ATENCAO` ou `CRITICO`), `sensor`, `from`, `to`, `limit` |
| `GET /api/sensors` | Catálogo de sensores com as regras de alerta | — |
| `GET /api/health` | Estado da API e da conexão com o banco | — |

- `from` e `to` usam ISO 8601 (`2026-12-05T14:00:00Z`); datas sem fuso horário são tratadas como UTC.
- Parâmetros inválidos retornam 422. Com o MongoDB fora do ar, as rotas retornam 503 em ~2 s e a API continua no ar.

```bash
curl "http://localhost:8000/api/readings?sensor=S01&limit=10"
curl "http://localhost:8000/api/alerts?level=CRITICO&from=2026-12-05T14:00:00Z"
```

## Testes

```bash
python -m venv .venv
# Windows: .venv\Scripts\activate | Linux/macOS: source .venv/bin/activate
pip install -e ./core -r api/requirements-dev.txt -r simulator/requirements-dev.txt
pytest core
cd api && pytest
cd ../simulator && pytest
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
- **Índices:** a coleção `readings` tem índices em `(sensor_id, timestamp)`,
  `(level, timestamp)` e `timestamp`, um para cada forma de consulta da API. A rota
  `/api/readings/latest` usa `$sort` + `$group`, que com o primeiro índice lê uma única
  entrada por sensor em vez de percorrer o histórico.

## Limitações conhecidas

_A preencher._
