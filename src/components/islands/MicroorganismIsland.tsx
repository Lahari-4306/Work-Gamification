'use client'

import { useRef, useEffect, useMemo, useState } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { CanvasWrapper } from '../3d/CanvasWrapper'
import { ParticleField, FloatingShapes } from '../3d/ParticleField'
import { MouseParallax } from '../3d/CameraController'
import { useQuality, useReducedMotion } from '../../hooks'
import { HTMLLabel } from '../3d/FloatingLabels'
import { COLORS } from '../../utils'

interface MicroorganismIslandProps {
  onMicrobeClick?: (type: string, position: THREE.Vector3, info: string) => void
  className?: string
}

export function MicroorganismIsland({
  onMicrobeClick,
  className = '',
}: MicroorganismIslandProps) {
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
      <MicrobeScene
        particleCount={particleCount}
        geometryDetail={geometryDetail}
        onMicrobeClick={onMicrobeClick}
        reducedMotion={reducedMotion}
      />
    </CanvasWrapper>
  )
}

function MicrobeScene({
  particleCount,
  geometryDetail,
  onMicrobeClick,
  reducedMotion,
}: {
  particleCount: number
  geometryDetail: number
  onMicrobeClick?: (type: string, position: THREE.Vector3, info: string) => void
  reducedMotion: boolean
}) {
  const { camera, gl } = useThree()
  const [selectedMicrobe, setSelectedMicrobe] = useState<{ name: string; position: THREE.Vector3; info: string } | null>(null)
  const microbeRefs = useRef<Map<string, THREE.Group>>(new Map())
  const [viewMode, setViewMode] = useState<'overview' | 'bacteria' | 'viruses' | 'protozoa' | 'fungi'>('overview')

  // Initial camera
  useEffect(() => {
    camera.position.set(0, 2, 10)
    camera.lookAt(0, 0, 0)
  }, [camera])

  // Create microorganisms
  const microbes = useMemo(() => {
    const group = new THREE.Group()

    // Bacteria - Rod shaped (Bacillus)
    const bacteriaRod = createBacteriaRod(geometryDetail)
    bacteriaRod.position.set(-4, 1, -2)
    bacteriaRod.userData = {
      name: 'Rod Bacteria (Bacillus)',
      info: 'Rod-shaped bacteria. Many are beneficial (e.g., Lactobacillus in yogurt). Some cause disease (anthrax, tetanus). Reproduce by binary fission.',
      type: 'bacteria-rod',
    }
    group.add(bacteriaRod)
    microbeRefs.current.set('bacteria-rod', bacteriaRod)

    // Bacteria - Spherical (Coccus)
    const bacteriaSphere = createBacteriaSphere(geometryDetail)
    bacteriaSphere.position.set(-2, 2, 1)
    bacteriaSphere.userData = {
      name: 'Spherical Bacteria (Coccus)',
      info: 'Round bacteria. Can form chains (Streptococcus), clusters (Staphylococcus), or pairs (Diplococcus). Many are normal flora; some are pathogens.',
      type: 'bacteria-sphere',
    }
    group.add(bacteriaSphere)
    microbeRefs.current.set('bacteria-sphere', bacteriaSphere)

    // Bacteria - Spiral (Spirillum)
    const bacteriaSpiral = createBacteriaSpiral(geometryDetail)
    bacteriaSpiral.position.set(-3, -1, -3)
    bacteriaSpiral.userData = {
      name: 'Spiral Bacteria (Spirillum)',
      info: 'Spiral/corkscrew shape. Move using axial filaments. Include Helicobacter pylori (stomach ulcers) and Campylobacter (food poisoning).',
      type: 'bacteria-spiral',
    }
    group.add(bacteriaSpiral)
    microbeRefs.current.set('bacteria-spiral', bacteriaSpiral)

    // Virus - Bacteriophage
    const bacteriophage = createBacteriophage(geometryDetail)
    bacteriophage.position.set(3, 2, -1)
    bacteriophage.userData = {
      name: 'Bacteriophage (Virus)',
      info: 'Virus that infects bacteria. Has icosahedral head with DNA, tail fibers for attachment. Most abundant biological entity on Earth. Used in phage therapy.',
      type: 'virus',
    }
    group.add(bacteriophage)
    microbeRefs.current.set('bacteriophage', bacteriophage)

    // Virus - Coronavirus-like
    const coronavirus = createCoronavirus(geometryDetail)
    coronavirus.position.set(4, -1, 2)
    coronavirus.userData = {
      name: 'Enveloped Virus',
      info: 'Spherical virus with lipid envelope and spike proteins. Spike proteins bind host receptors. Includes coronaviruses, influenza, HIV. Envelope from host cell membrane.',
      type: 'virus-enveloped',
    }
    group.add(coronavirus)
    microbeRefs.current.set('coronavirus', coronavirus)

    // Protozoa - Amoeba
    const amoeba = createAmoeba(geometryDetail)
    amoeba.position.set(-1, -2, 2)
    amoeba.userData = {
      name: 'Amoeba (Protozoan)',
      info: 'Shape-shifting single-celled organism. Moves by pseudopods (false feet). Engulfs food by phagocytosis. Some are parasitic (Entamoeba histolytica causes dysentery).',
      type: 'protozoa',
    }
    group.add(amoeba)
    microbeRefs.current.set('amoeba', amoeba)

    // Protozoa - Paramecium
    const paramecium = createParamecium(geometryDetail)
    paramecium.position.set(2, -2, -2)
    paramecium.userData = {
      name: 'Paramecium (Protozoan)',
      info: 'Slipper-shaped ciliate. Covered in cilia for movement and feeding. Has contractile vacuole for osmoregulation. Two nuclei: macro- and micronucleus.',
      type: 'protozoa-cilia',
    }
    group.add(paramecium)
    microbeRefs.current.set('paramecium', paramecium)

    // Fungi - Yeast
    const yeast = createYeast(geometryDetail)
    yeast.position.set(-2, -3, -1)
    yeast.userData = {
      name: 'Yeast (Fungus)',
      info: 'Single-celled fungus. Reproduces by budding. Ferments sugar to alcohol and CO2. Essential for bread, beer, wine. Saccharomyces cerevisiae is model organism.',
      type: 'fungi-yeast',
    }
    group.add(yeast)
    microbeRefs.current.set('yeast', yeast)

    // Fungi - Mold hyphae
    const mold = createMold(geometryDetail)
    mold.position.set(3, -3, 1)
    mold.userData = {
      name: 'Mold Hyphae (Fungus)',
      info: 'Multicellular fungus with thread-like hyphae forming mycelium. Secretes enzymes to digest food externally. Produces spores for reproduction. Some produce antibiotics (penicillin).',
      type: 'fungi-mold',
    }
    group.add(mold)
    microbeRefs.current.set('mold', mold)

    return group
  }, [geometryDetail])

  // Scroll camera movement - tour through microbe types
  useFrame(() => {
    if (reducedMotion) return
    const scrollY = window.scrollY
    const maxScroll = document.documentElement.scrollHeight - window.innerHeight
    const progress = Math.min(scrollY / maxScroll, 1)

    if (progress < 0.15) {
      // Overview
      setViewMode('overview')
      const angle = progress * Math.PI * 4
      camera.position.x = Math.sin(angle) * 10
      camera.position.z = Math.cos(angle) * 10
      camera.position.y = 2 + Math.sin(progress * Math.PI * 6) * 1
      camera.lookAt(0, 0, 0)
    } else if (progress < 0.35) {
      // Bacteria focus
      setViewMode('bacteria')
      const localProgress = (progress - 0.15) / 0.2
      camera.position.x = THREE.MathUtils.lerp(Math.sin(Math.PI * 0.6) * 10, -3, localProgress)
      camera.position.z = THREE.MathUtils.lerp(Math.cos(Math.PI * 0.6) * 10, -1, localProgress)
      camera.position.y = THREE.MathUtils.lerp(2 + Math.sin(Math.PI * 0.9) * 1, 1, localProgress)
      camera.lookAt(-3, 0.5, -1)
    } else if (progress < 0.55) {
      // Viruses focus
      setViewMode('viruses')
      const localProgress = (progress - 0.35) / 0.2
      camera.position.x = THREE.MathUtils.lerp(-3, 3.5, localProgress)
      camera.position.z = THREE.MathUtils.lerp(-1, 0.5, localProgress)
      camera.position.y = THREE.MathUtils.lerp(1, 0.5, localProgress)
      camera.lookAt(3.5, 0.5, 0.5)
    } else if (progress < 0.75) {
      // Protozoa focus
      setViewMode('protozoa')
      const localProgress = (progress - 0.55) / 0.2
      camera.position.x = THREE.MathUtils.lerp(3.5, 0.5, localProgress)
      camera.position.z = THREE.MathUtils.lerp(0.5, 0, localProgress)
      camera.position.y = THREE.MathUtils.lerp(0.5, -2, localProgress)
      camera.lookAt(0.5, -2, 0)
    } else {
      // Fungi focus
      setViewMode('fungi')
      const localProgress = (progress - 0.75) / 0.25
      camera.position.x = THREE.MathUtils.lerp(0.5, 0.5, localProgress)
      camera.position.z = THREE.MathUtils.lerp(0, -0.5, localProgress)
      camera.position.y = THREE.MathUtils.lerp(-2, -3, localProgress)
      camera.lookAt(0.5, -3, 0)
    }
  })

  // Raycasting for microbe interaction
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
      microbeRefs.current.forEach(obj => objects.push(obj))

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
      microbeRefs.current.forEach(obj => objects.push(obj))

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
          setSelectedMicrobe({
            name: parent.userData.name,
            position: worldPos,
            info: parent.userData.info,
          })
          onMicrobeClick?.(parent.userData.name, worldPos, parent.userData.info)
        }
      }
    }

    gl.domElement.addEventListener('pointermove', handlePointerMove)
    gl.domElement.addEventListener('click', handleClick)

    return () => {
      gl.domElement.removeEventListener('pointermove', handlePointerMove)
      gl.domElement.removeEventListener('click', handleClick)
    }
  }, [camera, gl, onMicrobeClick])

  // Labels for visible microbes
  const labels = useMemo(() => {
    const lbls: Array<{ id: string; text: string; position: THREE.Vector3; color: number }> = []
    microbeRefs.current.forEach((obj, id) => {
      if (obj.userData.name && (obj.userData.type?.startsWith(viewMode.split('-')[0]) || viewMode === 'overview')) {
        const pos = new THREE.Vector3()
        obj.getWorldPosition(pos)
        lbls.push({
          id,
          text: obj.userData.name,
          position: pos,
          color: COLORS.accent,
        })
      }
    })
    return lbls
  }, [viewMode])

  return (
    <>
      {/* Lights */}
      <ambientLight intensity={0.5} color="#ffffff" />
      <directionalLight
        position={[5, 10, 5]}
        intensity={1}
        color="#ffffff"
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
      />
      <directionalLight position={[-3, 5, -5]} intensity={0.4} color="#bae6fd" />
      <hemisphereLight groundColor="#f0fdf4" color="#ffffff" intensity={0.5} />

      {/* Microscope stage / petri dish */}
      <group position={[0, -4, 0]}>
        <mesh>
          <cylinderGeometry args={[8, 8, 0.2, 32]} />
          <meshStandardMaterial
            color={0x86efac}
            roughness={0.8}
            metalness={0}
            transparent
            opacity={0.3}
          />
        </mesh>
        <mesh>
          <torusGeometry args={[8.1, 0.1, 8, 32]} />
          <meshStandardMaterial color={0x4ade80} roughness={0.5} />
        </mesh>
      </group>

      {/* Microbes */}
      <primitive object={microbes} />

      {/* Ambient particles - like molecules in fluid */}
      <ParticleField
        count={particleCount}
        radius={15}
        color={0xbae6fd}
        size={0.03}
        speed={0.4}
      />

      {/* Floating shapes - nutrient molecules */}
      <FloatingShapes
        radius={12}
        count={15}
        shapes={['sphere', 'tetrahedron']}
      />

      {/* Labels */}
      {labels.map(label => (
        <HTMLLabel
          key={label.id}
          text={label.text}
          position={label.position}
          color="#1e293b"
          className="text-xs font-medium"
        />
      ))}

      {/* Selected microbe info */}
      {selectedMicrobe && (
        <HTMLLabel
          text={`${selectedMicrobe.name}`}
          position={selectedMicrobe.position.clone().add(new THREE.Vector3(0, 1.5, 0))}
          color="#1e293b"
          className="text-sm font-medium px-3 py-2 bg-white/90 rounded-lg shadow-lg"
          offset={{ x: 0, y: -50 }}
        />
      )}

      {/* Current view indicator */}
      <HTMLLabel
        text={`View: ${viewMode.charAt(0).toUpperCase() + viewMode.slice(1)}`}
        position={new THREE.Vector3(0, 5, 0)}
        color="#1e293b"
        className="text-sm font-semibold px-4 py-2 bg-white/90 rounded-lg shadow-lg"
        offset={{ x: 0, y: -20 }}
      />

      <MouseParallax enabled={!reducedMotion} intensity={0.15} smoothing={0.03} />
    </>
  )
}

// Microorganism creation functions
function createBacteriaRod(detail: number) {
  const group = new THREE.Group()
  const mat = new THREE.MeshStandardMaterial({
    color: 0x64748b,
    roughness: 0.5,
    metalness: 0.1,
  })

  // Main cell body
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 1.2, 4, detail), mat)
  group.add(body)

  // Cell wall/membrane
  const wallMat = new THREE.MeshPhysicalMaterial({
    color: 0x0ea5e9,
    transmission: 0.9,
    opacity: 0.1,
    transparent: true,
    roughness: 0.1,
    side: THREE.DoubleSide,
  })
  const wall = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 1.24, 4, detail), wallMat)
  group.add(wall)

  // Flagella
  const flagellaMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    roughness: 0.6,
  })
  for (let i = 0; i < 4; i++) {
    const flag = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.8, 4), flagellaMat)
    const angle = (i / 4) * Math.PI * 2
    flag.position.set(Math.cos(angle) * 0.25, -0.6, Math.sin(angle) * 0.25)
    flag.rotation.set(Math.random() * 0.3, angle, Math.random() * 0.3)
    group.add(flag)
  }

  // Internal: nucleoid
  const nucleoidMat = new THREE.MeshStandardMaterial({
    color: 0x475569,
    roughness: 0.5,
  })
  const nucleoid = new THREE.Mesh(new THREE.SphereGeometry(0.15, detail, detail), nucleoidMat)
  nucleoid.position.set(0, 0, 0)
  group.add(nucleoid)

  // Ribosomes (dots)
  const riboMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.6 })
  for (let i = 0; i < 20; i++) {
    const r = new THREE.Mesh(new THREE.SphereGeometry(0.02, 4, 4), riboMat)
    const rx = (Math.random() - 0.5) * 0.3
    const ry = (Math.random() - 0.5) * 1
    const rz = (Math.random() - 0.5) * 0.3
    r.position.set(rx, ry, rz)
    group.add(r)
  }

  return group
}

function createBacteriaSphere(detail: number) {
  const group = new THREE.Group()
  const mat = new THREE.MeshStandardMaterial({
    color: 0x64748b,
    roughness: 0.5,
    metalness: 0.1,
  })

  // Cluster of cocci (chains or clusters)
  for (let i = 0; i < 8; i++) {
    const coccus = new THREE.Mesh(new THREE.SphereGeometry(0.25, detail, detail), mat)
    const angle = (i / 8) * Math.PI * 2
    const r = i < 4 ? 0.3 : 0.6
    coccus.position.set(Math.cos(angle) * r, Math.sin(angle) * r * 0.5, 0)
    group.add(coccus)

    // Cell wall
    const wallMat = new THREE.MeshPhysicalMaterial({
      color: 0x0ea5e9,
      transmission: 0.9,
      opacity: 0.1,
      transparent: true,
      roughness: 0.1,
    })
    const wall = new THREE.Mesh(new THREE.SphereGeometry(0.27, detail, detail), wallMat)
    wall.position.copy(coccus.position)
    group.add(wall)
  }

  return group
}

function createBacteriaSpiral(detail: number) {
  const group = new THREE.Group()
  const mat = new THREE.MeshStandardMaterial({
    color: 0x64748b,
    roughness: 0.5,
    metalness: 0.1,
  })

  // Spiral shape using multiple capsules
  const segments = 8
  for (let i = 0; i < segments; i++) {
    const t = i / segments
    const angle = t * Math.PI * 4
    const radius = 0.3
    const y = -1 + t * 2

    const segment = new THREE.Mesh(new THREE.CapsuleGeometry(0.15, 0.25, 4, detail), mat)
    segment.position.set(Math.cos(angle) * radius, y, Math.sin(angle) * radius)
    segment.lookAt(
      Math.cos(angle + 0.5) * radius,
      y + 0.25,
      Math.sin(angle + 0.5) * radius
    )
    segment.rotateX(Math.PI / 2)
    group.add(segment)

    // Cell wall
    const wallMat = new THREE.MeshPhysicalMaterial({
      color: 0x0ea5e9,
      transmission: 0.9,
      opacity: 0.1,
      transparent: true,
      roughness: 0.1,
    })
    const wall = new THREE.Mesh(new THREE.CapsuleGeometry(0.17, 0.27, 4, detail), wallMat)
    wall.position.copy(segment.position)
    wall.rotation.copy(segment.rotation)
    group.add(wall)
  }

  // Flagella at ends
  const flagMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.6 })
  for (let i = 0; i < 3; i++) {
    const flag = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 1, 4), flagMat)
    flag.position.set((Math.random() - 0.5) * 0.2, 1.2, (Math.random() - 0.5) * 0.2)
    flag.rotation.set(Math.random() * 0.5, 0, Math.random() * 0.5)
    group.add(flag)
  }

  return group
}

function createBacteriophage(detail: number) {
  const group = new THREE.Group()

  // Head (icosahedral capsid)
  const headGeo = new THREE.IcosahedronGeometry(0.5, 1)
  const headMat = new THREE.MeshStandardMaterial({
    color: 0x8b5cf6,
    roughness: 0.4,
    metalness: 0.2,
    emissive: 0x8b5cf6,
    emissiveIntensity: 0.1,
  })
  const head = new THREE.Mesh(headGeo, headMat)
  head.position.set(0, 1, 0)
  group.add(head)

  // Neck
  const neckGeo = new THREE.CylinderGeometry(0.06, 0.06, 0.3, 8)
  const neckMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.5 })
  const neck = new THREE.Mesh(neckGeo, neckMat)
  neck.position.set(0, 0.6, 0)
  group.add(neck)

  // Tail sheath
  const sheathGeo = new THREE.CylinderGeometry(0.1, 0.1, 1.5, 8)
  const sheathMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.5 })
  const sheath = new THREE.Mesh(sheathGeo, sheathMat)
  sheath.position.set(0, -0.2, 0)
  group.add(sheath)

  // Tail tube (inner)
  const tubeGeo = new THREE.CylinderGeometry(0.04, 0.04, 1.8, 8)
  const tubeMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.4 })
  const tube = new THREE.Mesh(tubeGeo, tubeMat)
  tube.position.set(0, -0.35, 0)
  group.add(tube)

  // Base plate
  const baseGeo = new THREE.CylinderGeometry(0.15, 0.15, 0.1, 8)
  const baseMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.5 })
  const base = new THREE.Mesh(baseGeo, baseMat)
  base.position.set(0, -1.1, 0)
  group.add(base)

  // Tail fibers (6)
  const fiberGeo = new THREE.CylinderGeometry(0.02, 0.02, 0.8, 4)
  const fiberMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.6 })
  for (let i = 0; i < 6; i++) {
    const fiber = new THREE.Mesh(fiberGeo, fiberMat)
    const angle = (i / 6) * Math.PI * 2
    fiber.position.set(Math.cos(angle) * 0.15, -1.1, Math.sin(angle) * 0.15)
    fiber.rotation.set(-Math.PI / 4, 0, angle)
    group.add(fiber)
  }

  // DNA inside head (visible as glow)
  const dnaMat = new THREE.MeshStandardMaterial({
    color: 0xf97316,
    roughness: 0.4,
    emissive: 0xf97316,
    emissiveIntensity: 0.3,
    transparent: true,
    opacity: 0.5,
  })
  const dna = new THREE.Mesh(new THREE.SphereGeometry(0.25, detail, detail), dnaMat)
  dna.position.set(0, 1, 0)
  group.add(dna)

  return group
}

function createCoronavirus(detail: number) {
  const group = new THREE.Group()

  // Envelope
  const envGeo = new THREE.SphereGeometry(0.6, detail, detail)
  const envMat = new THREE.MeshPhysicalMaterial({
    color: 0xf43f5e,
    transmission: 0.8,
    opacity: 0.3,
    transparent: true,
    roughness: 0.2,
  })
  group.add(new THREE.Mesh(envGeo, envMat))

  // Capsid inside
  const capGeo = new THREE.IcosahedronGeometry(0.3, 0)
  const capMat = new THREE.MeshStandardMaterial({
    color: 0xf43f5e,
    roughness: 0.4,
    metalness: 0.1,
  })
  group.add(new THREE.Mesh(capGeo, capMat))

  // Spike proteins
  const spikeGeo = new THREE.ConeGeometry(0.05, 0.25, 4)
  const spikeMat = new THREE.MeshStandardMaterial({
    color: 0xf97316,
    roughness: 0.4,
    emissive: 0xf97316,
    emissiveIntensity: 0.2,
  })

  // Icosahedral vertices for spikes
  const positions = envGeo.attributes.position.array
  const uniquePositions = new Set<string>()
  for (let i = 0; i < positions.length; i += 3) {
    const x = Math.round(positions[i] * 100) / 100
    const y = Math.round(positions[i + 1] * 100) / 100
    const z = Math.round(positions[i + 2] * 100) / 100
    uniquePositions.add(`${x},${y},${z}`)
  }

  Array.from(uniquePositions).slice(0, 20).forEach(pos => {
    const [x, y, z] = pos.split(',').map(Number)
    const spike = new THREE.Mesh(spikeGeo, spikeMat)
    spike.position.set(x * 1.1, y * 1.1, z * 1.1)
    spike.lookAt(0, 0, 0)
    spike.rotateX(Math.PI / 2)
    group.add(spike)
  })

  // RNA inside
  const rnaMat = new THREE.MeshStandardMaterial({
    color: 0x8b5cf6,
    roughness: 0.4,
    emissive: 0x8b5cf6,
    emissiveIntensity: 0.2,
  })
  const rna = new THREE.Mesh(new THREE.SphereGeometry(0.15, detail, detail), rnaMat)
  group.add(rna)

  return group
}

function createAmoeba(detail: number) {
  const group = new THREE.Group()

  // Irregular shape - blob with pseudopods
  const mat = new THREE.MeshStandardMaterial({
    color: 0x22c55e,
    roughness: 0.6,
    metalness: 0,
    transparent: true,
    opacity: 0.6,
  })

  // Main body
  const bodyGeo = new THREE.SphereGeometry(0.8, detail, detail)
  // Distort vertices for amoeba shape
  const body = new THREE.Mesh(bodyGeo, mat)
  group.add(body)

  // Pseudopods
  const pseudoMat = new THREE.MeshStandardMaterial({
    color: 0x22c55e,
    roughness: 0.6,
    transparent: true,
    opacity: 0.5,
  })
  for (let i = 0; i < 5; i++) {
    const pseudo = new THREE.Mesh(new THREE.CapsuleGeometry(0.15, 0.8, 4, detail), pseudoMat)
    const angle = (i / 5) * Math.PI * 2
    pseudo.position.set(Math.cos(angle) * 0.9, Math.sin(angle) * 0.3, 0)
    pseudo.lookAt(Math.cos(angle) * 1.7, Math.sin(angle) * 0.6, 0)
    pseudo.rotateX(Math.PI / 2)
    group.add(pseudo)
  }

  // Nucleus
  const nucMat = new THREE.MeshStandardMaterial({
    color: 0x166534,
    roughness: 0.4,
    emissive: 0x166534,
    emissiveIntensity: 0.1,
  })
  const nucleus = new THREE.Mesh(new THREE.SphereGeometry(0.2, detail, detail), nucMat)
  nucleus.position.set(0, 0, 0)
  group.add(nucleus)

  // Contractile vacuole
  const vacMat = new THREE.MeshPhysicalMaterial({
    color: 0xbae6fd,
    transmission: 0.9,
    opacity: 0.2,
    transparent: true,
    roughness: 0.1,
  })
  const vacuole = new THREE.Mesh(new THREE.SphereGeometry(0.15, detail, detail), vacMat)
  vacuole.position.set(-0.4, 0.3, 0)
  group.add(vacuole)

  // Food vacuoles
  const foodMat = new THREE.MeshStandardMaterial({ color: 0x84cc16, roughness: 0.5 })
  for (let i = 0; i < 3; i++) {
    const fv = new THREE.Mesh(new THREE.SphereGeometry(0.08, detail, detail), foodMat)
    fv.position.set((Math.random() - 0.5) * 0.6, (Math.random() - 0.5) * 0.6, (Math.random() - 0.5) * 0.6)
    group.add(fv)
  }

  return group
}

function createParamecium(detail: number) {
  const group = new THREE.Group()

  // Slipper shape
  const mat = new THREE.MeshStandardMaterial({
    color: 0x16a34a,
    roughness: 0.5,
    metalness: 0,
    transparent: true,
    opacity: 0.5,
  })

  // Main body - elongated
  const bodyGeo = new THREE.CapsuleGeometry(0.4, 1.8, 8, detail)
  const body = new THREE.Mesh(bodyGeo, mat)
  group.add(body)

  // Cilia (tiny hairs)
  const ciliaMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.6 })
  for (let i = 0; i < 50; i++) {
    const cilium = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.05, 3), ciliaMat)
    const angle = Math.random() * Math.PI * 2
    const height = -0.9 + Math.random() * 1.8
    cilium.position.set(Math.cos(angle) * 0.42, height, Math.sin(angle) * 0.42)
    cilium.lookAt(0, height, 0)
    cilium.rotateX(Math.PI / 2)
    group.add(cilium)
  }

  // Oral groove
  const grooveGeo = new THREE.BoxGeometry(0.1, 1.2, 0.3)
  const grooveMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.5 })
  const groove = new THREE.Mesh(grooveGeo, grooveMat)
  groove.position.set(0.45, 0, 0)
  group.add(groove)

  // Macronucleus
  const macroMat = new THREE.MeshStandardMaterial({
    color: 0x14532d,
    roughness: 0.4,
    emissive: 0x14532d,
    emissiveIntensity: 0.1,
  })
  const macro = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.4, 4, detail), macroMat)
  macro.position.set(-0.2, 0, 0)
  group.add(macro)

  // Micronucleus
  const micro = new THREE.Mesh(new THREE.SphereGeometry(0.06, detail, detail), macroMat)
  micro.position.set(-0.2, 0.3, 0.2)
  group.add(micro)

  // Contractile vacuoles
  const vacMat = new THREE.MeshPhysicalMaterial({
    color: 0xbae6fd,
    transmission: 0.9,
    opacity: 0.3,
    transparent: true,
    roughness: 0.1,
  })
  for (let i = 0; i < 2; i++) {
    const vac = new THREE.Mesh(new THREE.SphereGeometry(0.12, detail, detail), vacMat)
    vac.position.set(i === 0 ? -0.6 : 0.6, i === 0 ? -0.5 : 0.5, 0)
    group.add(vac)
  }

  return group
}

function createYeast(detail: number) {
  const group = new THREE.Group()

  const mat = new THREE.MeshStandardMaterial({
    color: 0xf97316,
    roughness: 0.5,
    metalness: 0.1,
  })

  // Parent cell
  const parent = new THREE.Mesh(new THREE.SphereGeometry(0.5, detail, detail), mat)
  group.add(parent)

  // Cell wall
  const wallMat = new THREE.MeshPhysicalMaterial({
    color: 0xeab308,
    transmission: 0.8,
    opacity: 0.2,
    transparent: true,
    roughness: 0.2,
  })
  const wall = new THREE.Mesh(new THREE.SphereGeometry(0.52, detail, detail), wallMat)
  group.add(wall)

  // Bud (daughter cell)
  const bud = new THREE.Mesh(new THREE.SphereGeometry(0.25, detail, detail), mat)
  bud.position.set(0.55, 0.3, 0)
  group.add(bud)

  const budWall = new THREE.Mesh(new THREE.SphereGeometry(0.27, detail, detail), wallMat)
  budWall.position.copy(bud.position)
  group.add(budWall)

  // Bud neck
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.2, 8), mat)
  neck.position.set(0.35, 0.15, 0)
  group.add(neck)

  // Nuclei
  const nucMat = new THREE.MeshStandardMaterial({
    color: 0x9a3412,
    roughness: 0.4,
    emissive: 0x9a3412,
    emissiveIntensity: 0.1,
  })
  const parentNuc = new THREE.Mesh(new THREE.SphereGeometry(0.12, detail, detail), nucMat)
  parentNuc.position.set(0, 0, 0)
  group.add(parentNuc)

  const budNuc = new THREE.Mesh(new THREE.SphereGeometry(0.08, detail, detail), nucMat)
  budNuc.position.copy(bud.position)
  group.add(budNuc)

  // Mitochondria
  const mitoMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.4 })
  for (let i = 0; i < 5; i++) {
    const m = new THREE.Mesh(new THREE.CapsuleGeometry(0.03, 0.1, 4, detail), mitoMat)
    m.position.set((Math.random() - 0.5) * 0.6, (Math.random() - 0.5) * 0.6, (Math.random() - 0.5) * 0.6)
    group.add(m)
  }

  return group
}

function createMold(detail: number) {
  const group = new THREE.Group()

  const mat = new THREE.MeshStandardMaterial({
    color: 0x8b5cf6,
    roughness: 0.5,
    metalness: 0.1,
  })

  // Hyphae (branching tubes)
  for (let i = 0; i < 6; i++) {
    const hypha = createHypha(detail, mat)
    hypha.position.set((Math.random() - 0.5) * 2, (Math.random() - 0.5) * 1, (Math.random() - 0.5) * 2)
    hypha.rotation.y = Math.random() * Math.PI * 2
    group.add(hypha)
  }

  // Conidiophores (spore-bearing structures)
  const conidioMat = new THREE.MeshStandardMaterial({
    color: 0x7c3aed,
    roughness: 0.4,
    emissive: 0x7c3aed,
    emissiveIntensity: 0.1,
  })
  for (let i = 0; i < 3; i++) {
    const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.8, 8), conidioMat)
    stalk.position.set((i - 1) * 1.2, 0.5, 0)
    group.add(stalk)

    // Vesicle at top
    const vesicle = new THREE.Mesh(new THREE.SphereGeometry(0.08, detail, detail), conidioMat)
    vesicle.position.set((i - 1) * 1.2, 0.9, 0)
    group.add(vesicle)

    // Spores (conidia)
    const sporeMat = new THREE.MeshStandardMaterial({ color: 0xa855f7, roughness: 0.5 })
    for (let j = 0; j < 8; j++) {
      const spore = new THREE.Mesh(new THREE.SphereGeometry(0.04, detail, detail), sporeMat)
      const angle = (j / 8) * Math.PI * 2
      spore.position.set(
        (i - 1) * 1.2 + Math.cos(angle) * 0.15,
        0.95,
        Math.sin(angle) * 0.15
      )
      group.add(spore)
    }
  }

  // Septa (cross-walls) visible on hyphae
  const septaMat = new THREE.MeshStandardMaterial({ color: 0x5b21b6, roughness: 0.4 })
  for (let i = 0; i < 10; i++) {
    const sept = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.02, 8), septaMat)
    sept.position.set((Math.random() - 0.5) * 2, Math.random() * 1 - 0.5, (Math.random() - 0.5) * 2)
    group.add(sept)
  }

  return group
}

function createHypha(_detail: number, material: THREE.Material) {
  const group = new THREE.Group()

  // Main tube
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2, 8), material)
  tube.position.set(0, 1, 0)
  group.add(tube)

  // Branches
  for (let i = 0; i < 3; i++) {
    const branch = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1, 8), material)
    branch.position.set(
      (Math.random() - 0.5) * 0.5,
      0.5 + Math.random() * 1,
      (Math.random() - 0.5) * 0.5
    )
    branch.rotation.set(Math.random() * 0.5, Math.random() * Math.PI * 2, Math.random() * 0.5)
    group.add(branch)
  }

  return group
}

import { createLazyIsland } from '../3d/Island'
export const LazyMicroorganismIsland = createLazyIsland(() => import('./MicroorganismIsland').then(m => ({ default: m.MicroorganismIsland })) as Promise<{ default: React.ComponentType<any> }>, undefined, 'MicroorganismIsland')