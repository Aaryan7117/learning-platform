import { useNavigate } from 'react-router-dom'

/**
 * Content card — displays a content item with metadata, progress, and action.
 */
export default function ContentCard({ content, progress, onAction }) {
  const navigate = useNavigate()

  const getTypeIcon = (type) => {
    const icons = { youtube: '▶️', gdrive: '📁', link: '🔗', document: '📄' }
    return icons[type] || '📄'
  }

  const getDifficultyBadge = (diff) => {
    const cls = { beginner: 'badge-success', intermediate: 'badge-warning', advanced: 'badge-error' }
    return <span className={`badge ${cls[diff] || 'badge-info'}`}>{diff}</span>
  }

  const progressPct = progress?.progress_pct || 0

  return (
    <div className="glass-card" style={{ cursor: 'pointer' }} onClick={() => navigate(`/content/${content.id}`)}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 'var(--space-3)' }}>
        <span style={{ fontSize: '1.5rem' }}>{getTypeIcon(content.content_type)}</span>
        {getDifficultyBadge(content.difficulty)}
      </div>

      <h3 style={{ fontSize: 'var(--font-size-base)', fontWeight: 600, marginBottom: 'var(--space-2)', lineHeight: 1.4 }}>
        {content.title}
      </h3>

      {content.description && (
        <p style={{ fontSize: 'var(--font-size-sm)', color: 'var(--text-secondary)', marginBottom: 'var(--space-3)', lineHeight: 1.5, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
          {content.description}
        </p>
      )}

      <div style={{ display: 'flex', gap: 'var(--space-2)', marginBottom: 'var(--space-3)', flexWrap: 'wrap' }}>
        <span className="badge badge-purple">{content.topic}</span>
      </div>

      {progress && (
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 'var(--font-size-xs)', color: 'var(--text-muted)', marginBottom: 'var(--space-1)' }}>
            <span>Progress</span>
            <span>{progressPct.toFixed(0)}%</span>
          </div>
          <div className="progress-bar">
            <div className="progress-fill" style={{ width: `${progressPct}%` }} />
          </div>
        </div>
      )}

      {progress?.completed && (
        <div style={{ marginTop: 'var(--space-2)', fontSize: 'var(--font-size-xs)', color: 'var(--success)' }}>
          ✅ Completed
        </div>
      )}
    </div>
  )
}
