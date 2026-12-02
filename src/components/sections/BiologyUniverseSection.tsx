'use client'

import { useState } from 'react'
import * as THREE from 'three'
import { UNIVERSE_OBJECTS } from '../../data/biology'
import { GlassCard, Button } from '../ui'
import { LazyBiologyUniverseIsland } from '../islands/BiologyUniverseIsland'

interface BiologyUniverseSectionProps {
  className?: string
}

export function BiologyUniverseSection({ className = '' }: BiologyUniverseSectionProps) {
  const [selectedObject, setSelectedObject] = useState<typeof UNIVERSE_OBJECTS[0] | null>(null)

  return (
    <section
      id="biology-universe"
      className={`py-20 px-6 lg:px-20 relative ${className}`}
      style={{ background: 'var(--color-surface)' }}
    >
      {/* 3D Canvas */}
      <div className="absolute inset-0 -z-10" style={{ width: '100%', height: '100%', minHeight: '600px' }}>
        <LazyBiologyUniverseIsland
          className="w-full h-full"
          onObjectClick={(object: typeof UNIVERSE_OBJECTS[0], _position: THREE.Vector3) => {
            setSelectedObject(object)
          }}
        />
      </div>

      <div className="relative max-w-7xl mx-auto">
        {/* Section Header */}
        <div className="text-center mb-16">
          <h2 className="text-4xl lg:text-5xl font-light tracking-tight mb-6" style={{ color: 'var(--color-text)' }}>
            The Biology Universe
          </h2>
          <p className="text-lg max-w-3xl mx-auto" style={{ color: 'var(--color-text-muted)' }}>
            Eight fundamental building blocks of life, floating in an interactive 3D cosmos.
            Click any object to explore its story.
          </p>
        </div>

        {/* Main Content Grid */}
        <div className="grid lg:grid-cols-3 gap-8">
          {/* Left: Object List */}
          <div className="lg:col-span-1 space-y-4">
            {UNIVERSE_OBJECTS.map((obj) => (
              <UniverseObjectCard
                key={obj.id}
                object={obj}
                isSelected={selectedObject?.id === obj.id}
                onClick={() => setSelectedObject(obj)}
              />
            ))}
          </div>

          {/* Right: Detail Panel */}
          <div className="lg:col-span-2">
            {selectedObject ? (
              <UniverseObjectDetail
                object={selectedObject}
                onClose={() => setSelectedObject(null)}
              />
            ) : (
              <GlassCard className="h-[500px] flex items-center justify-center p-12">
                <div className="text-center">
                  <div className="w-20 h-20 mx-auto mb-6 rounded-full flex items-center justify-center" style={{ background: 'var(--color-primary)20', color: 'var(--color-primary)' }}>
                    <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                      <circle cx="12" cy="12" r="10" />
                      <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
                    </svg>
                  </div>
                  <h3 className="text-2xl font-light mb-3" style={{ color: 'var(--color-text)' }}>
                    Select an Object to Explore
                  </h3>
                  <p style={{ color: 'var(--color-text-muted)' }}>
                    Click any of the 8 objects on the left or in the 3D scene to learn more about the fundamental components of life.
                  </p>
                </div>
              </GlassCard>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}

interface UniverseObjectCardProps {
  object: typeof UNIVERSE_OBJECTS[0]
  isSelected: boolean
  onClick: () => void
}

function UniverseObjectCard({ object, isSelected, onClick }: UniverseObjectCardProps) {
  const categoryColors: Record<string, string> = {
    genetics: 'var(--color-accent)',
    cell: 'var(--color-secondary)',
    'human-body': '#ef4444',
    microbiology: '#f97316',
    general: 'var(--color-primary)',
    ecology: '#22c55e',
  }

  const categoryColor = categoryColors[object.category] || 'var(--color-primary)'

  return (
    <GlassCard
      className={`p-4 cursor-pointer transition-all duration-300 relative overflow-hidden group ${isSelected ? 'ring-2' : ''}`}
      style={{
        borderLeft: `4px solid ${categoryColor}`,
        background: isSelected ? 'var(--color-primary)10' : 'var(--color-surface)',
        transform: isSelected ? 'translateX(4px)' : 'none',
      }}
      onClick={onClick}
    >
      <div className="flex items-start gap-3">
        <div className="w-10 h-10 flex-shrink-0 rounded-lg flex items-center justify-center text-sm font-medium" style={{ background: `${categoryColor}20`, color: categoryColor }}>
          {object.id}
        </div>
        <div className="flex-1 min-w-0">
          <h4 className="font-medium truncate" style={{ color: 'var(--color-text)' }}>{object.name}</h4>
          <p className="text-sm mt-1 line-clamp-2" style={{ color: 'var(--color-text-muted)' }}>{object.description}</p>
        </div>
        {isSelected && (
          <div className="w-5 h-5 flex items-center justify-center" style={{ color: categoryColor }}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <polyline points="20 6 9 17 4 12" />
            </svg>
          </div>
        )}
      </div>
    </GlassCard>
  )
}

interface UniverseObjectDetailProps {
  object: typeof UNIVERSE_OBJECTS[0]
  onClose: () => void
}

function UniverseObjectDetail({ object, onClose }: UniverseObjectDetailProps) {
  const categoryColors: Record<string, string> = {
    genetics: 'var(--color-accent)',
    cell: 'var(--color-secondary)',
    'human-body': '#ef4444',
    microbiology: '#f97316',
    general: 'var(--color-primary)',
    ecology: '#22c55e',
  }

  const categoryColor = categoryColors[object.category] || 'var(--color-primary)'

  return (
    <GlassCard className="h-[500px] overflow-y-auto p-6 relative" style={{ borderLeft: `4px solid ${categoryColor}` }}>
      <div className="flex items-start justify-between mb-6">
        <div>
          <span className="inline-block px-3 py-1 text-xs font-medium uppercase tracking-wider rounded-full mb-3" style={{ background: `${categoryColor}20`, color: categoryColor }}>
            {object.category.replace('-', ' ')}
          </span>
          <h3 className="text-2xl lg:text-3xl font-light mb-2" style={{ color: 'var(--color-text)' }}>{object.name}</h3>
          <p className="text-lg" style={{ color: 'var(--color-text-muted)' }}>{object.description}</p>
        </div>
        <button onClick={onClose} className="p-2 rounded-lg hover:bg-white/10 transition-colors" style={{ color: 'var(--color-text-muted)' }}>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        </button>
      </div>

      <div className="grid md:grid-cols-2 gap-6 mb-6">
        <div>
          <h4 className="font-medium mb-3 text-sm uppercase tracking-wider" style={{ color: 'var(--color-primary)' }}>Key Facts</h4>
          <ul className="space-y-2">
            {object.facts.map((fact, i) => (
              <li key={i} className="flex items-start gap-3 text-sm" style={{ color: 'var(--color-text)' }}>
                <span className="w-1.5 h-1.5 rounded-full mt-2 flex-shrink-0" style={{ background: categoryColor }} />
                {fact}
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h4 className="font-medium mb-3 text-sm uppercase tracking-wider" style={{ color: 'var(--color-primary)' }}>Functions</h4>
          <ul className="space-y-2">
            {object.functions.map((fn, i) => (
              <li key={i} className="flex items-start gap-3 text-sm" style={{ color: 'var(--color-text)' }}>
                <span className="w-1.5 h-1.5 rounded-full mt-2 flex-shrink-0" style={{ background: categoryColor }} />
                {fn}
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-6 mb-6">
        <div>
          <h4 className="font-medium mb-3 text-sm uppercase tracking-wider" style={{ color: 'var(--color-primary)' }}>Major Discoveries</h4>
          <ul className="space-y-2">
            {object.discoveries.map((disc, i) => (
              <li key={i} className="text-sm" style={{ color: 'var(--color-text-muted)' }}>
                <span className="font-medium" style={{ color: 'var(--color-text)' }}>{disc.split(':')[0]}:</span> {disc.split(':').slice(1).join(':')}
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h4 className="font-medium mb-3 text-sm uppercase tracking-wider" style={{ color: 'var(--color-primary)' }}>Related Topics</h4>
          <div className="flex flex-wrap gap-2">
            {object.relatedTopics.map((topic, i) => (
              <span key={i} className="px-3 py-1 text-xs rounded-full border" style={{ borderColor: 'var(--color-border)', color: 'var(--color-text-muted)' }}>
                {topic}
              </span>
            ))}
          </div>
        </div>
      </div>

      <div className="pt-4 border-t" style={{ borderColor: 'var(--color-border)' }}>
        <Button variant="outline" onClick={onClose} className="w-full md:w-auto">
          Back to Universe
        </Button>
      </div>
    </GlassCard>
  )
}