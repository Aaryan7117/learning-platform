import { useState, useEffect } from 'react'

/**
 * Live Activity Feed — shows real-time student events
 * streamed via WebSocket to the teacher dashboard.
 */
export default function LiveActivityFeed({ events = [] }) {
  const [displayEvents, setDisplayEvents] = useState([])

  useEffect(() => {
    setDisplayEvents(events.slice(-20).reverse())
  }, [events])

  const getEventIcon = (event) => {
    const icons = {
      student_online: '🟢',
      student_offline: '🔴',
      student_video_progress: '▶️',
      student_quiz_submitted: '📝',
      student_content_opened: '📖',
      student_heartbeat: '💓',
      student_login: '🔑',
      active_students_snapshot: '📊',
    }
    return icons[event] || '📡'
  }

  const getEventText = (event) => {
    const { event: type, data } = event
    const sid = data?.student_id?.slice(0, 8) || 'Unknown'
    switch (type) {
      case 'student_online': return `Student ${sid}… came online`
      case 'student_offline': return `Student ${sid}… went offline`
      case 'student_video_progress':
        return `Student ${sid}… watching video (${data?.progress || 0}%)`
      case 'student_quiz_submitted':
        return `Student ${sid}… submitted quiz (score: ${data?.score || '?'}%)`
      case 'student_content_opened': return `Student ${sid}… opened content`
      case 'active_students_snapshot': return `${data?.count || 0} students currently active`
      default: return `Event: ${type}`
    }
  }

  const formatTime = () => {
    return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
  }

  if (displayEvents.length === 0) {
    return (
      <div style={{ textAlign: 'center', padding: 'var(--space-8)', color: 'var(--text-muted)' }}>
        <div style={{ fontSize: '2rem', marginBottom: 'var(--space-3)' }}>📡</div>
        <div style={{ fontSize: 'var(--font-size-sm)' }}>Waiting for student activity…</div>
        <div style={{ fontSize: 'var(--font-size-xs)', marginTop: 'var(--space-2)' }}>
          Events will appear here in real-time via WebSocket
        </div>
      </div>
    )
  }

  return (
    <div style={{ maxHeight: 400, overflowY: 'auto' }}>
      {displayEvents.map((event, i) => (
        <div key={i} className="feed-item">
          <span className="feed-icon">{getEventIcon(event.event)}</span>
          <span className="feed-text">{getEventText(event)}</span>
          <span className="feed-time">{formatTime()}</span>
        </div>
      ))}
    </div>
  )
}
