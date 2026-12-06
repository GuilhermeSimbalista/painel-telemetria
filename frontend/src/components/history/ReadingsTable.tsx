import { useMemo, useState } from 'react'
import { useReadings } from '../../api/hooks'
import type { Level, Reading, ReadingValue, Sensor } from '../../api/types'
import { average, formatDateTime, formatValueWithUnit } from '../../utils/format'
import { LEVEL_LABEL, SEVERITY } from '../../utils/levels'
import { displayLevel } from '../../utils/sensors'
import { LevelBadge } from '../ui/LevelBadge'
import { Panel } from '../ui/Panel'
import './ReadingsTable.css'

type SortKey = 'timestamp' | 'sensor_id' | 'value' | 'level'

const PERIODS = [
  { value: '15', label: 'Últimos 15 min' },
  { value: '60', label: 'Última hora' },
  { value: '360', label: 'Últimas 6 h' },
  { value: '1440', label: 'Últimas 24 h' },
  { value: 'custom', label: 'Personalizado' },
]
const LIMITS = [100, 500, 1000]
const COLUMNS: { key: SortKey; label: string }[] = [
  { key: 'timestamp', label: 'Horário' },
  { key: 'sensor_id', label: 'Sensor' },
  { key: 'value', label: 'Valor' },
  { key: 'level', label: 'Nível' },
]

const sortValue = (value: ReadingValue) =>
  Array.isArray(value) ? average(value) : typeof value === 'boolean' ? Number(value) : value

function compare(a: Reading, b: Reading, key: SortKey): number {
  if (key === 'level') return SEVERITY[a.level] - SEVERITY[b.level]
  const [x, y] = key === 'value' ? [sortValue(a.value), sortValue(b.value)] : [a[key], b[key]]
  if (typeof x === 'number' && typeof y === 'number') return x - y
  return String(x).localeCompare(String(y), 'pt-BR')
}

interface ReadingsTableProps {
  sensors: Sensor[]
}

export function ReadingsTable({ sensors }: ReadingsTableProps) {
  const [sensor, setSensor] = useState('')
  const [level, setLevel] = useState<Level | ''>('')
  const [period, setPeriod] = useState('15')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [limit, setLimit] = useState(100)
  const [sort, setSort] = useState<{ key: SortKey; desc: boolean }>({ key: 'timestamp', desc: true })

  const custom = period === 'custom'
  const toIso = (local: string) => (local ? new Date(local).toISOString() : undefined)
  const { data, error, isLoading } = useReadings(
    () => ({
      sensor: sensor || undefined,
      level: level || undefined,
      limit,
      from: custom ? toIso(from) : new Date(Date.now() - Number(period) * 60_000).toISOString(),
      to: custom ? toIso(to) : undefined,
    }),
    [sensor, level, period, from, to, limit],
    !custom,
  )

  const byId = useMemo(() => new Map(sensors.map((s) => [s.id, s])), [sensors])
  const rows = useMemo(() => {
    const sorted = [...(data ?? [])].sort((a, b) => compare(a, b, sort.key))
    return sort.desc ? sorted.reverse() : sorted
  }, [data, sort])

  const toggleSort = (key: SortKey) => setSort((s) => ({ key, desc: s.key === key ? !s.desc : key === 'timestamp' || key === 'level' }))

  return (
    <Panel title="Leituras" subtitle={data ? `${data.length} leituras${data.length === limit ? ` (limite de ${limit})` : ''}` : undefined}>
      <div className="readings__filters">
        <label>
          Sensor
          <select value={sensor} onChange={(e) => setSensor(e.target.value)}>
            <option value="">Todos</option>
            {sensors.map((s) => (
              <option key={s.id} value={s.id}>
                {s.id} · {s.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Nível
          <select value={level} onChange={(e) => setLevel(e.target.value as Level | '')}>
            <option value="">Todos</option>
            {(Object.keys(LEVEL_LABEL) as Level[]).map((l) => (
              <option key={l} value={l}>
                {LEVEL_LABEL[l]}
              </option>
            ))}
          </select>
        </label>
        <label>
          Período
          <select value={period} onChange={(e) => setPeriod(e.target.value)}>
            {PERIODS.map((p) => (
              <option key={p.value} value={p.value}>
                {p.label}
              </option>
            ))}
          </select>
        </label>
        {custom && (
          <>
            <label>
              De
              <input type="datetime-local" step="1" value={from} onChange={(e) => setFrom(e.target.value)} />
            </label>
            <label>
              Até
              <input type="datetime-local" step="1" value={to} onChange={(e) => setTo(e.target.value)} />
            </label>
          </>
        )}
        <label>
          Quantidade
          <select value={limit} onChange={(e) => setLimit(Number(e.target.value))}>
            {LIMITS.map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="readings__scroll">
        <table className="readings__table">
          <thead>
            <tr>
              {COLUMNS.map((column) => (
                <th key={column.key} aria-sort={sort.key === column.key ? (sort.desc ? 'descending' : 'ascending') : 'none'}>
                  <button type="button" onClick={() => toggleSort(column.key)}>
                    {column.label}
                    <span className="readings__arrow" aria-hidden="true">
                      {sort.key === column.key ? (sort.desc ? '↓' : '↑') : ''}
                    </span>
                  </button>
                </th>
              ))}
              <th>Mensagem</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((reading) => {
              const item = byId.get(reading.sensor_id)
              return (
                <tr key={`${reading.sensor_id}-${reading.timestamp}`} className={`is-${reading.level.toLowerCase()}`}>
                  <td className="muted">{formatDateTime(reading.timestamp)}</td>
                  <td>
                    <span className="faint">{reading.sensor_id}</span> {item?.name}
                  </td>
                  <td>{item ? formatValueWithUnit(item, reading.value) : String(reading.value)}</td>
                  <td>
                    <LevelBadge level={item ? displayLevel(item, reading.level) : null} />
                  </td>
                  <td className="muted">{reading.messages.join(' · ') || '—'}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
        {isLoading && <p className="readings__empty">Carregando leituras…</p>}
        {error && <p className="readings__empty readings__empty--error">Não foi possível carregar as leituras: {error.message}</p>}
        {!isLoading && !error && rows.length === 0 && <p className="readings__empty">Nenhuma leitura encontrada com esses filtros.</p>}
      </div>
    </Panel>
  )
}
