// Light theme color palette for BioVerse
export const COLORS = {
  // Base colors
  white: 0xffffff,
  ivory: 0xfffff5,
  sky: 0xf0f9ff,
  mint: 0xf0fdf4,
  lavender: 0xfaf5ff,

  // Text colors (for 3D labels)
  text: 0x1e293b,
  textMuted: 0x64748b,

  // Accent colors
  accent: 0x0ea5e9,
  accentSoft: 0xbae6fd,
  accentMint: 0x86efac,
  accentLavender: 0xc4b5fd,
  accentPink: 0xf9a8d4,
  accentAmber: 0xfde047,
  accentCoral: 0xfb923c,

  // DNA base colors
  dna: {
    A: 0x0ea5e9, // Sky blue - Adenine
    T: 0xf97316, // Coral - Thymine
    G: 0x22c55e, // Green - Guanine
    C: 0xeab308, // Amber - Cytosine
  },

  // Organelle colors
  organelle: {
    nucleus: 0x8b5cf6,
    mitochondria: 0xef4444,
    ribosomes: 0xf97316,
    golgi: 0xec4899,
    er: 0x3b82f6,
    membrane: 0x0ea5e9,
    cytoplasm: 0xfef3c7,
    chloroplasts: 0x22c55e,
    vacuole: 0x60a5fa,
  },

  // Microorganism colors
  microbe: {
    bacteria: 0x84cc16,
    virus: 0xf43f5e,
    protozoa: 0x06b6d4,
    fungi: 0xa855f7,
  },

  // Human body system colors
  body: {
    brain: 0x8b5cf6,
    heart: 0xef4444,
    lungs: 0x06b6d4,
    digestive: 0xf97316,
    skeleton: 0xe2e8f0,
    muscular: 0xfb923c,
  },

  // Evolution era colors
  evolution: {
    early: 0x84cc16,
    marine: 0x06b6d4,
    dinosaur: 0xf97316,
    mammal: 0x6366f1,
    human: 0x8b5cf6,
    biodiversity: 0xec4899,
  },

  // Particle colors
  particles: {
    default: 0xbae6fd,
    glow: 0x86efac,
    sparkle: 0xfde047,
  },
} as const

export type ColorKey = keyof typeof COLORS
export type DNABase = keyof typeof COLORS.dna