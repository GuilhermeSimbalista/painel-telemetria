import { useState } from 'react'
import type { Sensor, Summary } from '../../api/types'
import { isNumeric, limitsOf, type Limits } from '../../utils/sensors'
import { Panel } from '../ui/Panel'
import { SegmentedControl } from '../ui/SegmentedControl'
import { SensorHistoryChart } from './SensorHistoryChart'
import './HistoryCharts.css'

const ALL = 'all'

interface HistoryChartsProps {
  sensors: Sensor[]
  summary: Summary
}

export function HistoryCharts({ sensors, summary }: HistoryChartsProps) {
  const numeric = sensors.filter(isNumeric)
  const [tab, setTab] = useState(ALL)
  const selected = numeric.find((s) => s.id === tab)

  const tabs = [{ value: ALL, label: 'Todos' }, ...numeric.map((s) => ({ value: s.id, label: s.name }))]

  return (
    <Panel
      className="panel--history"
      title="Histórico"
      actions={<SegmentedControl label="Gráfico exibido" options={tabs} value={tab} onChange={setTab} />}
    >
      {selected ? (
        <div className="history-detail">
          <div className="history-detail__header">
            <b>{selected.name}</b>
            <span>
              {selected.id} · {selected.unit}
            </span>
            <LimitLegend limits={limitsOf(selected)} />
          </div>
          <SensorHistoryChart sensor={selected} summary={summary} height={320} />
        </div>
      ) : (
        <div className="history-overview">
          {numeric.map((sensor) => (
            <div key={sensor.id} className="history-overview__item" onClick={() => setTab(sensor.id)}>
              <button type="button" className="history-overview__title">
                <b>{sensor.name}</b>
                <span>
                  {sensor.id} · {sensor.unit}
                </span>
              </button>
              <SensorHistoryChart sensor={sensor} summary={summary} height={150} compact group="history-overview" />
            </div>
          ))}
        </div>
      )}
    </Panel>
  )
}

function LimitLegend({ limits }: { limits: Limits }) {
  return (
    <span className="history-detail__legend">
      {limits.warn !== undefined && <span className="limit-legend limit-legend--warn">Atenção {limits.warn}</span>}
      {limits.crit !== undefined && <span className="limit-legend limit-legend--crit">Crítico {limits.crit}</span>}
      {limits.lowWarn !== undefined && <span className="limit-legend limit-legend--warn">Atenção &lt; {limits.lowWarn}</span>}
      {limits.lowCrit !== undefined && <span className="limit-legend limit-legend--crit">Crítico &lt; {limits.lowCrit}</span>}
    </span>
  )
}
