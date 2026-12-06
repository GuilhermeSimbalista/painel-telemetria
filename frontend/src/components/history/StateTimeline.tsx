import type { Level, SummaryPoint } from '../../api/types'
import { formatTime } from '../../utils/format'
import { LEVEL_LABEL } from '../../utils/levels'
import { segmentsBy } from '../../utils/segments'
import { SegmentBar } from '../ui/SegmentBar'
import './StateTimeline.css'

export interface TimelineRow {
  id: string
  label: string
  points: SummaryPoint[]
}

interface StateTimelineProps {
  rows: TimelineRow[]
  start: string
  end: string
  bucketSeconds: number
}

const LEVEL_COLOR: Record<Level, string> = {
  NORMAL: 'var(--track)',
  ATENCAO: 'var(--level-warning)',
  CRITICO: 'var(--level-critical)',
}

export function StateTimeline({ rows, start, end, bucketSeconds }: StateTimelineProps) {
  const startMs = Date.parse(start)
  const span = Date.parse(end) - startMs
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => startMs + span * f)

  return (
    <div className="timeline">
      {rows.map((row) => (
        <div className="timeline__row" key={row.id}>
          <span className="timeline__label">
            <b>{row.id}</b>
            {row.label}
          </span>
          <SegmentBar
            segments={segmentsBy(row.points, bucketSeconds, (p) => p.level)}
            start={start}
            end={end}
            colorOf={(level) => LEVEL_COLOR[level as Level]}
            labelOf={(level) => LEVEL_LABEL[level as Level]}
          />
        </div>
      ))}
      <div className="timeline__axis">
        {ticks.map((tick, index) => (
          <span key={tick}>{index === ticks.length - 1 ? 'agora' : formatTime(tick).slice(0, 5)}</span>
        ))}
      </div>
    </div>
  )
}
