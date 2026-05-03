// Classifier.jsx — Live Message Classifier with Psycholinguistic Explainability
import React, { useState } from 'react'
import { RadarChart, Radar, PolarGrid, PolarAngleAxis, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Cell } from 'recharts'
import { classifyMessage } from '../hooks/useAPI.js'
import { Card, Badge, SectionHeader } from './UI.jsx'

const DIM_COLORS = { urgency:'#FFB300', fear:'#FF1744', greed:'#00E676', authority:'#00E5FF', scarcity:'#AA00FF', social_proof:'#F50057' }
const DIM_LABELS = { urgency:'Urgency', fear:'Fear', greed:'Greed', authority:'Authority', scarcity:'Scarcity', social_proof:'Social Proof' }

const EXAMPLE_MSGS = [
  { label: 'Spam (Greed)', text: 'CONGRATULATIONS! You have WON a FREE iPhone! CLAIM NOW at www.freeprize.com before deadline expires!!!' },
  { label: 'Spam (Fear)',  text: 'URGENT: Your bank account has been SUSPENDED due to suspicious activity. Verify your identity NOW to avoid PERMANENT CLOSURE.' },
  { label: 'Spam (Auth)', text: 'OFFICIAL Microsoft SECURITY ALERT: Your computer is COMPROMISED. Call our support team 0800-999-888 IMMEDIATELY for assistance.' },
  { label: 'Ham',         text: 'Hey, are you coming to dinner tonight? Let me know so I can make a reservation. See you at 7!' },
  { label: 'Ham',         text: 'The meeting has been rescheduled to 3pm on Friday. Please review the attached agenda before attending.' },
]

function PredictionBadge({ prediction, confidence }) {
  const color    = prediction === 'spam' ? '#FF1744' : prediction === 'suspicious' ? '#FFB300' : '#00E676'
  const bgColor  = `${color}15`
  const icon     = prediction === 'spam' ? '⚠' : prediction === 'suspicious' ? '?' : '✓'
  return (
    <div style={{
      display: 'inline-flex', alignItems: 'center', gap: 10,
      background: bgColor, border: `2px solid ${color}`,
      borderRadius: 8, padding: '12px 20px',
    }}>
      <span style={{ fontSize: 24 }}>{icon}</span>
      <div>
        <div style={{ fontFamily: 'var(--font-display)', fontSize: 18, fontWeight: 700, color }}>{prediction.toUpperCase()}</div>
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--text-secondary)' }}>Confidence: {(confidence * 100).toFixed(1)}%</div>
      </div>
    </div>
  )
}

export default function Classifier() {
  const [input,   setInput]   = useState('')
  const [result,  setResult]  = useState(null)
  const [loading, setLoading] = useState(false)
  const [error,   setError]   = useState(null)

  const classify = async (text) => {
    if (!text.trim()) return
    setLoading(true); setError(null); setResult(null)
    try {
      const data = await classifyMessage(text)
      setResult(data)
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }

  const handleExample = (msg) => { setInput(msg.text); classify(msg.text) }

  // Prepare radar data for the result
  const radarData = result ? Object.entries(DIM_LABELS).map(([k, v]) => ({
    dimension: v,
    score: parseFloat((result.scores[k] || 0).toFixed(3)),
  })) : []

  // Prepare evidence bars
  const evidenceBars = result ? Object.entries(result.evidence || {}).map(([dim, ev]) => ({
    name: DIM_LABELS[dim] || dim,
    weight: ev.total_weight || 0,
    color: DIM_COLORS[dim],
  })).sort((a, b) => b.weight - a.weight).filter(d => d.weight > 0) : []

  return (
    <div>
      <SectionHeader
        tag="05 — LIVE CLASSIFIER"
        title="Real-Time Psycholinguistic Classifier"
        description="Enter any message to analyse its manipulation profile across all 6 Cialdini dimensions. The classifier explains exactly which psychological tactics were detected and why."
      />

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
        {/* Input Panel */}
        <div>
          <Card title="Message Input" style={{ marginBottom: 16 }}>
            <textarea
              value={input}
              onChange={e => setInput(e.target.value)}
              placeholder="Enter a message to classify..."
              rows={6}
              style={{
                width: '100%', padding: '12px',
                background: 'var(--bg-deep)', border: '1px solid var(--border)',
                borderRadius: 'var(--radius-sm)', color: 'var(--text-primary)',
                fontFamily: 'var(--font-mono)', fontSize: 12, resize: 'vertical',
                outline: 'none', transition: 'border-color 0.2s',
                lineHeight: 1.6,
              }}
              onFocus={e => e.target.style.borderColor = 'var(--cyan)'}
              onBlur={e => e.target.style.borderColor = 'var(--border)'}
            />
            <button
              onClick={() => classify(input)}
              disabled={loading || !input.trim()}
              style={{
                marginTop: 12, width: '100%', padding: '11px',
                background: loading ? 'var(--bg-elevated)' : 'var(--cyan-glow)',
                border: '1px solid var(--cyan)', borderRadius: 'var(--radius-sm)',
                color: 'var(--cyan)', fontFamily: 'var(--font-mono)', fontSize: 12,
                letterSpacing: '0.1em', textTransform: 'uppercase',
                cursor: loading ? 'not-allowed' : 'pointer', opacity: loading ? 0.6 : 1,
                transition: 'all 0.15s',
              }}
            >
              {loading ? '◌ Analysing...' : '▶ Analyse Message'}
            </button>
          </Card>

          {/* Example messages */}
          <Card title="Example Messages" subtitle="Click to test">
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {EXAMPLE_MSGS.map((msg, i) => (
                <button key={i} onClick={() => handleExample(msg)} style={{
                  textAlign: 'left', padding: '10px 12px',
                  background: 'var(--bg-deep)', border: '1px solid var(--border)',
                  borderRadius: 'var(--radius-sm)', cursor: 'pointer', transition: 'all 0.15s',
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                    <Badge color={msg.label.startsWith('Spam') ? 'red' : 'green'}>{msg.label}</Badge>
                  </div>
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--text-secondary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {msg.text}
                  </div>
                </button>
              ))}
            </div>
          </Card>
        </div>

        {/* Results Panel */}
        <div>
          {error && (
            <Card accent="red" style={{ marginBottom: 16 }}>
              <div style={{ color: 'var(--red)', fontFamily: 'var(--font-mono)', fontSize: 13 }}>⚠ {error}</div>
            </Card>
          )}

          {result && (
            <>
              {/* Prediction */}
              <Card title="Classification Result" style={{ marginBottom: 16 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
                  <PredictionBadge prediction={result.prediction} confidence={result.confidence} />
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.8 }}>
                    Manipulation Score: <span style={{ color: 'var(--red)' }}>{result.scores.manipulation_score?.toFixed(1)}/100</span><br />
                    Shannon Entropy: <span style={{ color: 'var(--cyan)' }}>{result.scores.shannon_entropy?.toFixed(4)} bits</span><br />
                    Lexical Diversity: <span style={{ color: 'var(--green)' }}>{result.scores.lexical_diversity?.toFixed(4)}</span><br />
                    Dominant Tactic: <span style={{ color: 'var(--amber)' }}>{DIM_LABELS[result.scores.dominant_tactic] || result.scores.dominant_tactic}</span>
                  </div>
                </div>
              </Card>

              {/* Radar */}
              <Card title="Psycholinguistic Profile" style={{ marginBottom: 16 }}>
                <ResponsiveContainer width="100%" height={200}>
                  <RadarChart data={radarData}>
                    <PolarGrid stroke="var(--border)" />
                    <PolarAngleAxis dataKey="dimension" tick={{ fill: 'var(--text-secondary)', fontSize: 10 }} />
                    <Radar name="Score" dataKey="score" stroke={result.prediction === 'spam' ? '#FF1744' : result.prediction === 'suspicious' ? '#FFB300' : '#00E676'}
                      fill={result.prediction === 'spam' ? '#FF1744' : result.prediction === 'suspicious' ? '#FFB300' : '#00E676'} fillOpacity={0.25} />
                    <Tooltip contentStyle={{ background: 'var(--bg-elevated)', border: '1px solid var(--border-glow)', borderRadius: 8, fontFamily: 'var(--font-mono)', fontSize: 12 }} />
                  </RadarChart>
                </ResponsiveContainer>
              </Card>

              {/* Evidence */}
              {evidenceBars.length > 0 && (
                <Card title="Evidence: Detected Patterns">
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    {evidenceBars.map(d => (
                      <div key={d.name}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4, fontFamily: 'var(--font-mono)', fontSize: 11 }}>
                          <span style={{ color: d.color }}>{d.name}</span>
                          <span style={{ color: 'var(--text-secondary)' }}>weight: {d.weight.toFixed(3)}</span>
                        </div>
                        <div style={{ height: 5, background: 'var(--border)', borderRadius: 2 }}>
                          <div style={{ height: '100%', width: `${Math.min(d.weight / 15 * 100, 100)}%`, background: d.color, borderRadius: 2, boxShadow: `0 0 6px ${d.color}66` }} />
                        </div>
                        {/* Show top matched patterns */}
                        {result.evidence[Object.keys(DIM_LABELS).find(k => DIM_LABELS[k] === d.name)]?.top_patterns?.map((p, i) => (
                          <div key={i} style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--text-muted)', marginTop: 2, paddingLeft: 8 }}>
                            → "{p.match}" (w={p.weight})
                          </div>
                        ))}
                      </div>
                    ))}
                  </div>
                </Card>
              )}

              {evidenceBars.length === 0 && result.prediction === 'ham' && (
                <Card accent="green">
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: 12, color: 'var(--green)' }}>
                    ✓ No psycholinguistic manipulation patterns detected.<br />
                    <span style={{ color: 'var(--text-secondary)' }}>This message shows low manipulation signal across all 6 Cialdini dimensions.</span>
                  </div>
                </Card>
              )}
            </>
          )}

          {!result && !error && !loading && (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: 300 }}>
              <div style={{ textAlign: 'center', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', fontSize: 13 }}>
                <div style={{ fontSize: 40, marginBottom: 16, opacity: 0.3 }}>◎</div>
                Enter a message or click an example<br />to see the psycholinguistic analysis
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
