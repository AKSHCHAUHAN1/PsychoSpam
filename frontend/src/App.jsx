// App.jsx — Main Application Shell
import React, { useState } from 'react'
import Overview        from './components/Overview.jsx'
import PsychoAnalysis  from './components/PsychoAnalysis.jsx'
import HypothesisView  from './components/HypothesisView.jsx'
import InfoTheory      from './components/InfoTheory.jsx'
import ModelsView      from './components/ModelsView.jsx'
import Classifier      from './components/Classifier.jsx'
import DatasetExplorer from './components/DatasetExplorer.jsx'

const NAV = [
  { id: 'overview',   label: 'Overview',        icon: '⬡', tag: '00' },
  { id: 'psycho',     label: 'Psycho Analysis',  icon: '◈', tag: '01' },
  { id: 'hypothesis', label: 'Hypothesis Tests', icon: '◉', tag: '02' },
  { id: 'infotheory', label: 'Info Theory',      icon: '◎', tag: '03' },
  { id: 'models',     label: 'ML Models',        icon: '◆', tag: '04' },
  { id: 'classifier', label: 'Live Classifier',  icon: '▶', tag: '05' },
  { id: 'dataset',    label: 'Dataset Explorer', icon: '⊞', tag: '06' },
]

export default function App() {
  const [active, setActive] = useState('overview')

  const PAGE = {
    overview:   <Overview />,
    psycho:     <PsychoAnalysis />,
    hypothesis: <HypothesisView />,
    infotheory: <InfoTheory />,
    models:     <ModelsView />,
    classifier: <Classifier />,
    dataset:    <DatasetExplorer />,
  }

  return (
    <div style={{ display: 'flex', minHeight: '100vh' }}>
      {/* ── Sidebar ───────────────────────────────────────────────────────── */}
      <aside style={{
        width: 260, flexShrink: 0,
        background: 'var(--bg-deep)',
        borderRight: '1px solid var(--border)',
        display: 'flex', flexDirection: 'column',
        position: 'sticky', top: 0, height: '100vh',
        overflowY: 'auto',
      }}>
        {/* Logo */}
        <div style={{ padding: '24px 20px 20px', borderBottom: '1px solid var(--border)' }}>
          <div style={{
            fontFamily: 'var(--font-display)', fontSize: 20, fontWeight: 700,
            color: 'var(--cyan)', letterSpacing: '0.1em', lineHeight: 1.2
          }}>
            PSYCHO<br />
            <span style={{ color: 'var(--red)' }}>SPAM</span>
          </div>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--text-muted)', letterSpacing: '0.1em', marginTop: 8 }}>
            FORENSIC ANALYSIS v1.0
          </div>
        </div>

        {/* Research tag */}
        <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border)' }}>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--text-muted)', letterSpacing: '0.05em', lineHeight: 1.5 }}>
            FRAMEWORK<br />
            <span style={{ color: 'var(--amber)' }}>CIALDINI 6-PRINCIPLES</span>
          </div>
        </div>

        {/* Nav */}
        <nav style={{ padding: '16px 0', flex: 1 }}>
          {NAV.map(item => {
            const isActive = active === item.id
            return (
              <button key={item.id} onClick={() => setActive(item.id)} style={{
                display: 'flex', alignItems: 'center', gap: 12,
                width: '100%', padding: '12px 24px',
                background: isActive ? 'var(--cyan-faint)' : 'transparent',
                borderLeft: isActive ? '3px solid var(--cyan)' : '3px solid transparent',
                border: 'none', borderRight: 'none', borderTop: 'none', borderBottom: 'none',
                color: isActive ? 'var(--cyan)' : 'var(--text-secondary)',
                fontFamily: 'var(--font-body)', fontSize: 13, fontWeight: isActive ? 600 : 400,
                letterSpacing: '0.04em',
                textAlign: 'left', cursor: 'pointer', transition: 'all 0.2s ease',
              }}>
                <span style={{ fontSize: 16, opacity: isActive ? 1 : 0.6 }}>{item.icon}</span>
                <span>{item.label}</span>
                <span style={{ marginLeft: 'auto', fontSize: 10, fontFamily: 'var(--font-mono)', opacity: 0.4 }}>{item.tag}</span>
              </button>
            )
          })}
        </nav>

        {/* Footer */}
        <div style={{ padding: '20px 24px', borderTop: '1px solid var(--border)' }}>
          <div style={{ fontFamily: 'var(--font-body)', fontSize: 11, color: 'var(--text-muted)', lineHeight: 1.6 }}>
            CSEG3057 — SEM VI<br />
            B.TECH CSE · UPES<br />
            <span style={{ color: 'var(--green)', display: 'inline-block', marginTop: 8, fontWeight: 500 }}>● BACKEND CONNECTED</span>
          </div>
        </div>
      </aside>

      {/* ── Main Content ──────────────────────────────────────────────────── */}
      <main style={{ flex: 1, padding: '32px', overflowY: 'auto', minWidth: 0 }}>
        {PAGE[active]}
      </main>
    </div>
  )
}
