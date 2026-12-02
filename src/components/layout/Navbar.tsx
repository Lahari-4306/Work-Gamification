'use client'

import { useState, useEffect } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { GlassCard, Button } from '../ui'
import { Menu, X, Sparkles, Heart, Leaf, Dna, Microscope, Globe, Zap, Bug } from 'lucide-react'
import { useUIStore } from '../../store'

const NAV_ITEMS = [
  { id: 'hero', label: 'Home', icon: Sparkles, href: '#hero' },
  { id: 'universe', label: 'Explore', icon: Globe, href: '#universe' },
  { id: 'cells', label: 'Cells', icon: Microscope, href: '#cells' },
  { id: 'dna', label: 'DNA', icon: Dna, href: '#dna' },
  { id: 'body', label: 'Human Body', icon: Heart, href: '#body' },
  { id: 'micro', label: 'Microbiology', icon: Bug, href: '#micro' },
  { id: 'evolution', label: 'Evolution', icon: Zap, href: '#evolution' },
  { id: 'ecosystems', label: 'Ecosystems', icon: Leaf, href: '#ecosystems' },
] as const

export function Navbar() {
  const [isScrolled, setIsScrolled] = useState(false)
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)
  const location = useLocation()
  const { closeMobileMenu } = useUIStore()

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 20)
    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  useEffect(() => {
    // Close mobile menu on route change
    setIsMobileMenuOpen(false)
    closeMobileMenu()
    // Scroll to top on navigation
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }, [location.pathname, closeMobileMenu])

  const handleNavClick = (href: string) => {
    const element = document.querySelector(href)
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' })
      setIsMobileMenuOpen(false)
      closeMobileMenu()
    }
  }

  return (
    <nav
      className={`
        fixed top-0 left-0 right-0 z-50 transition-all duration-300
        ${isScrolled ? 'bg-white/80 backdrop-blur-xl shadow-soft' : 'bg-transparent'}
      `}
      role="navigation"
      aria-label="Main navigation"
    >
      <div className="section-container">
        <div className="flex items-center justify-between h-16 lg:h-20">
          {/* Logo */}
          <Link
            to="#hero"
            onClick={() => handleNavClick('#hero')}
            className="flex items-center gap-2 text-[var(--text)] hover:text-[var(--accent)] transition-colors"
            aria-label="BioVerse Home"
          >
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-sky-500 to-violet-500 flex items-center justify-center">
              <Sparkles className="w-5 h-5 text-white" />
            </div>
            <span className="font-bold text-xl lg:text-2xl hidden sm:block">BioVerse</span>
          </Link>

          {/* Desktop Navigation */}
          <div className="hidden lg:flex items-center gap-1">
            {NAV_ITEMS.map((item) => (
              <NavLink key={item.id} item={item} onClick={handleNavClick} />
            ))}
          </div>

          {/* Actions */}
          <div className="hidden lg:flex items-center gap-3">
            <Button variant="ghost" size="sm" onClick={() => handleNavClick('#hero')}>
              <Sparkles className="w-4 h-4" />
              <span className="hidden sm:inline">Explore</span>
            </Button>
          </div>

          {/* Mobile Menu Button */}
          <button
            className="lg:hidden p-2 rounded-xl text-[var(--text-muted)] hover:text-[var(--text)] hover:bg-[var(--glass-border)] transition-colors"
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            aria-expanded={isMobileMenuOpen}
            aria-controls="mobile-menu"
            aria-label={isMobileMenuOpen ? 'Close menu' : 'Open menu'}
          >
            {isMobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>

        {/* Mobile Menu */}
        {isMobileMenuOpen && (
          <div
            id="mobile-menu"
            className="lg:hidden overflow-hidden transition-all duration-300 ease-out animate-slide-up"
            role="navigation"
            aria-label="Mobile navigation"
          >
            <GlassCard variant="elevated" padding="md" className="mt-4 border-t border-slate-200/50">
              <div className="flex flex-col gap-2">
                {NAV_ITEMS.map((item) => (
                  <button
                    key={item.id}
                    onClick={() => handleNavClick(item.href)}
                    className="flex items-center gap-3 px-4 py-3 rounded-xl text-left text-[var(--text)] hover:bg-[var(--glass-border)] transition-colors"
                  >
                    <item.icon className="w-5 h-5 text-[var(--accent)] flex-shrink-0" />
                    <span className="font-medium">{item.label}</span>
                  </button>
                ))}
                <div className="pt-2 border-t border-slate-200/50">
                  <Button variant="primary" className="w-full" onClick={() => handleNavClick('#hero')}>
                    <Sparkles className="w-4 h-4 mr-2" />
                    Start Exploring
                  </Button>
                </div>
              </div>
            </GlassCard>
          </div>
        )}
      </div>
    </nav>
  )
}

function NavLink({ item, onClick }: { item: (typeof NAV_ITEMS)[number]; onClick: (href: string) => void }) {
  const isActive = window.location.hash === item.href || (item.href === '#hero' && !window.location.hash)

  return (
    <button
      onClick={() => onClick(item.href)}
      className={`
        flex items-center gap-2 px-4 py-2.5 rounded-xl font-medium text-sm transition-all duration-200
        ${isActive
          ? 'bg-[var(--accent-soft)] text-[var(--accent)] shadow-soft'
          : 'text-[var(--text-muted)] hover:text-[var(--text)] hover:bg-[var(--glass-border)]'}
      `}
      aria-current={isActive ? 'page' : undefined}
    >
      <item.icon className="w-4 h-4" />
      <span>{item.label}</span>
    </button>
  )
}