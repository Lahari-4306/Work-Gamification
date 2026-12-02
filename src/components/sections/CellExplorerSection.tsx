'use client'

import { useState } from 'react'
import * as THREE from 'three'
import { GlassCard, Button } from '../ui'
import { LazyCellExplorerIsland } from '../islands/CellExplorerIsland'

interface CellExplorerSectionProps {
  className?: string
}

export function CellExplorerSection({ className = '' }: CellExplorerSectionProps) {
  const [cellType, setCellType] = useState<'animal' | 'plant'>('animal')
  const [selectedOrganelle, setSelectedOrganelle] = useState<{ name: string; info: string } | null>(null)

  const organelles = cellType === 'animal' ? animalOrganelles : plantOrganelles

  return (
    <section
      id="cell-explorer"
      className={`py-20 px-6 lg:px-20 relative ${className}`}
      style={{ background: 'var(--color-background)' }}
    >
      {/* 3D Canvas */}
      <div className="absolute inset-0 -z-10" style={{ width: '100%', height: '100%', minHeight: '600px' }}>
        <LazyCellExplorerIsland
          cellType={cellType}
          className="w-full h-full"
          onOrganelleClick={(name: string, _position: THREE.Vector3, info: string) => {
            setSelectedOrganelle({ name, info })
          }}
        />
      </div>

      <div className="relative max-w-7xl mx-auto">
        {/* Section Header */}
        <div className="text-center mb-12">
          <h2 className="text-4xl lg:text-5xl font-light tracking-tight mb-6" style={{ color: 'var(--color-text)' }}>
            Cell Explorer
          </h2>
          <p className="text-lg max-w-3xl mx-auto mb-8" style={{ color: 'var(--color-text-muted)' }}>
            Dive into the microscopic world. Explore organelles in animal and plant cells
            with interactive 3D visualization.
          </p>

          {/* Cell Type Toggle */}
          <div className="inline-flex items-center gap-2 p-1 rounded-xl" style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)' }}>
            <Button
              variant={cellType === 'animal' ? 'primary' : 'ghost'}
              size="sm"
              onClick={() => setCellType('animal')}
              className="rounded-lg"
            >
              Animal Cell
            </Button>
            <Button
              variant={cellType === 'plant' ? 'primary' : 'ghost'}
              size="sm"
              onClick={() => setCellType('plant')}
              className="rounded-lg"
            >
              Plant Cell
            </Button>
          </div>
        </div>

        {/* Main Content */}
        <div className="grid lg:grid-cols-3 gap-8">
          {/* Left: Organelle List */}
          <div className="lg:col-span-1 space-y-3 max-h-[600px] overflow-y-auto pr-4">
            {organelles.map((org) => (
              <OrganelleCard
                key={org.name}
                organelle={org}
                isSelected={selectedOrganelle?.name === org.name}
                onClick={() => setSelectedOrganelle({ name: org.name, info: org.info })}
              />
            ))}
          </div>

          {/* Right: Detail Panel + Legend */}
          <div className="lg:col-span-2 space-y-6">
            {selectedOrganelle ? (
              <OrganelleDetail
                name={selectedOrganelle.name}
                info={selectedOrganelle.info}
                onClose={() => setSelectedOrganelle(null)}
              />
            ) : (
              <GlassCard className="h-[300px] flex items-center justify-center p-12">
                <div className="text-center">
                  <div className="w-20 h-20 mx-auto mb-6 rounded-full flex items-center justify-center" style={{ background: 'var(--color-primary)20', color: 'var(--color-primary)' }}>
                    <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                      <circle cx="12" cy="12" r="10" />
                      <circle cx="12" cy="12" r="4" />
                      <path d="M12 2v4M12 18v4M2 12h4M18 12h4" />
                    </svg>
                  </div>
                  <h3 className="text-2xl font-light mb-3" style={{ color: 'var(--color-text)' }}>
                    Click an Organelle to Explore
                  </h3>
                  <p style={{ color: 'var(--color-text-muted)' }}>
                    Select any organelle from the list or click directly in the 3D view to learn its structure and function.
                  </p>
                </div>
              </GlassCard>
            )}

            {/* Legend */}
            <GlassCard className="p-4">
              <h4 className="font-medium mb-4 text-sm uppercase tracking-wider" style={{ color: 'var(--color-primary)' }}>Organelle Legend</h4>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {legendItems.map(item => (
                  <LegendItem key={item.name} {...item} />
                ))}
              </div>
            </GlassCard>
          </div>
        </div>
      </div>
    </section>
  )
}

// Organelle data
const animalOrganelles = [
  { name: 'Nucleus', info: 'The control center containing DNA. Directs all cell activities including growth, metabolism, and reproduction.', color: '#8b5cf6' },
  { name: 'Nucleolus', info: 'Site of ribosome production. Assembles ribosomal RNA and proteins.', color: '#7c3aed' },
  { name: 'Mitochondria', info: 'Powerhouse of the cell. Produces ATP through cellular respiration. Has its own DNA.', color: '#ef4444' },
  { name: 'Endoplasmic Reticulum', info: 'Network of membranes for protein and lipid synthesis. Rough ER has ribosomes; Smooth ER makes lipids and detoxifies.', color: '#f97316' },
  { name: 'Golgi Apparatus', info: 'Modifies, sorts, and packages proteins and lipids for secretion or delivery to other organelles.', color: '#eab308' },
  { name: 'Lysosome', info: "Cell's recycling center. Contains digestive enzymes to break down waste, debris, and foreign invaders.", color: '#f43f5e' },
  { name: 'Ribosome', info: 'Protein factories. Read mRNA and assemble amino acids into proteins. Free or attached to ER.', color: '#94a3b8' },
  { name: 'Centrioles', info: 'Cylindrical structures involved in cell division. Organize spindle fibers during mitosis.', color: '#64748b' },
]

const plantOrganelles = [
  ...animalOrganelles.filter(o => o.name !== 'Lysosome' && o.name !== 'Centrioles'),
  { name: 'Central Vacuole', info: 'Large organelle maintaining turgor pressure. Stores water, nutrients, and waste. Can occupy 90% of cell volume.', color: '#86efac' },
  { name: 'Chloroplast', info: 'Site of photosynthesis. Contains chlorophyll to capture light energy and convert CO2 + H2O into glucose.', color: '#22c55e' },
  { name: 'Cell Wall', info: 'Rigid structure made of cellulose. Provides shape, protection, and prevents over-expansion.', color: '#84cc16' },
]

const legendItems = [
  { name: 'Nucleus', color: '#8b5cf6' },
  { name: 'Mitochondria', color: '#ef4444' },
  { name: 'ER / Golgi', color: '#f97316' },
  { name: 'Lysosome / Vacuole', color: '#f43f5e' },
  { name: 'Chloroplast', color: '#22c55e' },
  { name: 'Cell Wall', color: '#84cc16' },
  { name: 'Ribosomes', color: '#94a3b8' },
  { name: 'Centrioles', color: '#64748b' },
]

interface OrganelleCardProps {
  organelle: { name: string; info: string; color: string }
  isSelected: boolean
  onClick: () => void
}

function OrganelleCard({ organelle, isSelected, onClick }: OrganelleCardProps) {
  return (
    <GlassCard
      className={`p-4 cursor-pointer transition-all duration-300 relative overflow-hidden ${isSelected ? 'ring-2' : ''}`}
      style={{
        borderLeft: `4px solid ${organelle.color}`,
        background: isSelected ? `${organelle.color}15` : 'var(--color-surface)',
      }}
      onClick={onClick}
    >
      <div className="flex items-center gap-3">
        <div className="w-3 h-3 rounded-full flex-shrink-0" style={{ background: organelle.color }} />
        <h4 className="font-medium truncate" style={{ color: 'var(--color-text)' }}>{organelle.name}</h4>
      </div>
    </GlassCard>
  )
}

interface OrganelleDetailProps {
  name: string
  info: string
  onClose: () => void
}

function OrganelleDetail({ name, info, onClose }: OrganelleDetailProps) {
  return (
    <GlassCard className="p-6">
      <div className="flex items-start justify-between mb-4">
        <h3 className="text-xl font-light" style={{ color: 'var(--color-text)' }}>{name}</h3>
        <button onClick={onClose} className="p-2 rounded-lg hover:bg-white/10 transition-colors" style={{ color: 'var(--color-text-muted)' }}>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        </button>
      </div>
      <p className="leading-relaxed mb-6" style={{ color: 'var(--color-text)' }}>{info}</p>
      <Button variant="outline" onClick={onClose} className="w-full md:w-auto">
        Back to List
      </Button>
    </GlassCard>
  )
}

interface LegendItemProps {
  name: string
  color: string
}

function LegendItem({ name, color }: LegendItemProps) {
  return (
    <div className="flex items-center gap-2 text-sm" style={{ color: 'var(--color-text)' }}>
      <div className="w-3 h-3 rounded-full" style={{ background: color }} />
      <span>{name}</span>
    </div>
  )
}