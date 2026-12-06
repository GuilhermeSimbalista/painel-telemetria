import { useHealth } from '../../api/hooks'
import { formatAgo } from '../../utils/format'
import './ConnectionStatus.css'

interface ConnectionStatusProps {
  updatedAt: number
  now: number
}

export function ConnectionStatus({ updatedAt, now }: ConnectionStatusProps) {
  const { data: health } = useHealth()
  const apiOk = health?.api === 'ok'
  const dbOk = health?.database === 'ok'

  return (
    <div className="connection-status">
      <span className={apiOk ? 'is-ok' : 'is-down'}>API</span>
      <span className={dbOk ? 'is-ok' : 'is-down'}>Banco</span>
      {updatedAt > 0 && <span className="connection-status__updated">Atualizado {formatAgo(updatedAt, now)}</span>}
    </div>
  )
}
