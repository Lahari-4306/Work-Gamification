'use client'

import { create } from 'zustand'
import { ReactNode, useEffect } from 'react'

export type InfoPanelData = {
  id: string
  title: string
  description: string
  facts: string[]
  functions?: string[]
  discoveries?: string[]
  relatedTopics?: string[]
  position?: { x: number; y: number }
} | null

interface UIState {
  activeSection: string
  setActiveSection: (section: string) => void
  infoPanel: InfoPanelData
  openInfoPanel: (data: InfoPanelData) => void
  closeInfoPanel: () => void
  isMobileMenuOpen: boolean
  toggleMobileMenu: () => void
  closeMobileMenu: () => void
  soundEnabled: boolean
  toggleSound: () => void
  isMounted: boolean
  setMounted: (mounted: boolean) => void
}

export const useUIStore = create<UIState>((set) => ({
  activeSection: 'hero',
  setActiveSection: (activeSection) => set({ activeSection }),

  infoPanel: null,
  openInfoPanel: (infoPanel) => set({ infoPanel }),
  closeInfoPanel: () => set({ infoPanel: null }),

  isMobileMenuOpen: false,
  toggleMobileMenu: () => set((state) => ({ isMobileMenuOpen: !state.isMobileMenuOpen })),
  closeMobileMenu: () => set({ isMobileMenuOpen: false }),

  soundEnabled: false,
  toggleSound: () => set((state) => ({ soundEnabled: !state.soundEnabled })),

  isMounted: false,
  setMounted: (isMounted) => set({ isMounted }),
}))

// Provider component for UI store
export function UIProvider({ children }: { children: ReactNode }) {
  const setMounted = useUIStore(state => state.setMounted)

  useEffect(() => {
    setMounted(true)
  }, [setMounted])

  return <>{children}</>
}