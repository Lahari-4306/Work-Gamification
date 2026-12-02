'use client'

import { useEffect, useRef, useState } from 'react'
import { X, ChevronDown, ChevronRight, Dna, Zap, Brain, Heart, Leaf, Bug, Globe, Microscope } from 'lucide-react'
import { Button } from './Button'
import { InfoPanelData } from '../../store/uiStore'

const ICON_MAP: Record<string, React.ReactNode> = {
  dna: <Dna className="w-5 h-5" />,
  cell: <Microscope className="w-5 h-5" />,
  brain: <Brain className="w-5 h-5" />,
  heart: <Heart className="w-5 h-5" />,
  organ: <Leaf className="w-5 h-5" />,
  microorganism: <Bug className="w-5 h-5" />,
  evolution: <Globe className="w-5 h-5" />,
  ecosystem: <Leaf className="w-5 h-5" />,
  genetics: <Dna className="w-5 h-5" />,
  default: <Zap className="w-5 h-5" />,
}

interface InfoPanelProps {
  data: InfoPanelData
  onClose: () => void
  anchor?: 'center' | 'left' | 'right'
}

export function InfoPanel({ data, onClose, anchor = 'center' }: InfoPanelProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>({})
  const panelRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (data) {
      setIsOpen(true)
      // Reset expanded sections on new data
      setExpandedSections({})
    } else {
      setIsOpen(false)
    }
  }, [data])

  // Close on escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onClose])

  // Click outside to close
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) {
        onClose()
      }
    }
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside)
    }
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [isOpen, onClose])

  if (!data || !isOpen) return null

  const toggleSection = (section: string) => {
    setExpandedSections(prev => ({ ...prev, [section]: !prev[section] }))
  }

  const getIcon = (id: string) => {
    const key = id.toLowerCase()
    return ICON_MAP[key] || ICON_MAP.default
  }

  const anchorStyles = {
    center: 'left-1/2 -translate-x-1/2',
    left: 'left-0',
    right: 'right-0',
  }

  return (
    <div
      className={`
        fixed z-50 pointer-events-none
        top-20 sm:top-24
        ${anchorStyles[anchor]}
        w-full max-w-md sm:max-w-lg lg:max-w-xl
        px-4 sm:px-6
        animate-slide-up
      `}
      style={{ pointerEvents: 'auto' }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="info-panel-title"
    >
      <div
        ref={panelRef}
        className="glass-card rounded-2xl p-0 overflow-hidden shadow-glow animate-fade-in"
        style={{ maxHeight: '85vh', overflow: 'auto' }}
      >
        {/* Header */}
        <div className="flex items-start justify-between p-6 border-b border-slate-200/50 bg-white/50">
          <div className="flex items-center gap-3 flex-1 min-w-0">
            <div className="flex-shrink-0 w-12 h-12 rounded-xl bg-[var(--accent-soft)] flex items-center justify-center text-[var(--accent)]">
              {getIcon(data.id)}
            </div>
            <div className="min-w-0">
              <h2 id="info-panel-title" className="text-xl font-bold text-[var(--text)] truncate">
                {data.title}
              </h2>
              {data.position && (
                <p className="text-sm text-[var(--text-muted)] mt-0.5">
                  Position: ({data.position.x.toFixed(1)}, {data.position.y.toFixed(1)})
                </p>
              )}
            </div>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={onClose}
            aria-label="Close information panel"
            className="flex-shrink-0 text-[var(--text-muted)] hover:text-[var(--text)]"
          >
            <X className="w-5 h-5" />
          </Button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6">
          {/* Description */}
          <div>
            <h3 className="text-sm font-semibold text-[var(--text-muted)] uppercase tracking-wider mb-2">
              Overview
            </h3>
            <p className="text-[var(--text)] leading-relaxed">{data.description}</p>
          </div>

          {/* Key Facts */}
          {data.facts && data.facts.length > 0 && (
            <div>
              <h3 className="text-sm font-semibold text-[var(--text-muted)] uppercase tracking-wider mb-3">
                Key Facts
              </h3>
              <ul className="space-y-2">
                {data.facts.map((fact, index) => (
                  <li key={index} className="flex items-start gap-3 text-[var(--text)]">
                    <span className="flex-shrink-0 w-1.5 h-1.5 rounded-full bg-[var(--accent)] mt-2" />
                    <span>{fact}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Functions */}
          {data.functions && data.functions.length > 0 && (
            <ExpandableSection
              title="Functions"
              icon="functions"
              expanded={expandedSections.functions}
              onToggle={() => toggleSection('functions')}
            >
              <ul className="space-y-2 mt-3">
                {data.functions.map((func, index) => (
                  <li key={index} className="flex items-start gap-3 text-[var(--text)]">
                    <span className="flex-shrink-0 w-1.5 h-1.5 rounded-full bg-[var(--accent)] mt-2" />
                    <span>{func}</span>
                  </li>
                ))}
              </ul>
            </ExpandableSection>
          )}

          {/* Discoveries */}
          {data.discoveries && data.discoveries.length > 0 && (
            <ExpandableSection
              title="Notable Discoveries"
              icon="discoveries"
              expanded={expandedSections.discoveries}
              onToggle={() => toggleSection('discoveries')}
            >
              <ul className="space-y-2 mt-3">
                {data.discoveries.map((discovery, index) => (
                  <li key={index} className="flex items-start gap-3 text-[var(--text)]">
                    <span className="flex-shrink-0 w-1.5 h-1.5 rounded-full bg-[var(--accent)] mt-2" />
                    <span>{discovery}</span>
                  </li>
                ))}
              </ul>
            </ExpandableSection>
          )}

          {/* Related Topics */}
          {data.relatedTopics && data.relatedTopics.length > 0 && (
            <div>
              <h3 className="text-sm font-semibold text-[var(--text-muted)] uppercase tracking-wider mb-3">
                Related Topics
              </h3>
              <div className="flex flex-wrap gap-2">
                {data.relatedTopics.map((topic, index) => (
                  <Button
                    key={index}
                    variant="outline"
                    size="sm"
                    className="text-xs"
                    onClick={() => console.log('Navigate to:', topic)}
                  >
                    {topic}
                  </Button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-slate-200/50 bg-white/30">
          <div className="flex items-center justify-between text-sm text-[var(--text-muted)]">
            <span>Click outside or press ESC to close</span>
            <Button variant="ghost" size="sm" onClick={onClose}>
              Close
              <ChevronRight className="w-4 h-4 ml-1" />
            </Button>
          </div>
        </div>
      </div>

      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/10 backdrop-blur-sm z-40 animate-fade-in"
        onClick={onClose}
        aria-hidden="true"
      />
    </div>
  )
}

interface ExpandableSectionProps {
  title: string
  icon: string
  expanded: boolean
  onToggle: () => void
  children: React.ReactNode
}

function ExpandableSection({ title, icon, expanded, onToggle, children }: ExpandableSectionProps) {
  return (
    <div className="border border-slate-200/50 rounded-xl overflow-hidden">
      <button
        onClick={onToggle}
        className="w-full px-4 py-3 flex items-center justify-between text-left bg-white/50 hover:bg-white/70 transition-colors"
        aria-expanded={expanded}
      >
        <span className="font-medium text-[var(--text)] flex items-center gap-2">
          {ICON_MAP[icon] || ICON_MAP.default}
          {title}
        </span>
        <span className={`transition-transform ${expanded ? 'rotate-180' : ''}`}>
          <ChevronDown className="w-5 h-5 text-[var(--text-muted)]" />
        </span>
      </button>
      {expanded && (
        <div className="px-4 pb-4 animate-slide-up">
          {children}
        </div>
      )}
    </div>
  )
}