export type Level = 'NORMAL' | 'ATENCAO' | 'CRITICO'

export type SensorKind = 'float' | 'integer' | 'float_list' | 'text' | 'boolean'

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
  rules: AlertRule[]
}

export interface Health {
  api: 'ok' | 'unavailable'
  database: 'ok' | 'unavailable' | 'unknown'
}
