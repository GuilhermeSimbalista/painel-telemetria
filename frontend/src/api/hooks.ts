import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useMemo, useState } from 'react'
import { getHealth, getLatest, getMe, getReadings, getSensors, getSummary } from './client'
import type { Reading, ReadingFilters, Sensor, Summary } from './types'

export const POLL_INTERVAL_MS = 3000

export interface TimeRange {
  minutes: number
  label: string
  buckets: number
  refreshMs: number
}

// Janelas longas usam intervalos maiores e atualizam com menos frequência.
export const TIME_RANGES: TimeRange[] = [
  { minutes: 15, label: '15 min', buckets: 300, refreshMs: POLL_INTERVAL_MS },
  { minutes: 60, label: '1 h', buckets: 240, refreshMs: 10_000 },
  { minutes: 360, label: '6 h', buckets: 240, refreshMs: 30_000 },
  { minutes: 1440, label: '24 h', buckets: 288, refreshMs: 60_000 },
]

export const ME_KEY = ['me']

export function useMe() {
  return useQuery({ queryKey: ME_KEY, queryFn: getMe, retry: false, staleTime: Infinity })
}

export function useHealth() {
  return useQuery({ queryKey: ['health'], queryFn: getHealth, refetchInterval: POLL_INTERVAL_MS })
}

export function useSensors() {
  return useQuery({ queryKey: ['sensors'], queryFn: getSensors, staleTime: Infinity })
}

export function useLatest(live: boolean) {
  return useQuery({ queryKey: ['latest'], queryFn: getLatest, refetchInterval: live ? false : POLL_INTERVAL_MS })
}

export function useLiveReadings(): boolean {
  const queryClient = useQueryClient()
  const [live, setLive] = useState(false)

  useEffect(() => {
    let source: EventSource
    let retry: ReturnType<typeof setTimeout>

    const connect = () => {
      source = new EventSource('/api/stream')
      source.addEventListener('readings', (event) => {
        queryClient.setQueryData(['latest'], JSON.parse(event.data))
        setLive(true)
      })
      source.onerror = () => {
        setLive(false)
        if (source.readyState === EventSource.CLOSED) retry = setTimeout(connect, POLL_INTERVAL_MS)
      }
    }

    connect()
    return () => {
      clearTimeout(retry)
      source.close()
    }
  }, [queryClient])

  return live
}

export function useSummary(range: TimeRange) {
  return useQuery({
    queryKey: ['summary', range.minutes],
    queryFn: () => getSummary(range.minutes, range.buckets),
    refetchInterval: range.refreshMs,
  })
}

export function useReadings(filters: () => ReadingFilters, key: unknown[], live: boolean) {
  return useQuery({
    queryKey: ['readings', ...key],
    queryFn: () => getReadings(filters()),
    refetchInterval: live ? POLL_INTERVAL_MS : false,
  })
}

/** Relógio que re-renderiza o componente a cada intervalo (para textos como "há 5 s"). */
export function useNow(intervalMs = 1000) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), intervalMs)
    return () => clearInterval(id)
  }, [intervalMs])
  return now
}

export interface DashboardData {
  sensors: Sensor[]
  latest: Map<string, Reading>
  summary?: Summary
  updatedAt: number
  isLoading: boolean
  error: Error | null
}

/** Catálogo, última leitura de cada sensor e histórico agregado da janela escolhida. */
export function useDashboardData(range: TimeRange): DashboardData {
  const sensors = useSensors()
  const live = useLiveReadings()
  const latest = useLatest(live)
  const summary = useSummary(range)
  const latestById = useMemo(() => new Map((latest.data ?? []).map((r) => [r.sensor_id, r])), [latest.data])

  return {
    sensors: sensors.data ?? [],
    latest: latestById,
    summary: summary.data,
    updatedAt: latest.dataUpdatedAt,
    isLoading: sensors.isLoading,
    error: sensors.error,
  }
}
