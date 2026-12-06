import { useHealth } from '../../api/hooks'
import './ConnectionStatus.css'

export function ConnectionStatus() {
  const { data: health } = useHealth()
  const apiOk = health?.api === 'ok'
  const dbOk = health?.database === 'ok'

  return (
    <div className="connection-status">
      <span className={apiOk ? 'is-ok' : 'is-down'}>API</span>
      <span className={dbOk ? 'is-ok' : 'is-down'}>Banco</span>
    </div>
  )
}
