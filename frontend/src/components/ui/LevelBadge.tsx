import type { Level } from '../../api/types'
import { LEVEL_LABEL } from '../../utils/levels'
import './LevelBadge.css'

interface LevelBadgeProps {
  level: Level | null
}

export function LevelBadge({ level }: LevelBadgeProps) {
  const modifier = level?.toLowerCase() ?? 'info'
  return (
    <span className={`level-badge level-badge--${modifier}`}>
      <i aria-hidden="true" />
      {level ? LEVEL_LABEL[level] : 'Informativo'}
    </span>
  )
}
