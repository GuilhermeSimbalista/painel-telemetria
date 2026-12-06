import { useState } from 'react'
import { TIME_RANGES, useDashboardData, useNow } from './api/hooks'
import type { User } from './api/types'
import { UserMenu } from './components/auth/UserMenu'
import { HistoryCharts } from './components/history/HistoryCharts'
import { ReadingsTable } from './components/history/ReadingsTable'
import { StateTimeline } from './components/history/StateTimeline'
import { SensorOverview } from './components/sensors/SensorOverview'
import { AlertBanner } from './components/status/AlertBanner'
import { ConnectionBanner } from './components/status/ConnectionBanner'
import { ConnectionStatus } from './components/status/ConnectionStatus'
import { Panel } from './components/ui/Panel'
import { SegmentedControl } from './components/ui/SegmentedControl'
import { hasAlerts } from './utils/sensors'

export function Dashboard({ user }: { user: User }) {
  const [minutes, setMinutes] = useState(TIME_RANGES[0].minutes)
  const range = TIME_RANGES.find((r) => r.minutes === minutes)!
  const { sensors, latest, summary, updatedAt, isLoading, error } = useDashboardData(range)
  const now = useNow()

  return (
    <div className="app">
      <header className="app__header">
        <h1>Painel de Telemetria</h1>
        <span className="app__subtitle">Linha de produção</span>
        <div className="app__tools">
          <ConnectionStatus />
          <UserMenu user={user} />
        </div>
      </header>

      <ConnectionBanner lastDataAt={updatedAt} />

      {isLoading && <p className="muted">Carregando sensores…</p>}
      {error && <p className="muted">Não foi possível carregar o catálogo de sensores. Tentando novamente…</p>}

      {sensors.length > 0 && (
        <main className="stack">
          <AlertBanner sensors={sensors} latest={latest} summary={summary} now={now} />

          <Panel
            title="Estados no período"
            subtitle="pior nível de cada intervalo"
            actions={
              <SegmentedControl
                label="Período"
                options={TIME_RANGES.map((r) => ({ value: r.minutes, label: r.label }))}
                value={minutes}
                onChange={setMinutes}
              />
            }
          >
            {summary && (
              <StateTimeline
                rows={sensors.filter(hasAlerts).map((s) => ({ id: s.id, label: s.name, points: summary.series[s.id] ?? [] }))}
                start={summary.start}
                end={summary.end}
                bucketSeconds={summary.bucket_seconds}
              />
            )}
          </Panel>

          <SensorOverview sensors={sensors} latest={latest} summary={summary} rangeLabel={range.label} now={now} />
          {summary && <HistoryCharts sensors={sensors} summary={summary} />}
          <ReadingsTable sensors={sensors} />
        </main>
      )}
    </div>
  )
}
