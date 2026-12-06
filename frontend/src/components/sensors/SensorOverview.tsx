import type { Reading, Sensor, Summary } from '../../api/types'
import { SensorCard } from './SensorCard'
import './SensorOverview.css'

interface SensorOverviewProps {
  sensors: Sensor[]
  latest: Map<string, Reading>
  summary?: Summary
  rangeLabel: string
  now: number
}

/** Visão geral: sensores principais em cards grandes e os opcionais numa faixa compacta. */
export function SensorOverview({ sensors, latest, summary, rangeLabel, now }: SensorOverviewProps) {
  const main = sensors.filter((s) => !s.complementary)
  const extra = sensors.filter((s) => s.complementary)

  const card = (sensor: Sensor, compact: boolean) => (
    <SensorCard
      key={sensor.id}
      sensor={sensor}
      reading={latest.get(sensor.id)}
      period={
        summary && {
          points: summary.series[sensor.id] ?? [],
          start: summary.start,
          end: summary.end,
          bucketSeconds: summary.bucket_seconds,
          label: rangeLabel,
        }
      }
      now={now}
      compact={compact}
    />
  )

  return (
    <div className="sensor-overview">
      <div className="sensor-overview__main">{main.map((s) => card(s, false))}</div>
      {extra.length > 0 && (
        <section className="sensor-overview__extra" aria-label="Sensores complementares">
          <h2>Sensores complementares</h2>
          <div className="sensor-overview__compact">{extra.map((s) => card(s, true))}</div>
        </section>
      )}
    </div>
  )
}
