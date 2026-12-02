'use client'

import { useRef, useEffect, useState } from 'react'
import * as THREE from 'three'
import { HERO_FACTS } from '../../data/biology'
import { GlassCard, Button } from '../ui'
import { LazyHeroIsland } from '../islands/HeroIsland'
import { useReducedMotion, useScrollProgress } from '../../hooks'

interface HeroSectionProps {
  className?: string
}

export function HeroSection({ className = '' }: HeroSectionProps) {
  const reducedMotion = useReducedMotion()
  const scrollProgress = useScrollProgress()
  const canvasRef = useRef<HTMLDivElement>(null)

  // Rotate hero facts
  const [currentFactIndex, setCurrentFactIndex] = useState(0)

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentFactIndex(prev => (prev + 1) % HERO_FACTS.length)
    }, 8000)
    return () => clearInterval(interval)
  }, [])

  const currentFact = HERO_FACTS[currentFactIndex]

  return (
    <section
      id="hero"
      className={`relative min-h-screen flex items-center justify-center overflow-hidden ${className}`}
      style={{ background: 'var(--color-background)' }}
    >
      {/* 3D Canvas Background */}
      <div ref={canvasRef} className="absolute inset-0 z-0" style={{ width: '100%', height: '100%' }}>
        <LazyHeroIsland
          className="w-full h-full"
          onBasePairClick={(base: 'A' | 'T' | 'G' | 'C', index: number, position: THREE.Vector3) => {
            console.log('Base pair clicked:', base, index, position)
          }}
        />
      </div>

      {/* Scroll indicator */}
      <div className="absolute bottom-8 left-1/2 -translate-x-1/2 z-10 flex flex-col items-center gap-2" style={{ opacity: reducedMotion ? 1 : 1 - scrollProgress * 2 }}>
        <div className="w-6 h-10 border-2 rounded-full flex justify-center pt-2" style={{ borderColor: 'var(--color-border)' }}>
          <div className="w-1.5 h-1.5 rounded-full" style={{
            background: 'var(--color-primary)',
            animation: reducedMotion ? 'none' : 'scroll-bounce 1.5s ease-in-out infinite',
          }} />
        </div>
        <span className="text-xs uppercase tracking-widest" style={{ color: 'var(--color-text-muted)' }}>Scroll to Explore</span>
      </div>

      {/* Content Overlay */}
      <div className="relative z-20 px-6 lg:px-20 max-w-7xl mx-auto w-full">
        <div className="grid lg:grid-cols-2 gap-12 items-center">
          {/* Left: Text Content */}
          <div className="text-center lg:text-left">
            <div className="inline-flex items-center gap-2 mb-6 px-4 py-2 rounded-full text-sm font-medium" style={{
              background: 'var(--color-primary)20',
              color: 'var(--color-primary)',
              border: '1px solid var(--color-primary)40',
            }}>
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-opacity-75" style={{ background: 'var(--color-primary)' }} />
                <span className="relative inline-flex rounded-full h-2 w-2" style={{ background: 'var(--color-primary)' }} />
              </span>
              Live 3D Visualization
            </div>

            <h1 className="text-5xl lg:text-7xl font-light tracking-tight mb-6 leading-tight" style={{ color: 'var(--color-text)' }}>
              Explore the
              <br />
              <span className="font-medium" style={{ background: 'linear-gradient(135deg, var(--color-primary), var(--color-accent))', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
                Living World
              </span>
              <br />
              in 3D
            </h1>

            <p className="text-lg lg:text-xl mb-8 max-w-xl" style={{ color: 'var(--color-text-muted)', lineHeight: 1.7 }}>
              Journey through biology from the molecular to the ecological.
              Interactive 3D scenes reveal the hidden machinery of life.
            </p>

            {/* Rotating Fact */}
            <GlassCard className="mb-8 p-6 max-w-xl mx-auto lg:mx-0">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-10 h-10 rounded-lg flex items-center justify-center" style={{ background: 'var(--color-primary)20', color: 'var(--color-primary)' }}>
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M12 2v20M17 5H7M20 12H4M17 19H7M5 5l14 14M19 5l-14 14" />
                  </svg>
                </div>
                <span className="text-sm font-medium uppercase tracking-wider" style={{ color: 'var(--color-primary)' }}>Did You Know?</span>
              </div>
              <p className="text-base leading-relaxed" style={{ color: 'var(--color-text)' }}>
                {currentFact.description}
              </p>
            </GlassCard>

            {/* CTA Buttons */}
            <div className="flex flex-col sm:flex-row gap-4 justify-center lg:justify-start">
              <Button size="lg" className="w-full sm:w-auto" onClick={() => document.getElementById('biology-universe')?.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth' })}>
                Begin Journey
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="ml-2">
                  <path d="M5 12h14M12 5l7 7-7 7" />
                </svg>
              </Button>
              <Button variant="outline" size="lg" className="w-full sm:w-auto">
                Watch Overview
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="ml-2">
                  <polygon points="5 3 19 12 5 21 5 3" />
                </svg>
              </Button>
            </div>
          </div>

          {/* Right: Stats */}
          <div className="hidden lg:block">
            <div className="grid grid-cols-2 gap-6">
              <StatCard value="37T" label="Cells in Your Body" icon={<CellIcon />} />
              <StatCard value="3.7B" label="Years of Evolution" icon={<TimeIcon />} />
              <StatCard value="20K" label="Protein-Coding Genes" icon={<DNAIcon />} />
              <StatCard value="100T" label="Synapses in Brain" icon={<BrainIcon />} />
            </div>
          </div>
        </div>
      </div>

      {/* Mobile Stats */}
      <div className="lg:hidden absolute bottom-24 left-6 right-6 z-20">
        <div className="grid grid-cols-2 gap-4">
          <StatCard value="37T" label="Cells" icon={<CellIcon />} compact />
          <StatCard value="3.7B" label="Years" icon={<TimeIcon />} compact />
          <StatCard value="20K" label="Genes" icon={<DNAIcon />} compact />
          <StatCard value="100T" label="Synapses" icon={<BrainIcon />} compact />
        </div>
      </div>
    </section>
  )
}

interface StatCardProps {
  value: string
  label: string
  icon: React.ReactNode
  compact?: boolean
}

function StatCard({ value, label, icon, compact = false }: StatCardProps) {
  return (
    <GlassCard className={`p-4 ${compact ? 'p-3' : ''}`}>
      <div className="mb-2" style={{ color: 'var(--color-primary)' }}>
        {icon}
      </div>
      <div className={`font-light ${compact ? 'text-2xl' : 'text-4xl'} mb-1`} style={{ color: 'var(--color-text)' }}>
        {value}
      </div>
      <div className={`text-sm ${compact ? 'text-xs' : ''} uppercase tracking-wider`} style={{ color: 'var(--color-text-muted)' }}>
        {label}
      </div>
    </GlassCard>
  )
}

// Icons
function CellIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10" />
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v4M12 18v4M2 12h4M18 12h4" />
    </svg>
  )
}

function TimeIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10" />
      <path d="M12 6v6l4 2" />
    </svg>
  )
}

function DNAIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 2c3.5 2 7 6.5 7 12s-3.5 10-7 10-7-4.5-7-10 3.5-10 7-10z" />
      <path d="M8 7h8M8 11h8M8 15h8M8 19h8" />
    </svg>
  )
}

function BrainIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 2c-1.5 0-3 .5-4 1.5S6 7 6 9c0 3 4 5 6 9 2-4 6-6 6-9 0-2-.5-4-1.5-5.5S15 2 12 2z" />
      <path d="M9 12l2 2 4-4" />
    </svg>
  )
}

