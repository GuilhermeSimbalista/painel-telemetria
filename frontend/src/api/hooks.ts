import { useQuery } from '@tanstack/react-query'
import { getHealth, getSensors } from './client'

export const POLL_INTERVAL_MS = 3000

export function useHealth() {
  return useQuery({ queryKey: ['health'], queryFn: getHealth, refetchInterval: POLL_INTERVAL_MS })
}

export function useSensors() {
  return useQuery({ queryKey: ['sensors'], queryFn: getSensors, staleTime: Infinity })
}
