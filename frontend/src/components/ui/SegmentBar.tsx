import { formatTime } from '../../utils/format'
import type { Segment } from '../../utils/segments'
import './SegmentBar.css'

interface SegmentBarProps {
  segments: Segment[]
  start: string
  end: string
  colorOf: (key: string) => string
  labelOf: (key: string) => string
  height?: number
}

/** Faixa horizontal no tempo: cada trecho com a cor do estado/nível daquele período. */
export function SegmentBar({ segments, start, end, colorOf, labelOf, height = 10 }: SegmentBarProps) {
  const startMs = Date.parse(start)
  const span = Date.parse(end) - startMs
  const percent = (ms: number) => Math.min(100, Math.max(0, ((ms - startMs) / span) * 100))

  return (
    <div className="segment-bar" style={{ height }}>
      {segments.map((segment) => (
        <span
          key={segment.from}
          style={{
            left: `${percent(segment.from)}%`,
            width: `${percent(segment.to) - percent(segment.from)}%`,
            background: colorOf(segment.key),
          }}
          title={`${labelOf(segment.key)} · ${formatTime(segment.from)} – ${formatTime(segment.to)}`}
        />
      ))}
    </div>
  )
}
