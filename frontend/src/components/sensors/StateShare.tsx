import type { Sensor } from '../../api/types'
import { formatValue } from '../../utils/format'
import { coverageLabel, shareBy } from '../../utils/segments'
import { stateColor, type SensorPeriod } from '../../utils/sensors'
import { ShareBar } from '../ui/ShareBar'

interface StateShareProps {
  sensor: Sensor
  period: SensorPeriod
  states: (string | boolean)[]
  note?: string
  className: string
}

/** Quanto do período o sensor ficou em cada estado; o destaque é o primeiro estado da lista. */
export function StateShare({ sensor, period, states, note, className }: StateShareProps) {
  const known = period.points.filter((p) => p.last !== null)
  if (known.length === 0) return null

  const shares = shareBy(known, (p) => String(p.last))
  const items = states.map((state) => ({
    key: String(state),
    label: formatValue(sensor, state),
    color: stateColor(sensor, state),
    share: shares.get(String(state)) ?? 0,
  }))
  const text = [`${items[0].label.toLowerCase()} ${coverageLabel(known, period)}`, note].filter(Boolean).join(' · ')

  return (
    <div className={className}>
      <ShareBar items={items} title={{ share: items[0].share, text }} />
    </div>
  )
}
