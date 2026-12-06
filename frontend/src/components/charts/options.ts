import { COLORS } from '../../utils/levels'
import type { Limits } from '../../utils/sensors'

/** Cor da linha conforme a faixa: neutra no normal, âmbar e vermelha acima dos limites. */
export function limitPieces(limits: Limits) {
  const { warn, crit } = limits
  if (warn === undefined && crit === undefined) return null

  const pieces = []
  const firstLimit = warn ?? crit!
  pieces.push({ lte: firstLimit, color: COLORS.series })
  if (warn !== undefined) pieces.push({ gt: warn, lte: crit ?? Infinity, color: COLORS.level.ATENCAO })
  if (crit !== undefined) pieces.push({ gt: crit, color: COLORS.level.CRITICO })
  return pieces
}

export function limitLines(limits: Limits, unit: string) {
  const lines = []
  if (limits.warn !== undefined) lines.push(limitLine(limits.warn, 'ATENCAO', `Atenção ${limits.warn} ${unit}`, 'insideEndBottom'))
  if (limits.crit !== undefined) lines.push(limitLine(limits.crit, 'CRITICO', `Crítico ${limits.crit} ${unit}`, 'insideEndTop'))
  return lines
}

function limitLine(value: number, level: 'ATENCAO' | 'CRITICO', text: string, position: string) {
  const color = COLORS.level[level]
  return {
    yAxis: value,
    lineStyle: { color, type: 'dashed', width: 1, opacity: 0.8 },
    label: { formatter: text, position, color, fontSize: 11 },
  }
}

const axisNumber = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 2 })
export const formatAxisNumber = (value: number) => axisNumber.format(value)

export const tooltipStyle = {
  backgroundColor: '#1B1D21',
  borderColor: '#33363D',
  textStyle: { color: COLORS.text, fontSize: 12 },
  extraCssText: 'border-radius:8px;box-shadow:0 8px 24px rgba(0,0,0,.4);',
}
