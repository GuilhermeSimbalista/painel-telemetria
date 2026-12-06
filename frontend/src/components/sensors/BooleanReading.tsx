import { formatValue } from '../../utils/format'
import { countEntries } from '../../utils/segments'
import { describeState } from '../../utils/sensors'
import type { CardContentProps } from './SensorCard'
import { StateShare } from './StateShare'

/** Estado ligado/desligado (ex.: barreira) e quanto do período ficou em cada um. */
export function BooleanReading({ sensor, reading, period, now }: CardContentProps) {
  const alerts = period ? countEntries(period.points, (p) => p.level !== 'NORMAL') : 0

  return (
    <>
      <div className="sensor-card__body">
        <div className="sensor-card__reading">
          <p className="sensor-card__value">{formatValue(sensor, reading.value)}</p>
          <p className="sensor-card__meta">{describeState(sensor, reading, period?.points ?? [], now)}</p>
        </div>
      </div>
      {period && (
        <StateShare
          className="sensor-card__footer sensor-card__footer--share"
          sensor={sensor}
          period={period}
          states={[true, false]}
          note={`${alerts} ${alerts === 1 ? 'alerta' : 'alertas'}`}
        />
      )}
    </>
  )
}
