'use client'

import { ReactNode } from 'react'
import { GlassCard } from './GlassCard'
import { Button } from './Button'
import { RefreshCw, Monitor, WifiOff, AlertTriangle, Info } from 'lucide-react'

interface FallbackIllustrationProps {
  title?: string
  message?: string
  actionLabel?: string
  onAction?: () => void
  illustration?: 'dna' | 'cell' | 'microscope' | 'generic'
  className?: string
}

const ILLUSTRATIONS: Record<string, ReactNode> = {
  dna: (
    <svg viewBox="0 0 120 120" className="w-24 h-24 text-sky-400/60" fill="none" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="dnaGrad" x1="0" y1="0" x2="120" y2="120">
          <stop offset="0%" stopColor="#0ea5e9" />
          <stop offset="100%" stopColor="#8b5cf6" />
        </linearGradient>
      </defs>
      <path
        d="M60 10 Q80 25 80 45 Q80 65 60 80 Q40 65 40 45 Q40 25 60 10"
        stroke="url(#dnaGrad)"
        strokeWidth="3"
        fill="none"
        strokeLinecap="round"
      />
      <path
        d="M60 10 Q40 25 40 45 Q40 65 60 80 Q80 65 80 45 Q80 25 60 10"
        stroke="url(#dnaGrad)"
        strokeWidth="3"
        fill="none"
        strokeLinecap="round"
        strokeDasharray="8 8"
      />
      {/* Base pairs */}
      {[25, 40, 55, 70].map((y, i) => (
        <line
          key={i}
          x1="40"
          y1={y}
          x2="80"
          y2={y}
          stroke="#86efac"
          strokeWidth="2"
          strokeLinecap="round"
          opacity="0.7"
        />
      ))}
    </svg>
  ),
  cell: (
    <svg viewBox="0 0 120 120" className="w-24 h-24 text-emerald-400/60" fill="none" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="cellGrad" x1="0" y1="0" x2="120" y2="120">
          <stop offset="0%" stopColor="#22c55e" />
          <stop offset="100%" stopColor="#06b6d4" />
        </linearGradient>
      </defs>
      {/* Cell membrane */}
      <circle cx="60" cy="60" r="50" stroke="url(#cellGrad)" strokeWidth="3" fill="none" />
      {/* Cytoplasm */}
      <circle cx="60" cy="60" r="45" fill="url(#cellGrad)" opacity="0.1" />
      {/* Nucleus */}
      <circle cx="60" cy="55" r="18" stroke="#8b5cf6" strokeWidth="2" fill="#c4b5fd" opacity="0.3" />
      <circle cx="60" cy="55" r="8" fill="#8b5cf6" />
      {/* Mitochondria */}
      <ellipse cx="35" cy="80" rx="8" ry="4" fill="#ef4444" opacity="0.6" transform="rotate(-30 35 80)" />
      <ellipse cx="85" cy="85" rx="7" ry="3.5" fill="#ef4444" opacity="0.6" transform="rotate(30 85 85)" />
      {/* Ribosomes */}
      {[30, 90, 45, 75].map((x, i) => (
        <circle key={i} cx={x} cy="95" r="2" fill="#f97316" opacity="0.7" />
      ))}
    </svg>
  ),
  microscope: (
    <svg viewBox="0 0 120 120" className="w-24 h-24 text-violet-400/60" fill="none" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="microGrad" x1="0" y1="0" x2="120" y2="120">
          <stop offset="0%" stopColor="#a855f7" />
          <stop offset="100%" stopColor="#ec4899" />
        </linearGradient>
      </defs>
      {/* Microscope base */}
      <rect x="30" y="85" width="60" height="10" rx="3" fill="url(#microGrad)" opacity="0.3" />
      <rect x="45" y="95" width="30" height="8" rx="2" fill="url(#microGrad)" />
      {/* Arm */}
      <path d="M60 85 L60 35" stroke="url(#microGrad)" strokeWidth="6" strokeLinecap="round" />
      {/* Stage */}
      <rect x="35" y="55" width="50" height="6" rx="2" fill="url(#microGrad)" opacity="0.5" />
      {/* Objective */}
      <rect x="52" y="35" width="16" height="25" rx="2" fill="url(#microGrad)" />
      {/* Eyepiece */}
      <ellipse cx="60" cy="30" rx="12" ry="6" fill="url(#microGrad)" />
      <ellipse cx="60" cy="28" rx="8" ry="4" fill="#faf5ff" />
      {/* Light beam */}
      <path d="M60 60 L50 85 L70 85 Z" fill="#fde047" opacity="0.3" />
    </svg>
  ),
  generic: (
    <svg viewBox="0 0 120 120" className="w-24 h-24 text-slate-300" fill="none" xmlns="http://www.w3.org/2000/svg">
      <circle cx="60" cy="60" r="45" stroke="#cbd5e1" strokeWidth="3" fill="none" strokeDasharray="10 10" />
      <circle cx="60" cy="60" r="20" fill="#f1f5f9" />
      <path d="M60 45 L60 60 L70 70" stroke="#64748b" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
}

export function FallbackIllustration({
  title = '3D Graphics Unavailable',
  message = 'Your browser or device does not support WebGL, which is required for the interactive 3D experience. You can still explore all the educational content below.',
  actionLabel = 'Try Again',
  onAction,
  illustration = 'generic',
  className = '',
}: FallbackIllustrationProps) {
  return (
    <div className={`flex flex-col items-center justify-center text-center py-16 px-6 ${className}`}>
      <div className="mb-8">
        {ILLUSTRATIONS[illustration]}
      </div>

      <GlassCard variant="elevated" padding="lg" className="max-w-md w-full">
        <div className="flex items-center gap-3 mb-4 text-sky-600">
          <Info className="w-6 h-6 flex-shrink-0" />
          <h3 className="text-xl font-bold text-[var(--text)]">{title}</h3>
        </div>

        <p className="text-[var(--text-muted)] mb-6 leading-relaxed">{message}</p>

        <div className="space-y-3 text-sm text-[var(--text-muted)]">
          <div className="flex items-center gap-2 justify-center">
            <Monitor className="w-4 h-4" />
            <span>WebGL requires a supported browser (Chrome 56+, Firefox 51+, Safari 15+, Edge 79+)</span>
          </div>
          <div className="flex items-center gap-2 justify-center">
            <WifiOff className="w-4 h-4" />
            <span>Hardware acceleration may be disabled in browser settings</span>
          </div>
          <div className="flex items-center gap-2 justify-center">
            <AlertTriangle className="w-4 h-4" />
            <span>Some browser extensions may block WebGL</span>
          </div>
        </div>

        {onAction && (
          <Button variant="primary" className="w-full mt-6" onClick={onAction}>
            <RefreshCw className="w-4 h-4 mr-2" />
            {actionLabel}
          </Button>
        )}
      </GlassCard>

      <p className="mt-8 text-sm text-[var(--text-muted)] max-w-md">
        All educational content, articles, and information panels remain fully accessible without 3D graphics.
      </p>
    </div>
  )
}

// Full-page fallback for complete WebGL failure
export function FullPageFallback({ onRetry }: { onRetry?: () => void }) {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-[var(--bg)] px-4">
      <div className="text-center mb-12 animate-fade-in">
        <svg viewBox="0 0 120 120" className="w-28 h-28 mx-auto text-sky-300" fill="none" xmlns="http://www.w3.org/2000/svg">
          <circle cx="60" cy="60" r="50" stroke="#bae6fd" strokeWidth="3" fill="none" strokeDasharray="20 10" />
          <path d="M60 20 Q80 40 80 65 Q80 90 60 110 Q40 90 40 65 Q40 40 60 20" stroke="#0ea5e9" strokeWidth="4" fill="none" strokeLinecap="round" />
        </svg>
      </div>

      <FallbackIllustration
        title="3D Experience Unavailable"
        message="WebGL is not supported in your current browser environment. The interactive 3D models cannot be displayed, but all educational content is still available."
        actionLabel="Retry WebGL Detection"
        onAction={onRetry}
        illustration="dna"
      />
    </div>
  )
}