import { useEffect, useState } from 'react'

export function useScrollProgress(): number {
  const [progress, setProgress] = useState(0)

  useEffect(() => {
    const updateProgress = () => {
      const scrollTop = window.scrollY
      const docHeight = document.documentElement.scrollHeight - window.innerHeight
      const scrollPercent = scrollTop / docHeight
      setProgress(Math.max(0, Math.min(1, scrollPercent)))
    }

    window.addEventListener('scroll', updateProgress, { passive: true })
    updateProgress()

    return () => window.removeEventListener('scroll', updateProgress)
  }, [])

  return progress
}

export function useSectionProgress(sectionId: string): number {
  const [progress, setProgress] = useState(0)

  useEffect(() => {
    const section = document.getElementById(sectionId)
    if (!section) return

    const updateProgress = () => {
      const rect = section.getBoundingClientRect()
      const viewportHeight = window.innerHeight
      const sectionHeight = rect.height

      // Progress from 0 (section top at bottom of viewport) to 1 (section bottom at top of viewport)
      const progress = 1 - (rect.bottom / (viewportHeight + sectionHeight))
      setProgress(Math.max(0, Math.min(1, progress)))
    }

    window.addEventListener('scroll', updateProgress, { passive: true })
    updateProgress()

    return () => window.removeEventListener('scroll', updateProgress)
  }, [sectionId])

  return progress
}