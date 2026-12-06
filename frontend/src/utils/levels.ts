import type { Level } from '../api/types'

export const LEVEL_LABEL: Record<Level, string> = {
  NORMAL: 'Normal',
  ATENCAO: 'Atenção',
  CRITICO: 'Crítico',
}

export const SEVERITY: Record<Level, number> = { NORMAL: 0, ATENCAO: 1, CRITICO: 2 }

export const COLORS = {
  text: '#EDEEF0',
  muted: '#A3A6AD',
  faint: '#6C7078',
  grid: '#202227',
  track: '#2A2D33',
  series: '#E3E5E8',
  seriesAlt: ['#E3E5E8', '#8C9198', '#5A5F67'],
  level: { NORMAL: '#3DD68C', ATENCAO: '#F5A524', CRITICO: '#F2555A' } as Record<Level, string>,
}

export const FONT_FAMILY = "'Archivo Variable', system-ui, sans-serif"
