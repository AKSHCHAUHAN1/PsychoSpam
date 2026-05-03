// DatasetExplorer.jsx — Browse the enriched novel dataset
import React, { useState } from 'react'
import { useAPI } from '../hooks/useAPI.js'
import { Card, LoadingState, ErrorState, SectionHeader, Badge } from './UI.jsx'

const DIM_COLORS = { urgency:'#FFB300', fear:'#FF1744', greed:'#00E676', authority:'#00E5FF', scarcity:'#AA00FF', social_proof:'#F50057', none:'#444466' }
const DIM_LABELS = { urgency:'Urgency', fear:'Fear', greed:'Greed', authority:'Authority', scarcity:'Scarcity', social_proof:'Social Proof', none:'—' }

function ScoreBar({ value, max = 15, color }) {
  const pct = Math.min((value || 0) / max * 100, 100)
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
      <div style={{ width: 60, height: 4, background: 'var(--border)', borderRadius: 2, flexShrink: 0 }}>
        <div style={{ height: '100%', width: `${pct}%`, background: color || 'var(--cyan)', borderRadius: 2 }} />
      </div>
      <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--text-secondary)', width: 36 }}>{(value || 0).toFixed(2)}</span>
    </div>
  )
}

function MessageRow({ row, idx }) {
  const [expanded, setExpanded] = useState(false)
  const isSpam = row.label === 'spam'
  const manip  = row.manipulation_score || 0

  return (
    <div style={{
      borderBottom: '1px solid var(--border)',
      background: expanded ? 'var(--bg-elevated)' : 'transparent',
      transition: 'background 0.15s',
    }}>
      <div
        onClick={() => setExpanded(!expanded)}
        style={{ display: 'grid', gridTemplateColumns: '36px 80px 1fr 100px 80px 80px', gap: 12, padding: '10px 16px', cursor: 'pointer', alignItems: 'center' }}
      >
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--text-muted)' }}>#{idx + 1}</span>
        <Badge color={isSpam ? 'red' : 'green'}>{row.label}</Badge>
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {row.message}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <div style={{ height: 6, flex: 1, background: 'var(--border)', borderRadius: 3, overflow: 'hidden' }}>
            <div style={{ height: '100%', width: `${Math.min(manip, 100)}%`, background: isSpam ? 'var(--red)' : 'var(--green)', borderRadius: 3 }} />
          </div>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: isSpam ? 'var(--red)' : 'var(--green)', width: 30 }}>{manip.toFixed(0)}</span>
        </div>
        <Badge color={DIM_COLORS[row.dominant_tactic] ? (isSpam ? 'red' : 'green') : 'cyan'}>
          {DIM_LABELS[row.dominant_tactic] || row.dominant_tactic}
        </Badge>
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--text-secondary)' }}>
          {(row.shannon_entropy || 0).toFixed(3)} bits
        </span>
      </div>

      {expanded && (
        <div style={{ padding: '12px 16px 16px 100px', borderTop: '1px solid var(--border)' }}>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 12, color: 'var(--text-primary)', marginBottom: 12, lineHeight: 1.7, background: 'var(--bg-deep)', padding: 10, borderRadius: 4 }}>
            {row.message}
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12 }}>
            {['urgency','fear','greed','authority','scarcity','social_proof'].map(dim => (
              <div key={dim} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: DIM_COLORS[dim], width: 80 }}>{DIM_LABELS[dim]}</span>
                <ScoreBar value={row[dim]} max={5} color={DIM_COLORS[dim]} />
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

export default function DatasetExplorer() {
  const { data: rows, loading, error, refetch } = useAPI('/dataset/sample?n=100')
  const [filter, setFilter] = useState('all')
  const [search, setSearch] = useState('')

  if (loading) return <LoadingState message="Loading enriched dataset..." />
  if (error)   return <ErrorState error={error} onRetry={refetch} />

  const filtered = (rows || []).filter(r => {
    if (filter === 'spam' && r.label !== 'spam') return false
    if (filter === 'ham'  && r.label !== 'ham')  return false
    if (search && !r.message.toLowerCase().includes(search.toLowerCase())) return false
    return true
  })

  return (
    <div>
      <SectionHeader
        tag="06 — DATASET EXPLORER"
        title="Enriched Dataset Browser"
        description="Browse the novel enriched dataset — each message annotated with 11 psycholinguistic features. Click any row to expand its full Cialdini profile. This dataset is the core research contribution."
      />

      <Card style={{ marginBottom: 20, padding: 0, overflow: 'hidden' }}>
        {/* Controls */}
        <div style={{ display: 'flex', gap: 12, padding: '14px 16px', borderBottom: '1px solid var(--border)', alignItems: 'center' }}>
          {['all','spam','ham'].map(f => (
            <button key={f} onClick={() => setFilter(f)} style={{
              background: filter === f ? 'var(--cyan-faint)' : 'transparent',
              border: `1px solid ${filter === f ? 'var(--cyan)' : 'var(--border)'}`,
              color: filter === f ? 'var(--cyan)' : 'var(--text-secondary)',
              fontFamily: 'var(--font-mono)', fontSize: 10, letterSpacing: '0.1em',
              textTransform: 'uppercase', padding: '6px 12px',
              borderRadius: 'var(--radius-sm)', cursor: 'pointer',
            }}>{f} {f !== 'all' && `(${(rows||[]).filter(r => r.label === f).length})`}</button>
          ))}
          <input
            type="text" placeholder="Search messages..."
            value={search} onChange={e => setSearch(e.target.value)}
            style={{
              marginLeft: 'auto', padding: '6px 12px', background: 'var(--bg-deep)',
              border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)',
              color: 'var(--text-primary)', fontFamily: 'var(--font-mono)', fontSize: 12,
              width: 200, outline: 'none',
            }}
          />
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--text-muted)' }}>{filtered.length} rows</span>
        </div>

        {/* Column headers */}
        <div style={{ display: 'grid', gridTemplateColumns: '36px 80px 1fr 100px 80px 80px', gap: 12, padding: '8px 16px', borderBottom: '1px solid var(--border)', background: 'var(--bg-deep)' }}>
          {['#', 'Class', 'Message', 'Manip Score', 'Tactic', 'Entropy'].map(h => (
            <span key={h} style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: 'var(--text-muted)', letterSpacing: '0.1em', textTransform: 'uppercase' }}>{h}</span>
          ))}
        </div>

        {/* Rows */}
        <div style={{ maxHeight: 600, overflowY: 'auto' }}>
          {filtered.map((row, i) => <MessageRow key={i} row={row} idx={i} />)}
        </div>
      </Card>
    </div>
  )
}
