import type { Level } from '../../api/types'
import type { Limits } from '../../utils/sensors'
import './LimitBar.css'

interface LimitBarProps {
  value: number
  min: number
  max: number
  limits: Limits
  level: Level
}

export function LimitBar({ value, min, max, limits, level }: LimitBarProps) {
  const percent = (n: number) => `${Math.min(100, Math.max(0, ((n - min) / (max - min)) * 100))}%`
  return (
    <div className={`limit-bar limit-bar--${level.toLowerCase()}`} aria-hidden="true">
      <span className="limit-bar__fill" style={{ width: percent(value) }} />
      {limits.warn !== undefined && <span className="limit-bar__mark limit-bar__mark--warn" style={{ left: percent(limits.warn) }} />}
      {limits.crit !== undefined && <span className="limit-bar__mark limit-bar__mark--crit" style={{ left: percent(limits.crit) }} />}
      {limits.lowWarn !== undefined && <span className="limit-bar__mark limit-bar__mark--warn" style={{ left: percent(limits.lowWarn) }} />}
      {limits.lowCrit !== undefined && <span className="limit-bar__mark limit-bar__mark--crit" style={{ left: percent(limits.lowCrit) }} />}
    </div>
  )
}
