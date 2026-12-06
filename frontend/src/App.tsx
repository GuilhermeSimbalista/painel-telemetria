import { useMe } from './api/hooks'
import { LoginScreen } from './components/auth/LoginScreen'
import { Dashboard } from './Dashboard'

export default function App() {
  const { data: user, isPending } = useMe()
  if (isPending) return null
  return user ? <Dashboard user={user} /> : <LoginScreen />
}
