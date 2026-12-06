import type { Reading, Sensor, Summary } from '../../api/types'
import { formatAgo, formatTime, formatValueWithUnit } from '../../utils/format'
import { LEVEL_LABEL, SEVERITY } from '../../utils/levels'
import { currentSince } from '../../utils/sensors'
import { LevelBadge } from '../ui/LevelBadge'
import './AlertBanner.css'

interface AlertBannerProps {
  sensors: Sensor[]
  latest: Map<string, Reading>
  summary?: Summary
  now: number
}

/** Resumo dos alertas ativos: o pior primeiro, com há quanto tempo ele começou. */
export function AlertBanner({ sensors, latest, summary, now }: AlertBannerProps) {
  const active = sensors
    .map((sensor) => ({ sensor, reading: latest.get(sensor.id) }))
    .filter((item): item is { sensor: Sensor; reading: Reading } => !!item.reading && item.reading.level !== 'NORMAL')
    .sort((a, b) => SEVERITY[b.reading.level] - SEVERITY[a.reading.level])

  if (active.length === 0) {
    return (
      <div className="alert-banner alert-banner--normal" role="status">
        <LevelBadge level="NORMAL" />
        <span>Todos os sensores dentro dos limites</span>
      </div>
    )
  }

  const [{ sensor, reading }] = active
  const since = summary ? currentSince(summary.series[sensor.id] ?? [], (p) => p.level === reading.level) : null
  const counts = (['CRITICO', 'ATENCAO'] as const)
    .map((level) => [level, active.filter((item) => item.reading.level === level).length] as const)
    .filter(([, count]) => count > 0)
    .map(([level, count]) => `${count} ${LEVEL_LABEL[level].toLowerCase()}`)

  return (
    <div className={`alert-banner alert-banner--${reading.level.toLowerCase()}`} role="alert">
      <LevelBadge level={reading.level} />
      <strong>
        {sensor.id} {sensor.name} em {formatValueWithUnit(sensor, reading.value)}
      </strong>
      <span className="alert-banner__message">
        {reading.messages[reading.messages.length - 1]}
        {since && ` desde ${formatTime(since)}`}
      </span>
      <span className="alert-banner__meta">
        {since && `${formatAgo(Date.parse(since), now)} · `}
        {counts.join(' · ')}
      </span>
    </div>
  )
}
