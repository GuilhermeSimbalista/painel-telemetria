import { useSensors } from './api/hooks'
import { ConnectionBanner } from './components/ConnectionBanner'

export default function App() {
  const { data: sensors, isLoading, error } = useSensors()

  return (
    <div className="app">
      <header className="app__header">
        <h1>Painel de Telemetria</h1>
        <span className="app__subtitle">Linha de produção</span>
      </header>

      <ConnectionBanner />

      <main className="app__content">
        {isLoading && <p>Carregando sensores…</p>}
        {error && <p>Não foi possível carregar os sensores.</p>}
        <ul className="sensor-list">
          {sensors?.map((sensor) => (
            <li key={sensor.id}>
              <strong>{sensor.id}</strong> {sensor.name} <small>({sensor.unit})</small>
            </li>
          ))}
        </ul>
      </main>
    </div>
  )
}
