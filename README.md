# Painel de Telemetria da Linha de Produção

Simulador de sensores do chão de fábrica, API e painel Web para acompanhar a
telemetria de uma linha de produção e identificar condições de alerta.

![Painel com alerta crítico de temperatura](docs/painel.png)

## Como executar

Pré-requisito: Docker com Docker Compose v2.

```bash
docker compose up --build
```

| Serviço | Endereço |
|---|---|
| Painel | http://localhost:3000 |
| API (Swagger) | http://localhost:8000/docs |
| MongoDB | localhost:27017 |

Login: usuário **`operador`**, senha **`teste123`**. Todas as variáveis têm valor padrão
(veja `.env.example`).

## O que o projeto entrega

- **Simulador (Python):** 10 sensores gravados a cada 1,5 s, com valores correlacionados,
  cenários de falha forçados e reconexão automática ao banco.
- **API (FastAPI):** histórico com filtros, alertas, agregação no MongoDB, tempo real por SSE,
  login JWT e Swagger.
- **Painel (React):** alerta mais grave em destaque, linha do tempo dos estados, cards com
  gauges, gráficos de histórico e tabela com filtros.
- **`core`:** catálogo de sensores e regras de alerta compartilhados pelo simulador e pela API.
  Uma regra nova é uma linha na tabela `RULES`.

## Arquitetura

```mermaid
flowchart TB
    op(["Operador no navegador"])
    subgraph compose["docker compose"]
        web["Painel<br/>React + nginx · :3000"]
        api["API<br/>FastAPI · :8000"]
        db[("MongoDB<br/>:27017")]
        sim["Simulador<br/>Python"]
    end
    core[["core<br/>sensores e regras de alerta"]]

    op --> web
    web -->|"REST + SSE via /api"| api
    api -->|"consultas e agregações"| db
    sim -->|"10 leituras a cada 1,5 s<br/>com o nível de alerta"| db
    core -.-> api
    core -.-> sim
```

O painel nunca acessa o banco: tudo passa pela API.

---

### Caminho de uma leitura até a tela

```mermaid
sequenceDiagram
    autonumber
    participant S as Simulador
    participant M as MongoDB
    participant A as API
    participant P as Painel
    S->>M: grava as leituras com o nível de alerta
    A->>M: busca a última leitura de cada sensor
    A-->>P: envia as leituras novas (SSE)
    P->>P: atualiza cards e alertas
```

### Estrutura do repositório

```
core/        Catálogo de sensores e regras de alerta (pacote Python)
simulator/   Gera as leituras e grava no MongoDB
api/         FastAPI: rotas, consultas e autenticação
frontend/    React (Vite + TypeScript): painel e componentes
```

## Diferenciais implementados

- **Sensores extras** S05, S07, S08 e S10, no simulador e numa faixa compacta do painel.
- **CI** no GitHub Actions: testes do core, da API e do simulador; lint e build do painel.
- **Tempo real com SSE**, com polling de reserva se o stream cair.
- **Agregação no backend:** `/api/readings/summary` resume janelas de até 24 h no MongoDB.
- **Autenticação JWT** com usuário de demonstração.
- **Interface para sala de controle** e **commits semânticos** em Git flow.

## Sensores e alertas

| Sensor | Tipo e faixa | ATENÇÃO | CRÍTICO |
|---|---|---|---|
| S01 Temperatura | float, 20 a 1000 °C | > 750 | > 850 |
| S02 Pressão | float, 0 a 250 bar | > 170 | > 200 |
| S03 Vibração | lista de float, RMS | — | — |
| S04 Status da máquina | OPERANDO, AGUARDANDO, MANUTENÇÃO, FALHA | MANUTENÇÃO | FALHA |
| S06 Barreira de segurança | booleano | — | desligada |
| S09 Rotação | inteiro, 0 a 3600 RPM | > 3200 | > 3400 |
| S05 Contador de peças | inteiro, peças | — | — |
| S07 Consumo de energia | float, 10 a 150 kW | — | — |
| S08 Umidade | float, 30 a 90 % | — | — |
| S10 Nível do reservatório | float, 0 a 100 % | < 25 | < 15 |

## Simulador

- Random walk: cada valor se aproxima de um alvo com um ruído pequeno.
- S04 só faz transições válidas (OPERANDO ⇄ AGUARDANDO e OPERANDO → FALHA → MANUTENÇÃO → AGUARDANDO).
- Rotação puxa temperatura, pressão, vibração e consumo; FALHA e MANUTENÇÃO zeram a rotação.
- Com a barreira desligada a máquina não opera; acima de 850 °C a chance de FALHA aumenta.
- Cenários: `overheat` (falha de refrigeração) e `safety-breach` (barreira desligada), por
  `--scenario` ou pela variável `SCENARIO`.
- Se o banco cair, registra o erro no log e reconecta sem parar.

## Painel

![Histórico com os oito gráficos sincronizados](docs/historico.png)

Componentes reutilizáveis em `frontend/src/components`, configurados por props. O visual de cada
card vem do tipo do sensor no catálogo da API. Gráficos com ECharts.

## API

Swagger em http://localhost:8000/docs (botão **Authorize** com `operador` / `teste123`).

| Rota | Retorna |
|---|---|
| `GET /api/readings` | Histórico com filtros `sensor`, `level`, `from`, `to` e `limit` |
| `GET /api/readings/latest` | Última leitura de cada sensor |
| `GET /api/readings/summary` | Média, máximo e pior nível por intervalo |
| `GET /api/stream` | Leituras em tempo real (SSE) |
| `GET /api/alerts` | Leituras em ATENÇÃO ou CRÍTICO |
| `GET /api/sensors` | Catálogo de sensores e regras |
| `GET /api/health` | Estado da API e do banco |
| `POST /api/auth/login` | Token JWT |

Rotas de dados exigem login (401 sem token). Parâmetros inválidos retornam 422 e, com o banco
fora do ar, 503.

## Testes

```bash
python -m venv .venv && source .venv/bin/activate   # Windows: .venv\Scripts\activate
pip install -e ./core -r api/requirements-dev.txt -r simulator/requirements-dev.txt
pytest core
cd api && pytest && cd ..
cd simulator && pytest && cd ..
cd frontend && npm ci && npm run lint && npm run build
```

No PowerShell, troque `&&` por `;`. O CI roda essas mesmas etapas a cada push.

## Decisões técnicas

- **SSE em vez de WebSocket:** o painel só recebe dados; SSE é HTTP comum e reconecta sozinho.
- **Agregação no MongoDB:** janelas longas chegam ao painel com no máximo 300 pontos por sensor.
- **Índices** em `(sensor_id, timestamp)`, `(level, timestamp)` e `timestamp`, um por tipo de consulta.
- **JWT em cookie httpOnly** para o painel (o `EventSource` não envia cabeçalhos) e em
  `Authorization: Bearer` para Swagger e curl.
- **Visual:** tema escuro, cor forte só em alerta e nível sempre com forma e texto.
