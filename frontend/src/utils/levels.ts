import type { Level } from '../api/types'

export const LEVEL_STYLE: Record<Level, { label: string; color: string }> = {
  NORMAL: { label: 'Normal', color: 'var(--level-normal)' },
  ATENCAO: { label: 'Atenção', color: 'var(--level-warning)' },
  CRITICO: { label: 'Crítico', color: 'var(--level-critical)' },
}
