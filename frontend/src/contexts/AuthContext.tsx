import { createContext, useContext, useEffect, useState } from 'react'
import { setToken } from '../services/api'

type AuthState = { token?: string; role?: 'user' | 'lawyer' | 'admin'; id?: string }

const AuthContext = createContext<{ auth: AuthState; setAuth: (a: AuthState) => void }>({
  auth: {},
  setAuth: () => {}
})

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [auth, setAuthState] = useState<AuthState>({})
  function setAuth(next: AuthState) {
    let computed: AuthState = { ...next }
    if (next.token) {
      try {
        const [, payload] = next.token.split('.')
        const data = JSON.parse(atob(payload))
        computed = { token: next.token, role: data.role, id: data.id }
      } catch {}
    }
    setAuthState(computed)
    setToken(next.token)
  }
  useEffect(() => {
    const token = localStorage.getItem('token')
    if (token) {
      setToken(token)
      try {
        const [, payload] = token.split('.')
        const data = JSON.parse(atob(payload))
        setAuthState({ token, role: data.role, id: data.id })
      } catch {
        setAuthState({ token })
      }
    }
  }, [])
  return <AuthContext.Provider value={{ auth, setAuth }}>{children}</AuthContext.Provider>
}

export function useAuth() {
  return useContext(AuthContext)
}
