// components/UI.jsx — Shared UI primitives with forensic dark theme
import React from 'react'

// ── Card ──────────────────────────────────────────────────────────────────────
export function Card({ children, title, subtitle, accent = 'cyan', className = '', style = {} }) {
  const accentColor = accent === 'red' ? 'var(--red)' : accent === 'green' ? 'var(--green)' : 'var(--cyan)'
  return (
    <div style={{
      background: 'var(--bg-card)',
      border: `1px solid var(--border)`,
      borderTop: `2px solid ${accentColor}`,
      borderRadius: 'var(--radius)',
      padding: '20px',
      boxShadow: 'var(--shadow-card)',
      ...style
    }} className={`fade-in-up ${className}`}>
      {title && (
        <div style={{ marginBottom: 16 }}>
          <div style={{
            fontFamily: 'var(--font-display)', fontSize: 14, fontWeight: 600,
            color: accentColor, letterSpacing: '0.1em',
            textTransform: 'uppercase', marginBottom: 4
          }}>{title}</div>
          {subtitle && <div style={{ color: 'var(--text-secondary)', fontSize: 13 }}>{subtitle}</div>}
        </div>
      )}
      {children}
    </div>
  )
}

// ── Stat Tile ─────────────────────────────────────────────────────────────────
export function StatTile({ label, value, sub, accent = 'cyan' }) {
  const c = accent === 'red' ? 'var(--red)' : accent === 'green' ? 'var(--green)' : accent === 'amber' ? 'var(--amber)' : 'var(--cyan)'
  return (
    <div style={{
      background: 'var(--bg-card)',
      border: '1px solid var(--border)',
      borderRadius: 'var(--radius)',
      padding: '16px 20px',
      textAlign: 'center',
    }}>
      <div style={{ color: 'var(--text-secondary)', fontSize: 13, fontFamily: 'var(--font-display)', letterSpacing: '0.05em', textTransform: 'uppercase', marginBottom: 8, fontWeight: 500 }}>{label}</div>
      <div style={{ fontFamily: 'var(--font-display)', fontSize: 32, fontWeight: 700, color: c, lineHeight: 1 }}>{value}</div>
      {sub && <div style={{ color: 'var(--text-muted)', fontSize: 12, marginTop: 8, fontFamily: 'var(--font-mono)' }}>{sub}</div>}
    </div>
  )
}

// ── Badge ─────────────────────────────────────────────────────────────────────
export function Badge({ children, color = 'cyan' }) {
  const c = color === 'red' ? '#F87171' : color === 'green' ? '#4ADE80' : color === 'amber' ? '#FBBF24' : '#38BDF8'
  return (
    <span style={{
      background: `${c}18`,
      border: `1px solid ${c}44`,
      color: c,
      fontFamily: 'var(--font-mono)',
      fontSize: 10,
      letterSpacing: '0.1em',
      textTransform: 'uppercase',
      padding: '2px 8px',
      borderRadius: 3,
    }}>{children}</span>
  )
}

// ── LoadingState ──────────────────────────────────────────────────────────────
export function LoadingState({ message = 'Loading analysis...' }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: 300, gap: 20 }}>
      <div className="loading-spinner" />
      <div style={{ color: 'var(--text-secondary)', fontFamily: 'var(--font-mono)', fontSize: 13 }}>{message}</div>
    </div>
  )
}

// ── ErrorState ────────────────────────────────────────────────────────────────
export function ErrorState({ error, onRetry }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: 300, gap: 12 }}>
      <div style={{ color: 'var(--red)', fontFamily: 'var(--font-mono)', fontSize: 14 }}>⚠ {error}</div>
      {onRetry && <button onClick={onRetry} style={btnStyle}>Retry</button>}
    </div>
  )
}

const btnStyle = {
  background: 'transparent', border: '1px solid var(--cyan)',
  color: 'var(--cyan)', fontFamily: 'var(--font-mono)', fontSize: 12,
  padding: '8px 16px', borderRadius: 'var(--radius-sm)', cursor: 'pointer',
  letterSpacing: '0.1em', textTransform: 'uppercase',
  transition: 'all 0.2s ease',
}

// ── SectionHeader ─────────────────────────────────────────────────────────────
export function SectionHeader({ title, description, tag }) {
  return (
    <div style={{ marginBottom: 28 }}>
      {tag && <div style={{ fontFamily: 'var(--font-mono)', fontSize: 12, color: 'var(--cyan)', letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: 8, fontWeight: 600 }}>{tag}</div>}
      <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 26, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 8 }}>{title}</h2>
      {description && <p style={{ color: 'var(--text-secondary)', fontSize: 15, maxWidth: 600 }}>{description}</p>}
    </div>
  )
}

// ── DataTable ─────────────────────────────────────────────────────────────────
export function DataTable({ headers, rows, highlightKey, highlightFn }) {
  return (
    <div style={{ overflowX: 'auto', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border)' }}>
      <table style={{ width: '100%', borderCollapse: 'collapse', fontFamily: 'var(--font-body)', fontSize: 14 }}>
        <thead>
          <tr style={{ background: 'var(--bg-elevated)' }}>
            {headers.map(h => (
              <th key={h} style={{ textAlign: 'left', padding: '12px 16px', color: 'var(--text-secondary)', borderBottom: '1px solid var(--border)', fontWeight: 600, letterSpacing: '0.05em', textTransform: 'uppercase', fontSize: 12 }}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => {
            const highlight = highlightFn ? highlightFn(row) : false
            return (
              <tr key={i} style={{ borderBottom: '1px solid var(--border)', background: highlight ? 'var(--cyan-faint)' : 'transparent', transition: 'background 0.15s' }}>
                {row.map((cell, j) => (
                  <td key={j} style={{ padding: '12px 16px', color: typeof cell === 'number' ? 'var(--text-accent)' : 'var(--text-primary)', fontFamily: typeof cell === 'number' ? 'var(--font-mono)' : 'inherit' }}>{cell}</td>
                ))}
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

// ── Progress Bar ──────────────────────────────────────────────────────────────
export function ProgressBar({ value, max = 100, color = 'var(--cyan)', label, sublabel }) {
  const pct = Math.min((value / max) * 100, 100)
  return (
    <div style={{ marginBottom: 12 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--text-primary)' }}>{label}</span>
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color }}>{sublabel || `${pct.toFixed(1)}%`}</span>
      </div>
      <div style={{ height: 6, background: 'var(--border)', borderRadius: 3, overflow: 'hidden' }}>
        <div style={{ height: '100%', width: `${pct}%`, background: color, borderRadius: 3, transition: 'width 0.8s cubic-bezier(0.4,0,0.2,1)', boxShadow: `0 0 8px ${color}66` }} />
      </div>
    </div>
  )
}
