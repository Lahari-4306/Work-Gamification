'use client'

import { useRef, useEffect, useMemo } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { CanvasWrapper } from '../3d/CanvasWrapper'
import { ParticleField, FloatingShapes } from '../3d/ParticleField'
import { useQuality, useReducedMotion } from '../../hooks'
import { UNIVERSE_OBJECTS } from '../../data/biology'

interface BiologyUniverseIslandProps {
  onObjectClick?: (object: typeof UNIVERSE_OBJECTS[0], position: THREE.Vector3) => void
  className?: string
}

export function BiologyUniverseIsland({
  className = '',
}: BiologyUniverseIslandProps) {
  const { particleCount, geometryDetail, enableShadows } = useQuality()
  const reducedMotion = useReducedMotion()
  const canvasRef = useRef<HTMLDivElement>(null)

  return (
    <CanvasWrapper
      ref={canvasRef}
      className={className}
      quality="medium"
      enableShadows={enableShadows}
      style={{ width: '100%', height: '100%', minHeight: '500px' }}
    >
      <UniverseScene
        particleCount={particleCount}
        geometryDetail={geometryDetail}
        reducedMotion={reducedMotion}
      />
    </CanvasWrapper>
  )
}

function UniverseScene({
  particleCount,
  geometryDetail,
  reducedMotion,
}: {
  particleCount: number
  geometryDetail: number
  reducedMotion: boolean
}) {
  const { camera, scene } = useThree()
  const objectRefs = useRef<Map<string, THREE.Group>>(new Map())

  // Set initial camera
  useEffect(() => {
    camera.position.set(0, 2, 12)
    camera.lookAt(0, 0, 0)
  }, [camera])

  // Create universe objects
  const objects = useMemo(() => {
    const positions = [
      { id: 'dna', position: new THREE.Vector3(-4, 2, -3), type: 'dna' },
      { id: 'animal-cell', position: new THREE.Vector3(4, 1, -2), type: 'cell' },
      { id: 'plant-cell', position: new THREE.Vector3(5, -1, 2), type: 'cell' },
      { id: 'neuron', position: new THREE.Vector3(-3, 3, 1), type: 'neuron' },
      { id: 'virus', position: new THREE.Vector3(2, -2, -4), type: 'virus' },
      { id: 'heart', position: new THREE.Vector3(-5, 0, 1), type: 'heart' },
      { id: 'molecules', position: new THREE.Vector3(0, -3, 0), type: 'molecules' },
      { id: 'ecosystem', position: new THREE.Vector3(3, 2, 3), type: 'ecosystem' },
    ]

    return positions.map(pos => {
      const data = UNIVERSE_OBJECTS.find(o => o.id === pos.id)
      return { ...pos, data }
    })
  }, [])

  // Initialize objects
  useEffect(() => {
    objects.forEach(obj => {
      let group: THREE.Group

      switch (obj.type) {
        case 'dna':
          group = createDNAObject(geometryDetail)
          break
        case 'cell':
          group = createCellObject(obj.id === 'plant-cell', geometryDetail)
          break
        case 'neuron':
          group = createNeuronObject(geometryDetail)
          break
        case 'virus':
          group = createVirusObject(geometryDetail)
          break
        case 'heart':
          group = createHeartObject(geometryDetail)
          break
        case 'molecules':
          group = createMoleculesObject(geometryDetail)
          break
        case 'ecosystem':
          group = createEcosystemObject(geometryDetail)
          break
        default:
          group = new THREE.Group()
      }

      group.position.copy(obj.position)
      group.userData = { objectId: obj.id, objectData: obj.data }
      objectRefs.current.set(obj.id, group)
      scene.add(group)
    })

    return () => {
      objectRefs.current.forEach(group => {
        scene.remove(group)
        group.traverse(child => {
          if (child instanceof THREE.Mesh) {
            child.geometry?.dispose()
            if (Array.isArray(child.material)) child.material.forEach(m => m.dispose())
            else child.material?.dispose()
          }
        })
      })
      objectRefs.current.clear()
    }
  }, [scene, geometryDetail, objects])

  // Scroll camera movement
  useFrame(() => {
    if (reducedMotion) return
    const scrollY = window.scrollY
    const maxScroll = document.documentElement.scrollHeight - window.innerHeight
    const progress = Math.min(scrollY / maxScroll, 1)

    // Slow orbit around center
    const angle = progress * Math.PI * 0.5
    const radius = 12
    camera.position.x = Math.sin(angle) * radius
    camera.position.z = Math.cos(angle) * radius
    camera.position.y = 2 + Math.sin(progress * Math.PI) * 1
    camera.lookAt(0, 0, 0)
  })

  // Mouse interaction handled by individual objects
  // We'll use raycasting at the scene level

  return (
    <>
      {/* Lights */}
      <ambientLight intensity={0.5} color="#ffffff" />
      <directionalLight
        position={[10, 15, 10]}
        intensity={1}
        color="#ffffff"
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
      />
      <directionalLight position={[-5, 5, -5]} intensity={0.3} color="#bae6fd" />
      <hemisphereLight color="#f0fdf4" groundColor="#ffffff" intensity={0.5} />

      {/* Objects */}
      {Array.from(objectRefs.current.values()).map((group, i) => (
        <primitive key={i} object={group} />
      ))}

      {/* Ambient particles */}
      <ParticleField
        count={particleCount}
        radius={30}
        color={0xbae6fd}
        size={0.06}
        speed={0.2}
      />

      <FloatingShapes
        radius={25}
        count={15}
      />
    </>
  )
}

// Object creation functions
function createDNAObject(_detail: number) {
  const group = new THREE.Group()
  // Simplified DNA
  const radius = 0.6
  const height = 3
  const strandGeo = new THREE.CylinderGeometry(0.05, 0.05, height, 8, 1, true)
  const strandMat = new THREE.MeshPhysicalMaterial({
    color: 0x64748b,
    roughness: 0.3,
    metalness: 0.8,
    clearcoat: 1,
    clearcoatRoughness: 0.1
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
  const baseGeo = new THREE.CylinderGeometry(0.1, 0.1, radius * 2, 6)
  const baseColors = [0x0ea5e9, 0xf97316, 0x22c55e, 0xeab308]
  for (let i = 0; i < 20; i++) {
    const y = -height / 2 + (i / 20) * height
    const base = new THREE.Mesh(baseGeo, new THREE.MeshPhysicalMaterial({
      color: baseColors[i % 4],
      roughness: 0.2,
      metalness: 0.1,
      emissive: baseColors[i % 4],
      emissiveIntensity: 0.5,
    }))
    base.rotation.z = Math.PI / 2
    base.position.set(0, y, 0)
    group.add(base)
  }

  return group
}

function createCellObject(isPlant: boolean, _detail: number) {
  const group = new THREE.Group()

  // Membrane
  const membraneGeo = new THREE.SphereGeometry(1.2, _detail, _detail)
  const membraneMat = new THREE.MeshPhysicalMaterial({
    color: 0x0ea5e9,
    transmission: 0.95,
    opacity: 1,
    transparent: true,
    roughness: 0.1,
    metalness: 0.1,
    ior: 1.4,
    thickness: 0.5,
  })
  group.add(new THREE.Mesh(membraneGeo, membraneMat))

  // Nucleus
  const nucleusGeo = new THREE.SphereGeometry(0.4, _detail, _detail)
  const nucleusMat = new THREE.MeshPhysicalMaterial({
    color: 0x8b5cf6,
    roughness: 0.3,
    metalness: 0.2,
    emissive: 0x8b5cf6,
    emissiveIntensity: 0.3,
  })
  const nucleus = new THREE.Mesh(nucleusGeo, nucleusMat)
  nucleus.position.set(0, 0.2, 0)
  group.add(nucleus)

  // Organelles
  const organelleMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.4 })
  for (let i = 0; i < 5; i++) {
    const mito = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.3, 4, _detail), organelleMat)
    const angle = (i / 5) * Math.PI * 2
    mito.position.set(Math.cos(angle) * 0.6, Math.sin(angle) * 0.3, 0)
    mito.rotation.z = angle + Math.PI / 2
    group.add(mito)
  }

  if (isPlant) {
    // Chloroplasts
    const chloroMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.4, emissive: 0x22c55e, emissiveIntensity: 0.05 })
    for (let i = 0; i < 4; i++) {
      const chloro = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.4, 6), chloroMat)
      const angle = (i / 4) * Math.PI * 2
      chloro.position.set(Math.cos(angle) * 0.8, 0, Math.sin(angle) * 0.8)
      group.add(chloro)
    }
  }

  return group
}

function createNeuronObject(_detail: number) {
  const group = new THREE.Group()
  const mat = new THREE.MeshStandardMaterial({ color: 0x8b5cf6, roughness: 0.5 })

  // Cell body
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.4, 8, 8), mat)
  group.add(body)

  // Axon
  const axonGeo = new THREE.CylinderGeometry(0.05, 0.05, 2, 8)
  const axon = new THREE.Mesh(axonGeo, mat)
  axon.position.set(0, -1.2, 0)
  group.add(axon)

  // Dendrites
  for (let i = 0; i < 4; i++) {
    const denGeo = new THREE.CylinderGeometry(0.03, 0.08, 0.8, 6)
    const den = new THREE.Mesh(denGeo, mat)
    const angle = (i / 4) * Math.PI * 2
    den.position.set(Math.cos(angle) * 0.3, 0.3, Math.sin(angle) * 0.3)
    den.rotation.set(-Math.PI / 4, angle, 0)
    group.add(den)
  }

  // Synapse terminals
  for (let i = 0; i < 3; i++) {
    const term = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), mat)
    term.position.set((i - 1) * 0.3, -2, 0)
    group.add(term)
  }

  return group
}

function createVirusObject(_detail: number) {
  const group = new THREE.Group()

  // Capsid
  const capsidGeo = new THREE.IcosahedronGeometry(0.6, 1)
  const capsidMat = new THREE.MeshStandardMaterial({ color: 0xf43f5e, roughness: 0.5, metalness: 0.2 })
  group.add(new THREE.Mesh(capsidGeo, capsidMat))

  // Spikes
  const spikeGeo = new THREE.ConeGeometry(0.05, 0.2, 4)
  const spikeMat = new THREE.MeshStandardMaterial({ color: 0xf43f5e, roughness: 0.5 })
  for (let i = 0; i < 12; i++) {
    const spike = new THREE.Mesh(spikeGeo, spikeMat)
    const vertex = capsidGeo.attributes.position.array
    const x = vertex[i * 3] * 1.3
    const y = vertex[i * 3 + 1] * 1.3
    const z = vertex[i * 3 + 2] * 1.3
    spike.position.set(x, y, z)
    spike.lookAt(0, 0, 0)
    spike.rotateX(Math.PI / 2)
    group.add(spike)
  }

  return group
}

function createHeartObject(_detail: number) {
  const group = new THREE.Group()
  const mat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.4, metalness: 0.1, emissive: 0xef4444, emissiveIntensity: 0.05 })

  const heartGeo = new THREE.SphereGeometry(0.7, _detail, _detail)
  heartGeo.scale(1, 1.2, 0.8)
  group.add(new THREE.Mesh(heartGeo, mat))

  // Aorta
  const aorta = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.12, 0.8, _detail), mat)
  aorta.position.set(0, 1, 0.1)
  aorta.rotation.x = -Math.PI / 6
  group.add(aorta)

  return group
}

function createMoleculesObject(_detail: number) {
  const group = new THREE.Group()
  const mat = new THREE.MeshStandardMaterial({ color: 0x3b82f6, roughness: 0.5 })

  // Several small molecules
  for (let i = 0; i < 5; i++) {
    const mol = new THREE.Group()
    const atomGeo = new THREE.SphereGeometry(0.08, 8, 8)

    for (let j = 0; j < 4; j++) {
      const atom = new THREE.Mesh(atomGeo, mat)
      const angle = (j / 4) * Math.PI * 2
      atom.position.set(Math.cos(angle) * 0.2, 0, Math.sin(angle) * 0.2)
      mol.add(atom)
    }
    mol.position.set((Math.random() - 0.5) * 2, (Math.random() - 0.5) * 2, (Math.random() - 0.5) * 2)
    mol.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI)
    group.add(mol)
  }

  return group
}

function createEcosystemObject(_detail: number) {
  const group = new THREE.Group()

  // Ground
  const groundGeo = new THREE.CylinderGeometry(1.5, 1.5, 0.1, 8)
  const groundMat = new THREE.MeshStandardMaterial({ color: 0x84cc16, roughness: 0.8 })
  group.add(new THREE.Mesh(groundGeo, groundMat))

  // Trees
  for (let i = 0; i < 4; i++) {
    const angle = (i / 4) * Math.PI * 2
    const r = 1 + Math.random() * 0.5

    // Trunk
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 1, 6), new THREE.MeshStandardMaterial({ color: 0x8b4513, roughness: 0.9 }))
    trunk.position.set(Math.cos(angle) * r, 0.5, Math.sin(angle) * r)
    group.add(trunk)

    // Foliage
    const foliage = new THREE.Mesh(new THREE.ConeGeometry(0.4, 1, 8), new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.7 }))
    foliage.position.set(Math.cos(angle) * r, 1.2, Math.sin(angle) * r)
    group.add(foliage)
  }

  return group
}

import { createLazyIsland } from '../3d/Island'
export const LazyBiologyUniverseIsland = createLazyIsland(() => import('./BiologyUniverseIsland').then(m => ({ default: m.BiologyUniverseIsland })) as Promise<{ default: React.ComponentType<any> }>, undefined, 'BiologyUniverseIsland')

