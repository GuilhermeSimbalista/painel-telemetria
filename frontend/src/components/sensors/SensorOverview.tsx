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

/** Grade de cards: a visão geral de todos os sensores de uma vez. */
export function SensorOverview({ sensors, latest, summary, rangeLabel, now }: SensorOverviewProps) {
  return (
    <div className="sensor-overview">
      {sensors.map((sensor) => (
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
        />
      ))}
    </div>
  )
}
