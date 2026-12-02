'use client'

import { useRef, useEffect, useMemo, useState } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { CanvasWrapper } from '../3d/CanvasWrapper'
import { ParticleField, FloatingShapes } from '../3d/ParticleField'
import { useQuality, useReducedMotion } from '../../hooks'
import { HTMLLabel } from '../3d/FloatingLabels'
import { MouseParallax } from '../3d/CameraController'

interface EvolutionIslandProps {
  onCreatureClick?: (name: string, position: THREE.Vector3, info: string, era: string) => void
  className?: string
}

export function EvolutionIsland({
  onCreatureClick,
  className = '',
}: EvolutionIslandProps) {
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
      <EvolutionScene
        particleCount={particleCount}
        geometryDetail={geometryDetail}
        onCreatureClick={onCreatureClick}
        reducedMotion={reducedMotion}
      />
    </CanvasWrapper>
  )
}

function EvolutionScene({
  particleCount,
  geometryDetail,
  onCreatureClick,
  reducedMotion,
}: {
  particleCount: number
  geometryDetail: number
  onCreatureClick?: (name: string, position: THREE.Vector3, info: string, era: string) => void
  reducedMotion: boolean
}) {
  const { camera, scene, gl } = useThree()
  const [selectedCreature, setSelectedCreature] = useState<{ name: string; position: THREE.Vector3; info: string; era: string } | null>(null)
  const creatureRefs = useRef<Map<string, THREE.Group>>(new Map())
  const [currentEra, setCurrentEra] = useState<string>('overview')

  // Eras in order
  const eras = [
    { name: 'origin', label: 'Origin of Life (3.8-3.5 Ga)', period: 'Archean' },
    { name: 'prokaryotes', label: 'Prokaryotes Diversify (3.5-2.5 Ga)', period: 'Archean-Proterozoic' },
    { name: 'eukaryotes', label: 'Eukaryotes Emerge (2.1-1.6 Ga)', period: 'Proterozoic' },
    { name: 'cambrian', label: 'Cambrian Explosion (541-485 Ma)', period: 'Cambrian' },
    { name: 'fish', label: 'Age of Fishes (419-359 Ma)', period: 'Devonian' },
    { name: 'amphibians', label: 'Tetrapods on Land (359-299 Ma)', period: 'Carboniferous' },
    { name: 'reptiles', label: 'Age of Reptiles (252-66 Ma)', period: 'Mesozoic' },
    { name: 'mammals', label: 'Age of Mammals (66 Ma - Present)', period: 'Cenozoic' },
  ]

  // Initial camera
  useEffect(() => {
    camera.position.set(0, 3, 15)
    camera.lookAt(0, 0, 0)
  }, [camera])

  // Create evolution timeline
  const timeline = useMemo(() => {
    const group = new THREE.Group()

    // Timeline path
    const pathGeo = new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(-12, 0, -3),
        new THREE.Vector3(-8, 0.5, -1),
        new THREE.Vector3(-4, 1, 0),
        new THREE.Vector3(0, 1.5, 0),
        new THREE.Vector3(4, 1, 1),
        new THREE.Vector3(8, 0.5, 1),
        new THREE.Vector3(12, 0, 2),
      ]),
      100,
      0.15,
      8,
      false
    )
    const pathMat = new THREE.MeshStandardMaterial({
      color: 0x8b5cf6,
      roughness: 0.4,
      emissive: 0x8b5cf6,
      emissiveIntensity: 0.1,
    })
    const path = new THREE.Mesh(pathGeo, pathMat)
    group.add(path)

    // Era markers
    const markers = [
      { pos: new THREE.Vector3(-12, 0, -3), era: 'origin', label: 'Origin' },
      { pos: new THREE.Vector3(-8, 0.5, -1), era: 'prokaryotes', label: 'Prokaryotes' },
      { pos: new THREE.Vector3(-4, 1, 0), era: 'eukaryotes', label: 'Eukaryotes' },
      { pos: new THREE.Vector3(0, 1.5, 0), era: 'cambrian', label: 'Cambrian' },
      { pos: new THREE.Vector3(4, 1, 1), era: 'fish', label: 'Fishes' },
      { pos: new THREE.Vector3(8, 0.5, 1), era: 'amphibians', label: 'Tetrapods' },
      { pos: new THREE.Vector3(12, 0, 2), era: 'reptiles', label: 'Reptiles' },
    ]

    const markerGeo = new THREE.SphereGeometry(0.25, 16, 16)
    const markerMat = new THREE.MeshStandardMaterial({
      color: 0xf97316,
      roughness: 0.4,
      emissive: 0xf97316,
      emissiveIntensity: 0.2,
    })

    markers.forEach(m => {
      const marker = new THREE.Mesh(markerGeo, markerMat)
      marker.position.copy(m.pos)
      marker.userData = { era: m.era, label: m.label }
      group.add(marker)
    })

    return group
  }, [])

  // Create creatures for each era
  useEffect(() => {
    const creatures = [
      // Origin of Life - simple protocells
      { era: 'origin', name: 'Protocell', info: 'Simple membrane-bound vesicles with self-replicating RNA. First steps toward cellular life. RNA world hypothesis.', pos: new THREE.Vector3(-12, 0, -3), type: 'bacteria-sphere' as const, scale: 0.5 },
      { era: 'origin', name: 'RNA Replicator', info: 'Self-replicating RNA molecules that store information and catalyze reactions. Pre-DNA genetic material.', pos: new THREE.Vector3(-11, 1, -2), type: 'molecules' as const, scale: 0.8 },

      // Prokaryotes
      { era: 'prokaryotes', name: 'Cyanobacteria', info: 'First photosynthetic bacteria. Produced oxygen, causing Great Oxidation Event ~2.4 Ga. Created Earth\'s oxygen atmosphere.', pos: new THREE.Vector3(-8, 0.5, -1), type: 'bacteria-rod' as const, scale: 0.7 },
      { era: 'prokaryotes', name: 'Archaea', info: 'Ancient prokaryotes distinct from bacteria. Thrive in extreme environments. Unique membrane lipids. Closest to eukaryotes.', pos: new THREE.Vector3(-7, -0.5, -1), type: 'bacteria-spiral' as const, scale: 0.7 },

      // Eukaryotes
      { era: 'eukaryotes', name: 'Early Eukaryote', info: 'First cells with nucleus and organelles. Result of endosymbiosis (mitochondria from bacteria). Larger, more complex.', pos: new THREE.Vector3(-4, 1, 0), type: 'protozoa' as const, scale: 1 },
      { era: 'eukaryotes', name: 'Multicellular Algae', info: 'Early multicellular organisms. Cells specialize and cooperate. Ancestors of plants and animals.', pos: new THREE.Vector3(-3, 0, 1), type: 'fungi-mold' as const, scale: 0.8 },

      // Cambrian Explosion
      { era: 'cambrian', name: 'Trilobite', info: 'Iconic Cambrian arthropod. Hard exoskeleton fossilizes well. Diverse ecological roles. First complex eyes.', pos: new THREE.Vector3(0, 1.5, 0), type: 'marine' as const, scale: 1 },
      { era: 'cambrian', name: 'Anomalocaris', info: 'Apex predator of Cambrian seas. Up to 1m long. Compound eyes, grasping appendages. Early arthropod relative.', pos: new THREE.Vector3(1, 1.8, 0.5), type: 'marine' as const, scale: 1.2 },
      { era: 'cambrian', name: 'Wiwaxia', info: 'Spiny armored slug-like creature. Covered in sclerites for protection. Unique to Cambrian. Possible mollusk relative.', pos: new THREE.Vector3(-1, 1.2, -0.5), type: 'marine' as const, scale: 0.8 },

      // Age of Fishes
      { era: 'fish', name: 'Dunkleosteus', info: 'Armored placoderm fish. Powerful jaw plates instead of teeth. Up to 6m. Apex predator of Devonian seas.', pos: new THREE.Vector3(4, 1, 1), type: 'fish' as const, scale: 1.5 },
      { era: 'fish', name: 'Tiktaalik', info: '"Fishapod" - transitional fossil. Fish with wrist bones, lungs, neck. Key link to tetrapods. ~375 Ma.', pos: new THREE.Vector3(5, 0.5, 0.5), type: 'fish' as const, scale: 1 },

      // Tetrapods
      { era: 'amphibians', name: 'Acanthostega', info: 'Early tetrapod with 8 digits per limb. Still aquatic. Gills and lungs. Shows digit evolution before land life.', pos: new THREE.Vector3(8, 0.5, 1), type: 'early' as const, scale: 1 },
      { era: 'amphibians', name: 'Dragonfly (Meganeura)', info: 'Giant dragonfly with 70cm wingspan. High oxygen (35%) allowed insect gigantism. Carboniferous period.', pos: new THREE.Vector3(9, 2, 1.5), type: 'early' as const, scale: 0.8 },

      // Reptiles/Dinosaurs
      { era: 'reptiles', name: 'Tyrannosaurus rex', info: 'Iconic theropod dinosaur. 12m long, bone-crushing bite. Late Cretaceous (68-66 Ma). Feathered relative of birds.', pos: new THREE.Vector3(12, 0, 2), type: 'dinosaur' as const, scale: 2 },
      { era: 'reptiles', name: 'Archaeopteryx', info: 'Transitional fossil: dinosaur with feathers and wings. ~150 Ma. Bridge between dinosaurs and birds.', pos: new THREE.Vector3(10, 2, 1.5), type: 'dinosaur' as const, scale: 0.7 },

      // Mammals
      { era: 'mammals', name: 'Woolly Mammoth', info: 'Ice Age megafauna. Adapted to cold with thick fur, fat layer, small ears. Extinct ~4,000 years ago. Closest relative: Asian elephant.', pos: new THREE.Vector3(14, -0.5, 2.5), type: 'mammal' as const, scale: 1.5 },
      { era: 'mammals', name: 'Early Hominin (Australopithecus)', info: 'Bipedal ape from Africa ~4-2 Ma. Small brain (400-500cc). Walked upright. Key step toward genus Homo.', pos: new THREE.Vector3(15, 0.5, 2), type: 'human' as const, scale: 1 },
      { era: 'mammals', name: 'Homo sapiens', info: 'Anatomically modern humans ~300,000 years ago. Large brain (1300cc). Complex language, tools, culture. Only surviving human species.', pos: new THREE.Vector3(16, 0, 3), type: 'human' as const, scale: 1 },
    ]

    creatures.forEach(c => {
      let creature: THREE.Group

      switch (c.type) {
        case 'bacteria-sphere':
          creature = createSimpleBacteria(geometryDetail)
          break
        case 'bacteria-rod':
          creature = createSimpleRod(geometryDetail)
          break
        case 'bacteria-spiral':
          creature = createSimpleSpiral(geometryDetail)
          break
        case 'protozoa':
          creature = createSimpleProtozoa(geometryDetail)
          break
        case 'fungi-mold':
          creature = createSimpleMold(geometryDetail)
          break
        case 'molecules':
          creature = createRNAMolecule(geometryDetail)
          break
        case 'marine':
          creature = createMarineCreature(geometryDetail)
          break
        case 'fish':
          creature = createFishCreature(geometryDetail)
          break
        case 'early':
          creature = createEarlyTetrapod(geometryDetail)
          break
        case 'dinosaur':
          creature = createDinosaur(geometryDetail)
          break
        case 'mammal':
          creature = createMammal(geometryDetail)
          break
        case 'human':
          creature = createHuman(geometryDetail)
          break
        default:
          creature = new THREE.Group()
      }

      creature.position.copy(c.pos)
      creature.scale.setScalar(c.scale)
      creature.userData = { name: c.name, info: c.info, era: c.era }
      scene.add(creature)
      creatureRefs.current.set(`${c.era}-${c.name}`, creature)
    })

    return () => {
      creatureRefs.current.forEach(group => {
        scene.remove(group)
        group.traverse(child => {
          if (child instanceof THREE.Mesh) {
            child.geometry?.dispose()
            if (Array.isArray(child.material)) child.material.forEach(m => m.dispose())
            else child.material?.dispose()
          }
        })
      })
      creatureRefs.current.clear()
    }
  }, [scene, geometryDetail])

  // Scroll camera movement - move along timeline
  useFrame(() => {
    if (reducedMotion) return
    const scrollY = window.scrollY
    const maxScroll = document.documentElement.scrollHeight - window.innerHeight
    const progress = Math.min(scrollY / maxScroll, 1)

    // Map progress to position along timeline
    const timelineProgress = progress * 0.95 // Leave some room at end

    // Find current segment
    const points = [
      new THREE.Vector3(-12, 3, -3),
      new THREE.Vector3(-8, 3.5, -1),
      new THREE.Vector3(-4, 4, 0),
      new THREE.Vector3(0, 4.5, 0),
      new THREE.Vector3(4, 4, 1),
      new THREE.Vector3(8, 3.5, 1),
      new THREE.Vector3(12, 3, 2),
      new THREE.Vector3(16, 2.5, 3),
    ]

    const totalSegments = points.length - 1
    const segmentProgress = timelineProgress * totalSegments
    const segmentIndex = Math.floor(segmentProgress)
    const localProgress = segmentProgress - segmentIndex

    if (segmentIndex < totalSegments) {
      const p1 = points[segmentIndex]
      const p2 = points[Math.min(segmentIndex + 1, totalSegments)]
      camera.position.lerpVectors(p1, p2, localProgress)
      camera.lookAt(
        new THREE.Vector3().lerpVectors(
          new THREE.Vector3(p1.x, 0, p1.z),
          new THREE.Vector3(p2.x, 0, p2.z),
          localProgress
        )
      )
    }

    // Update current era
    const eraIndex = Math.min(Math.floor(timelineProgress * eras.length), eras.length - 1)
    setCurrentEra(eras[eraIndex].name)
  })

  // Raycasting for creature interaction
  useEffect(() => {
    if (!gl) return

    const handlePointerMove = (event: MouseEvent) => {
      const rect = gl.domElement.getBoundingClientRect()
      const mouse = new THREE.Vector2()
      mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1
      mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1

      const raycaster = new THREE.Raycaster()
      raycaster.setFromCamera(mouse, camera)

      const objects: THREE.Object3D[] = []
      creatureRefs.current.forEach(obj => objects.push(obj))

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

      const objects: THREE.Object3D[] = []
      creatureRefs.current.forEach(obj => objects.push(obj))

      const intersects = raycaster.intersectObjects(objects, true)

      if (intersects.length > 0) {
        const obj = intersects[0].object
        let parent = obj
        while (parent && !parent.userData.name) {
          parent = parent.parent!
        }
        if (parent && parent.userData.name) {
          const worldPos = new THREE.Vector3()
          parent.getWorldPosition(worldPos)
          setSelectedCreature({
            name: parent.userData.name,
            position: worldPos,
            info: parent.userData.info,
            era: parent.userData.era,
          })
          onCreatureClick?.(parent.userData.name, worldPos, parent.userData.info, parent.userData.era)
        }
      }
    }

    gl.domElement.addEventListener('pointermove', handlePointerMove)
    gl.domElement.addEventListener('click', handleClick)

    return () => {
      gl.domElement.removeEventListener('pointermove', handlePointerMove)
      gl.domElement.removeEventListener('click', handleClick)
    }
  }, [camera, gl, onCreatureClick])

  return (
    <>
      {/* Lights */}
      <ambientLight intensity={0.5} color="#ffffff" />
      <directionalLight
        position={[5, 15, 5]}
        intensity={1}
        color="#ffffff"
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
      />
      <directionalLight position={[-5, 10, -5]} intensity={0.4} color="#bae6fd" />
      <hemisphereLight groundColor="#f0fdf4" color="#e0e7ff" intensity={0.5} />

      {/* Timeline path */}
      <primitive object={timeline} />

      {/* Creatures */}
      {Array.from(creatureRefs.current.values()).map((group, i) => (
        <primitive key={i} object={group} />
      ))}

      {/* Ambient particles */}
      <ParticleField
        count={particleCount}
        radius={30}
        color={0xc4b5fd}
        size={0.05}
        speed={0.3}
      />

      {/* Floating shapes */}
      <FloatingShapes
        radius={25}
        count={20}
      />

      {/* Selected creature info */}
      {selectedCreature && (
        <HTMLLabel
          text={`${selectedCreature.name} (${selectedCreature.era})`}
          position={selectedCreature.position.clone().add(new THREE.Vector3(0, 2, 0))}
          color="#1e293b"
          className="text-sm font-medium px-3 py-2 bg-white/90 rounded-lg shadow-lg"
          offset={{ x: 0, y: -50 }}
        />
      )}

      {/* Current era indicator */}
      <HTMLLabel
        text={`Era: ${eras.find(e => e.name === currentEra)?.label || 'Overview'}`}
        position={new THREE.Vector3(0, 6, 0)}
        color="#1e293b"
        className="text-sm font-semibold px-4 py-2 bg-white/90 rounded-lg shadow-lg"
        offset={{ x: 0, y: -20 }}
      />

      <MouseParallax enabled={!reducedMotion} intensity={0.1} smoothing={0.03} />
    </>
  )
}

// Simplified creature creation functions
function createSimpleBacteria(detail: number) {
  const group = new THREE.Group()
  const mat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.5 })
  const wallMat = new THREE.MeshPhysicalMaterial({ color: 0x0ea5e9, transmission: 0.9, opacity: 0.1, transparent: true, roughness: 0.1 })

  for (let i = 0; i < 4; i++) {
    const cell = new THREE.Mesh(new THREE.SphereGeometry(0.2, detail, detail), mat)
    const angle = (i / 4) * Math.PI * 2
    cell.position.set(Math.cos(angle) * 0.4, 0, Math.sin(angle) * 0.4)
    group.add(cell)

    const wall = new THREE.Mesh(new THREE.SphereGeometry(0.22, detail, detail), wallMat)
    wall.position.copy(cell.position)
    group.add(wall)
  }
  return group
}

function createSimpleRod(detail: number) {
  const group = new THREE.Group()
  const mat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.5 })
  const wallMat = new THREE.MeshPhysicalMaterial({ color: 0x0ea5e9, transmission: 0.9, opacity: 0.1, transparent: true, roughness: 0.1 })

  for (let i = 0; i < 3; i++) {
    const cell = new THREE.Mesh(new THREE.CapsuleGeometry(0.15, 0.6, 4, detail), mat)
    cell.position.set((i - 1) * 0.8, 0, 0)
    group.add(cell)

    const wall = new THREE.Mesh(new THREE.CapsuleGeometry(0.17, 0.62, 4, detail), wallMat)
    wall.position.copy(cell.position)
    group.add(wall)
  }
  return group
}

function createSimpleSpiral(detail: number) {
  const group = new THREE.Group()
  const mat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.5 })

  for (let i = 0; i < 5; i++) {
    const t = i / 4
    const angle = t * Math.PI * 3
    const r = 0.3
    const y = -0.6 + t * 1.2

    const seg = new THREE.Mesh(new THREE.CapsuleGeometry(0.12, 0.25, 4, detail), mat)
    seg.position.set(Math.cos(angle) * r, y, Math.sin(angle) * r)
    seg.lookAt(Math.cos(angle + 0.5) * r, y + 0.25, Math.sin(angle + 0.5) * r)
    seg.rotateX(Math.PI / 2)
    group.add(seg)
  }
  return group
}

function createSimpleProtozoa(detail: number) {
  const group = new THREE.Group()
  const mat = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.6, transparent: true, opacity: 0.5 })

  const body = new THREE.Mesh(new THREE.SphereGeometry(0.6, detail, detail), mat)
  group.add(body)

  // Pseudopod
  const pseudo = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.8, 4, detail), mat)
  pseudo.position.set(0.8, 0, 0)
  pseudo.rotation.z = -Math.PI / 2
  group.add(pseudo)

  // Nucleus
  const nuc = new THREE.Mesh(new THREE.SphereGeometry(0.15, detail, detail), new THREE.MeshStandardMaterial({ color: 0x166534 }))
  group.add(nuc)

  return group
}

function createSimpleMold(_detail: number) {
  const group = new THREE.Group()
  const mat = new THREE.MeshStandardMaterial({ color: 0x8b5cf6, roughness: 0.5 })

  for (let i = 0; i < 4; i++) {
    const hypha = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1, 8), mat)
    hypha.position.set((i - 1.5) * 0.5, Math.random() * 0.5, 0)
    hypha.rotation.set(Math.random() * 0.3, Math.random() * Math.PI * 2, Math.random() * 0.3)
    group.add(hypha)
  }
  return group
}

function createRNAMolecule(_detail: number) {
  const group = new THREE.Group()
  const mat = new THREE.MeshStandardMaterial({ color: 0x8b5cf6, roughness: 0.4, emissive: 0x8b5cf6, emissiveIntensity: 0.1 })

  // RNA strand
  for (let i = 0; i < 10; i++) {
    const nucleotide = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.3, 6), mat)
    nucleotide.position.set(0, -1.5 + i * 0.3, 0)
    group.add(nucleotide)

    // Base
    const baseMat = new THREE.MeshStandardMaterial({ color: [0x0ea5e9, 0xf97316, 0x22c55e, 0xeab308][i % 4], emissiveIntensity: 0.15 })
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.4, 6), baseMat)
    base.rotation.z = Math.PI / 2
    base.position.set(0.4, -1.5 + i * 0.3, 0)
    group.add(base)
  }
  return group
}

function createMarineCreature(detail: number) {
  const group = new THREE.Group()
  const mat = new THREE.MeshStandardMaterial({ color: 0x3b82f6, roughness: 0.5, metalness: 0.1 })

  // Body
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.3, 1.2, 4, detail), mat)
  group.add(body)

  // Appendages
  for (let i = 0; i < 6; i++) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.6, 6), mat)
    const angle = (i / 6) * Math.PI * 2
    leg.position.set(Math.cos(angle) * 0.35, -0.2, Math.sin(angle) * 0.35)
    leg.rotation.set(Math.PI / 4, 0, angle)
    group.add(leg)
  }

  // Eyes
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.3 })
  for (let i = 0; i < 2; i++) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.08, detail, detail), eyeMat)
    eye.position.set((i - 0.5) * 0.15, 0.4, 0.35)
    group.add(eye)
  }

  return group
}

function createFishCreature(detail: number) {
  const group = new THREE.Group()
  const mat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.5, metalness: 0.1 })

  // Body
  const bodyGeo = new THREE.CapsuleGeometry(0.4, 1.5, 8, detail)
  bodyGeo.scale(1, 0.6, 1.5)
  const body = new THREE.Mesh(bodyGeo, mat)
  group.add(body)

  // Fins
  const finMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.5, transparent: true, opacity: 0.7 })
  // Dorsal
  const dorsal = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.5, 4), finMat)
  dorsal.position.set(0, 0.3, -0.2)
  dorsal.rotation.x = -Math.PI / 2
  group.add(dorsal)

  // Pectoral
  for (let i = 0; i < 2; i++) {
    const pectoral = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.6, 4), finMat)
    pectoral.position.set((i === 0 ? -1 : 1) * 0.5, 0, 0)
    pectoral.rotation.z = (i === 0 ? 1 : -1) * Math.PI / 3
    group.add(pectoral)
  }

  // Tail
  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.8, 6), mat)
  tail.position.set(0, 0, 1)
  tail.rotation.x = Math.PI / 2
  group.add(tail)

  // Eyes
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x1e293b })
  for (let i = 0; i < 2; i++) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.08, detail, detail), eyeMat)
    eye.position.set((i - 0.5) * 0.2, 0.2, -0.5)
    group.add(eye)
  }

  return group
}

function createEarlyTetrapod(detail: number) {
  const group = new THREE.Group()
  const mat = new THREE.MeshStandardMaterial({ color: 0x84cc16, roughness: 0.6 })

  // Body
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.3, 1.2, 4, detail), mat)
  group.add(body)

  // Legs (4)
  const legMat = new THREE.MeshStandardMaterial({ color: 0x65a30d, roughness: 0.5 })
  const legPositions = [
    [-0.4, -0.3, -0.4], [0.4, -0.3, -0.4],
    [-0.4, -0.3, 0.4], [0.4, -0.3, 0.4],
  ]
  legPositions.forEach(([x, y, z]) => {
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.5, 4, detail), legMat)
    leg.position.set(x, y, z)
    group.add(leg)
  })

  // Head
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.2, detail, detail), mat)
  head.position.set(0, 0.2, -0.7)
  group.add(head)

  return group
}

function createDinosaur(detail: number) {
  const group = new THREE.Group()
  const mat = new THREE.MeshStandardMaterial({ color: 0x78716c, roughness: 0.6 })

  // Body
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.5, 2, 8, detail), mat)
  body.rotation.x = Math.PI / 2
  group.add(body)

  // Legs (powerful hind legs)
  const legMat = new THREE.MeshStandardMaterial({ color: 0x57534e, roughness: 0.5 })
  // Hind legs
  for (let i = 0; i < 2; i++) {
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.15, 1.2, 4, detail), legMat)
    leg.position.set((i === 0 ? -1 : 1) * 0.3, -0.5, 0.5)
    group.add(leg)

    // Foot
    const foot = new THREE.Mesh(new THREE.CapsuleGeometry(0.15, 0.3, 4, detail), legMat)
    foot.position.set((i === 0 ? -1 : 1) * 0.3, -1.1, 0.8)
    group.add(foot)
  }

  // Small arms
  for (let i = 0; i < 2; i++) {
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.4, 4, detail), legMat)
    arm.position.set((i === 0 ? -1 : 1) * 0.3, 0.2, -0.5)
    arm.rotation.x = Math.PI / 4
    group.add(arm)
  }

  // Tail
  const tail = new THREE.Mesh(new THREE.CapsuleGeometry(0.15, 2.5, 8, detail), mat)
  tail.position.set(0, 0, 1.8)
  tail.rotation.x = -Math.PI / 4
  group.add(tail)

  // Head/neck
  const neck = new THREE.Mesh(new THREE.CapsuleGeometry(0.12, 1, 4, detail), mat)
  neck.position.set(0, 0.8, -1.3)
  neck.rotation.x = -Math.PI / 3
  group.add(neck)

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.3, detail, detail), mat)
  head.position.set(0, 1.3, -2)
  group.add(head)

  // Jaw
  const jaw = new THREE.Mesh(new THREE.CapsuleGeometry(0.15, 0.5, 4, detail), mat)
  jaw.position.set(0, 1.1, -2.2)
  jaw.rotation.x = Math.PI / 6
  group.add(jaw)

  return group
}

function createMammal(detail: number) {
  const group = new THREE.Group()
  const mat = new THREE.MeshStandardMaterial({ color: 0x9a3412, roughness: 0.6 })

  // Body
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.6, 1.8, 8, detail), mat)
  body.rotation.x = Math.PI / 2
  group.add(body)

  // Legs
  const legMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.5 })
  const legPositions = [
    [-0.4, -0.4, -0.6], [0.4, -0.4, -0.6],
    [-0.4, -0.4, 0.6], [0.4, -0.4, 0.6],
  ]
  legPositions.forEach(([x, y, z]) => {
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.12, 0.8, 4, detail), legMat)
    leg.position.set(x, y, z)
    group.add(leg)
  })

  // Head
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.35, detail, detail), mat)
  head.position.set(0, 0.3, -1)
  group.add(head)

  // Trunk (proboscis)
  const trunk = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 1.2, 8, detail), mat)
  trunk.position.set(0, 0.1, -1.3)
  trunk.rotation.x = Math.PI / 3
  group.add(trunk)

  // Tusks
  const tuskMat = new THREE.MeshStandardMaterial({ color: 0xfef08a, roughness: 0.3 })
  for (let i = 0; i < 2; i++) {
    const tusk = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.8, 6), tuskMat)
    tusk.position.set((i === 0 ? -1 : 1) * 0.15, 0, -1.2)
    tusk.rotation.x = -Math.PI / 4
    group.add(tusk)
  }

  // Ears
  const earMat = new THREE.MeshStandardMaterial({ color: 0x9a3412, roughness: 0.6, transparent: true, opacity: 0.5 })
  for (let i = 0; i < 2; i++) {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.4, 6), earMat)
    ear.position.set((i === 0 ? -1 : 1) * 0.45, 0.5, -0.7)
    ear.rotation.x = Math.PI / 2
    group.add(ear)
  }

  return group
}

function createHuman(detail: number) {
  const group = new THREE.Group()
  const mat = new THREE.MeshStandardMaterial({ color: 0xf5e6d3, roughness: 0.8, metalness: 0 })

  // Torso
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.25, 0.8, 4, detail), mat)
  group.add(torso)

  // Head
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.18, detail, detail), mat)
  head.position.set(0, 0.6, 0)
  group.add(head)

  // Arms
  for (let i = 0; i < 2; i++) {
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.5, 4, detail), mat)
    arm.position.set((i === 0 ? -1 : 1) * 0.3, 0.1, 0)
    arm.rotation.z = (i === 0 ? 1 : -1) * Math.PI / 6
    group.add(arm)
  }

  // Legs
  for (let i = 0; i < 2; i++) {
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.7, 4, detail), mat)
    leg.position.set((i === 0 ? -1 : 1) * 0.1, -0.5, 0)
    group.add(leg)
  }

  return group
}

import { createLazyIsland } from '../3d/Island'
export const LazyEvolutionIsland = createLazyIsland(() => import('./EvolutionIsland').then(m => ({ default: m.EvolutionIsland })) as Promise<{ default: React.ComponentType<any> }>, undefined, 'EvolutionIsland')