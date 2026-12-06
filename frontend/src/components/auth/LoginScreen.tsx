import { useQueryClient } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import { login } from '../../api/client'
import { ME_KEY } from '../../api/hooks'
import './LoginScreen.css'

export function LoginScreen() {
  const queryClient = useQueryClient()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [sending, setSending] = useState(false)

  async function submit(event: FormEvent) {
    event.preventDefault()
    setSending(true)
    setError(null)
    try {
      await login(username, password)
      await queryClient.invalidateQueries({ queryKey: ME_KEY })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível entrar.')
      setSending(false)
    }
  }

  return (
    <main className="login">
      <form className="login__card" onSubmit={submit}>
        <h1>Painel de Telemetria</h1>
        <p className="login__subtitle">Linha de produção</p>

        <label>
          Usuário
          <input value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" autoFocus required />
        </label>
        <label>
          Senha
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required />
        </label>

        {error && (
          <p className="login__error" role="alert">
            {error}
          </p>
        )}
        <button type="submit" disabled={sending}>
          {sending ? 'Entrando…' : 'Entrar'}
        </button>

        <p className="login__hint">Demonstração: operador / teste123</p>
      </form>
    </main>
  )
}
