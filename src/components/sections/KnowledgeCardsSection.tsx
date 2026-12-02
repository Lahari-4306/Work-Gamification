'use client'

import { useMemo } from 'react'
import { KNOWLEDGE_CARDS } from '../../data/biology'
import { GlassCard, Button } from '../ui'
import { useQuality } from '../../hooks'

interface KnowledgeCardsSectionProps {
  className?: string
}

export function KnowledgeCardsSection({ className = '' }: KnowledgeCardsSectionProps) {
  const { preset } = useQuality()

  const cards = useMemo(() => KNOWLEDGE_CARDS, [])

  return (
    <section
      id="knowledge-cards"
      className={`py-20 px-6 lg:px-20 ${className}`}
      style={{ background: 'var(--color-surface)' }}
    >
      <div className="max-w-7xl mx-auto">
        {/* Section Header */}
        <div className="text-center mb-16">
          <h2 className="text-4xl lg:text-5xl font-light tracking-tight mb-6" style={{ color: 'var(--color-text)' }}>
            Fascinating Biology Facts
          </h2>
          <p className="text-lg max-w-3xl mx-auto" style={{ color: 'var(--color-text-muted)' }}>
            Curated insights that reveal the wonder of life — from stellar origins to microscopic marvels
          </p>
        </div>

        {/* Cards Grid */}
        <div
          className="grid gap-6"
          style={{
            gridTemplateColumns: preset === 'low'
              ? 'repeat(1, 1fr)'
              : preset === 'medium'
                ? 'repeat(2, 1fr)'
                : 'repeat(3, 1fr)',
          }}
        >
          {cards.map((card) => (
            <KnowledgeCard
              key={card.id}
              card={card}
            />
          ))}
        </div>

        {/* View More Button */}
        <div className="text-center mt-12">
          <Button variant="outline" size="lg" className="w-full md:w-auto">
            Explore More Discoveries
          </Button>
        </div>
      </div>
    </section>
  )
}

interface KnowledgeCardProps {
  card: typeof KNOWLEDGE_CARDS[0]
}

function KnowledgeCard({ card }: KnowledgeCardProps) {
  const iconComponents: Record<string, React.ReactNode> = {
    sparkles: <SparklesIcon />,
    microscope: <MicroscopeIcon />,
    dna: <DNAIcon />,
    brain: <BrainIcon />,
    bug: <BugIcon />,
    globe: <GlobeIcon />,
    leaf: <LeafIcon />,
  }

  const categoryColors: Record<string, string> = {
    general: 'var(--color-primary)',
    cell: 'var(--color-secondary)',
    genetics: 'var(--color-accent)',
    'human-body': '#ef4444',
    microbiology: '#f97316',
    evolution: '#8b5cf6',
    ecology: '#22c55e',
  }

  const categoryColor = categoryColors[card.category] || 'var(--color-primary)'

  return (
    <GlassCard
      className="group p-6 relative overflow-hidden"
      style={{
        borderLeft: `4px solid ${categoryColor}`,
        transition: 'transform 0.3s ease, box-shadow 0.3s ease',
      }}
    >
      {/* Category Badge */}
      <div className="mb-4 inline-block px-3 py-1 text-xs font-medium uppercase tracking-wider rounded-full" style={{
        background: `${categoryColor}20`,
        color: categoryColor,
      }}>
        {card.category.replace('-', ' ')}
      </div>

      {/* Icon */}
      <div className="mb-4 w-12 h-12 flex items-center justify-center" style={{ color: categoryColor }}>
        {iconComponents[card.icon] || <DefaultIcon />}
      </div>

      {/* Title */}
      <h3 className="text-xl font-medium mb-3 group-hover:underline" style={{ color: 'var(--color-text)' }}>
        {card.title}
      </h3>

      {/* Description */}
      <p className="leading-relaxed" style={{ color: 'var(--color-text-muted)' }}>
        {card.description}
      </p>

      {/* Decorative accent line */}
      <div className="absolute bottom-0 left-0 w-full h-px" style={{ background: `linear-gradient(90deg, transparent, ${categoryColor}, transparent)` }} />
    </GlassCard>
  )
}

// Icon Components
function SparklesIcon() {
  return (
    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 2v20M17 5H7M20 12H4M17 19H7M5 5l14 14M19 5l-14 14" />
    </svg>
  )
}

function MicroscopeIcon() {
  return (
    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M6 18h12M10 6v12M14 6v12M6 6h12M12 2v4M9 2v4M15 2v4" />
    </svg>
  )
}

function DNAIcon() {
  return (
    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 2c3.5 2 7 6.5 7 12s-3.5 10-7 10-7-4.5-7-10 3.5-10 7-10z" />
      <path d="M8 7h8M8 11h8M8 15h8M8 19h8" />
    </svg>
  )
}

function BrainIcon() {
  return (
    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 2c-1.5 0-3 .5-4 1.5S6 7 6 9c0 3 4 5 6 9 2-4 6-6 6-9 0-2-.5-4-1.5-5.5S15 2 12 2z" />
      <path d="M9 12l2 2 4-4" />
    </svg>
  )
}

function BugIcon() {
  return (
    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <ellipse cx="12" cy="15" rx="4" ry="3" />
      <path d="M12 12v-6M9 9h6M7 15h10M12 12l-2 3h4l-2 3" />
    </svg>
  )
}

function GlobeIcon() {
  return (
    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10" />
      <path d="M2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
    </svg>
  )
}

function LeafIcon() {
  return (
    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M11 17.06V11a6 6 0 0 1 5.27-3.86 1.5 1.5 0 0 1 1.35 1.56 4 4 0 0 0-2.59 6.44" />
      <path d="M11 17.06c-2.5 1.5-4 3.5-4 3.5" />
    </svg>
  )
}

function DefaultIcon() {
  return (
    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10" />
      <path d="M12 16v-4M12 8h.01" />
    </svg>
  )
}