'use client'

import { useState } from 'react'
import * as THREE from 'three'
import { GlassCard, Button } from '../ui'
import { LazyMicroorganismIsland } from '../islands/MicroorganismIsland'

interface MicroorganismSectionProps {
  className?: string
}

export function MicroorganismSection({ className = '' }: MicroorganismSectionProps) {
  const [selectedMicrobe, setSelectedMicrobe] = useState<{ name: string; info: string; type: string } | null>(null)
  const [currentView, setCurrentView] = useState<string>('all')

  const views = ['all', 'bacteria', 'viruses', 'protozoa', 'fungi']

  return (
    <section
      id="microorganisms"
      className={`py-20 px-6 lg:px-20 relative ${className}`}
      style={{ background: 'var(--color-surface)' }}
    >
      {/* 3D Canvas */}
      <div className="absolute inset-0 -z-10" style={{ width: '100%', height: '100%', minHeight: '600px' }}>
        <LazyMicroorganismIsland
          className="w-full h-full"
          onMicrobeClick={(type: string, _position: THREE.Vector3, info: string) => {
            setSelectedMicrobe({ name: type, info, type: '' })
          }}
        />
      </div>

      <div className="relative max-w-7xl mx-auto">
        {/* Section Header */}
        <div className="text-center mb-12">
          <h2 className="text-4xl lg:text-5xl font-light tracking-tight mb-6" style={{ color: 'var(--color-text)' }}>
            Microorganism World
          </h2>
          <p className="text-lg max-w-3xl mx-auto mb-8" style={{ color: 'var(--color-text-muted)' }}>
            Explore the invisible majority. Bacteria, viruses, protozoa, and fungi —
            the ancient rulers of Earth's biosphere.
          </p>

          {/* View Filter */}
          <div className="flex flex-wrap justify-center gap-2">
            {views.map(view => (
              <Button
                key={view}
                variant={currentView === view ? 'primary' : 'ghost'}
                size="sm"
                onClick={() => setCurrentView(view)}
                className="rounded-lg"
              >
                {view.charAt(0).toUpperCase() + view.slice(1)}
              </Button>
            ))}
          </div>
        </div>

        {/* Main Content */}
        <div className="grid lg:grid-cols-3 gap-8">
          {/* Left: Microbe List */}
          <div className="lg:col-span-1 space-y-3 max-h-[600px] overflow-y-auto pr-4">
            {filteredMicrobes.map((microbe) => (
              <MicrobeCard
                key={microbe.name}
                microbe={microbe}
                isSelected={selectedMicrobe?.name === microbe.name}
                onClick={() => setSelectedMicrobe({ name: microbe.name, info: microbe.info, type: microbe.type })}
              />
            ))}
          </div>

          {/* Right: Detail Panel */}
          <div className="lg:col-span-2 space-y-6">
            {selectedMicrobe ? (
              <MicrobeDetail
                microbe={selectedMicrobe}
                onClose={() => setSelectedMicrobe(null)}
              />
            ) : (
              <GlassCard className="h-[300px] flex items-center justify-center p-12">
                <div className="text-center">
                  <div className="w-20 h-20 mx-auto mb-6 rounded-full flex items-center justify-center" style={{ background: 'var(--color-primary)20', color: 'var(--color-primary)' }}>
                    <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                      <ellipse cx="12" cy="15" rx="4" ry="3" />
                      <path d="M12 12v-6M9 9h6M7 15h10M12 12l-2 3h4l-2 3" />
                    </svg>
                  </div>
                  <h3 className="text-2xl font-light mb-3" style={{ color: 'var(--color-text)' }}>
                    Click a Microbe to Explore
                  </h3>
                  <p style={{ color: 'var(--color-text-muted)' }}>
                    Select any microorganism from the list or click directly in the 3D view to learn its structure and role.
                  </p>
                </div>
              </GlassCard>
            )}

            {/* Microbe Type Cards */}
            <div className="grid md:grid-cols-2 gap-4">
              {microbeTypeCards.map(card => (
                <MicrobeTypeCard key={card.type} {...card} isActive={currentView === card.type || currentView === 'all'} />
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

const filteredMicrobes = [
  { name: 'Rod Bacteria (Bacillus)', info: 'Rod-shaped bacteria. Many are beneficial (e.g., Lactobacillus in yogurt). Some cause disease (anthrax, tetanus). Reproduce by binary fission.', type: 'bacteria', color: '#64748b' },
  { name: 'Spherical Bacteria (Coccus)', info: 'Round bacteria. Can form chains (Streptococcus), clusters (Staphylococcus), or pairs (Diplococcus). Many are normal flora; some are pathogens.', type: 'bacteria', color: '#475569' },
  { name: 'Spiral Bacteria (Spirillum)', info: 'Spiral/corkscrew shape. Move using axial filaments. Include Helicobacter pylori (stomach ulcers) and Campylobacter (food poisoning).', type: 'bacteria', color: '#334155' },
  { name: 'Bacteriophage (Virus)', info: 'Virus that infects bacteria. Has icosahedral head with DNA, tail fibers for attachment. Most abundant biological entity on Earth. Used in phage therapy.', type: 'viruses', color: '#8b5cf6' },
  { name: 'Enveloped Virus', info: 'Spherical virus with lipid envelope and spike proteins. Spike proteins bind host receptors. Includes coronaviruses, influenza, HIV. Envelope from host cell membrane.', type: 'viruses', color: '#7c3aed' },
  { name: 'Amoeba (Protozoan)', info: 'Shape-shifting single-celled organism. Moves by pseudopods (false feet). Engulfs food by phagocytosis. Some are parasitic (Entamoeba histolytica causes dysentery).', type: 'protozoa', color: '#22c55e' },
  { name: 'Paramecium (Protozoan)', info: 'Slipper-shaped ciliate. Covered in cilia for movement and feeding. Has contractile vacuole for osmoregulation. Two nuclei: macro- and micronucleus.', type: 'protozoa', color: '#16a34a' },
  { name: 'Yeast (Fungus)', info: 'Single-celled fungus. Reproduces by budding. Ferments sugar to alcohol and CO2. Essential for bread, beer, wine. Saccharomyces cerevisiae is model organism.', type: 'fungi', color: '#f97316' },
  { name: 'Mold Hyphae (Fungus)', info: 'Multicellular fungus with thread-like hyphae forming mycelium. Secretes enzymes to digest food externally. Produces spores for reproduction. Some produce antibiotics (penicillin).', type: 'fungi', color: '#eab308' },
]

const microbeTypeCards = [
  { type: 'bacteria', name: 'Bacteria', description: 'Prokaryotes, no nucleus. 3 shapes: rods, spheres, spirals. Essential for digestion, nitrogen fixation, decomposition.', color: '#64748b', icon: <BacteriaIcon /> },
  { type: 'viruses', name: 'Viruses', description: 'Non-living genetic material in protein coat. Require host to replicate. Most abundant biological entities. Drive evolution via gene transfer.', color: '#8b5cf6', icon: <VirusIcon /> },
  { type: 'protozoa', name: 'Protozoa', description: 'Single-celled eukaryotes. Motile (cilia, flagella, pseudopods). Predators of bacteria. Some parasitic (malaria, dysentery).', color: '#22c55e', icon: <ProtozoaIcon /> },
  { type: 'fungi', name: 'Fungi', description: 'Eukaryotes with chitin cell walls. Decomposers, symbionts, pathogens. Yeasts (unicellular) and molds (multicellular hyphae).', color: '#f97316', icon: <FungiIcon /> },
]

interface MicrobeCardProps {
  microbe: typeof filteredMicrobes[0]
  isSelected: boolean
  onClick: () => void
}

function MicrobeCard({ microbe, isSelected, onClick }: MicrobeCardProps) {
  return (
    <GlassCard
      className={`p-4 cursor-pointer transition-all duration-300 relative overflow-hidden ${isSelected ? 'ring-2' : ''}`}
      style={{
        borderLeft: `4px solid ${microbe.color}`,
        background: isSelected ? `${microbe.color}15` : 'var(--color-background)',
      }}
      onClick={onClick}
    >
      <div className="flex items-center gap-3">
        <div className="w-3 h-3 rounded-full flex-shrink-0" style={{ background: microbe.color }} />
        <div className="flex-1 min-w-0">
          <h4 className="font-medium truncate" style={{ color: 'var(--color-text)' }}>{microbe.name}</h4>
          <span className="text-xs uppercase tracking-wider" style={{ color: microbe.color }}>{microbe.type}</span>
        </div>
      </div>
    </GlassCard>
  )
}

interface MicrobeDetailProps {
  microbe: { name: string; info: string; type: string }
  onClose: () => void
}

function MicrobeDetail({ microbe, onClose }: MicrobeDetailProps) {
  const typeColors: Record<string, string> = {
    bacteria: '#64748b',
    viruses: '#8b5cf6',
    protozoa: '#22c55e',
    fungi: '#f97316',
  }
  const typeColor = typeColors[microbe.type] || 'var(--color-primary)'

  return (
    <GlassCard className="p-6" style={{ borderLeft: `4px solid ${typeColor}` }}>
      <div className="flex items-start justify-between mb-4">
        <div>
          <span className="inline-block px-3 py-1 text-xs font-medium uppercase tracking-wider rounded-full mb-3" style={{ background: `${typeColor}20`, color: typeColor }}>
            {microbe.type}
          </span>
          <h3 className="text-xl font-light" style={{ color: 'var(--color-text)' }}>{microbe.name}</h3>
        </div>
        <button onClick={onClose} className="p-2 rounded-lg hover:bg-white/10 transition-colors" style={{ color: 'var(--color-text-muted)' }}>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        </button>
      </div>
      <p className="leading-relaxed mb-6" style={{ color: 'var(--color-text)' }}>{microbe.info}</p>
      <Button variant="outline" onClick={onClose} className="w-full md:w-auto">
        Back to List
      </Button>
    </GlassCard>
  )
}

interface MicrobeTypeCardProps {
  type: string
  name: string
  description: string
  color: string
  icon: React.ReactNode
  isActive: boolean
}

function MicrobeTypeCard({ type: _type, name, description, color, icon, isActive }: MicrobeTypeCardProps) {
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
function BacteriaIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="7" cy="12" r="3" />
      <circle cx="17" cy="12" r="3" />
      <circle cx="12" cy="7" r="3" />
      <circle cx="12" cy="17" r="3" />
    </svg>
  )
}

function VirusIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="8" />
      <path d="M12 4v4M12 16v4M4 12h4M16 12h4M7 7l3 3M14 7l-3 3M7 17l3-3M14 17l-3-3" />
    </svg>
  )
}

function ProtozoaIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <ellipse cx="12" cy="13" rx="5" ry="4" />
      <path d="M7 13c0-2 2-3 5-3s5 1 5 3" />
      <path d="M12 9v-3M12 17v3M9 10l-2 2M15 10l2 2" />
    </svg>
  )
}

function FungiIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 2v20M17 5H7M20 12H4M17 19H7M5 5l14 14M19 5l-14 14" />
      <path d="M12 12c-2 0-3 1-3 3s1 3 3 3 3-1 3-3-1-3-3-3z" />
    </svg>
  )
}