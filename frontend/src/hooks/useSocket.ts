import { useEffect, useRef } from 'react'
import { io, Socket } from 'socket.io-client'

export function useSocket() {
  const socketRef = useRef<Socket | null>(null)
  useEffect(() => {
    const apiUrl = (import.meta.env.VITE_API_URL as string | undefined)?.trim()
    const base =
      apiUrl && apiUrl.length > 0
        ? apiUrl.replace(/\/$/, '')
        : `${window.location.protocol}//${window.location.hostname}:4000`
    const s = io(base, {
      transports: ['websocket'],
      withCredentials: true,
      path: '/socket.io'
    })
    socketRef.current = s
    return () => {
      s.disconnect()
    }
  }, [])
  return socketRef
}
