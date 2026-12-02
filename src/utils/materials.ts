import * as THREE from 'three'
import { COLORS } from './colors'

// Base material configurations for light theme
export const createStandardMaterial = (
  color: number,
  options: Partial<THREE.MeshStandardMaterialParameters> = {}
): THREE.MeshStandardMaterial => {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: 0.6,
    metalness: 0.1,
    transparent: false,
    ...options,
  })
}

export const createGlassMaterial = (
  color: number = COLORS.white,
  opacity: number = 0.15
): THREE.MeshPhysicalMaterial => {
  return new THREE.MeshPhysicalMaterial({
    color,
    transmission: 0.9,
    opacity,
    transparent: true,
    roughness: 0.1,
    metalness: 0,
    ior: 1.33,
    thickness: 0.5,
    envMapIntensity: 0.5,
  })
}

export const createGlowMaterial = (
  color: number,
  _intensity: number = 0.5
): THREE.MeshBasicMaterial => {
  return new THREE.MeshBasicMaterial({
    color,
    transparent: true,
    opacity: 0.6,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  })
}

export const createParticleMaterial = (
  color: number = COLORS.particles.default,
  size: number = 2
): THREE.PointsMaterial => {
  return new THREE.PointsMaterial({
    color,
    size,
    transparent: true,
    opacity: 0.6,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    sizeAttenuation: true,
  })
}

export const createLabelMaterial = (
  color: number = COLORS.text
): THREE.SpriteMaterial => {
  return new THREE.SpriteMaterial({
    color,
    transparent: true,
    opacity: 0.9,
    depthTest: false,
    depthWrite: false,
  })
}

export const createWireframeMaterial = (
  color: number = COLORS.accent,
  opacity: number = 0.3
): THREE.MeshBasicMaterial => {
  return new THREE.MeshBasicMaterial({
    color,
    wireframe: true,
    transparent: true,
    opacity,
    depthWrite: false,
  })
}

// Preset materials for common biological structures
export const MATERIAL_PRESETS = {
  // DNA materials
  dnaBackbone: createStandardMaterial(COLORS.textMuted, { roughness: 0.7, metalness: 0.05 }),
  dnaBaseA: createStandardMaterial(COLORS.dna.A, { roughness: 0.4, metalness: 0.1, emissive: COLORS.dna.A, emissiveIntensity: 0.1 }),
  dnaBaseT: createStandardMaterial(COLORS.dna.T, { roughness: 0.4, metalness: 0.1, emissive: COLORS.dna.T, emissiveIntensity: 0.1 }),
  dnaBaseG: createStandardMaterial(COLORS.dna.G, { roughness: 0.4, metalness: 0.1, emissive: COLORS.dna.G, emissiveIntensity: 0.1 }),
  dnaBaseC: createStandardMaterial(COLORS.dna.C, { roughness: 0.4, metalness: 0.1, emissive: COLORS.dna.C, emissiveIntensity: 0.1 }),

  // Cell materials
  cellMembrane: createGlassMaterial(COLORS.accent, 0.1),
  cytoplasm: createStandardMaterial(COLORS.organelle.cytoplasm, { roughness: 0.9, transparent: true, opacity: 0.3 }),
  nucleus: createStandardMaterial(COLORS.organelle.nucleus, { roughness: 0.5, metalness: 0.1 }),
  mitochondria: createStandardMaterial(COLORS.organelle.mitochondria, { roughness: 0.4, metalness: 0.15, emissive: COLORS.organelle.mitochondria, emissiveIntensity: 0.05 }),
  ribosomes: createStandardMaterial(COLORS.organelle.ribosomes, { roughness: 0.6 }),
  golgi: createStandardMaterial(COLORS.organelle.golgi, { roughness: 0.5, metalness: 0.1 }),
  er: createStandardMaterial(COLORS.organelle.er, { roughness: 0.5, metalness: 0.1 }),
  chloroplasts: createStandardMaterial(COLORS.organelle.chloroplasts, { roughness: 0.4, metalness: 0.1, emissive: COLORS.organelle.chloroplasts, emissiveIntensity: 0.05 }),
  vacuole: createGlassMaterial(COLORS.organelle.vacuole, 0.2),

  // Microorganism materials
  bacteria: createStandardMaterial(COLORS.microbe.bacteria, { roughness: 0.6 }),
  virus: createStandardMaterial(COLORS.microbe.virus, { roughness: 0.5, metalness: 0.2 }),
  protozoa: createStandardMaterial(COLORS.microbe.protozoa, { roughness: 0.5 }),
  fungi: createStandardMaterial(COLORS.microbe.fungi, { roughness: 0.7 }),

  // Human body materials
  brain: createStandardMaterial(COLORS.body.brain, { roughness: 0.6, metalness: 0.1 }),
  heart: createStandardMaterial(COLORS.body.heart, { roughness: 0.4, metalness: 0.1, emissive: COLORS.body.heart, emissiveIntensity: 0.05 }),
  lungs: createStandardMaterial(COLORS.body.lungs, { roughness: 0.7, transparent: true, opacity: 0.5 }),
  digestive: createStandardMaterial(COLORS.body.digestive, { roughness: 0.6 }),
  skeleton: createStandardMaterial(COLORS.body.skeleton, { roughness: 0.8, metalness: 0.05 }),
  muscular: createStandardMaterial(COLORS.body.muscular, { roughness: 0.5, metalness: 0.1 }),

  // Evolution materials
  earlyLife: createStandardMaterial(COLORS.evolution.early, { roughness: 0.6 }),
  marine: createStandardMaterial(COLORS.evolution.marine, { roughness: 0.5 }),
  dinosaur: createStandardMaterial(COLORS.evolution.dinosaur, { roughness: 0.6 }),
  mammal: createStandardMaterial(COLORS.evolution.mammal, { roughness: 0.5 }),
  human: createStandardMaterial(COLORS.evolution.human, { roughness: 0.5 }),
  biodiversity: createStandardMaterial(COLORS.evolution.biodiversity, { roughness: 0.5 }),
} as const