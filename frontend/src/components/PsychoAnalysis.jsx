// PsychoAnalysis.jsx — Cialdini Psycholinguistic Dimension Analysis
import React, { useState } from 'react'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell, ScatterChart, Scatter, CartesianGrid, ReferenceLine } from 'recharts'
import { useAPI } from '../hooks/useAPI.js'
import { Card, LoadingState, ErrorState, SectionHeader, Badge, StatTile } from './UI.jsx'

const DIM_COLORS = { urgency:'#FFB300', fear:'#FF1744', greed:'#00E676', authority:'#00E5FF', scarcity:'#AA00FF', social_proof:'#F50057' }
const DIM_LABELS = { urgency:'Urgency', fear:'Fear', greed:'Greed', authority:'Authority', scarcity:'Scarcity', social_proof:'Social Proof' }
const DIM_DESC   = {
  urgency:      'Temporal pressure — creates artificial time constraints to force impulsive action.',
  fear:         'Threat signals — exploits fear of loss, punishment, account termination, legal action.',
  greed:        'Financial temptation — offers prizes, cash, discounts to trigger desire for reward.',
  authority:    'Fake legitimacy — impersonates banks, governments, tech companies to build trust.',
  scarcity:     'Limited availability — creates false exclusivity and FOMO to pressure action.',
  social_proof: 'Bandwagon pressure — claims "everyone is doing it" to normalise compliance.',
}

function DimCard({ dim, data }) {
  const color = DIM_COLORS[dim]
  const label = DIM_LABELS[dim]
  const desc  = DIM_DESC[dim]
  const ratio = data?.ratio || 0

  return (
    <div style={{
      background: 'var(--bg-card)',
      border: '1px solid var(--border)',
      borderLeft: `3px solid ${color}`,
      borderRadius: 'var(--radius)',
      padding: 16,
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10 }}>
        <div>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: 13, color, fontWeight: 700 }}>{label}</div>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--text-muted)', marginTop: 2 }}>Cialdini Principle</div>
        </div>
        <div style={{ fontFamily: 'var(--font-display)', fontSize: 20, color, fontWeight: 900 }}>{ratio?.toFixed(1)}×</div>
      </div>
      <div style={{ fontSize: 11, color: 'var(--text-secondary)', lineHeight: 1.6, marginBottom: 10 }}>{desc}</div>
      <div style={{ display: 'flex', gap: 20, fontFamily: 'var(--font-mono)', fontSize: 11 }}>
        <div><span style={{ color: 'var(--text-muted)' }}>SPAM: </span><span style={{ color }}>{data?.spam_mean?.toFixed(3)}</span></div>
        <div><span style={{ color: 'var(--text-muted)' }}>HAM:  </span><span style={{ color: 'var(--green)' }}>{data?.ham_mean?.toFixed(3)}</span></div>
      </div>
      <div style={{ marginTop: 8, height: 4, background: 'var(--border)', borderRadius: 2 }}>
        <div style={{ height: '100%', width: `${Math.min(ratio / 20 * 100, 100)}%`, background: color, borderRadius: 2, boxShadow: `0 0 8px ${color}88` }} />
      </div>
    </div>
  )
}

export default function PsychoAnalysis() {
  const { data, loading, error, refetch } = useAPI('/psycho/summary')
  const [selectedDim, setSelectedDim] = useState('greed')

  if (loading) return <LoadingState message="Computing psycholinguistic profiles..." />
  if (error)   return <ErrorState error={error} onRetry={refetch} />

  const { dimensions, radar_data, manip_dist } = data

  // Comparison bar chart data
  const compData = (radar_data || []).map(d => ({
    name:  DIM_LABELS[d.dimension] || d.dimension,
    spam:  parseFloat((d.spam || 0).toFixed(4)),
    ham:   parseFloat((d.ham  || 0).toFixed(4)),
    ratio: parseFloat(((d.spam || 0) / Math.max(d.ham || 0, 0.001)).toFixed(2)),
    dim:   d.dimension,
  }))

  // Manipulation score histogram
  const histData = (manip_dist?.spam?.bins || []).map((b, i) => ({
    range: `${b}-${b + 5}`,
    spam: manip_dist.spam.counts[i] || 0,
    ham:  (manip_dist.ham?.counts || [])[i] || 0,
  }))

  return (
    <div>
      <SectionHeader
        tag="01 — PSYCHOLINGUISTIC ANALYSIS"
        title="Cialdini Manipulation Fingerprinting"
        description="The core novel contribution: mapping spam messages to Cialdini's 6 Principles of Persuasion. Each dimension represents a distinct psychological manipulation strategy quantified by a weighted lexicon scorer."
      />

      {/* ── Dimension Cards ───────────────────────────────────────────────── */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 12, marginBottom: 28 }}>
        {Object.entries(dimensions || {}).map(([dim, d]) => (
          <DimCard key={dim} dim={dim} data={d} />
        ))}
      </div>

      {/* ── Spam vs Ham Comparison ────────────────────────────────────────── */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 20 }}>
        <Card title="Dimension Scores: Spam vs Ham" subtitle="Lower is better for ham — higher separation = stronger feature">
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={compData} margin={{ top: 4, right: 4 }}>
              <XAxis dataKey="name" tick={{ fill: 'var(--text-secondary)', fontSize: 10 }} />
              <YAxis tick={{ fill: 'var(--text-secondary)', fontSize: 10 }} />
              <Tooltip contentStyle={{ background: 'var(--bg-elevated)', border: '1px solid var(--border-glow)', borderRadius: 8, fontFamily: 'var(--font-mono)', fontSize: 12 }} />
              <Bar dataKey="spam" name="Spam" fill="#FF174488" stroke="#FF1744" radius={[4,4,0,0]} />
              <Bar dataKey="ham"  name="Ham"  fill="#00E67688" stroke="#00E676" radius={[4,4,0,0]} />
            </BarChart>
          </ResponsiveContainer>
        </Card>

        <Card title="Spam/Ham Ratio per Dimension" subtitle="How much more prevalent each tactic is in spam vs ham">
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={compData.sort((a,b) => b.ratio - a.ratio)} layout="vertical" margin={{ left: 80 }}>
              <XAxis type="number" tick={{ fill: 'var(--text-secondary)', fontSize: 10 }} />
              <YAxis type="category" dataKey="name" tick={{ fill: 'var(--text-secondary)', fontSize: 10 }} width={80} />
              <Tooltip formatter={v => [`${v}×`, 'Spam/Ham Ratio']} contentStyle={{ background: 'var(--bg-elevated)', border: '1px solid var(--border-glow)', borderRadius: 8, fontFamily: 'var(--font-mono)', fontSize: 12 }} />
              <ReferenceLine x={1} stroke="var(--text-muted)" strokeDasharray="4 2" />
              <Bar dataKey="ratio" name="Ratio" radius={[0,4,4,0]}>
                {compData.sort((a,b) => b.ratio - a.ratio).map((d, i) => <Cell key={i} fill={DIM_COLORS[d.dim] || 'var(--cyan)'} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </Card>
      </div>

      {/* ── Manipulation Score Distribution ───────────────────────────────── */}
      <Card title="Manipulation Score Distribution" subtitle="Composite Cialdini score (0–100) — spam vs ham. Higher = more psychological pressure.">
        <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 20, alignItems: 'center' }}>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={histData}>
              <XAxis dataKey="range" tick={{ fill: 'var(--text-secondary)', fontSize: 9 }} interval={2} />
              <YAxis tick={{ fill: 'var(--text-secondary)', fontSize: 10 }} />
              <Tooltip contentStyle={{ background: 'var(--bg-elevated)', border: '1px solid var(--border-glow)', borderRadius: 8, fontFamily: 'var(--font-mono)', fontSize: 12 }} />
              <Bar dataKey="spam" name="Spam" fill="#FF174488" stroke="#FF1744" />
              <Bar dataKey="ham"  name="Ham"  fill="#00E67688" stroke="#00E676" />
            </BarChart>
          </ResponsiveContainer>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <StatTile label="Spam Mean" value={manip_dist?.spam?.mean?.toFixed(1)} accent="red" />
            <StatTile label="Ham Mean"  value={manip_dist?.ham?.mean?.toFixed(1)}  accent="green" />
            <StatTile label="Spam Std"  value={manip_dist?.spam?.std?.toFixed(1)}  accent="amber" />
          </div>
        </div>
      </Card>
    </div>
  )
}
