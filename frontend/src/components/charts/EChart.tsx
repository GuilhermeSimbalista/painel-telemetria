import { GaugeChart, LineChart } from 'echarts/charts'
import {
  DataZoomComponent,
  GridComponent,
  MarkLineComponent,
  TooltipComponent,
  VisualMapComponent,
} from 'echarts/components'
import * as echarts from 'echarts/core'
import { CanvasRenderer } from 'echarts/renderers'
import { useEffect, useRef } from 'react'

echarts.use([
  GaugeChart,
  LineChart,
  DataZoomComponent,
  GridComponent,
  MarkLineComponent,
  TooltipComponent,
  VisualMapComponent,
  CanvasRenderer,
])

export type ChartOption = echarts.EChartsCoreOption

interface EChartProps {
  option: ChartOption
  height: number | string
  group?: string
  label?: string
}

export function EChart({ option, height, group, label }: EChartProps) {
  const container = useRef<HTMLDivElement>(null)
  const chart = useRef<echarts.ECharts | null>(null)

  useEffect(() => {
    const instance = echarts.init(container.current!)
    chart.current = instance
    const observer = new ResizeObserver(() => instance.resize())
    observer.observe(container.current!)
    return () => {
      observer.disconnect()
      instance.dispose()
      chart.current = null
    }
  }, [])

  useEffect(() => {
    if (!chart.current || !group) return
    chart.current.group = group
    echarts.connect(group)
  }, [group])

  const seriesKey = useRef('')
  useEffect(() => {
    const names = (option.series as { name?: string }[] | undefined)?.map((s) => s.name).join('|') ?? ''
    const changed = names !== seriesKey.current
    seriesKey.current = names
    chart.current?.setOption(option, changed ? { replaceMerge: ['series'] } : undefined)
  }, [option])

  return <div ref={container} style={{ height, width: '100%' }} role="img" aria-label={label} />
}
