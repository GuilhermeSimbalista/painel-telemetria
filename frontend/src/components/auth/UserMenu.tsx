import { useQueryClient } from '@tanstack/react-query'
import { logout } from '../../api/client'
import { ME_KEY } from '../../api/hooks'
import type { User } from '../../api/types'
import './UserMenu.css'

export function UserMenu({ user }: { user: User }) {
  const queryClient = useQueryClient()

  async function signOut() {
    await logout()
    queryClient.setQueryData(ME_KEY, null)
    queryClient.removeQueries({ predicate: (query) => query.queryKey[0] !== ME_KEY[0] })
  }

  return (
    <div className="user-menu">
      <span>{user.username}</span>
      <button type="button" onClick={signOut}>
        Sair
      </button>
    </div>
  )
}
