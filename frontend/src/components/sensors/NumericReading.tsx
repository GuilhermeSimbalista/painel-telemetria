import { useMemo } from 'react'
import type { Reading, Sensor } from '../../api/types'
import { average, formatNumber, formatTime, formatValue } from '../../utils/format'
import { LEVEL_LABEL } from '../../utils/levels'
import { describeState, lastAlert, limitsOf, toChartPoints, type SensorPeriod } from '../../utils/sensors'
import { Gauge } from '../charts/Gauge'
import { Sparkline } from '../charts/Sparkline'
import { LimitBar } from '../ui/LimitBar'
import type { CardContentProps } from './SensorCard'

/** Valor numérico: gauge para float com faixa, barra de limites para os demais com faixa e minigráfico do período. */
export function NumericReading({ sensor, reading, period, now }: CardContentProps) {
  const limits = useMemo(() => limitsOf(sensor), [sensor])
  const points = period?.points
  const bucketSeconds = period?.bucketSeconds
  const chartPoints = useMemo(() => (points && bucketSeconds ? toChartPoints(points, bucketSeconds) : []), [points, bucketSeconds])

  const value = Array.isArray(reading.value) ? average(reading.value) : Number(reading.value)
  const range = sensor.min !== null && sensor.max !== null ? { min: sensor.min, max: sensor.max } : null
  const showGauge = range && sensor.kind === 'float'

  return (
    <>
      <div className="sensor-card__body">
        {showGauge && <Gauge value={value} {...range} limits={limits} level={reading.level} label={`Gauge de ${sensor.name}`} />}
        <div className="sensor-card__reading">
          <p className="sensor-card__value">
            {formatValue(sensor, reading.value)}
            <small>{sensor.unit}</small>
          </p>
          <p className="sensor-card__meta">{describeState(sensor, reading, points ?? [], now)}</p>
          {period && <p className="sensor-card__meta sensor-card__meta--faint">{describeContext(sensor, reading, period)}</p>}
        </div>
      </div>

      {range && !showGauge && <LimitBar value={value} {...range} limits={limits} level={reading.level} />}
      {period && (
        <div className="sensor-card__footer sensor-card__footer--flush">
          <Sparkline points={chartPoints} start={period.start} end={period.end} limits={limits} label={`Histórico de ${sensor.name}`} />
        </div>
      )}
    </>
  )
}

function describeContext(sensor: Sensor, reading: Reading, { points, label }: SensorPeriod): string {
  const last = reading.level === 'NORMAL' ? lastAlert(points) : null
  if (last) return `último ${LEVEL_LABEL[last.level].toLowerCase()} às ${formatTime(last.t)}`

  const values = points.map((p) => p.avg).filter((v): v is number => v !== null)
  if (values.length < 2) return `sem alertas em ${label}`
  const delta = values[values.length - 1] - values[0]
  const sign = delta > 0 ? '+' : delta < 0 ? '−' : '±'
  return `${sign}${formatNumber(Math.abs(delta), sensor)} ${sensor.unit} em ${label}`
}
