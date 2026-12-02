import { useEffect, useRef, useState, RefObject } from 'react'

interface IntersectionObserverOptions extends IntersectionObserverInit {
  triggerOnce?: boolean
}

export function useIntersectionObserver(
  elementRef: RefObject<Element | null>,
  options: IntersectionObserverOptions = {}
): IntersectionObserverEntry | null {
  const { threshold = 0.1, rootMargin = '0px', triggerOnce = true } = options
  const [entry, setEntry] = useState<IntersectionObserverEntry | null>(null)
  const observerRef = useRef<IntersectionObserver | null>(null)

  useEffect(() => {
    const element = elementRef.current
    if (!element) return

    observerRef.current = new IntersectionObserver(
      ([observedEntry]) => {
        setEntry(observedEntry)
        if (triggerOnce && observedEntry.isIntersecting) {
          observerRef.current?.unobserve(element)
        }
      },
      { threshold, rootMargin }
    )

    observerRef.current.observe(element)

    return () => {
      observerRef.current?.disconnect()
    }
  }, [elementRef, threshold, rootMargin, triggerOnce])

  return entry
}

export function useIslandVisibility(
  elementRef: RefObject<Element | null>,
  options: IntersectionObserverOptions = {}
): boolean {
  const entry = useIntersectionObserver(elementRef, {
    threshold: 0.1,
    rootMargin: '100px',
    triggerOnce: false,
    ...options,
  })
  return entry?.isIntersecting ?? false
}