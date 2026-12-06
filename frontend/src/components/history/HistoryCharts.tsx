import type { Sensor, Summary } from '../../api/types'
import { isNumeric, limitsOf } from '../../utils/sensors'
import { Panel } from '../ui/Panel'
import { SensorHistoryChart } from './SensorHistoryChart'
import './HistoryCharts.css'

interface HistoryChartsProps {
  sensors: Sensor[]
  summary: Summary
}

/** Um gráfico de histórico para cada sensor numérico do catálogo. */
export function HistoryCharts({ sensors, summary }: HistoryChartsProps) {
  return (
    <div className="history-charts">
      {sensors.filter(isNumeric).map((sensor) => {
        const limits = limitsOf(sensor)
        return (
          <Panel
            key={sensor.id}
            title={sensor.name}
            subtitle={`${sensor.id} · ${sensor.unit}`}
            actions={
              <>
                {limits.warn !== undefined && <span className="limit-legend limit-legend--warn">Atenção {limits.warn}</span>}
                {limits.crit !== undefined && <span className="limit-legend limit-legend--crit">Crítico {limits.crit}</span>}
              </>
            }
          >
            <SensorHistoryChart sensor={sensor} summary={summary} height={280} />
          </Panel>
        )
      })}
    </div>
  )
}
