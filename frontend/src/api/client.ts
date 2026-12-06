import type { Health, Reading, ReadingFilters, Sensor, Summary, User } from './types'

export class ApiError extends Error {
  readonly status: number

  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

type Params = Record<string, string | number | undefined>

export async function apiGet<T>(path: string, params: Params = {}): Promise<T> {
  const query = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== '') query.set(key, String(value))
  }
  const url = query.size ? `${path}?${query}` : path

  const response = await fetch(url)
  if (!response.ok) {
    const body = await response.json().catch(() => ({}))
    const detail = typeof body.detail === 'string' ? body.detail : body.detail?.[0]?.msg
    throw new ApiError(response.status, detail ?? `Erro ${response.status}`)
  }
  return response.json() as Promise<T>
}

export const getSensors = () => apiGet<Sensor[]>('/api/sensors')

export const getLatest = () => apiGet<Reading[]>('/api/readings/latest')

export const getSummary = (minutes: number, buckets: number) =>
  apiGet<Summary>('/api/readings/summary', { minutes, buckets })

export const getReadings = (filters: ReadingFilters) => apiGet<Reading[]>('/api/readings', { ...filters })

// O 503 (banco fora) ainda traz corpo útil; sem resposta da API, devolve "unavailable".
export async function getHealth(): Promise<Health> {
  try {
    const response = await fetch('/api/health')
    if (response.status === 200 || response.status === 503) return await response.json()
  } catch {
    /* API fora do ar */
  }
  return { api: 'unavailable', database: 'unknown' }
}

export async function login(username: string, password: string): Promise<void> {
  let response: Response
  try {
    response = await fetch('/api/auth/login', { method: 'POST', body: new URLSearchParams({ username, password }) })
  } catch {
    throw new ApiError(0, 'API indisponível. Tente novamente em instantes.')
  }
  if (response.status === 401) throw new ApiError(401, 'Usuário ou senha inválidos.')
  if (!response.ok) throw new ApiError(response.status, `Erro ${response.status} ao entrar.`)
}

export const logout = () => fetch('/api/auth/logout', { method: 'POST' })

export async function getMe(): Promise<User | null> {
  try {
    return await apiGet<User>('/api/auth/me')
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) return null
    throw error
  }
}
