import { useState } from 'react'
import api from '../services/api'

/**
 * DSL Rule Editor — allows teachers to write adaptive learning rules
 * using the custom DSL, with syntax validation and token visualization.
 */
export default function DSLEditor({ onRuleCreated }) {
  const [ruleText, setRuleText] = useState('')
  const [topic, setTopic] = useState('')
  const [tokens, setTokens] = useState(null)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const handleTokenize = async () => {
    setError('')
    setTokens(null)
    try {
      const res = await api.post('/api/dsl/tokenize', { rule_text: ruleText })
      setTokens(res.data.tokens)
    } catch (err) {
      setError(err.response?.data?.detail || 'Tokenization failed')
    }
  }

  const handleSave = async () => {
    if (!ruleText.trim()) return
    setSaving(true)
    setError('')
    try {
      await api.post('/api/dsl/rules', { rule_text: ruleText, topic: topic || null })
      setRuleText('')
      setTopic('')
      setTokens(null)
      onRuleCreated?.()
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to save rule')
    } finally {
      setSaving(false)
    }
  }

  const getTokenColor = (type) => {
    const colors = {
      IF: '#c792ea', THEN: '#c792ea', AND: '#c792ea', OR: '#c792ea',
      IDENT: '#82aaff',
      NUMBER: '#f78c6c',
      STRING: '#c3e88d',
      EQ: '#89ddff', NEQ: '#89ddff', LT: '#89ddff', GT: '#89ddff', LTE: '#89ddff', GTE: '#89ddff',
      LPAREN: '#babed8', RPAREN: '#babed8', COMMA: '#babed8',
    }
    return colors[type] || '#ccc'
  }

  return (
    <div>
      <div className="form-group" style={{ marginBottom: 'var(--space-4)' }}>
        <label className="form-label">Rule Definition (DSL)</label>
        <textarea
          className="dsl-editor"
          value={ruleText}
          onChange={(e) => setRuleText(e.target.value)}
          placeholder={`IF score < 50 THEN recommend("basics")\nIF topic == "arrays" AND score > 80 THEN recommend("advanced")`}
          rows={4}
        />
      </div>

      <div className="form-group" style={{ marginBottom: 'var(--space-4)' }}>
        <label className="form-label">Topic (optional — leave empty for global rules)</label>
        <input
          className="form-input"
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
          placeholder="e.g. arrays, sorting, recursion"
        />
      </div>

      {error && (
        <div style={{ padding: 'var(--space-3)', background: 'var(--error-bg)', borderRadius: 'var(--radius-md)', color: 'var(--error)', fontSize: 'var(--font-size-sm)', marginBottom: 'var(--space-4)' }}>
          ⚠️ {error}
        </div>
      )}

      <div style={{ display: 'flex', gap: 'var(--space-3)', marginBottom: 'var(--space-4)' }}>
        <button className="btn btn-secondary btn-sm" onClick={handleTokenize} disabled={!ruleText.trim()}>
          🔍 Tokenize (Lexer)
        </button>
        <button className="btn btn-primary btn-sm" onClick={handleSave} disabled={!ruleText.trim() || saving}>
          {saving ? '⏳ Saving…' : '💾 Save Rule'}
        </button>
      </div>

      {tokens && (
        <div style={{ background: 'rgba(0,0,0,0.3)', borderRadius: 'var(--radius-md)', padding: 'var(--space-4)' }}>
          <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--text-muted)', marginBottom: 'var(--space-2)' }}>
            Token Stream (Lexical Analysis Output):
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-2)' }}>
            {tokens.filter(t => t.type !== 'NEWLINE' && t.type !== 'EOF').map((t, i) => (
              <span
                key={i}
                style={{
                  padding: '2px 8px',
                  borderRadius: 'var(--radius-sm)',
                  background: 'rgba(255,255,255,0.05)',
                  border: '1px solid rgba(255,255,255,0.1)',
                  fontSize: 'var(--font-size-xs)',
                  fontFamily: 'monospace',
                  color: getTokenColor(t.type),
                }}
                title={`Type: ${t.type}, Line: ${t.line}`}
              >
                {t.type}:{typeof t.value === 'string' ? `"${t.value}"` : t.value}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
