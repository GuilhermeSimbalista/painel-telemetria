import { useMemo } from 'react'
import type { Reading, Sensor, SummaryPoint } from '../../api/types'
import { average, formatNumber, formatValue } from '../../utils/format'
import { describeState, isNumeric, limitsOf, toChartPoints } from '../../utils/sensors'
import { Sparkline } from '../charts/Sparkline'
import { LimitBar } from '../ui/LimitBar'
import type { CardContentProps } from './SensorCard'

/** Valor, uma nota curta e a barra da faixa (ou minigráfico, se o sensor não tiver faixa). */
export function CompactReading({ sensor, reading, period, now }: CardContentProps) {
  const limits = useMemo(() => limitsOf(sensor), [sensor])
  const points = period?.points
  const bucketSeconds = period?.bucketSeconds
  const chartPoints = useMemo(() => (points && bucketSeconds ? toChartPoints(points, bucketSeconds) : []), [points, bucketSeconds])

  const value = Array.isArray(reading.value) ? average(reading.value) : Number(reading.value)
  const range = sensor.min !== null && sensor.max !== null ? { min: sensor.min, max: sensor.max } : null

  return (
    <>
      <div className="sensor-card__row">
        <p className="sensor-card__value">
          {formatValue(sensor, reading.value)}
          {isNumeric(sensor) && <small>{sensor.unit}</small>}
        </p>
        <span className="sensor-card__meta">{compactNote(sensor, reading, points ?? [], period?.label, now)}</span>
      </div>
      {range && isNumeric(sensor) && <LimitBar value={value} {...range} limits={limits} level={reading.level} />}
      {!range && isNumeric(sensor) && period && (
        <div className="sensor-card__mini-chart">
          <Sparkline points={chartPoints} start={period.start} end={period.end} limits={limits} height={28} label={`Histórico de ${sensor.name}`} />
        </div>
      )}
    </>
  )
}

function compactNote(sensor: Sensor, reading: Reading, points: SummaryPoint[], periodLabel: string | undefined, now: number): string {
  if (reading.level !== 'NORMAL') return describeState(sensor, reading, points, now)
  if (sensor.min !== null && sensor.max !== null) {
    return `${sensor.min.toLocaleString('pt-BR')} – ${sensor.max.toLocaleString('pt-BR')} ${sensor.unit}`
  }
  const values = points.map((p) => p.avg).filter((v): v is number => v !== null)
  if (!periodLabel || values.length < 2) return ''
  const delta = values[values.length - 1] - values[0]
  return `${delta >= 0 ? '+' : '−'}${formatNumber(Math.abs(delta), sensor)} em ${periodLabel}`
}
