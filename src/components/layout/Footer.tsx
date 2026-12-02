'use client'

import { Link } from 'react-router-dom'
import { Sparkles, Github, Twitter, Mail, Heart, Leaf, Dna, Microscope, Globe, Zap } from 'lucide-react'

interface FooterLink {
  label: string
  href: string
  icon?: React.ReactNode
  external?: boolean
}

interface FooterSection {
  title: string
  links: FooterLink[]
}

export function Footer() {
  const currentYear = new Date().getFullYear()

  const footerSections: FooterSection[] = [
    {
      title: 'Explore',
      links: [
        { label: 'Biology Universe', href: '#universe', icon: <Globe className="w-4 h-4" /> },
        { label: 'Cell Explorer', href: '#cells', icon: <Microscope className="w-4 h-4" /> },
        { label: 'DNA & Genetics', href: '#dna', icon: <Dna className="w-4 h-4" /> },
        { label: 'Human Body', href: '#body', icon: <Heart className="w-4 h-4" /> },
      ],
    },
    {
      title: 'Discover',
      links: [
        { label: 'Microorganisms', href: '#micro', icon: <Leaf className="w-4 h-4" /> },
        { label: 'Evolution', href: '#evolution', icon: <Zap className="w-4 h-4" /> },
        { label: 'Ecosystems', href: '#ecosystems', icon: <Leaf className="w-4 h-4" /> },
        { label: 'Knowledge Cards', href: '#knowledge', icon: <Sparkles className="w-4 h-4" /> },
      ],
    },
    {
      title: 'Resources',
      links: [
        { label: 'Scientific Sources', href: '#sources', icon: <Sparkles className="w-4 h-4" /> },
        { label: 'Glossary', href: '#glossary', icon: <Sparkles className="w-4 h-4" /> },
        { label: 'For Educators', href: '#educators', icon: <Sparkles className="w-4 h-4" /> },
        { label: 'Accessibility', href: '#accessibility', icon: <Sparkles className="w-4 h-4" /> },
      ],
    },
    {
      title: 'Connect',
      links: [
        { label: 'GitHub', href: 'https://github.com', external: true, icon: <Github className="w-4 h-4" /> },
        { label: 'Twitter', href: 'https://twitter.com', external: true, icon: <Twitter className="w-4 h-4" /> },
        { label: 'Contact Us', href: 'mailto:hello@bioverse.example', external: true, icon: <Mail className="w-4 h-4" /> },
      ],
    },
  ]

  return (
    <footer className="bg-[var(--bg-ivory)] border-t border-slate-200/50" role="contentinfo">
      <div className="section-container py-16 lg:py-24">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8 lg:gap-12">
          {/* Brand */}
          <div className="col-span-2 md:col-span-1 lg:col-span-1">
            <Link to="#hero" className="flex items-center gap-2 mb-6" aria-label="BioVerse Home">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-sky-500 to-violet-500 flex items-center justify-center">
                <Sparkles className="w-6 h-6 text-white" />
              </div>
              <span className="font-bold text-2xl text-[var(--text)]">BioVerse</span>
            </Link>
            <p className="text-[var(--text-muted)] leading-relaxed mb-6 max-w-xs">
              Explore the wonders of life through immersive 3D interactive experiences. Making biology accessible, engaging, and beautiful.
            </p>
            <div className="flex items-center gap-4">
              <a href="https://github.com" className="text-[var(--text-muted)] hover:text-[var(--accent)] transition-colors" aria-label="GitHub" target="_blank" rel="noopener noreferrer">
                <Github className="w-5 h-5" />
              </a>
              <a href="https://twitter.com" className="text-[var(--text-muted)] hover:text-[var(--accent)] transition-colors" aria-label="Twitter" target="_blank" rel="noopener noreferrer">
                <Twitter className="w-5 h-5" />
              </a>
              <a href="mailto:hello@bioverse.example" className="text-[var(--text-muted)] hover:text-[var(--accent)] transition-colors" aria-label="Email">
                <Mail className="w-5 h-5" />
              </a>
            </div>
          </div>

          {/* Navigation Sections */}
          {footerSections.map((section) => (
            <div key={section.title}>
              <h3 className="font-semibold text-[var(--text)] mb-4">{section.title}</h3>
              <ul className="space-y-3" role="list">
                {section.links.map((link, index) => (
                  <li key={index}>
                    <a
                      href={link.href}
                      className="flex items-center gap-2 text-[var(--text-muted)] hover:text-[var(--accent)] transition-colors text-sm"
                      target={link.external ? '_blank' : undefined}
                      rel={link.external ? 'noopener noreferrer' : undefined}
                    >
                      {link.icon && <span className="w-4 h-4 flex-shrink-0">{link.icon}</span>}
                      <span>{link.label}</span>
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* Bottom Bar */}
        <div className="mt-12 pt-8 border-t border-slate-200/50">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <p className="text-sm text-[var(--text-muted)]">
              © {currentYear} BioVerse. Built for education and exploration.
            </p>
            <div className="flex items-center gap-6 text-sm text-[var(--text-muted)]">
              <a href="#privacy" className="hover:text-[var(--accent)] transition-colors">Privacy</a>
              <a href="#terms" className="hover:text-[var(--accent)] transition-colors">Terms</a>
              <a href="#cookies" className="hover:text-[var(--accent)] transition-colors">Cookies</a>
            </div>
          </div>
        </div>
      </div>
    </footer>
  )
}