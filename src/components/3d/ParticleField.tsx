'use client'

import { useRef, useEffect, useMemo } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { createParticleField, COLORS } from '../../utils'
import { useQuality, useReducedMotion } from '../../hooks'

interface ParticleFieldProps {
  count?: number
  radius?: number
  color?: number
  size?: number
  speed?: number
}

export function ParticleField({
  count,
  radius = 20,
  color = COLORS.particles.default,
  size = 0.1,
  speed = 0.5,
}: ParticleFieldProps) {
  const { particleCount: qualityCount } = useQuality()
  const reducedMotion = useReducedMotion()
  const { scene } = useThree()
  const particlesRef = useRef<THREE.Points | null>(null)
  const particleCount = count ?? qualityCount

  const points = useMemo(() => {
    return createParticleField(particleCount, radius, color, size)
  }, [particleCount, radius, color, size])

  useEffect(() => {
    particlesRef.current = points
    scene.add(points)
    return () => {
      scene.remove(points)
      points.geometry.dispose()
      if (points.material instanceof THREE.Material) {
        points.material.dispose()
      }
    }
  }, [scene, points])

  useFrame((_, delta) => {
    if (reducedMotion || !particlesRef.current) return

    const particles = particlesRef.current
    particles.rotation.y += delta * speed * 0.02
    particles.rotation.x += delta * speed * 0.01

    // Subtle floating animation
    const positions = particles.geometry.attributes.position.array
    const time = performance.now() * 0.001
    for (let i = 0; i < positions.length; i += 3) {
      positions[i + 1] += Math.sin(time * 0.5 + i * 0.1) * 0.002
      positions[i] += Math.cos(time * 0.3 + i * 0.07) * 0.001
    }
    particles.geometry.attributes.position.needsUpdate = true
  })

  return <primitive object={points} />
}

// Floating geometric shapes for ambient atmosphere
interface FloatingShapesProps {
  count?: number
  radius?: number
  shapes?: ('sphere' | 'box' | 'tetrahedron' | 'octahedron')[]
}

export function FloatingShapes({
  count,
  radius = 15,
  shapes = ['sphere', 'box', 'tetrahedron'],
}: FloatingShapesProps) {
  const { geometryDetail } = useQuality()
  const reducedMotion = useReducedMotion()
  const { scene } = useThree()
  const groupRef = useRef<THREE.Group>(null)
  const meshesRef = useRef<THREE.Mesh[]>([])

  const shapeGeometries = useMemo(() => ({
    sphere: new THREE.SphereGeometry(0.3, geometryDetail, geometryDetail),
    box: new THREE.BoxGeometry(0.4, 0.4, 0.4),
    tetrahedron: new THREE.TetrahedronGeometry(0.3, 0),
    octahedron: new THREE.OctahedronGeometry(0.3, 0),
  }), [geometryDetail])

  const shapeCount = useMemo(() => {
    const base = count ?? 30
    return Math.min(base, 50)
  }, [count])

  useEffect(() => {
    const group = new THREE.Group()
    const meshes: THREE.Mesh[] = []

    const colors = [COLORS.accent, COLORS.accentMint, COLORS.accentLavender, COLORS.accentPink, COLORS.accentAmber]
    const shapeTypes = shapes

    for (let i = 0; i < shapeCount; i++) {
      const shapeType = shapeTypes[Math.floor(Math.random() * shapeTypes.length)]
      const geometry = shapeGeometries[shapeType]
      const material = new THREE.MeshStandardMaterial({
        color: colors[Math.floor(Math.random() * colors.length)],
        roughness: 0.6,
        metalness: 0.1,
        transparent: true,
        opacity: 0.4,
      })

      const mesh = new THREE.Mesh(geometry, material)

      // Spherical distribution
      const theta = Math.random() * Math.PI * 2
      const phi = Math.acos(2 * Math.random() - 1)
      const r = Math.pow(Math.random(), 1 / 3) * radius

      mesh.position.set(
        r * Math.sin(phi) * Math.cos(theta),
        r * Math.sin(phi) * Math.sin(theta),
        r * Math.cos(phi)
      )

      mesh.rotation.set(
        Math.random() * Math.PI,
        Math.random() * Math.PI,
        Math.random() * Math.PI
      )

      mesh.userData = {
        initialPosition: mesh.position.clone(),
        rotationSpeed: {
          x: (Math.random() - 0.5) * 0.5,
          y: (Math.random() - 0.5) * 0.5,
          z: (Math.random() - 0.5) * 0.5,
        },
        floatOffset: Math.random() * Math.PI * 2,
        floatSpeed: 0.2 + Math.random() * 0.3,
        floatAmplitude: 0.2 + Math.random() * 0.3,
      }

      group.add(mesh)
      meshes.push(mesh)
    }

    // Use refs with type assertion to satisfy TypeScript
    ;(groupRef as { current: THREE.Group | null }).current = group
    ;(meshesRef as { current: THREE.Mesh[] }).current = meshes
    scene.add(group)

    return () => {
      scene.remove(group)
      meshes.forEach(mesh => {
        mesh.geometry.dispose()
        if (mesh.material instanceof THREE.Material) {
          mesh.material.dispose()
        }
      })
      // Dispose shared geometries
      Object.values(shapeGeometries).forEach(g => g.dispose())
    }
  }, [scene, shapeCount, shapes, radius, geometryDetail])

  useFrame((_, delta) => {
    if (reducedMotion || !groupRef.current) return

    const time = performance.now() * 0.001
    meshesRef.current.forEach(mesh => {
      const data = mesh.userData
      // Rotation
      mesh.rotation.x += data.rotationSpeed.x * delta
      mesh.rotation.y += data.rotationSpeed.y * delta
      mesh.rotation.z += data.rotationSpeed.z * delta

      // Floating
      mesh.position.y = data.initialPosition.y + Math.sin(time * data.floatSpeed + data.floatOffset) * data.floatAmplitude
      mesh.position.x = data.initialPosition.x + Math.cos(time * data.floatSpeed * 0.7 + data.floatOffset) * data.floatAmplitude * 0.5
    })
  })

  return <group ref={groupRef} />
}

// DNA floating bases for ambient effect
interface FloatingDNABasesProps {
  count?: number
  radius?: number
}

export function FloatingDNABases({
  count,
  radius = 12,
}: FloatingDNABasesProps) {
  const { geometryDetail } = useQuality()
  const reducedMotion = useReducedMotion()
  const { scene } = useThree()
  const groupRef = useRef<THREE.Group>(null)
  const basesRef = useRef<THREE.Mesh[]>([])

  const baseCount = useMemo(() => {
    const base = count ?? 40
    return Math.min(base, 80)
  }, [count])

  const baseColors = [COLORS.dna.A, COLORS.dna.T, COLORS.dna.G, COLORS.dna.C]

  useEffect(() => {
    const group = new THREE.Group()
    const bases: THREE.Mesh[] = []

    const baseGeometry = new THREE.CylinderGeometry(0.12, 0.12, 0.4, 6)

    for (let i = 0; i < baseCount; i++) {
      const color = baseColors[Math.floor(Math.random() * baseColors.length)]
      const material = new THREE.MeshStandardMaterial({
        color,
        roughness: 0.4,
        metalness: 0.1,
        emissive: color,
        emissiveIntensity: 0.1,
        transparent: true,
        opacity: 0.7,
      })

      const mesh = new THREE.Mesh(baseGeometry, material)
      mesh.rotation.z = Math.PI / 2

      // Spherical distribution around center
      const theta = Math.random() * Math.PI * 2
      const phi = Math.acos(2 * Math.random() - 1)
      const r = Math.pow(Math.random(), 1 / 3) * radius

      mesh.position.set(
        r * Math.sin(phi) * Math.cos(theta),
        r * Math.sin(phi) * Math.sin(theta),
        r * Math.cos(phi)
      )

      mesh.userData = {
        initialPosition: mesh.position.clone(),
        rotationSpeed: (Math.random() - 0.5) * 0.3,
        floatOffset: Math.random() * Math.PI * 2,
        floatSpeed: 0.15 + Math.random() * 0.25,
        floatAmplitude: 0.3 + Math.random() * 0.4,
        driftSpeed: (Math.random() - 0.5) * 0.02,
      }

      group.add(mesh)
      bases.push(mesh)
    }

    // Use refs with type assertion to satisfy TypeScript
    ;(groupRef as { current: THREE.Group | null }).current = group
    ;(basesRef as { current: THREE.Mesh[] }).current = bases
    scene.add(group)

    return () => {
      scene.remove(group)
      bases.forEach(base => {
        base.geometry.dispose()
        if (base.material instanceof THREE.Material) {
          base.material.dispose()
        }
      })
      baseGeometry.dispose()
    }
  }, [scene, baseCount, radius, geometryDetail])

  useFrame((_, delta) => {
    if (reducedMotion) return

    const time = performance.now() * 0.001
    basesRef.current.forEach(mesh => {
      const data = mesh.userData
      // Slow rotation
      mesh.rotation.y += data.rotationSpeed * delta

      // Floating
      mesh.position.y = data.initialPosition.y + Math.sin(time * data.floatSpeed + data.floatOffset) * data.floatAmplitude

      // Slow drift
      mesh.position.x += data.driftSpeed * delta
      mesh.position.z += data.driftSpeed * delta

      // Wrap around
      const dist = mesh.position.length()
      if (dist > radius * 1.5) {
        const theta = Math.random() * Math.PI * 2
        const phi = Math.acos(2 * Math.random() - 1)
        const r = radius * 0.5
        mesh.position.set(
          r * Math.sin(phi) * Math.cos(theta),
          r * Math.sin(phi) * Math.sin(theta),
          r * Math.cos(phi)
        )
        data.initialPosition = mesh.position.clone()
      }
    })
  })

  return <group ref={groupRef} />
}