import type { SummaryPoint } from '../api/types'
import type { SensorPeriod } from './sensors'

export interface Segment {
  key: string
  from: number
  to: number
}

/** Junta intervalos vizinhos com a mesma chave; buracos sem dados ficam de fora. */
export function segmentsBy(points: SummaryPoint[], bucketSeconds: number, key: (p: SummaryPoint) => string): Segment[] {
  const bucketMs = bucketSeconds * 1000
  const segments: Segment[] = []
  for (const point of points) {
    const from = Date.parse(point.t)
    const value = key(point)
    const last = segments[segments.length - 1]
    if (last && last.key === value && from - last.to <= bucketMs) last.to = from + bucketMs
    else segments.push({ key: value, from, to: from + bucketMs })
  }
  return segments
}

/** Fração do tempo em cada chave (0 a 1). */
export function shareBy(points: SummaryPoint[], key: (p: SummaryPoint) => string): Map<string, number> {
  const counts = new Map<string, number>()
  for (const point of points) counts.set(key(point), (counts.get(key(point)) ?? 0) + 1)
  return new Map([...counts].map(([k, n]) => [k, n / points.length]))
}

/** Quantas vezes a condição passou de falsa para verdadeira. */
export function countEntries(points: SummaryPoint[], condition: (p: SummaryPoint) => boolean): number {
  let count = 0
  points.forEach((point, i) => {
    if (condition(point) && (i === 0 || !condition(points[i - 1]))) count++
  })
  return count
}

/** "em 15 min", ou "nos 12 min com dados" quando faltou leitura em parte do período. */
export function coverageLabel(points: SummaryPoint[], { bucketSeconds, start, end, label }: SensorPeriod): string {
  const covered = Math.round((points.length * bucketSeconds) / 60)
  const window = (Date.parse(end) - Date.parse(start)) / 60_000
  if (covered >= window * 0.95) return `em ${label}`
  return `nos ${covered < 60 ? `${covered} min` : `${Math.floor(covered / 60)} h ${covered % 60} min`} com dados`
}
