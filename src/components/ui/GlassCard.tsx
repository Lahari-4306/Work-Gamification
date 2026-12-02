'use client'

import { ReactNode, HTMLAttributes, forwardRef } from 'react'

interface GlassCardProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode
  variant?: 'default' | 'elevated' | 'outlined'
  padding?: 'none' | 'sm' | 'md' | 'lg' | 'xl'
  hover?: boolean
  blur?: 'none' | 'sm' | 'md' | 'lg' | 'xl'
}

const paddingStyles = {
  none: 'p-0',
  sm: 'p-4',
  md: 'p-6',
  lg: 'p-8',
  xl: 'p-10',
}

const blurStyles = {
  none: '',
  sm: 'backdrop-blur-sm',
  md: 'backdrop-blur-md',
  lg: 'backdrop-blur-lg',
  xl: 'backdrop-blur-xl',
}

const variantStyles = {
  default: 'bg-white/70 border border-slate-200/50 shadow-soft',
  elevated: 'bg-white/80 border border-slate-200/30 shadow-[0_8px_32px_rgba(148,163,184,0.12)]',
  outlined: 'bg-white/50 border border-slate-300/50 shadow-soft',
}

export const GlassCard = forwardRef<HTMLDivElement, GlassCardProps>(
  ({ children, variant = 'default', padding = 'md', hover = false, blur = 'lg', className = '', style, ...props }, ref) => {
    return (
      <div
        ref={ref}
        className={`
          glass-card rounded-2xl transition-all duration-300
          ${variantStyles[variant]}
          ${paddingStyles[padding]}
          ${blurStyles[blur]}
          ${hover ? 'hover:shadow-glow hover:-translate-y-1 hover:border-sky-300/50' : ''}
          ${className}
        `}
        style={style}
        {...props}
      >
        {children}
      </div>
    )
  }
)

GlassCard.displayName = 'GlassCard'