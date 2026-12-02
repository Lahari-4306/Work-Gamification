'use client'

import { useState } from 'react'
import * as THREE from 'three'
import { GlassCard, Button } from '../ui'
import { LazyHumanBodyIsland } from '../islands/HumanBodyIsland'

interface HumanBodySectionProps {
  className?: string
}

export function HumanBodySection({ className = '' }: HumanBodySectionProps) {
  const [selectedOrgan, setSelectedOrgan] = useState<{ name: string; info: string; system: string } | null>(null)
  const [currentSystem, setCurrentSystem] = useState<string>('all')

  const systems = ['all', 'circulatory', 'respiratory', 'digestive', 'nervous']

  return (
    <section
      id="human-body"
      className={`py-20 px-6 lg:px-20 relative ${className}`}
      style={{ background: 'var(--color-background)' }}
    >
      {/* 3D Canvas */}
      <div className="absolute inset-0 -z-10" style={{ width: '100%', height: '100%', minHeight: '600px' }}>
        <LazyHumanBodyIsland
          className="w-full h-full"
          onOrganClick={(name: string, _position: THREE.Vector3, info: string) => {
            setSelectedOrgan({ name, info, system: '' })
          }}
        />
      </div>

      <div className="relative max-w-7xl mx-auto">
        {/* Section Header */}
        <div className="text-center mb-12">
          <h2 className="text-4xl lg:text-5xl font-light tracking-tight mb-6" style={{ color: 'var(--color-text)' }}>
            Human Body Explorer
          </h2>
          <p className="text-lg max-w-3xl mx-auto mb-8" style={{ color: 'var(--color-text-muted)' }}>
            Journey through the major organ systems. Scroll to tour circulatory, respiratory,
            digestive, and nervous systems in 3D.
          </p>

          {/* System Filter */}
          <div className="flex flex-wrap justify-center gap-2">
            {systems.map(sys => (
              <Button
                key={sys}
                variant={currentSystem === sys ? 'primary' : 'ghost'}
                size="sm"
                onClick={() => setCurrentSystem(sys)}
                className="rounded-lg"
              >
                {sys.charAt(0).toUpperCase() + sys.slice(1)}
              </Button>
            ))}
          </div>
        </div>

        {/* Main Content */}
        <div className="grid lg:grid-cols-3 gap-8">
          {/* Left: Organ List */}
          <div className="lg:col-span-1 space-y-3 max-h-[600px] overflow-y-auto pr-4">
            {filteredOrgans.map((org) => (
              <OrganCard
                key={org.name}
                organ={org}
                isSelected={selectedOrgan?.name === org.name}
                onClick={() => setSelectedOrgan({ name: org.name, info: org.info, system: org.system })}
              />
            ))}
          </div>

          {/* Right: Detail Panel */}
          <div className="lg:col-span-2 space-y-6">
            {selectedOrgan ? (
              <OrganDetail
                organ={selectedOrgan}
                onClose={() => setSelectedOrgan(null)}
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
                    Click an Organ to Explore
                  </h3>
                  <p style={{ color: 'var(--color-text-muted)' }}>
                    Select any organ from the list or click directly in the 3D view to learn its structure and function.
                  </p>
                </div>
              </GlassCard>
            )}

            {/* System Overview Cards */}
            <div className="grid md:grid-cols-2 gap-4">
              {systemCards.map(card => (
                <SystemCard key={card.system} {...card} isActive={currentSystem === card.system || currentSystem === 'all'} />
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

const filteredOrgans = [
  { name: 'Heart', info: 'Muscular pump that circulates blood. Beats ~100,000 times/day. Four chambers: two atria, two ventricles.', system: 'circulatory', color: '#ef4444' },
  { name: 'Left Lung', info: 'Exchanges oxygen and CO2. Two lobes. Receives deoxygenated blood from heart via pulmonary artery.', system: 'respiratory', color: '#fb923c' },
  { name: 'Right Lung', info: 'Exchanges oxygen and CO2. Three lobes. Sends oxygenated blood to heart via pulmonary veins.', system: 'respiratory', color: '#f97316' },
  { name: 'Brain', info: 'Control center of nervous system. ~86 billion neurons. Processes sensory info, controls movement, cognition, emotion.', system: 'nervous', color: '#8b5cf6' },
  { name: 'Liver', info: 'Largest internal organ. Detoxifies blood, produces bile, stores glycogen, synthesizes proteins. Over 500 functions.', system: 'digestive', color: '#f97316' },
  { name: 'Stomach', info: 'J-shaped muscular sac. Secretes acid and enzymes to break down food. Holds ~1.5 liters. Churns food into chyme.', system: 'digestive', color: '#fb923c' },
  { name: 'Intestines', info: 'Small intestine (6m): absorbs nutrients. Large intestine (1.5m): absorbs water, forms feces. Home to trillions of microbes.', system: 'digestive', color: '#eab308' },
  { name: 'Left Kidney', info: 'Filters blood, removes waste, balances electrolytes and fluid. Produces urine. Filters ~180L blood/day.', system: 'circulatory', color: '#ef4444' },
  { name: 'Right Kidney', info: 'Filters blood, removes waste, balances electrolytes and fluid. Slightly lower due to liver above.', system: 'circulatory', color: '#ef4444' },
  { name: 'Spinal Cord', info: 'Main communication highway between brain and body. 31 pairs of spinal nerves. Protected by vertebral column.', system: 'nervous', color: '#8b5cf6' },
]

const systemCards = [
  { system: 'circulatory', name: 'Circulatory System', description: 'Heart, blood vessels, blood. Transports O2, nutrients, hormones. ~100,000 km of vessels.', color: '#ef4444', icon: <HeartIcon /> },
  { system: 'respiratory', name: 'Respiratory System', description: 'Lungs, airways. Gas exchange - O2 in, CO2 out. ~480 million alveoli.', color: '#fb923c', icon: <LungsIcon /> },
  { system: 'digestive', name: 'Digestive System', description: 'Stomach, intestines, liver, pancreas. Breaks down food, absorbs nutrients. ~9m tract.', color: '#eab308', icon: <StomachIcon /> },
  { system: 'nervous', name: 'Nervous System', description: 'Brain, spinal cord, nerves. Control & communication. 86B neurons, 100T synapses.', color: '#8b5cf6', icon: <BrainIcon /> },
]

interface OrganCardProps {
  organ: typeof filteredOrgans[0]
  isSelected: boolean
  onClick: () => void
}

function OrganCard({ organ, isSelected, onClick }: OrganCardProps) {
  return (
    <GlassCard
      className={`p-4 cursor-pointer transition-all duration-300 relative overflow-hidden ${isSelected ? 'ring-2' : ''}`}
      style={{
        borderLeft: `4px solid ${organ.color}`,
        background: isSelected ? `${organ.color}15` : 'var(--color-surface)',
      }}
      onClick={onClick}
    >
      <div className="flex items-center gap-3">
        <div className="w-3 h-3 rounded-full flex-shrink-0" style={{ background: organ.color }} />
        <div className="flex-1 min-w-0">
          <h4 className="font-medium truncate" style={{ color: 'var(--color-text)' }}>{organ.name}</h4>
          <span className="text-xs uppercase tracking-wider" style={{ color: organ.color }}>{organ.system}</span>
        </div>
      </div>
    </GlassCard>
  )
}

interface OrganDetailProps {
  organ: { name: string; info: string; system: string }
  onClose: () => void
}

function OrganDetail({ organ, onClose }: OrganDetailProps) {
  const systemColors: Record<string, string> = {
    circulatory: '#ef4444',
    respiratory: '#fb923c',
    digestive: '#eab308',
    nervous: '#8b5cf6',
  }
  const systemColor = systemColors[organ.system] || 'var(--color-primary)'

  return (
    <GlassCard className="p-6" style={{ borderLeft: `4px solid ${systemColor}` }}>
      <div className="flex items-start justify-between mb-4">
        <div>
          <span className="inline-block px-3 py-1 text-xs font-medium uppercase tracking-wider rounded-full mb-3" style={{ background: `${systemColor}20`, color: systemColor }}>
            {organ.system}
          </span>
          <h3 className="text-xl font-light" style={{ color: 'var(--color-text)' }}>{organ.name}</h3>
        </div>
        <button onClick={onClose} className="p-2 rounded-lg hover:bg-white/10 transition-colors" style={{ color: 'var(--color-text-muted)' }}>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        </button>
      </div>
      <p className="leading-relaxed mb-6" style={{ color: 'var(--color-text)' }}>{organ.info}</p>
      <Button variant="outline" onClick={onClose} className="w-full md:w-auto">
        Back to List
      </Button>
    </GlassCard>
  )
}

interface SystemCardProps {
  system: string
  name: string
  description: string
  color: string
  icon: React.ReactNode
  isActive: boolean
}

function SystemCard({ system: _system, name, description, color, icon, isActive }: SystemCardProps) {
  return (
    <GlassCard className={`p-4 transition-all ${isActive ? 'ring-2' : ''}`} style={{ borderLeft: `4px solid ${color}` }}>
      <div className="flex items-start gap-3">
        <div className="w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0" style={{ background: `${color}20`, color }}>
          {icon}
        </div>
        <div>
          <h4 className="font-medium" style={{ color: 'var(--color-text)' }}>{name}</h4>
          <p className="text-sm mt-1" style={{ color: 'var(--color-text-muted)' }}>{description}</p>
        </div>
      </div>
    </GlassCard>
  )
}

// Icons
function HeartIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
    </svg>
  )
}

function LungsIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 5v14M21 5v14M6 5v14M18 5v14" />
      <path d="M6 5h12M6 19h12" />
    </svg>
  )
}

function StomachIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 3v18M5 12h14M7 6h10M7 18h10" />
    </svg>
  )
}

function BrainIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 2c-1.5 0-3 .5-4 1.5S6 7 6 9c0 3 4 5 6 9 2-4 6-6 6-9 0-2-.5-4-1.5-5.5S15 2 12 2z" />
      <path d="M9 12l2 2 4-4" />
    </svg>
  )
}