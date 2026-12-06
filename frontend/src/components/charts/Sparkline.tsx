import { useMemo } from 'react'
import { COLORS } from '../../utils/levels'
import type { ChartPoint, Limits } from '../../utils/sensors'
import { EChart } from './EChart'
import { limitPieces } from './options'

interface SparklineProps {
  points: ChartPoint[]
  limits?: Limits
  height?: number
  label: string
}

export function Sparkline({ points, limits = {}, height = 48, label }: SparklineProps) {
  const option = useMemo(() => {
    const pieces = limitPieces(limits)
    return {
      animation: false,
      grid: { left: 0, right: 0, top: 4, bottom: 2 },
      xAxis: { type: 'time', show: false },
      yAxis: { type: 'value', show: false, scale: true },
      visualMap: pieces ? { show: false, dimension: 1, pieces } : undefined,
      series: [
        {
          type: 'line',
          data: points,
          showSymbol: false,
          color: COLORS.series,
          lineStyle: { width: 1.8 },
          areaStyle: { opacity: 0.08 },
        },
      ],
    }
  }, [points, limits])

  return <EChart option={option} height={height} label={label} />
}
