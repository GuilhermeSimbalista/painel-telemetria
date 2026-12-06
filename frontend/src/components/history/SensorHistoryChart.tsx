import { useCallback, useMemo } from 'react'
import type { Sensor, Summary } from '../../api/types'
import { formatNumber } from '../../utils/format'
import { limitsOf, toChartPoints } from '../../utils/sensors'
import { TimeSeriesChart, type ChartSeries } from '../charts/TimeSeriesChart'

interface SensorHistoryChartProps {
  sensor: Sensor
  summary: Summary
  height: number
  compact?: boolean
  group?: string
}

/** Histórico de um sensor numérico; listas (vibração) mostram média e pico entre os eixos. */
export function SensorHistoryChart({ sensor, summary, height, compact, group }: SensorHistoryChartProps) {
  const limits = useMemo(() => limitsOf(sensor), [sensor])

  const series = useMemo<ChartSeries[]>(() => {
    const points = summary.series[sensor.id] ?? []
    const avg = toChartPoints(points, summary.bucket_seconds, 'avg')
    if (sensor.kind !== 'float_list') return [{ name: sensor.name, points: avg }]
    return [
      { name: 'Média dos eixos', points: avg },
      { name: 'Pico', points: toChartPoints(points, summary.bucket_seconds, 'max') },
    ]
  }, [summary, sensor])

  const format = useCallback((value: number) => formatNumber(value, sensor), [sensor])

  return (
    <TimeSeriesChart
      series={series}
      unit={sensor.unit}
      start={summary.start}
      end={summary.end}
      height={height}
      limits={limits}
      formatValue={format}
      compact={compact}
      group={group}
      label={`Histórico de ${sensor.name}`}
    />
  )
}
