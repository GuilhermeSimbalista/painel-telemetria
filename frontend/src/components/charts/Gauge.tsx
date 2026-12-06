import { useMemo } from 'react'
import type { Level } from '../../api/types'
import { COLORS } from '../../utils/levels'
import type { Limits } from '../../utils/sensors'
import { EChart } from './EChart'

interface GaugeProps {
  value: number
  min: number
  max: number
  limits: Limits
  level: Level
  size?: number
  label: string
}

const ARC = { startAngle: 220, endAngle: -40, center: ['50%', '55%'] }
const HIDDEN = { show: false }

export function Gauge({ value, min, max, limits, level, size = 132, label }: GaugeProps) {
  const option = useMemo(() => {
    const fraction = (limit?: number) => (limit === undefined ? 1 : (limit - min) / (max - min))
    const zones: [number, string][] = []
    if (limits.lowCrit !== undefined) zones.push([fraction(limits.lowCrit), COLORS.level.CRITICO])
    if (limits.lowWarn !== undefined) zones.push([fraction(limits.lowWarn), COLORS.level.ATENCAO])
    zones.push([fraction(limits.warn ?? limits.crit), COLORS.track])
    if (limits.warn !== undefined) zones.push([fraction(limits.crit), COLORS.level.ATENCAO])
    if (limits.crit !== undefined) zones.push([1, COLORS.level.CRITICO])

    const base = { type: 'gauge', ...ARC, min, max, pointer: HIDDEN, axisTick: HIDDEN, splitLine: HIDDEN, axisLabel: HIDDEN, detail: HIDDEN, title: HIDDEN, anchor: HIDDEN }
    return {
      animationDurationUpdate: 400,
      series: [
        {
          ...base,
          radius: '86%',
          progress: { show: true, width: 10, roundCap: true, itemStyle: { color: level === 'NORMAL' ? COLORS.series : COLORS.level[level] } },
          axisLine: { roundCap: true, lineStyle: { width: 10, color: [[1, COLORS.track]] } },
          data: [{ value: Math.min(Math.max(value, min), max) }],
        },
        { ...base, radius: '100%', axisLine: { lineStyle: { width: 3, color: zones } }, data: [] },
      ],
    }
  }, [value, min, max, limits, level])

  return (
    <div style={{ width: size, flex: 'none' }}>
      <EChart option={option} height={size * 0.82} label={label} />
    </div>
  )
}
