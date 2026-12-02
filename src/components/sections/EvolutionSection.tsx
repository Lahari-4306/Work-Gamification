'use client'

import { useState } from 'react'
import * as THREE from 'three'
import { GlassCard, Button } from '../ui'
import { LazyEvolutionIsland } from '../islands/EvolutionIsland'

interface EvolutionSectionProps {
  className?: string
}

export function EvolutionSection({ className = '' }: EvolutionSectionProps) {
  const [selectedCreature, setSelectedCreature] = useState<{ name: string; info: string; era: string } | null>(null)

  return (
    <section
      id="evolution"
      className={`py-20 px-6 lg:px-20 relative ${className}`}
      style={{ background: 'var(--color-background)' }}
    >
      {/* 3D Canvas */}
      <div className="absolute inset-0 -z-10" style={{ width: '100%', height: '100%', minHeight: '600px' }}>
        <LazyEvolutionIsland
          className="w-full h-full"
          onCreatureClick={(name: string, _position: THREE.Vector3, info: string, era: string) => {
            setSelectedCreature({ name, info, era })
          }}
        />
      </div>

      <div className="relative max-w-7xl mx-auto">
        {/* Section Header */}
        <div className="text-center mb-12">
          <h2 className="text-4xl lg:text-5xl font-light tracking-tight mb-6" style={{ color: 'var(--color-text)' }}>
            Evolution Timeline
          </h2>
          <p className="text-lg max-w-3xl mx-auto mb-8" style={{ color: 'var(--color-text-muted)' }}>
            3.8 billion years of life on Earth. Scroll through the major transitions
            from the first cells to modern humans.
          </p>

          {/* Time Scale Indicator */}
          <div className="flex items-center justify-center gap-4 text-sm" style={{ color: 'var(--color-text-muted)' }}>
            <span>3.8 Ga</span>
            <div className="flex-1 max-w-md h-1 rounded-full" style={{ background: 'linear-gradient(90deg, var(--color-primary), var(--color-accent), #ef4444, #8b5cf6)' }} />
            <span>Present</span>
          </div>
        </div>

        {/* Main Content */}
        <div className="grid lg:grid-cols-3 gap-8">
          {/* Left: Era List */}
          <div className="lg:col-span-1 space-y-3 max-h-[600px] overflow-y-auto pr-4">
            {eras.map((era) => (
              <EraCard
                key={era.name}
                era={era}
                isSelected={selectedCreature?.era === era.name}
                onClick={() => {}}
              />
            ))}
          </div>

          {/* Right: Detail Panel */}
          <div className="lg:col-span-2 space-y-6">
            {selectedCreature ? (
              <CreatureDetail
                creature={selectedCreature}
                onClose={() => setSelectedCreature(null)}
              />
            ) : (
              <GlassCard className="h-[300px] flex items-center justify-center p-12">
                <div className="text-center">
                  <div className="w-20 h-20 mx-auto mb-6 rounded-full flex items-center justify-center" style={{ background: 'var(--color-primary)20', color: 'var(--color-primary)' }}>
                    <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                      <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
                      <path d="M12 12c-2.5 0-4 1.5-4 3.5s1.5 3.5 4 3.5 4-1.5 4-3.5-1.5-3.5-4-3.5z" />
                    </svg>
                  </div>
                  <h3 className="text-2xl font-light mb-3" style={{ color: 'var(--color-text)' }}>
                    Click a Creature to Explore
                  </h3>
                  <p style={{ color: 'var(--color-text-muted)' }}>
                    Select any organism from the timeline or click directly in the 3D view to learn its evolutionary significance.
                  </p>
                </div>
              </GlassCard>
            )}

            {/* Major Transitions */}
            <GlassCard className="p-6">
              <h3 className="text-xl font-light mb-6" style={{ color: 'var(--color-text)' }}>Major Evolutionary Transitions</h3>
              <div className="space-y-4">
                {majorTransitions.map((transition, i) => (
                  <TransitionItem key={i} {...transition} />
                ))}
              </div>
            </GlassCard>
          </div>
        </div>
      </div>
    </section>
  )
}

const eras = [
  { name: 'origin', label: 'Origin of Life', period: '3.8–3.5 Ga', color: '#8b5cf6' },
  { name: 'prokaryotes', label: 'Prokaryotes Diversify', period: '3.5–2.5 Ga', color: '#0ea5e9' },
  { name: 'eukaryotes', label: 'Eukaryotes Emerge', period: '2.1–1.6 Ga', color: '#22c55e' },
  { name: 'cambrian', label: 'Cambrian Explosion', period: '541–485 Ma', color: '#eab308' },
  { name: 'fish', label: 'Age of Fishes', period: '419–359 Ma', color: '#f97316' },
  { name: 'amphibians', label: 'Tetrapods on Land', period: '359–299 Ma', color: '#ef4444' },
  { name: 'reptiles', label: 'Age of Reptiles', period: '252–66 Ma', color: '#f43f5e' },
  { name: 'mammals', label: 'Age of Mammals', period: '66 Ma – Present', color: '#8b5cf6' },
]

const majorTransitions = [
  { title: 'Origin of Life', description: 'Self-replicating RNA in protocells. RNA world precedes DNA/protein life.', time: '~3.8 Ga' },
  { title: 'Photosynthesis', description: 'Cyanobacteria produce oxygen. Great Oxidation Event transforms atmosphere.', time: '~2.4 Ga' },
  { title: 'Eukaryogenesis', description: 'Endosymbiosis creates mitochondria. Nucleus, organelles enable complexity.', time: '~1.8 Ga' },
  { title: 'Multicellularity', description: 'Cells specialize and cooperate. Independent origins in plants, animals, fungi.', time: '~1.0 Ga' },
  { title: 'Cambrian Explosion', description: 'Rapid diversification of animal body plans. First hard parts, predators, eyes.', time: '~540 Ma' },
  { title: 'Vertebrates on Land', description: 'Tetrapods evolve from lobe-finned fish. Lungs, limbs, amniotic egg.', time: '~370 Ma' },
  { title: 'Amniote Egg', description: 'Reproduction independent of water. Synapsids (mammal line) and sauropsids (reptile line) diverge.', time: '~310 Ma' },
  { title: 'Dinosaur Dominance', description: 'Archosaurs rule for 165M years. Birds evolve from theropod dinosaurs.', time: '252–66 Ma' },
  { title: 'Mammal Radiation', description: 'After K-Pg extinction, mammals diversify. Placental and marsupial groups expand.', time: '66 Ma – Present' },
  { title: 'Human Evolution', description: 'Bipedalism, tool use, brain expansion. Homo sapiens emerges ~300 ka.', time: '~7 Ma – Present' },
]

interface EraCardProps {
  era: typeof eras[0]
  isSelected: boolean
  onClick: () => void
}

function EraCard({ era, isSelected, onClick }: EraCardProps) {
  return (
    <GlassCard
      className={`p-4 cursor-pointer transition-all duration-300 relative overflow-hidden ${isSelected ? 'ring-2' : ''}`}
      style={{
        borderLeft: `4px solid ${era.color}`,
        background: isSelected ? `${era.color}15` : 'var(--color-surface)',
      }}
      onClick={onClick}
    >
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 flex-shrink-0 rounded-lg flex items-center justify-center text-xs font-medium" style={{ background: `${era.color}20`, color: era.color }}>
          {era.period}
        </div>
        <div className="flex-1 min-w-0">
          <h4 className="font-medium truncate" style={{ color: 'var(--color-text)' }}>{era.label}</h4>
        </div>
      </div>
    </GlassCard>
  )
}

interface CreatureDetailProps {
  creature: { name: string; info: string; era: string }
  onClose: () => void
}

function CreatureDetail({ creature, onClose }: CreatureDetailProps) {
  const eraInfo = eras.find(e => e.name === creature.era)
  const eraColor = eraInfo?.color || 'var(--color-primary)'

  return (
    <GlassCard className="p-6" style={{ borderLeft: `4px solid ${eraColor}` }}>
      <div className="flex items-start justify-between mb-4">
        <div>
          <span className="inline-block px-3 py-1 text-xs font-medium uppercase tracking-wider rounded-full mb-3" style={{ background: `${eraColor}20`, color: eraColor }}>
            {eraInfo?.label || creature.era}
          </span>
          <h3 className="text-xl font-light" style={{ color: 'var(--color-text)' }}>{creature.name}</h3>
        </div>
        <button onClick={onClose} className="p-2 rounded-lg hover:bg-white/10 transition-colors" style={{ color: 'var(--color-text-muted)' }}>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        </button>
      </div>
      <p className="leading-relaxed mb-6" style={{ color: 'var(--color-text)' }}>{creature.info}</p>
      <Button variant="outline" onClick={onClose} className="w-full md:w-auto">
        Back to Timeline
      </Button>
    </GlassCard>
  )
}

interface TransitionItemProps {
  title: string
  description: string
  time: string
}

function TransitionItem({ title, description, time }: TransitionItemProps) {
  return (
    <div className="flex items-start gap-4 p-4 rounded-lg" style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)' }}>
      <div className="w-24 flex-shrink-0 text-right font-mono text-sm" style={{ color: 'var(--color-primary)' }}>
        {time}
      </div>
      <div className="flex-1">
        <h4 className="font-medium" style={{ color: 'var(--color-text)' }}>{title}</h4>
        <p className="text-sm mt-1" style={{ color: 'var(--color-text-muted)' }}>{description}</p>
      </div>
    </div>
  )
}