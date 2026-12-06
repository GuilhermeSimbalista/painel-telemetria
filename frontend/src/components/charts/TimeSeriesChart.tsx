import { useMemo } from 'react'
import { formatDateTime, formatTime } from '../../utils/format'
import { COLORS, FONT_FAMILY } from '../../utils/levels'
import type { ChartPoint, Limits } from '../../utils/sensors'
import { EChart } from './EChart'
import { formatAxisNumber, limitLines, limitPieces, tooltipStyle } from './options'

export interface ChartSeries {
  name: string
  points: ChartPoint[]
}

interface TooltipParam {
  marker: string
  seriesName: string
  value: ChartPoint
}

interface TimeSeriesChartProps {
  series: ChartSeries[]
  unit: string
  start: string
  end: string
  height: number
  limits?: Limits
  formatValue: (value: number) => string
  compact?: boolean
  group?: string
  label: string
}

export function TimeSeriesChart({ series, unit, start, end, height, limits = {}, formatValue, compact = false, group, label }: TimeSeriesChartProps) {
  const option = useMemo(() => {
    const pieces = series.length === 1 ? limitPieces(limits) : null
    const top = limits.crit ?? limits.warn
    const bottom = limits.lowCrit ?? limits.lowWarn
    const lines = limitLines(limits)
    const fontSize = compact ? 10 : 11
    return {
      animationDurationUpdate: 300,
      textStyle: { fontFamily: FONT_FAMILY },
      grid: compact ? { left: 40, right: 10, top: 10, bottom: 22 } : { left: 52, right: 20, top: 20, bottom: 28 },
      tooltip: compact
        ? {
            trigger: 'axis',
            confine: true,
            ...tooltipStyle,
            padding: [3, 8],
            position: (_: unknown, __: unknown, ___: unknown, ____: unknown, size: { viewSize: number[]; contentSize: number[] }) => [
              size.viewSize[0] - size.contentSize[0] - 6,
              4,
            ],
            formatter: (params: TooltipParam[]) =>
              `${formatTime(params[0].value[0])} · ${params.map((p) => (p.value[1] == null ? 'sem dados' : `${formatValue(p.value[1])} ${unit}`)).join(' · ')}`,
          }
        : {
            trigger: 'axis',
            ...tooltipStyle,
            formatter: (params: TooltipParam[]) =>
              [
                `<div style="color:${COLORS.muted};margin-bottom:4px">${formatDateTime(params[0].value[0])}</div>`,
                ...params.map(
                  (p) =>
                    `${p.marker} ${p.seriesName} <b style="margin-left:12px;float:right">${p.value[1] == null ? 'sem dados' : `${formatValue(p.value[1])} ${unit}`}</b>`,
                ),
              ].join('<br>'),
          },
      dataZoom: compact ? undefined : [{ type: 'inside', filterMode: 'none' }],
      xAxis: {
        type: 'time',
        min: start,
        max: end,
        axisLine: { lineStyle: { color: COLORS.track } },
        axisTick: { show: false },
        axisLabel: { color: COLORS.faint, fontSize, hideOverlap: true, formatter: '{HH}:{mm}' },
        splitLine: { show: false },
      },
      yAxis: {
        type: 'value',
        scale: true,
        min: bottom === undefined ? undefined : ({ min }: { min: number }) => Math.min(min, bottom * 0.96),
        max: top === undefined ? undefined : ({ max }: { max: number }) => Math.max(max, top * 1.04),
        axisLabel: { color: COLORS.faint, fontSize, formatter: formatAxisNumber },
        splitLine: { lineStyle: { color: COLORS.grid } },
      },
      visualMap: pieces ? { show: false, dimension: 1, seriesIndex: 0, pieces } : undefined,
      series: series.map((item, index) => ({
        type: 'line',
        name: item.name,
        data: item.points,
        showSymbol: false,
        color: COLORS.seriesAlt[index] ?? COLORS.series,
        lineStyle: { width: index === 0 ? 2 : 1.5 },
        areaStyle: index === 0 ? { opacity: 0.05 } : undefined,
        markLine: index === 0 ? { symbol: 'none', silent: true, data: lines } : undefined,
      })),
    }
  }, [series, unit, start, end, limits, formatValue, compact])

  return <EChart option={option} height={height} group={group} label={label} />
}
