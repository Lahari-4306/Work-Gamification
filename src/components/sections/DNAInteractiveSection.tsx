'use client'

import { useState } from 'react'
import * as THREE from 'three'
import { GlassCard, Button } from '../ui'
import { LazyDNAInteractiveIsland } from '../islands/DNAInteractiveIsland'

interface DNAInteractiveSectionProps {
  className?: string
}

export function DNAInteractiveSection({ className = '' }: DNAInteractiveSectionProps) {
  const [selectedBase, setSelectedBase] = useState<{ base: string; complement: string; index: number } | null>(null)

  return (
    <section
      id="dna-interactive"
      className={`py-20 px-6 lg:px-20 relative ${className}`}
      style={{ background: 'var(--color-surface)' }}
    >
      {/* 3D Canvas */}
      <div className="absolute inset-0 -z-10" style={{ width: '100%', height: '100%', minHeight: '600px' }}>
        <LazyDNAInteractiveIsland
          className="w-full h-full"
          onBasePairClick={(base: 'A' | 'T' | 'G' | 'C', index: number, _position: THREE.Vector3) => {
            const complement = getComplement(base)
            setSelectedBase({ base, complement, index })
          }}
        />
      </div>

      <div className="relative max-w-7xl mx-auto">
        {/* Section Header */}
        <div className="text-center mb-12">
          <h2 className="text-4xl lg:text-5xl font-light tracking-tight mb-6" style={{ color: 'var(--color-text)' }}>
            DNA Interactive
          </h2>
          <p className="text-lg max-w-3xl mx-auto mb-8" style={{ color: 'var(--color-text-muted)' }}>
            Explore the double helix. Click base pairs to see their structure.
            Scroll down to witness DNA replication in action.
          </p>

          {/* Scroll indicator */}
          <div className="flex items-center justify-center gap-2 text-sm" style={{ color: 'var(--color-text-muted)' }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M12 2v20M17 5H7M20 12H4M17 19H7M5 5l14 14M19 5l-14 14" />
            </svg>
            <span>Scroll to see replication</span>
          </div>
        </div>

        {/* Main Content */}
        <div className="grid lg:grid-cols-3 gap-8">
          {/* Left: Info Panel */}
          <div className="lg:col-span-1 space-y-6">
            {/* DNA Structure Overview */}
            <GlassCard className="p-6">
              <h3 className="text-xl font-light mb-4" style={{ color: 'var(--color-text)' }}>DNA Structure</h3>
              <div className="space-y-4">
                <BasePairInfo base="Adenine (A)" complement="Thymine (T)" color="#0ea5e9" bonds={2} />
                <BasePairInfo base="Guanine (G)" complement="Cytosine (C)" color="#22c55e" bonds={3} />
              </div>
              <div className="mt-6 p-4 rounded-lg" style={{ background: 'var(--color-primary)10', border: '1px solid var(--color-primary)20' }}>
                <p className="text-sm" style={{ color: 'var(--color-text-muted)' }}>
                  <strong style={{ color: 'var(--color-text)' }}>Chargaff's Rules:</strong> A=T and G=C.
                  The amount of adenine equals thymine; guanine equals cytosine.
                </p>
              </div>
            </GlassCard>

            {/* Selected Base Pair Detail */}
            {selectedBase && (
              <GlassCard className="p-6" style={{ borderLeft: '4px solid var(--color-accent)' }}>
                <h3 className="text-xl font-light mb-4" style={{ color: 'var(--color-text)' }}>Selected Base Pair</h3>
                <div className="flex items-center justify-center gap-4 mb-4">
                  <BaseBadge base={selectedBase.base} />
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ color: 'var(--color-text-muted)' }}>
                    <line x1="5" y1="12" x2="19" y2="12" />
                    <polyline points="12 5 19 12 12 19" />
                  </svg>
                  <BaseBadge base={selectedBase.complement} />
                </div>
                <p className="text-sm text-center" style={{ color: 'var(--color-text-muted)' }}>
                  Base pair #{selectedBase.index + 1} • {selectedBase.base === 'A' || selectedBase.base === 'T' ? '2' : '3'} hydrogen bonds
                </p>
                <Button variant="outline" onClick={() => setSelectedBase(null)} className="w-full mt-4">
                  Clear Selection
                </Button>
              </GlassCard>
            )}

            {!selectedBase && (
              <GlassCard className="p-6">
                <h3 className="text-xl font-light mb-4" style={{ color: 'var(--color-text)' }}>Click a Base Pair</h3>
                <p style={{ color: 'var(--color-text-muted)' }}>
                  Click any base pair in the 3D helix to see its details here.
                  The helix shows 36 base pairs with accurate A-T and G-C pairing.
                </p>
              </GlassCard>
            )}
          </div>

          {/* Right: Detail Panels */}
          <div className="lg:col-span-2 space-y-6">
            {/* Replication Info */}
            <GlassCard className="p-6" style={{ borderLeft: '4px solid var(--color-primary)' }}>
              <div className="flex items-start justify-between mb-4">
                <div>
                  <span className="inline-block px-3 py-1 text-xs font-medium uppercase tracking-wider rounded-full mb-3" style={{ background: 'var(--color-primary)20', color: 'var(--color-primary)' }}>
                    Replication
                  </span>
                  <h3 className="text-xl font-light mb-2" style={{ color: 'var(--color-text)' }}>DNA Replication Fork</h3>
                  <p style={{ color: 'var(--color-text-muted)' }}>
                    As you scroll down, the 3D scene transitions to show the replication machinery.
                    Watch helicase unwind DNA and polymerases synthesize new strands.
                  </p>
                </div>
              </div>

              <div className="grid md:grid-cols-2 gap-4 mb-6">
                <ReplicationComponent name="Helicase" function="Unwinds DNA double helix" color="#8b5cf6" />
                <ReplicationComponent name="DNA Pol III (Leading)" function="Continuous 5'→3' synthesis" color="#22c55e" />
                <ReplicationComponent name="DNA Pol III (Lagging)" function="Okazaki fragments" color="#f97316" />
                <ReplicationComponent name="Primase" function="Synthesizes RNA primers" color="#eab308" />
                <ReplicationComponent name="SSB Proteins" function="Stabilize single strands" color="#3b82f6" />
                <ReplicationComponent name="DNA Ligase" function="Joins Okazaki fragments" color="#ef4444" />
              </div>

              <div className="p-4 rounded-lg" style={{ background: 'var(--color-background)', border: '1px solid var(--color-border)' }}>
                <h4 className="font-medium mb-2 text-sm uppercase tracking-wider" style={{ color: 'var(--color-primary)' }}>Key Concepts</h4>
                <ul className="space-y-1 text-sm" style={{ color: 'var(--color-text-muted)' }}>
                  <li>• Semi-conservative: each new DNA has one old, one new strand</li>
                  <li>• Leading strand: synthesized continuously</li>
                  <li>• Lagging strand: synthesized as Okazaki fragments</li>
                  <li>• Primers: RNA segments needed to start synthesis</li>
                  <li>• Proofreading: 3'→5' exonuclease activity corrects errors</li>
                </ul>
              </div>
            </GlassCard>

            {/* Base Composition */}
            <GlassCard className="p-6">
              <h3 className="text-xl font-light mb-4" style={{ color: 'var(--color-text)' }}>Base Composition</h3>
              <div className="grid grid-cols-2 gap-4">
                <BaseStat base="A" complement="T" percent="30%" color="#0ea5e9" />
                <BaseStat base="T" complement="A" percent="30%" color="#0ea5e9" />
                <BaseStat base="G" complement="C" percent="20%" color="#22c55e" />
                <BaseStat base="C" complement="G" percent="20%" color="#22c55e" />
              </div>
              <p className="text-sm mt-4" style={{ color: 'var(--color-text-muted)' }}>
                Human genome: ~3 billion base pairs • GC content varies by region (41% average)
              </p>
            </GlassCard>
          </div>
        </div>
      </div>
    </section>
  )
}

function getComplement(base: string): string {
  const pairs: Record<string, string> = { A: 'T', T: 'A', G: 'C', C: 'G' }
  return pairs[base] || 'A'
}

interface BasePairInfoProps {
  base: string
  complement: string
  color: string
  bonds: number
}

function BasePairInfo({ base, complement, color, bonds }: BasePairInfoProps) {
  return (
    <div className="flex items-center gap-4 p-4 rounded-lg" style={{ background: 'var(--color-background)', border: '1px solid var(--color-border)' }}>
      <div className="w-12 h-12 rounded-lg flex items-center justify-center text-sm font-medium" style={{ background: `${color}20`, color }}>
        {base.split(' ')[0][0]}
      </div>
      <div className="flex-1">
        <div className="font-medium" style={{ color: 'var(--color-text)' }}>{base}</div>
        <div className="text-sm" style={{ color: 'var(--color-text-muted)' }}>Pairs with {complement}</div>
      </div>
      <div className="w-20 h-20 rounded-full border-2 flex items-center justify-center text-2xl font-bold" style={{ borderColor: color, color }}>
        {bonds}
      </div>
    </div>
  )
}

interface BaseBadgeProps {
  base: string
}

function BaseBadge({ base }: BaseBadgeProps) {
  const colors: Record<string, string> = {
    A: '#0ea5e9', T: '#0ea5e9', G: '#22c55e', C: '#22c55e'
  }
  const color = colors[base] || '#64748b'

  return (
    <div className="w-16 h-16 rounded-xl flex items-center justify-center text-2xl font-bold" style={{ background: `${color}20`, color, border: `2px solid ${color}40` }}>
      {base}
    </div>
  )
}

interface ReplicationComponentProps {
  name: string
  function: string
  color: string
}

function ReplicationComponent({ name, function: fn, color }: ReplicationComponentProps) {
  return (
    <div className="p-4 rounded-lg flex items-start gap-3" style={{ background: 'var(--color-background)', border: '1px solid var(--color-border)' }}>
      <div className="w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0" style={{ background: `${color}20`, color }}>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="12" cy="12" r="10" />
          <path d="M12 6v6l4 2" />
        </svg>
      </div>
      <div>
        <div className="font-medium" style={{ color: 'var(--color-text)' }}>{name}</div>
        <div className="text-sm" style={{ color: 'var(--color-text-muted)' }}>{fn}</div>
      </div>
    </div>
  )
}

interface BaseStatProps {
  base: string
  complement: string
  percent: string
  color: string
}

function BaseStat({ base, complement, percent, color }: BaseStatProps) {
  return (
    <div className="p-4 rounded-lg text-center" style={{ background: 'var(--color-background)', border: '1px solid var(--color-border)' }}>
      <div className="w-16 h-16 mx-auto mb-3 rounded-full flex items-center justify-center text-2xl font-bold" style={{ background: `${color}20`, color, border: `2px solid ${color}40` }}>
        {base}
      </div>
      <div className="text-3xl font-light mb-1" style={{ color: 'var(--color-text)' }}>{percent}</div>
      <div className="text-sm" style={{ color: 'var(--color-text-muted)' }}>Pairs with {complement}</div>
    </div>
  )
}