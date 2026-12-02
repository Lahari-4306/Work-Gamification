import { useEffect, useRef, useState, RefObject } from 'react'
import { useIslandVisibility } from './useIntersectionObserver'

interface UseIslandOptions {
  rootMargin?: string
  threshold?: number
  unmountDelay?: number
}

export function useIsland(
  elementRef: RefObject<HTMLElement | null>,
  options: UseIslandOptions = {}
): { isVisible: boolean; wasVisible: boolean } {
  const { rootMargin = '100px', threshold = 0.1, unmountDelay = 2000 } = options
  const [isVisible, setIsVisible] = useState(false)
  const [wasVisible, setWasVisible] = useState(false)
  const unmountTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const isIntersecting = useIslandVisibility(elementRef, {
    rootMargin,
    threshold,
    triggerOnce: false,
  })

  useEffect(() => {
    const currentlyVisible = isIntersecting

    if (currentlyVisible) {
      if (unmountTimerRef.current) {
        clearTimeout(unmountTimerRef.current)
        unmountTimerRef.current = null
      }
      if (!isVisible) {
        setIsVisible(true)
      }
      if (!wasVisible) {
        setWasVisible(true)
      }
    } else if (isVisible && wasVisible) {
      // Immediate unmount for WebGL context release - critical for multiple islands
      if (!unmountTimerRef.current) {
        unmountTimerRef.current = setTimeout(() => {
          setIsVisible(false)
          unmountTimerRef.current = null
        }, 100) // Reduced from 2000ms to 100ms to free WebGL contexts quickly
      }
    }

    return () => {
      if (unmountTimerRef.current) {
        clearTimeout(unmountTimerRef.current)
      }
    }
  }, [isIntersecting, isVisible, wasVisible, unmountDelay])

  return { isVisible, wasVisible }
}