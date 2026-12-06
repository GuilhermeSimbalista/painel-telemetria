import { useHealth } from '../../api/hooks'
import { formatTime } from '../../utils/format'
import { StatusBanner } from '../ui/StatusBanner'

interface ConnectionBannerProps {
  lastDataAt: number
}

export function ConnectionBanner({ lastDataAt }: ConnectionBannerProps) {
  const { data: health } = useHealth()
  const since = lastDataAt ? ` Exibindo os dados recebidos até ${formatTime(lastDataAt)}.` : ''

  if (!health) return null
  if (health.api === 'unavailable') {
    return <StatusBanner tone="critical" message={`API indisponível, tentando reconectar.${since}`} />
  }
  if (health.database !== 'ok') {
    return <StatusBanner tone="warning" message={`Banco de dados indisponível, tentando reconectar.${since}`} />
  }
  return null
}
