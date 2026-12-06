import { COLORS } from '../../utils/levels'
import type { Limits } from '../../utils/sensors'

/** Cor da linha conforme a faixa: neutra no normal, âmbar e vermelha fora dos limites (acima ou abaixo). */
export function limitPieces({ warn, crit, lowWarn, lowCrit }: Limits) {
  if ([warn, crit, lowWarn, lowCrit].every((v) => v === undefined)) return null
  const pieces = []
  if (lowCrit !== undefined) pieces.push({ lt: lowCrit, color: COLORS.level.CRITICO })
  if (lowWarn !== undefined) pieces.push({ gte: lowCrit ?? -Infinity, lt: lowWarn, color: COLORS.level.ATENCAO })
  pieces.push({ gte: lowWarn ?? lowCrit ?? -Infinity, lte: warn ?? crit ?? Infinity, color: COLORS.series })
  if (warn !== undefined) pieces.push({ gt: warn, lte: crit ?? Infinity, color: COLORS.level.ATENCAO })
  if (crit !== undefined) pieces.push({ gt: crit, color: COLORS.level.CRITICO })
  return pieces
}

// Os valores dos limites ficam na legenda do cabeçalho; no gráfico só a linha, para não cobrir os dados.
export function limitLines(limits: Limits) {
  const lines = []
  if (limits.warn !== undefined) lines.push(limitLine(limits.warn, 'ATENCAO'))
  if (limits.crit !== undefined) lines.push(limitLine(limits.crit, 'CRITICO'))
  if (limits.lowWarn !== undefined) lines.push(limitLine(limits.lowWarn, 'ATENCAO'))
  if (limits.lowCrit !== undefined) lines.push(limitLine(limits.lowCrit, 'CRITICO'))
  return lines
}

function limitLine(value: number, level: 'ATENCAO' | 'CRITICO') {
  return {
    yAxis: value,
    lineStyle: { color: COLORS.level[level], type: 'dashed', width: 1, opacity: 0.8 },
    label: { show: false },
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
