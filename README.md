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
| `telemetry_core/sensors.py` | Quais sensores existem (id, nome, tipo, unidade, faixa e estados válidos) |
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

Login do painel e da API: usuário **`operador`**, senha **`teste123`** (dá para trocar no `.env`).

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
| Produção (S05) | O contador de peças sobe enquanto a máquina opera; quanto maior a rotação, mais peças |
| Consumo (S07) | Segue a rotação: ~96 kW a 2.400 RPM e ~12 kW com a máquina parada |
| Umidade (S08) | Variação lenta em torno de 55 % |
| Nível (S10) | O reservatório esvazia com a máquina operando e é reabastecido ao ficar abaixo de 10 % |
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

Documentação interativa (Swagger): http://localhost:8000/docs. Use o botão **Authorize** com
`operador` / `teste123` para testar as rotas protegidas.

| Rota | Retorna | Filtros |
|---|---|---|
| `GET /api/readings` | Histórico, da leitura mais recente para a mais antiga | `sensor`, `level`, `from`, `to`, `limit` (1–1000, padrão 100) |
| `GET /api/readings/latest` | Última leitura de cada sensor | — |
| `GET /api/readings/summary` | Leituras agrupadas em intervalos: média, máximo, pior nível e último valor de cada sensor | `minutes` (1–1440, padrão 15), `buckets` (10–500), `sensor` |
| `GET /api/stream` | Última leitura de cada sensor em tempo real (Server-Sent Events, evento `readings`) | — |
| `GET /api/alerts` | Leituras em ATENÇÃO ou CRÍTICO | `level` (`ATENCAO` ou `CRITICO`), `sensor`, `from`, `to`, `limit` |
| `GET /api/sensors` | Catálogo de sensores com as regras de alerta | — |
| `GET /api/health` | Estado da API e da conexão com o banco | — |
| `POST /api/auth/login` | Token JWT (e o mesmo token num cookie para o painel) | formulário `username` e `password` |
| `GET /api/auth/me` | Usuário logado | — |
| `POST /api/auth/logout` | Apaga o cookie do token | — |

Todas as rotas de dados exigem login; `/api/health` e `/api/auth/login` ficam abertas. Sem token
ou com token vencido, a resposta é 401.

- `from` e `to` usam ISO 8601 (`2026-12-05T14:00:00Z`); datas sem fuso horário são tratadas como UTC.
- Parâmetros inválidos retornam 422. Com o MongoDB fora do ar, as rotas retornam 503 em ~2 s e a API continua no ar.

```bash
TOKEN=$(curl -s -X POST http://localhost:8000/api/auth/login -d "username=operador&password=teste123"   | python -c "import json, sys; print(json.load(sys.stdin)['access_token'])")
curl -H "Authorization: Bearer $TOKEN" "http://localhost:8000/api/readings?sensor=S01&limit=10"
curl -H "Authorization: Bearer $TOKEN" "http://localhost:8000/api/alerts?level=CRITICO&from=2026-12-05T14:00:00Z"
curl -H "Authorization: Bearer $TOKEN" "http://localhost:8000/api/readings/summary?minutes=60"
```

## Painel

Uma tela, de cima para baixo. As últimas leituras chegam em tempo real por SSE; o histórico
é atualizado a cada 3 s (TanStack Query):

| Área | O que mostra |
|---|---|
| Faixa de alerta | O pior alerta ativo, desde quando e quantos há por nível |
| Estados no período | Linha do tempo do nível de cada sensor (15 min, 1 h, 6 h ou 24 h) |
| Cards | Sensores principais em cards grandes: valor, nível, desde quando, último alerta e minigráfico. Gauge em S01 e S02, barra de limites em S09 e tempo em cada estado em S04 e S06. Os opcionais (S05, S07, S08, S10) ficam numa faixa compacta |
| Histórico | Aba "Todos" com os gráficos lado a lado (o mouse mostra o mesmo instante em todos) e uma aba por grandeza com o gráfico grande, as linhas de limite e zoom |
| Leituras | Tabela com filtros (sensor, nível, período, quantidade) e ordenação por coluna |

Os componentes ficam em `frontend/src/components` e recebem tudo por props. O visual
de cada card sai do tipo do sensor no catálogo (`GET /api/sensors`): um sensor novo do
tipo `float` com faixa ganha gauge sem mudar o frontend. Os gráficos usam ECharts.

Se o stream cair, o painel volta a consultar a cada 3 s e reconecta sozinho quando a API voltar.
Se a API ou o banco caírem, um aviso aparece no topo e a tela mantém os últimos dados,
informando até quando eles valem.

## Testes

```bash
python -m venv .venv
# Windows: .venv\Scripts\activate | Linux/macOS: source .venv/bin/activate
pip install -e ./core -r api/requirements-dev.txt -r simulator/requirements-dev.txt
pytest core
cd api && pytest
cd ../simulator && pytest
cd ../frontend && npm ci && npm run lint && npm run build
```

### Integração contínua

O workflow `.github/workflows/ci.yml` roda a cada push na `main` e na `develop` e em
pull requests, em duas etapas:

| Etapa | O que verifica |
|---|---|
| Testes | `pytest` do core, da API e do simulador |
| Painel | `npm ci`, lint e build do frontend |

## Decisões

- **Níveis de alerta:** o enunciado define um limite por sensor. Para ter os níveis
  ATENÇÃO e CRÍTICO foi adicionado um limite de atenção antes de cada limite original:

  | Sensor | ATENÇÃO | CRÍTICO |
  |---|---|---|
  | S01 Temperatura | > 750 °C | > 850 °C |
  | S02 Pressão | > 170 bar | > 200 bar |
  | S04 Status | MANUTENÇÃO | FALHA |
  | S06 Barreira | — | desligada (false) |
  | S09 Rotação | > 3200 RPM | > 3400 RPM |
  | S10 Nível do reservatório | < 25 % | < 15 % |
  | S03, S05, S07 e S08 | informativos, sem alerta | — |

- Os níveis são enviados pela API sem acento (`ATENCAO`, `CRITICO`) para facilitar
  o uso em filtros de URL; o painel exibe os rótulos acentuados.
- **Índices:** a coleção `readings` tem índices em `(sensor_id, timestamp)`,
  `(level, timestamp)` e `timestamp`, um para cada forma de consulta da API. A rota
  `/api/readings/latest` usa `$sort` + `$group`, que com o primeiro índice lê uma única
  entrada por sensor em vez de percorrer o histórico.
- **Histórico agregado:** janelas longas (até 24 h) teriam dezenas de milhares de
  leituras. A rota `/api/readings/summary` agrupa no MongoDB (`$dateTrunc` + `$group`)
  e devolve no máximo ~300 pontos por sensor; o painel consulta janelas longas com
  menos frequência.
- **Tempo real com SSE:** o painel só recebe dados, então SSE (HTTP comum, reconexão nativa
  do navegador) resolve com menos peças que WebSocket. A API consulta a última leitura a cada
  1 s e só envia evento quando há leitura nova; entre eles, um ping mantém a conexão aberta.
  Push direto do banco (change streams) exigiria o MongoDB em replica set; com gravação a
  cada 1,5 s e poucos painéis abertos, uma consulta indexada por segundo é suficiente.
- **Autenticação JWT:** um usuário de demonstração definido por variáveis de ambiente; a
  senha só fica guardada como hash (argon2). O token vale 8 h (um turno). O painel recebe o
  token num cookie httpOnly, porque o `EventSource` do SSE não envia cabeçalhos; `curl` e
  Swagger usam o cabeçalho `Authorization: Bearer`. A API aceita os dois. A chave que
  assina o token é gerada aleatoriamente quando a API inicia (nenhuma chave fica no
  repositório); reiniciar a API invalida as sessões. Para mantê-las, defina `JWT_SECRET`.
- **Visual do painel:** tema escuro pensado para sala de controle, cor forte só em
  ATENÇÃO e CRÍTICO (no normal a tela fica neutra) e nível sempre com forma e texto,
  não só cor. Fonte Archivo embutida no build.

## Limitações conhecidas

_A preencher._
