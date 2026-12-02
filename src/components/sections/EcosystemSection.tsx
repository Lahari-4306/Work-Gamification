'use client'

import { useState } from 'react'
import * as THREE from 'three'
import { GlassCard, Button } from '../ui'
import { LazyEcosystemIsland } from '../islands/EcosystemIsland'

interface EcosystemSectionProps {
  className?: string
}

export function EcosystemSection({ className = '' }: EcosystemSectionProps) {
  const [selectedElement, setSelectedElement] = useState<{ name: string; info: string; type: string } | null>(null)

  return (
    <section
      id="ecosystems"
      className={`py-20 px-6 lg:px-20 relative ${className}`}
      style={{ background: 'var(--color-surface)' }}
    >
      {/* 3D Canvas */}
      <div className="absolute inset-0 -z-10" style={{ width: '100%', height: '100%', minHeight: '600px' }}>
        <LazyEcosystemIsland
          className="w-full h-full"
          onElementClick={(name: string, _position: THREE.Vector3, info: string, type: string) => {
            setSelectedElement({ name, info, type })
          }}
        />
      </div>

      <div className="relative max-w-7xl mx-auto">
        {/* Section Header */}
        <div className="text-center mb-12">
          <h2 className="text-4xl lg:text-5xl font-light tracking-tight mb-6" style={{ color: 'var(--color-text)' }}>
            Ecosystem Explorer
          </h2>
          <p className="text-lg max-w-3xl mx-auto mb-8" style={{ color: 'var(--color-text-muted)' }}>
            Descend through the forest layers. From canopy to soil to water —
            discover how energy flows and nutrients cycle in a living ecosystem.
          </p>

          {/* Layer Indicator */}
          <div className="flex items-center justify-center gap-2 text-sm flex-wrap" style={{ color: 'var(--color-text-muted)' }}>
            <span>Canopy</span>
            <span>→</span>
            <span>Understory</span>
            <span>→</span>
            <span>Forest Floor</span>
            <span>→</span>
            <span>Soil</span>
            <span>→</span>
            <span>Water</span>
          </div>
        </div>

        {/* Main Content */}
        <div className="grid lg:grid-cols-3 gap-8">
          {/* Left: Element List */}
          <div className="lg:col-span-1 space-y-3 max-h-[600px] overflow-y-auto pr-4">
            {ecosystemElements.map((element) => (
              <EcosystemElementCard
                key={element.name}
                element={element}
                isSelected={selectedElement?.name === element.name}
                onClick={() => setSelectedElement({ name: element.name, info: element.info, type: element.type })}
              />
            ))}
          </div>

          {/* Right: Detail Panel */}
          <div className="lg:col-span-2 space-y-6">
            {selectedElement ? (
              <EcosystemElementDetail
                element={selectedElement}
                onClose={() => setSelectedElement(null)}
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
                    Click an Element to Explore
                  </h3>
                  <p style={{ color: 'var(--color-text-muted)' }}>
                    Select any organism or component from the list or click directly in the 3D view to learn its role in the ecosystem.
                  </p>
                </div>
              </GlassCard>
            )}

            {/* Ecosystem Concepts */}
            <GlassCard className="p-6">
              <h3 className="text-xl font-light mb-6" style={{ color: 'var(--color-text)' }}>Ecosystem Principles</h3>
              <div className="grid md:grid-cols-2 gap-4">
                {ecosystemConcepts.map((concept, i) => (
                  <ConceptCard key={i} {...concept} />
                ))}
              </div>
            </GlassCard>

            {/* Energy Flow & Nutrient Cycling */}
            <div className="grid md:grid-cols-2 gap-4">
              <GlassCard className="p-6" style={{ borderLeft: '4px solid var(--color-accent)' }}>
                <h4 className="font-medium mb-4 flex items-center gap-2" style={{ color: 'var(--color-text)' }}>
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M12 2v20M17 5H7M20 12H4M17 19H7M5 5l14 14M19 5l-14 14" />
                  </svg>
                  Energy Flow
                </h4>
                <ul className="space-y-2 text-sm" style={{ color: 'var(--color-text-muted)' }}>
                  <li>☀️ Sun → Producers (photosynthesis)</li>
                  <li>🌿 Producers → Primary Consumers (~10%)</li>
                  <li>🦌 Primary → Secondary Consumers (~10%)</li>
                  <li>🦅 Secondary → Tertiary Consumers (~10%)</li>
                  <li>♻️ All levels → Decomposers</li>
                </ul>
              </GlassCard>

              <GlassCard className="p-6" style={{ borderLeft: '4px solid #22c55e' }}>
                <h4 className="font-medium mb-4 flex items-center gap-2" style={{ color: 'var(--color-text)' }}>
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <circle cx="12" cy="12" r="10" />
                    <path d="M12 6v6l4 2" />
                  </svg>
                  Nutrient Cycling
                </h4>
                <ul className="space-y-2 text-sm" style={{ color: 'var(--color-text-muted)' }}>
                  <li>🌱 Carbon: CO2 → organic → CO2</li>
                  <li>💨 Nitrogen: N2 → NH3 → NO3- → N2</li>
                  <li>💧 Water: evaporation → precipitation</li>
                  <li>🌿 Phosphorus: rock → soil → organisms</li>
                  <li>🍄 Decomposers close all loops</li>
                </ul>
              </GlassCard>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

const ecosystemElements = [
  { name: 'Canopy Trees', info: 'Uppermost layer of forest. Tall trees form continuous canopy. Captures most sunlight. Home to birds, monkeys, epiphytes.', type: 'producer', color: '#1b5e20' },
  { name: 'Harpy Eagle', info: 'Apex predator of canopy. Hunts monkeys, sloths. Wingspan up to 2m. Requires large territory. Indicator of ecosystem health.', type: 'consumer', color: '#3e2723' },
  { name: 'Howler Monkey', info: 'Loudest land animal. Howls heard 5km away. Folivore (leaf eater). Prehensile tail acts as 5th limb. Live in troops.', type: 'consumer', color: '#5d4037' },
  { name: 'Epiphytes (Orchids)', info: 'Plants growing on other plants. Not parasites - get nutrients from air/rain. 10% of all plant species. Diverse microhabitats.', type: 'producer', color: '#f48fb1' },
  { name: 'Understory Trees', info: 'Shade-tolerant trees 10-20m tall. Large leaves to capture filtered light. Fruits attract seed dispersers.', type: 'producer', color: '#2e7d32' },
  { name: 'Jaguar', info: 'Largest cat in Americas. Ambush predator. Swims well. Territorial. Keystone species - controls herbivore populations.', type: 'consumer', color: '#ef4444' },
  { name: 'Poison Dart Frog', info: 'Bright colors warn predators. Toxicity from diet (ants, mites). Some used by indigenous hunters. Parental care - carry tadpoles.', type: 'consumer', color: '#f97316' },
  { name: 'Leaf Litter', info: 'Decomposing leaves and wood. Habitat for invertebrates. Fungi/bacteria break down matter. Nutrient recycling zone.', type: 'decomposer', color: '#8d6e63' },
  { name: 'Leafcutter Ants', info: 'Cut leaves to farm fungus. Fungus is their only food. Complex agriculture. Colonies up to 8 million. Major herbivores.', type: 'decomposer', color: '#6d4c41' },
  { name: 'Tapir', info: 'Largest land mammal in S. America. Seed disperser - "gardener of forest". Eats fruits, defecates seeds far away. Nocturnal.', type: 'consumer', color: '#795548' },
  { name: 'Earthworms', info: 'Ecosystem engineers. Aerate soil, mix organic matter. Castings enrich soil. Can move 10-20 tons soil/hectare/year.', type: 'decomposer', color: '#dc2626' },
  { name: 'Mycorrhizal Fungi', info: 'Symbiotic with plant roots. Exchange nutrients for carbon. Connect trees in "Wood Wide Web". 90% of plants have partners.', type: 'decomposer', color: '#8b5cf6' },
  { name: 'Nematodes', info: 'Microscopic roundworms. Most abundant animals on Earth. Bacterivores, fungivores, predators. Key in nutrient cycling.', type: 'decomposer', color: '#64748b' },
  { name: 'Freshwater Fish', info: 'Diverse fish in forest streams. Many endemic species. Food for birds, otters. Indicate water quality.', type: 'consumer', color: '#3b82f6' },
  { name: 'Dragonfly Nymphs', info: 'Aquatic larvae (1-5 years). Voracious predators. Extendable jaw (labium). Emerge as adults to fly.', type: 'consumer', color: '#0ea5e9' },
  { name: 'Aquatic Plants', info: 'Submerged and floating plants. Oxygenate water. Habitat for invertebrates. Filter pollutants. Base of aquatic food web.', type: 'producer', color: '#06b6d4' },
]

const ecosystemConcepts = [
  { title: 'Biodiversity', description: 'Variety of life at all levels. Higher diversity = greater stability and resilience.', icon: <LeafIcon /> },
  { title: 'Keystone Species', description: 'Species with disproportionate impact. Removal causes cascade effects (e.g., wolves, sea otters).', icon: <PawIcon /> },
  { title: 'Trophic Cascades', description: 'Top-down effects through food web. Predator loss → herbivore boom → plant decline.', icon: <ArrowDownIcon /> },
  { title: 'Ecosystem Services', description: 'Benefits humans get: pollination, water purification, climate regulation, soil formation.', icon: <ShieldIcon /> },
  { title: 'Succession', description: 'Predictable community change over time. Pioneer species → climax community.', icon: <ArrowRightIcon /> },
  { title: 'Carrying Capacity', description: 'Max population an environment can sustain. Limited by resources, predation, disease.', icon: <ScaleIcon /> },
  { title: 'Edge Effects', description: 'Boundary between habitats has unique conditions. Higher diversity, different species.', icon: <SplitIcon /> },
  { title: 'Resilience', description: 'Ability to absorb disturbance and recover. Diverse, connected systems are more resilient.', icon: <RefreshIcon /> },
]

interface EcosystemElementCardProps {
  element: typeof ecosystemElements[0]
  isSelected: boolean
  onClick: () => void
}

function EcosystemElementCard({ element, isSelected, onClick }: EcosystemElementCardProps) {
  return (
    <GlassCard
      className={`p-4 cursor-pointer transition-all duration-300 relative overflow-hidden ${isSelected ? 'ring-2' : ''}`}
      style={{
        borderLeft: `4px solid ${element.color}`,
        background: isSelected ? `${element.color}15` : 'var(--color-background)',
      }}
      onClick={onClick}
    >
      <div className="flex items-center gap-3">
        <div className="w-3 h-3 rounded-full flex-shrink-0" style={{ background: element.color }} />
        <div className="flex-1 min-w-0">
          <h4 className="font-medium truncate" style={{ color: 'var(--color-text)' }}>{element.name}</h4>
          <span className="text-xs uppercase tracking-wider capitalize" style={{ color: element.color }}>{element.type}</span>
        </div>
      </div>
    </GlassCard>
  )
}

interface EcosystemElementDetailProps {
  element: { name: string; info: string; type: string }
  onClose: () => void
}

function EcosystemElementDetail({ element, onClose }: EcosystemElementDetailProps) {
  const typeColors: Record<string, string> = {
    producer: '#22c55e',
    consumer: '#ef4444',
    decomposer: '#f97316',
  }
  const typeColor = typeColors[element.type] || 'var(--color-primary)'

  return (
    <GlassCard className="p-6" style={{ borderLeft: `4px solid ${typeColor}` }}>
      <div className="flex items-start justify-between mb-4">
        <div>
          <span className="inline-block px-3 py-1 text-xs font-medium uppercase tracking-wider rounded-full mb-3" style={{ background: `${typeColor}20`, color: typeColor }}>
            {element.type}
          </span>
          <h3 className="text-xl font-light" style={{ color: 'var(--color-text)' }}>{element.name}</h3>
        </div>
        <button onClick={onClose} className="p-2 rounded-lg hover:bg-white/10 transition-colors" style={{ color: 'var(--color-text-muted)' }}>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        </button>
      </div>
      <p className="leading-relaxed mb-6" style={{ color: 'var(--color-text)' }}>{element.info}</p>
      <Button variant="outline" onClick={onClose} className="w-full md:w-auto">
        Back to List
      </Button>
    </GlassCard>
  )
}

interface ConceptCardProps {
  title: string
  description: string
  icon: React.ReactNode
}

function ConceptCard({ title, description, icon }: ConceptCardProps) {
  return (
    <div className="p-4 rounded-lg" style={{ background: 'var(--color-background)', border: '1px solid var(--color-border)' }}>
      <div className="w-10 h-10 rounded-lg flex items-center justify-center mb-3" style={{ background: 'var(--color-primary)20', color: 'var(--color-primary)' }}>
        {icon}
      </div>
      <h4 className="font-medium mb-1" style={{ color: 'var(--color-text)' }}>{title}</h4>
      <p className="text-sm" style={{ color: 'var(--color-text-muted)' }}>{description}</p>
    </div>
  )
}

// Icons
function LeafIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M11 17.06V11a6 6 0 0 1 5.27-3.86 1.5 1.5 0 0 1 1.35 1.56 4 4 0 0 0-2.59 6.44" />
      <path d="M11 17.06c-2.5 1.5-4 3.5-4 3.5" />
    </svg>
  )
}

function PawIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="11" cy="4" r="2" />
      <circle cx="18" cy="8" r="2" />
      <circle cx="20" cy="16" r="2" />
      <circle cx="12" cy="19" r="2" />
      <circle cx="5" cy="15" r="2" />
      <path d="M7 21a4 4 0 0 1-4-4V7a4 4 0 0 1 4-4h8a4 4 0 0 1 4 4v10a4 4 0 0 1-4 4" />
    </svg>
  )
}

function ArrowDownIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 5v14M19 12l-7 7-7-7" />
    </svg>
  )
}

function ShieldIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
    </svg>
  )
}

function ArrowRightIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M5 12h14M12 5l7 7-7 7" />
    </svg>
  )
}

function ScaleIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 3v18M5 12h14M7 6h10M7 18h10" />
    </svg>
  )
}

function SplitIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M5 12h14M12 5v14" />
    </svg>
  )
}

function RefreshIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M23 4v6h-6M1 20v-6h6" />
      <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15" />
    </svg>
  )
}