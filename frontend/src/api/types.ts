export type Level = 'NORMAL' | 'ATENCAO' | 'CRITICO'

export type SensorKind = 'float' | 'integer' | 'float_list' | 'text' | 'boolean'

export type ReadingValue = number | string | boolean | number[]

export interface AlertRule {
  op: '>' | '>=' | '<' | '<=' | '=='
  value: number | string | boolean
  level: Level
  message: string
}

export interface Sensor {
  id: string
  name: string
  kind: SensorKind
  unit: string
  min: number | null
  max: number | null
  options: string[]
  complementary: boolean
  rules: AlertRule[]
}

export interface Reading {
  sensor_id: string
  value: ReadingValue
  unit: string
  timestamp: string
  level: Level
  messages: string[]
}

export interface SummaryPoint {
  t: string
  avg: number | null
  max: number | null
  level: Level
  last: ReadingValue | null
}

export interface ReadingFilters {
  sensor?: string
  level?: Level
  from?: string
  to?: string
  limit: number
}

export interface Summary {
  start: string
  end: string
  bucket_seconds: number
  series: Record<string, SummaryPoint[]>
}

export interface Health {
  api: 'ok' | 'unavailable'
  database: 'ok' | 'unavailable' | 'unknown'
}

export interface User {
  username: string
}
