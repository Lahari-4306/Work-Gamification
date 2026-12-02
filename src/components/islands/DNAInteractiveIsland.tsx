'use client'

import { useRef, useEffect, useMemo, useState } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { CanvasWrapper } from '../3d/CanvasWrapper'
import { DNAHelix, FloatingDNABases } from '../3d'
import { ParticleField, FloatingShapes } from '../3d/ParticleField'
import { MouseParallax } from '../3d/CameraController'
import { useQuality, useReducedMotion } from '../../hooks'
import { HTMLLabel } from '../3d/FloatingLabels'
import { COLORS } from '../../utils'

const BASE_COLORS = {
  A: 0x0ea5e9, // blue
  T: 0xf97316, // orange
  G: 0x22c55e, // green
  C: 0xeab308, // yellow
}

interface DNAInteractiveIslandProps {
  onBasePairClick?: (base: 'A' | 'T' | 'G' | 'C', index: number, position: THREE.Vector3) => void
  className?: string
}

export function DNAInteractiveIsland({
  onBasePairClick,
  className = '',
}: DNAInteractiveIslandProps) {
  const { particleCount, geometryDetail, enableShadows } = useQuality()
  const reducedMotion = useReducedMotion()
  const canvasRef = useRef<HTMLDivElement>(null)

  return (
    <CanvasWrapper
      ref={canvasRef}
      className={className}
      enableShadows={enableShadows}
      style={{ width: '100%', height: '100%', minHeight: '500px' }}
    >
      <DNAScene
        particleCount={particleCount}
        geometryDetail={geometryDetail}
        onBasePairClick={onBasePairClick}
        reducedMotion={reducedMotion}
      />
    </CanvasWrapper>
  )
}

function DNAScene({
  particleCount,
  geometryDetail,
  onBasePairClick,
  reducedMotion,
}: {
  particleCount: number
  geometryDetail: number
  onBasePairClick?: (base: 'A' | 'T' | 'G' | 'C', index: number, position: THREE.Vector3) => void
  reducedMotion: boolean
}) {
  const { camera, scene, gl } = useThree()
  const [selectedBase, setSelectedBase] = useState<{ base: string; index: number; position: THREE.Vector3; complement: string } | null>(null)
  const dnaRef = useRef<THREE.Group>(null)
  const basePairRefs = useRef<Map<number, { mesh: THREE.Mesh; base: string; complement: string; worldPos: THREE.Vector3 }>>(new Map())
  const [showReplication, setShowReplication] = useState(false)
  const replicationRef = useRef<THREE.Group | null>(null)

  // Initial camera
  useEffect(() => {
    camera.position.set(0, 1, 8)
    camera.lookAt(0, 0, 0)
  }, [camera])

  // Scroll camera movement - move from above to side view
  useFrame(() => {
    if (reducedMotion) return
    const scrollY = window.scrollY
    const maxScroll = document.documentElement.scrollHeight - window.innerHeight
    const progress = Math.min(scrollY / maxScroll, 1)

    if (progress < 0.4) {
      // First section: DNA overview, slight rotation
      const angle = progress * Math.PI * 0.5
      camera.position.x = Math.sin(angle) * 8
      camera.position.z = Math.cos(angle) * 8
      camera.position.y = THREE.MathUtils.lerp(2, 0.5, progress * 2)
      camera.lookAt(0, 0, 0)
    } else if (progress < 0.7) {
      // Second section: zoom in on base pairs
      const localProgress = (progress - 0.4) / 0.3
      camera.position.x = THREE.MathUtils.lerp(Math.sin(Math.PI * 0.2) * 8, 0, localProgress)
      camera.position.z = THREE.MathUtils.lerp(Math.cos(Math.PI * 0.2) * 8, 3, localProgress)
      camera.position.y = THREE.MathUtils.lerp(0.5, 0, localProgress)
      camera.lookAt(0, 0, 0)
    } else {
      // Third section: replication view
      const localProgress = (progress - 0.7) / 0.3
      camera.position.x = THREE.MathUtils.lerp(0, 2, localProgress)
      camera.position.z = THREE.MathUtils.lerp(3, 5, localProgress)
      camera.position.y = THREE.MathUtils.lerp(0, 1, localProgress)
      camera.lookAt(0, 0, 0)
    }
  })

  // Create main DNA helix
  useMemo(() => {
    if (dnaRef.current) {
      const helix = createDNAHelix(geometryDetail)
      dnaRef.current.add(helix)
    }
  }, [geometryDetail])

  // Create base pair refs for interaction
  useEffect(() => {
    if (!dnaRef.current) return

    // Find base pair meshes in the DNA helix
    dnaRef.current.traverse(obj => {
      if (obj instanceof THREE.Mesh && obj.userData.isBasePair) {
        const index = obj.userData.baseIndex
        const base = obj.userData.base
        const complement = obj.userData.complement

        const worldPos = new THREE.Vector3()
        obj.getWorldPosition(worldPos)

        basePairRefs.current.set(index, {
          mesh: obj,
          base,
          complement,
          worldPos,
        })
      }
    })
  }, [dnaRef.current])

  // Raycasting for base pair interaction
  useEffect(() => {
    if (!gl) return

    const handlePointerMove = (event: MouseEvent) => {
      const rect = gl.domElement.getBoundingClientRect()
      const mouse = new THREE.Vector2()
      mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1
      mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1

      const raycaster = new THREE.Raycaster()
      raycaster.setFromCamera(mouse, camera)

      const objects: THREE.Mesh[] = []
      basePairRefs.current.forEach(ref => objects.push(ref.mesh))

      const intersects = raycaster.intersectObjects(objects, true)

      if (intersects.length > 0) {
        gl.domElement.style.cursor = 'pointer'
      } else {
        gl.domElement.style.cursor = 'default'
      }
    }

    const handleClick = (event: MouseEvent) => {
      const rect = gl.domElement.getBoundingClientRect()
      const mouse = new THREE.Vector2()
      mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1
      mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1

      const raycaster = new THREE.Raycaster()
      raycaster.setFromCamera(mouse, camera)

      const objects: THREE.Mesh[] = []
      basePairRefs.current.forEach(ref => objects.push(ref.mesh))

      const intersects = raycaster.intersectObjects(objects, true)

      if (intersects.length > 0) {
        const obj = intersects[0].object
        const index = obj.userData.baseIndex
        const ref = basePairRefs.current.get(index)
        if (ref) {
          const worldPos = new THREE.Vector3()
          ref.mesh.getWorldPosition(worldPos)
          setSelectedBase({
            base: ref.base,
            index,
            position: worldPos,
            complement: ref.complement,
          })
          onBasePairClick?.(ref.base as 'A' | 'T' | 'G' | 'C', index, worldPos)
        }
      }
    }

    gl.domElement.addEventListener('pointermove', handlePointerMove)
    gl.domElement.addEventListener('click', handleClick)

    return () => {
      gl.domElement.removeEventListener('pointermove', handlePointerMove)
      gl.domElement.removeEventListener('click', handleClick)
    }
  }, [camera, gl, onBasePairClick])

  // Replication visualization on scroll
  useEffect(() => {
    const scrollY = window.scrollY
    const maxScroll = document.documentElement.scrollHeight - window.innerHeight
    const progress = Math.min(scrollY / maxScroll, 1)

    if (progress > 0.7 && !showReplication) {
      setShowReplication(true)
      // Create replication fork
      if (!replicationRef.current) {
        replicationRef.current = createReplicationFork(geometryDetail)
        scene.add(replicationRef.current)
      }
    } else if (progress <= 0.7 && showReplication) {
      setShowReplication(false)
      if (replicationRef.current) {
        scene.remove(replicationRef.current)
        replicationRef.current.traverse(child => {
          if (child instanceof THREE.Mesh) {
            child.geometry?.dispose()
            if (Array.isArray(child.material)) child.material.forEach(m => m.dispose())
            else child.material?.dispose()
          }
        })
        replicationRef.current = null
      }
    }
  }, [scene, geometryDetail])

  // Floating labels for base pairs
  const labels = useMemo(() => {
    const lbls: Array<{ id: string; text: string; position: THREE.Vector3; color: number }> = []
    basePairRefs.current.forEach((ref, index) => {
      if (index % 3 === 0) { // Show every 3rd label to avoid clutter
        lbls.push({
          id: `bp-${index}`,
          text: `${ref.base}-${ref.complement}`,
          position: ref.worldPos.clone(),
          color: COLORS.accent,
        })
      }
    })
    return lbls
  }, [])

  return (
    <>
      {/* Lights */}
      <ambientLight intensity={0.5} color="#ffffff" />
      <directionalLight
        position={[5, 10, 5]}
        intensity={1.2}
        color="#ffffff"
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
      />
      <directionalLight position={[-3, 5, -5]} intensity={0.4} color="#bae6fd" />
      <pointLight position={[0, 3, 0]} intensity={0.3} color="#86efac" distance={20} decay={2} />

      {/* Main DNA Helix */}
      <group ref={dnaRef} position={[0, 0, 0]}>
        <DNAHelix
          rotationSpeed={0.15}
          height={12}
          radius={1.2}
          onBasePairClick={onBasePairClick}
        />
      </group>

      {/* Replication fork */}
      {showReplication && replicationRef.current && (
        <primitive object={replicationRef.current} />
      )}

      {/* Ambient particles */}
      <ParticleField
        count={particleCount}
        radius={25}
        color={0xbae6fd}
        size={0.08}
        speed={0.3}
      />

      {/* Floating DNA bases */}
      <FloatingDNABases
        radius={18}
        count={30}
      />

      {/* Floating geometric shapes */}
      <FloatingShapes
        radius={20}
        count={20}
        shapes={['sphere', 'tetrahedron', 'octahedron']}
      />

      {/* Floating labels for base pairs */}
      {labels.map(label => (
        <HTMLLabel
          key={label.id}
          text={label.text}
          position={label.position}
          color="#1e293b"
          className="text-xs font-mono font-medium"
        />
      ))}

      {/* Selected base info panel */}
      {selectedBase && (
        <HTMLLabel
          text={`${selectedBase.base}-${selectedBase.complement} (Base Pair #${selectedBase.index + 1})`}
          position={selectedBase.position.clone().add(new THREE.Vector3(0, 1, 0))}
          color="#1e293b"
          className="text-sm font-medium px-3 py-2 bg-white/90 rounded-lg shadow-lg"
          offset={{ x: 0, y: -50 }}
        />
      )}

      <MouseParallax enabled={!reducedMotion} intensity={0.2} smoothing={0.05} />
    </>
  )
}

function createDNAHelix(_detail: number) {
  const group = new THREE.Group()
  const radius = 1.2
  const height = 12
  const basePairs = 36

  // Backbone strands
  const strandGeo = new THREE.CylinderGeometry(0.08, 0.08, height, 8, 1, true)
  const strandMat = new THREE.MeshStandardMaterial({
    color: 0x64748b,
    roughness: 0.6,
    metalness: 0.1,
  })

  for (let phase of [0, Math.PI]) {
    const positions = strandGeo.attributes.position.array
    const newPositions = new Float32Array(positions.length)
    for (let i = 0; i < positions.length; i += 3) {
      const y = positions[i + 1]
      const normY = (y + height / 2) / height
      const angle = normY * 3 * Math.PI * 2 + phase
      newPositions[i] = Math.cos(angle) * radius
      newPositions[i + 1] = y
      newPositions[i + 2] = Math.sin(angle) * radius
    }
    const geom = strandGeo.clone()
    geom.setAttribute('position', new THREE.BufferAttribute(newPositions, 3))
    geom.computeVertexNormals()
    group.add(new THREE.Mesh(geom, strandMat))
  }

  // Base pairs
  const baseGeo = new THREE.CylinderGeometry(0.12, 0.12, radius * 2, 6)

  // DNA sequence (sample)
  const sequence = 'ATCGATCGATCGATCGATCGATCGATCGATCGATCG'
  const pairs = sequence.split('')

  for (let i = 0; i < basePairs; i++) {
    const y = -height / 2 + (i / basePairs) * height
    const angle = (i / basePairs) * 3 * Math.PI * 2
    const base = pairs[i % pairs.length]
    const complement = getComplement(base)
    const baseColor = BASE_COLORS[base as keyof typeof BASE_COLORS] || 0x888888
    const compColor = BASE_COLORS[complement as keyof typeof BASE_COLORS] || 0x888888

    // Base pair cylinder (split in middle)
    const bpMat = new THREE.MeshStandardMaterial({
      color: baseColor,
      roughness: 0.4,
      emissive: baseColor,
      emissiveIntensity: 0.15,
    })

    // First half
    const bp1 = new THREE.Mesh(baseGeo, bpMat)
    bp1.rotation.z = Math.PI / 2
    bp1.position.set(Math.cos(angle) * radius * 0.5, y, Math.sin(angle) * radius * 0.5)
    bp1.userData = { isBasePair: true, baseIndex: i, base, complement }
    group.add(bp1)

    // Second half
    const bp2 = new THREE.Mesh(baseGeo, new THREE.MeshStandardMaterial({
      color: compColor,
      roughness: 0.4,
      emissive: compColor,
      emissiveIntensity: 0.15,
    }))
    bp2.rotation.z = Math.PI / 2
    bp2.position.set(Math.cos(angle + Math.PI) * radius * 0.5, y, Math.sin(angle + Math.PI) * radius * 0.5)
    bp2.userData = { isBasePair: true, baseIndex: i, base: complement, complement: base }
    group.add(bp2)

    // Hydrogen bonds (dots between bases)
    for (let h = 1; h <= (base === 'A' || base === 'T' ? 2 : 3); h++) {
      const bondMat = new THREE.MeshStandardMaterial({
        color: 0x94a3b8,
        roughness: 0.5,
        emissive: 0x94a3b8,
        emissiveIntensity: 0.2,
      })
      const bond = new THREE.Mesh(new THREE.SphereGeometry(0.03, 6, 6), bondMat)
      const t = h / ((base === 'A' || base === 'T' ? 2 : 3) + 1)
      bond.position.set(
        Math.cos(angle) * radius * (0.5 - t),
        y,
        Math.sin(angle) * radius * (0.5 - t)
      )
      group.add(bond)
    }
  }

  return group
}

function getComplement(base: string): string {
  const pairs: Record<string, string> = { A: 'T', T: 'A', G: 'C', C: 'G' }
  return pairs[base] || 'A'
}

function createReplicationFork(detail: number) {
  const group = new THREE.Group()

  // Helicase (unwinding enzyme)
  const helicaseGeo = new THREE.BoxGeometry(0.8, 0.8, 0.8, detail)
  const helicaseMat = new THREE.MeshStandardMaterial({
    color: 0x8b5cf6,
    roughness: 0.3,
    metalness: 0.2,
    emissive: 0x8b5cf6,
    emissiveIntensity: 0.15,
  })
  const helicase = new THREE.Mesh(helicaseGeo, helicaseMat)
  helicase.position.set(0, 2, 0)
  helicase.userData = { name: 'Helicase', info: 'Unwinds the DNA double helix by breaking hydrogen bonds between base pairs.' }
  group.add(helicase)

  // DNA Polymerase (leading)
  const polyLeadGeo = new THREE.SphereGeometry(0.5, detail, detail)
  const polyLeadMat = new THREE.MeshStandardMaterial({
    color: 0x22c55e,
    roughness: 0.4,
    metalness: 0.1,
  })
  const polyLead = new THREE.Mesh(polyLeadGeo, polyLeadMat)
  polyLead.position.set(-1.5, 2, 0)
  polyLead.userData = { name: 'DNA Polymerase (Leading)', info: 'Synthesizes the leading strand continuously in the 5\'→3\' direction.' }
  group.add(polyLead)

  // DNA Polymerase (lagging)
  const polyLagGeo = new THREE.SphereGeometry(0.5, detail, detail)
  const polyLagMat = new THREE.MeshStandardMaterial({
    color: 0xf97316,
    roughness: 0.4,
    metalness: 0.1,
  })
  const polyLag = new THREE.Mesh(polyLagGeo, polyLagMat)
  polyLag.position.set(1.5, 2, 0)
  polyLag.userData = { name: 'DNA Polymerase (Lagging)', info: 'Synthesizes the lagging strand discontinuously as Okazaki fragments.' }
  group.add(polyLag)

  // Primer (RNA)
  const primerGeo = new THREE.CapsuleGeometry(0.1, 0.3, 4, detail)
  const primerMat = new THREE.MeshStandardMaterial({
    color: 0xeab308,
    roughness: 0.4,
    emissive: 0xeab308,
    emissiveIntensity: 0.2,
  })
  for (let i = 0; i < 3; i++) {
    const primer = new THREE.Mesh(primerGeo, primerMat)
    primer.position.set(1.5 + i * 0.6, 1.5, 0)
    primer.rotation.z = Math.PI / 2
    group.add(primer)
  }

  // Okazaki fragments
  const okazakiMat = new THREE.MeshStandardMaterial({
    color: 0xf97316,
    roughness: 0.4,
    transparent: true,
    opacity: 0.7,
  })
  for (let i = 0; i < 4; i++) {
    const frag = new THREE.Mesh(new THREE.CapsuleGeometry(0.12, 0.8, 4, detail), okazakiMat)
    frag.position.set(1.5 + i * 0.6, 0.5, 0)
    frag.rotation.z = Math.PI / 2
    group.add(frag)
  }

  // New base pairs being added
  const newBaseMat = new THREE.MeshStandardMaterial({
    color: 0x22c55e,
    roughness: 0.4,
    emissive: 0x22c55e,
    emissiveIntensity: 0.1,
  })
  for (let i = 0; i < 10; i++) {
    const y = 1.5 - i * 0.3
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 1.2, 6), newBaseMat)
    base.rotation.z = Math.PI / 2
    base.position.set(-0.6, y, 0)
    group.add(base)

    const comp = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 1.2, 6), newBaseMat)
    comp.rotation.z = Math.PI / 2
    comp.position.set(0.6, y, 0)
    group.add(comp)
  }

  // Single-strand binding proteins (SSB)
  const ssbMat = new THREE.MeshStandardMaterial({
    color: 0x3b82f6,
    roughness: 0.5,
  })
  for (let i = 0; i < 6; i++) {
    const ssb = new THREE.Mesh(new THREE.SphereGeometry(0.15, detail, detail), ssbMat)
    ssb.position.set(-1.2, 1.5 - i * 0.4, 0)
    group.add(ssb)

    const ssb2 = new THREE.Mesh(new THREE.SphereGeometry(0.15, detail, detail), ssbMat)
    ssb2.position.set(1.2, 1.5 - i * 0.4, 0)
    group.add(ssb2)
  }

  return group
}

import { createLazyIsland } from '../3d/Island'
export const LazyDNAInteractiveIsland = createLazyIsland(() => import('./DNAInteractiveIsland').then(m => ({ default: m.DNAInteractiveIsland })) as Promise<{ default: React.ComponentType<any> }>, undefined, 'DNAInteractiveIsland')