import { useAuth } from '../context/AuthContext'
import { useNavigate, useLocation } from 'react-router-dom'

export default function Navbar({ items }) {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  const handleLogout = () => {
    logout()
    navigate('/')
  }

  return (
    <div className="layout-sidebar">
      <div className="sidebar-logo">⚡ AdaptLearn</div>

      <nav className="sidebar-nav">
        {items?.map((item) => (
          <button
            key={item.path}
            className={`sidebar-link ${location.pathname === item.path ? 'active' : ''}`}
            onClick={() => navigate(item.path)}
          >
            <span>{item.icon}</span>
            <span>{item.label}</span>
          </button>
        ))}
      </nav>

      <div style={{ marginTop: 'auto', paddingTop: 'var(--space-8)', borderTop: '1px solid var(--border-subtle)' }}>
        <div style={{ fontSize: 'var(--font-size-sm)', color: 'var(--text-secondary)', marginBottom: 'var(--space-3)' }}>
          <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{user?.full_name}</div>
          <div style={{ fontSize: 'var(--font-size-xs)' }}>{user?.email}</div>
          <span className={`badge ${user?.role === 'teacher' ? 'badge-purple' : 'badge-info'}`} style={{ marginTop: 'var(--space-2)' }}>
            {user?.role}
          </span>
        </div>
        <button className="sidebar-link" onClick={handleLogout} style={{ color: 'var(--error)' }}>
          <span>🚪</span>
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  )
}
