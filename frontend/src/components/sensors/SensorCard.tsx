import type { Reading, Sensor } from '../../api/types'
import { formatAgo } from '../../utils/format'
import { displayLevel, type SensorPeriod } from '../../utils/sensors'
import { LevelBadge } from '../ui/LevelBadge'
import { BooleanReading } from './BooleanReading'
import { CompactReading } from './CompactReading'
import { MachineStatus } from './MachineStatus'
import { NumericReading } from './NumericReading'
import './SensorCard.css'

const STALE_AFTER_MS = 10_000

interface SensorCardProps {
  sensor: Sensor
  reading?: Reading
  period?: SensorPeriod
  now: number
  compact?: boolean
}

export interface CardContentProps {
  sensor: Sensor
  reading: Reading
  period?: SensorPeriod
  now: number
}

/** Moldura comum a todos os sensores; o conteúdo depende do tipo do sensor no catálogo. */
export function SensorCard({ sensor, reading, period, now, compact = false }: SensorCardProps) {
  const variant = compact ? ' sensor-card--compact' : ''

  if (!reading) {
    return (
      <article className={`sensor-card sensor-card--empty${variant}`}>
        <CardHeader sensor={sensor} />
        <p className="sensor-card__meta">Aguardando a primeira leitura…</p>
      </article>
    )
  }

  const readAt = Date.parse(reading.timestamp)
  return (
    <article className={`sensor-card sensor-card--${reading.level.toLowerCase()}${variant}`}>
      <CardHeader sensor={sensor} reading={reading} />
      {compact ? (
        <CompactReading sensor={sensor} reading={reading} period={period} now={now} />
      ) : (
        <CardContent sensor={sensor} reading={reading} period={period} now={now} />
      )}
      {now - readAt > STALE_AFTER_MS && <p className="sensor-card__stale">Sem dados novos {formatAgo(readAt, now)}</p>}
    </article>
  )
}

function CardContent(props: CardContentProps) {
  switch (props.sensor.kind) {
    case 'float':
    case 'integer':
    case 'float_list':
      return <NumericReading {...props} />
    case 'boolean':
      return <BooleanReading {...props} />
    case 'text':
      return <MachineStatus {...props} />
  }
}

function CardHeader({ sensor, reading }: { sensor: Sensor; reading?: Reading }) {
  return (
    <header className="sensor-card__header">
      <h3>{sensor.name}</h3>
      <span className="sensor-card__id">{sensor.id}</span>
      {reading && <LevelBadge level={displayLevel(sensor, reading.level)} />}
    </header>
  )
}
