import { capitalize, formatSince, formatTime } from '../../utils/format'
import { currentSince, stateColor } from '../../utils/sensors'
import type { CardContentProps } from './SensorCard'
import { StateShare } from './StateShare'
import './MachineStatus.css'

/** Estado atual de um sensor de status (ex.: S04) e quanto do período ficou em cada estado. */
export function MachineStatus({ sensor, reading, period, now }: CardContentProps) {
  const current = String(reading.value)
  const known = period?.points.filter((p) => p.last !== null) ?? []
  const since = currentSince(known, (p) => String(p.last) === current)

  return (
    <div className="machine-status">
      <div className="machine-status__headline">
        <span className="machine-status__dot" style={{ background: stateColor(sensor, current) }} />
        <p className="sensor-card__value">{capitalize(current)}</p>
      </div>
      <p className="sensor-card__meta">
        {since ? formatSince(since, now) : period ? `em todo o período (${period.label})` : `às ${formatTime(reading.timestamp)}`}
      </p>

      {period && sensor.options.length > 0 && (
        <StateShare className="machine-status__bottom" sensor={sensor} period={period} states={sensor.options} />
      )}
    </div>
  )
}
