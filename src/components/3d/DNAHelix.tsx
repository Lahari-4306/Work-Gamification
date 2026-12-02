'use client'

import { useRef, useEffect, useMemo } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { createDNAHelix, createParticleField } from '../../utils/geometry'
import { COLORS } from '../../utils/colors'
import { useQuality, useReducedMotion } from '../../hooks'

interface DNAHelixProps {
  onBasePairClick?: (base: 'A' | 'T' | 'G' | 'C', index: number, position: THREE.Vector3) => void
  rotationSpeed?: number
  height?: number
  radius?: number
}

export function DNAHelix({
  onBasePairClick,
  rotationSpeed = 0.1,
  height = 12,
  radius = 1.2,
}: DNAHelixProps) {
  const { particleCount, geometryDetail } = useQuality()
  const reducedMotion = useReducedMotion()
  const { camera, raycaster, mouse, gl } = useThree()
  const helixRef = useRef<THREE.Group>(null)
  const basePairsRef = useRef<THREE.Mesh[]>([])
  const particlesRef = useRef<THREE.Points | null>(null)

  // Create helix geometry
  const { group, basePairs } = useMemo(() => {
    return createDNAHelix(
      radius,
      height,
      4, // turns
      12, // base pairs per turn
      0.08, // strand thickness
      0.18, // base thickness
      geometryDetail
    )
  }, [radius, height, geometryDetail])

  // Store base pairs for interaction
  useEffect(() => {
    basePairsRef.current = basePairs
  }, [basePairs])

  // Create particle field
  useEffect(() => {
    const particles = createParticleField(
      particleCount,
      height * 1.5,
      COLORS.particles.default,
      0.08
    )
    particlesRef.current = particles
    group.add(particles)
    return () => {
      group.remove(particles)
      particles.geometry.dispose()
      if (particles.material instanceof THREE.Material) {
        particles.material.dispose()
      }
    }
  }, [group, particleCount])

  // Mouse interaction for base pair clicking
  useEffect(() => {
    const handleClick = (event: MouseEvent) => {
      if (!onBasePairClick || !helixRef.current) return

      const rect = gl.domElement.getBoundingClientRect()
      mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1
      mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1

      raycaster.setFromCamera(mouse, camera)
      const intersects = raycaster.intersectObjects(basePairsRef.current, false)

      if (intersects.length > 0) {
        const intersected = intersects[0].object as THREE.Mesh
        const { baseIndex, basePairIndex } = intersected.userData
        const bases: ('A' | 'T' | 'G' | 'C')[] = ['A', 'T', 'G', 'C']
        const base = bases[baseIndex]
        const worldPos = new THREE.Vector3()
        intersected.getWorldPosition(worldPos)
        onBasePairClick(base, basePairIndex, worldPos)
      }
    }

    gl.domElement.addEventListener('click', handleClick)
    return () => gl.domElement.removeEventListener('click', handleClick)
  }, [onBasePairClick, camera, raycaster, mouse, gl])

  // Animation loop
  useFrame((state, delta) => {
    if (reducedMotion) return

    if (helixRef.current) {
      helixRef.current.rotation.y += delta * rotationSpeed
    }

    // Subtle particle movement
    if (particlesRef.current) {
      particlesRef.current.rotation.y -= delta * 0.02
      const positions = particlesRef.current.geometry.attributes.position.array
      for (let i = 0; i < positions.length; i += 3) {
        positions[i + 1] += Math.sin(state.clock.elapsedTime + i) * 0.001
      }
      particlesRef.current.geometry.attributes.position.needsUpdate = true
    }
  })

  // Cleanup
  useEffect(() => {
    return () => {
      group.traverse(obj => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry?.dispose()
          if (Array.isArray(obj.material)) obj.material.forEach(m => m.dispose())
          else obj.material?.dispose()
        }
      })
    }
  }, [group])

  return (
    <group ref={helixRef}>
      {group.children.map((child) => (
        <primitive key={child.uuid} object={child} />
      ))}
    </group>
  )
}

// DNA base pair label component
interface DNABaseLabelProps {
  position: THREE.Vector3
  base: 'A' | 'T' | 'G' | 'C'
  camera: THREE.Camera
}

export function DNABaseLabel({ position, base, camera }: DNABaseLabelProps) {
  const labelRef = useRef<THREE.Sprite>(null)

  useFrame(() => {
    if (labelRef.current) {
      position.clone().project(camera)
      labelRef.current.position.copy(position)
      // Scale based on distance
      const distance = camera.position.distanceTo(position)
      labelRef.current.scale.setScalar(Math.max(0.5, 2 / distance))
    }
  })

  const baseColors = { A: '#0ea5e9', T: '#f97316', G: '#22c55e', C: '#eab308' }
  const color = baseColors[base]

  // Create canvas texture for label
  useEffect(() => {
    if (!labelRef.current) return
    const canvas = document.createElement('canvas')
    canvas.width = 128
    canvas.height = 64
    const ctx = canvas.getContext('2d')!
    ctx.font = 'bold 32px system-ui, sans-serif'
    ctx.fillStyle = color
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(base, 64, 32)

    const texture = new THREE.CanvasTexture(canvas)
    texture.needsUpdate = true
    labelRef.current.material = new THREE.SpriteMaterial({
      map: texture,
      transparent: true,
      depthTest: false,
      depthWrite: false,
    })
  }, [base, color])

  return <sprite ref={labelRef} position={position} />
}

// Replication animation component
interface DNAReplicationProps {
  progress: number // 0 to 1
  height?: number
  radius?: number
}

export function DNAReplication({ progress, height = 12, radius = 1.2 }: DNAReplicationProps) {
  const { geometryDetail } = useQuality()
  const reducedMotion = useReducedMotion()
  const groupRef = useRef<THREE.Group>(null)

  const { group: originalHelix } = useMemo(() => {
    return createDNAHelix(radius, height, 4, 12, 0.08, 0.18, geometryDetail)
  }, [radius, height, geometryDetail])

  useEffect(() => {
    if (groupRef.current) {
      groupRef.current.add(originalHelix)
    }
    return () => {
      if (groupRef.current) {
        groupRef.current.remove(originalHelix)
      }
    }
  }, [originalHelix])

  // Animate replication
  useFrame((state) => {
    if (reducedMotion || !groupRef.current) return

    // Original helix rotation
    originalHelix.rotation.y = state.clock.elapsedTime * 0.1

    // Animate strand separation based on progress
    progress * 2.5 // max separation distance
    -height / 2 + progress * height

    // This would animate the actual replication fork movement
    // For now, just visualize the progress
  })

  return <group ref={groupRef} />
}