import type { ReadingValue, Sensor } from '../api/types'

const decimal = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })
const precise = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const integer = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 0 })
const time = new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
const dateTime = new Intl.DateTimeFormat('pt-BR', {
  day: '2-digit',
  month: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
})

export function formatNumber(value: number, sensor: Pick<Sensor, 'kind'>): string {
  if (sensor.kind === 'integer') return integer.format(value)
  if (sensor.kind === 'float_list') return precise.format(value)
  return decimal.format(value)
}

export function average(values: number[]): number {
  return values.reduce((sum, value) => sum + value, 0) / values.length
}

/** Valor principal exibido no card, sem a unidade. */
export function formatValue(sensor: Sensor, value: ReadingValue): string {
  if (Array.isArray(value)) return formatNumber(average(value), sensor)
  if (typeof value === 'number') return formatNumber(value, sensor)
  if (typeof value === 'boolean') return value ? 'Ligada' : 'Desligada'
  return capitalize(value)
}

/** Valor com unidade, para tabelas e listas. */
export function formatValueWithUnit(sensor: Sensor, value: ReadingValue): string {
  if (Array.isArray(value)) return `${value.map((v) => formatNumber(v, sensor)).join(' · ')} ${sensor.unit}`
  if (typeof value === 'number') return `${formatNumber(value, sensor)} ${sensor.unit}`
  return formatValue(sensor, value)
}

export function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1).toLowerCase()
}

export const formatTime = (iso: string | number) => time.format(new Date(iso))

export const formatDateTime = (iso: string | number) => dateTime.format(new Date(iso))

/** "desde 09:54:48 (5 min)" */
export const formatSince = (iso: string, nowMs: number) =>
  `desde ${formatTime(iso)} (${formatAgo(Date.parse(iso), nowMs).replace('há ', '')})`

export function formatAgo(fromMs: number, nowMs: number): string {
  const seconds = Math.max(0, Math.round((nowMs - fromMs) / 1000))
  if (seconds < 60) return `há ${seconds} s`
  const minutes = Math.round(seconds / 60)
  if (minutes < 60) return `há ${minutes} min`
  return `há ${Math.floor(minutes / 60)} h ${minutes % 60} min`
}
