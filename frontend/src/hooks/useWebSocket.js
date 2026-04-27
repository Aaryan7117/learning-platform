import { useEffect, useRef, useState, useCallback } from 'react'

/**
 * Custom WebSocket hook for real-time communication.
 *
 * @param {string} url  WebSocket URL (e.g. ws://localhost:8000/ws/student/abc)
 * @param {object} opts Options: { onMessage, onOpen, onClose, autoReconnect }
 */
export function useWebSocket(url, opts = {}) {
  const wsRef = useRef(null)
  const [isConnected, setIsConnected] = useState(false)
  const [lastMessage, setLastMessage] = useState(null)
  const reconnectTimer = useRef(null)
  const { onMessage, onOpen, onClose, autoReconnect = true } = opts

  const connect = useCallback(() => {
    if (!url) return
    try {
      const ws = new WebSocket(url)
      wsRef.current = ws

      ws.onopen = () => {
        setIsConnected(true)
        onOpen?.()
      }

      ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data)
          setLastMessage(data)
          onMessage?.(data)
        } catch {
          setLastMessage(event.data)
        }
      }

      ws.onclose = () => {
        setIsConnected(false)
        onClose?.()
        if (autoReconnect) {
          reconnectTimer.current = setTimeout(connect, 3000)
        }
      }

      ws.onerror = () => {
        ws.close()
      }
    } catch (e) {
      console.error('WebSocket connection error:', e)
    }
  }, [url, onMessage, onOpen, onClose, autoReconnect])

  useEffect(() => {
    connect()
    return () => {
      clearTimeout(reconnectTimer.current)
      wsRef.current?.close()
    }
  }, [connect])

  const sendMessage = useCallback((data) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(typeof data === 'string' ? data : JSON.stringify(data))
    }
  }, [])

  return { isConnected, lastMessage, sendMessage }
}
