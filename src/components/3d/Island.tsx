'use client'

import { Suspense, useRef, useState, lazy, ComponentType } from 'react'
import { useIsland } from '../../hooks'
import { CSSLoadingSpinner } from '../ui/LoadingSpinner'

interface IslandProps {
  children: React.ReactNode
  id: string
  className?: string
  style?: React.CSSProperties
  rootMargin?: string
  threshold?: number
  unmountDelay?: number
  fallback?: React.ReactNode
  priority?: boolean // If true, loads immediately without intersection observer
  unmountOnExit?: boolean // If true, unmounts immediately when exiting viewport
}

export function Island({
  children,
  id,
  className = '',
  style,
  rootMargin = '100px',
  threshold = 0.1,
  unmountDelay = 100,
  fallback,
  priority = false,
  unmountOnExit = false,
}: IslandProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const [hasMounted, setHasMounted] = useState(priority)

  const { isVisible, wasVisible } = useIsland(containerRef, {
    rootMargin,
    threshold,
    unmountDelay,
  })

  // Mount when visible or if priority
  const shouldRender = priority || isVisible || (wasVisible && !isVisible && !unmountOnExit)

  if (!shouldRender && !priority) {
    return (
      <div
        ref={containerRef}
        id={id}
        className={className}
        style={{ ...style, minHeight: '300px' }}
        aria-hidden="true"
      >
        {fallback || <CSSLoadingSpinner size="sm" />}
      </div>
    )
  }

  if (!hasMounted) {
    setHasMounted(true)
  }

  return (
    <div
      ref={containerRef}
      id={id}
      className={className}
      style={style}
    >
      {hasMounted ? (
        <Suspense fallback={fallback || <CSSLoadingSpinner />}>
          {children}
        </Suspense>
      ) : (
        <CSSLoadingSpinner />
      )}
    </div>
  )
}

// Higher-order component for lazy-loading island components
export function createLazyIsland<P>(
  importFn: () => Promise<{ default: React.ComponentType<P> }>,
  loadingComponent?: React.ReactNode,
  defaultIslandId?: string
) {
  // Use any to avoid TypeScript's lazy inference issues with Promise types
  const LazyComponent = lazy(importFn as () => Promise<{ default: React.ComponentType<any> }>)

  return function LazyIsland(props: P & { islandId?: string; islandProps?: IslandProps }) {
    const { islandId = defaultIslandId || 'lazy-island', islandProps, ...componentProps } = props

    return (
      <Island id={islandId} fallback={loadingComponent} {...islandProps} unmountOnExit>
        <LazyComponent {...componentProps} />
      </Island>
    )
  } as React.FC<P & { islandId?: string; islandProps?: IslandProps }>
}

// Preload function for critical islands
export function preloadIsland(importFn: () => Promise<{ default: ComponentType<any> }>): void {
  importFn()
}