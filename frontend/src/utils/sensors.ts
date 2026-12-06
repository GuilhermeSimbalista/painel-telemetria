import type { Level, Reading, Sensor, SummaryPoint } from '../api/types'
import { formatNumber, formatSince, formatTime } from './format'
import { COLORS, LEVEL_LABEL } from './levels'

const NEUTRAL_STATES = ['#D5D8DC', '#6C7078', '#45494F']

/** Nível de um estado conforme as regras "==" do catálogo (ex.: FALHA ou barreira false = crítico). */
export function stateLevel(sensor: Sensor, value: string | boolean): Level {
  return sensor.rules.find((r) => r.op === '==' && r.value === value)?.level ?? 'NORMAL'
}

/** Estados com alerta usam a cor do nível; os normais, tons neutros na ordem do catálogo. */
export function stateColor(sensor: Sensor, value: string | boolean): string {
  const level = stateLevel(sensor, value)
  if (level !== 'NORMAL') return COLORS.level[level]
  const neutral = sensor.options.filter((o) => stateLevel(sensor, o) === 'NORMAL')
  return NEUTRAL_STATES[Math.max(0, neutral.indexOf(String(value)))] ?? NEUTRAL_STATES[0]
}

export interface Limits {
  warn?: number
  crit?: number
  lowWarn?: number
  lowCrit?: number
}

export function limitsOf(sensor: Sensor): Limits {
  const limits: Limits = {}
  for (const rule of sensor.rules) {
    if (typeof rule.value !== 'number') continue
    const above = rule.op === '>' || rule.op === '>='
    const below = rule.op === '<' || rule.op === '<='
    if (above && rule.level === 'ATENCAO') limits.warn = rule.value
    if (above && rule.level === 'CRITICO') limits.crit = rule.value
    if (below && rule.level === 'ATENCAO') limits.lowWarn = rule.value
    if (below && rule.level === 'CRITICO') limits.lowCrit = rule.value
  }
  return limits
}

/** Recorte do resumo de um sensor na janela escolhida no painel. */
export interface SensorPeriod {
  points: SummaryPoint[]
  start: string
  end: string
  bucketSeconds: number
  label: string
}

export const isNumeric = (sensor: Sensor) =>
  sensor.kind === 'float' || sensor.kind === 'integer' || sensor.kind === 'float_list'

export const hasAlerts = (sensor: Sensor) => sensor.rules.length > 0

/** Sensor sem regras de alerta (ex.: vibração) aparece como informativo, sem nível. */
export const displayLevel = (sensor: Sensor, level: Level): Level | null => (hasAlerts(sensor) ? level : null)

/** Início do trecho final em que a condição vale, ou null se ela cobre a janela inteira. */
export function currentSince(points: SummaryPoint[], matches: (p: SummaryPoint) => boolean): string | null {
  let since: string | null = null
  for (let i = points.length - 1; i >= 0; i--) {
    if (!matches(points[i])) return since
    since = points[i].t
  }
  return null
}

/** Última vez que o sensor esteve fora do normal dentro da janela. */
export function lastAlert(points: SummaryPoint[]): SummaryPoint | null {
  for (let i = points.length - 1; i >= 0; i--) {
    if (points[i].level !== 'NORMAL') return points[i]
  }
  return null
}

export type ChartPoint = [string, number | null]

/** Série para gráficos; um buraco nos dados vira null para a linha não ligar a queda. */
export function toChartPoints(points: SummaryPoint[], bucketSeconds: number, field: 'avg' | 'max' = 'avg'): ChartPoint[] {
  const result: ChartPoint[] = []
  let previous = 0
  for (const point of points) {
    const time = Date.parse(point.t)
    if (previous && time - previous > bucketSeconds * 2000) result.push([new Date(previous + bucketSeconds * 1000).toISOString(), null])
    result.push([point.t, point[field]])
    previous = time
  }
  return result
}

/** Linha de contexto do card: há quanto tempo o sensor está no nível atual. */
export function describeState(sensor: Sensor, reading: Reading, points: SummaryPoint[], now: number): string {
  if (!hasAlerts(sensor)) {
    return Array.isArray(reading.value) ? reading.value.map((v) => formatNumber(v, sensor)).join(' · ') : `às ${formatTime(reading.timestamp)}`
  }
  const since = currentSince(points, (p) => p.level === reading.level)
  const label = LEVEL_LABEL[reading.level].toLowerCase()
  return since ? `${label} ${formatSince(since, now)}` : `${label} em todo o período`
}
