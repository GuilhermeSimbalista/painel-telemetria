import { useHealth } from '../api/hooks'
import { StatusBanner } from './StatusBanner'

export function ConnectionBanner() {
  const { data: health } = useHealth()

  if (!health) return null
  if (health.api === 'unavailable') {
    return <StatusBanner tone="critical" message="API indisponível. Tentando reconectar…" />
  }
  if (health.database !== 'ok') {
    return <StatusBanner tone="warning" message="Banco de dados indisponível. Exibindo os últimos dados recebidos." />
  }
  return null
}
