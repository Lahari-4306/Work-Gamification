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

interface EcosystemIslandProps {
  onElementClick?: (name: string, position: THREE.Vector3, info: string, type: string) => void
  className?: string
}

export function EcosystemIsland({
  onElementClick,
  className = '',
}: EcosystemIslandProps) {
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
      <EcosystemScene
        particleCount={particleCount}
        geometryDetail={geometryDetail}
        onElementClick={onElementClick}
        reducedMotion={reducedMotion}
      />
    </CanvasWrapper>
  )
}

function EcosystemScene({
  particleCount,
  geometryDetail,
  onElementClick,
  reducedMotion,
}: {
  particleCount: number
  geometryDetail: number
  onElementClick?: (name: string, position: THREE.Vector3, info: string, type: string) => void
  reducedMotion: boolean
}) {
  const { camera, scene, gl } = useThree()
  const [selectedElement, setSelectedElement] = useState<{ name: string; position: THREE.Vector3; info: string; type: string } | null>(null)
  const elementRefs = useRef<Map<string, THREE.Group>>(new Map())
  const [viewLayer, setViewLayer] = useState<'overview' | 'canopy' | 'understory' | 'forest-floor' | 'soil' | 'water'>('overview')

  // Initial camera
  useEffect(() => {
    camera.position.set(0, 5, 12)
    camera.lookAt(0, 0, 0)
  }, [camera])

  // Create ecosystem
  const ecosystem = useMemo(() => {
    const group = new THREE.Group()

    // Ground plane
    const groundGeo = new THREE.CircleGeometry(20, 64)
    const groundMat = new THREE.MeshStandardMaterial({
      color: 0x3f6212,
      roughness: 0.9,
      metalness: 0,
    })
    const ground = new THREE.Mesh(groundGeo, groundMat)
    ground.rotation.x = -Math.PI / 2
    ground.position.y = -0.1
    group.add(ground)

    // Water body
    const waterGeo = new THREE.CircleGeometry(5, 32)
    const waterMat = new THREE.MeshPhysicalMaterial({
      color: 0x0ea5e9,
      transmission: 0.9,
      opacity: 0.3,
      transparent: true,
      roughness: 0.1,
      metalness: 0,
    })
    const water = new THREE.Mesh(waterGeo, waterMat)
    water.rotation.x = -Math.PI / 2
    water.position.set(8, -0.05, -3)
    group.add(water)

    // Large trees (canopy)
    for (let i = 0; i < 8; i++) {
      const angle = (i / 8) * Math.PI * 2 + Math.random() * 0.3
      const r = 6 + Math.random() * 4
      const tree = createLargeTree(geometryDetail)
      tree.position.set(Math.cos(angle) * r, 0, Math.sin(angle) * r)
      tree.scale.setScalar(0.8 + Math.random() * 0.4)
      group.add(tree)
    }

    // Medium trees (understory)
    for (let i = 0; i < 12; i++) {
      const angle = Math.random() * Math.PI * 2
      const r = 3 + Math.random() * 8
      const tree = createMediumTree(geometryDetail)
      tree.position.set(Math.cos(angle) * r, 0, Math.sin(angle) * r)
      tree.scale.setScalar(0.5 + Math.random() * 0.3)
      group.add(tree)
    }

    // Bushes and shrubs
    for (let i = 0; i < 20; i++) {
      const angle = Math.random() * Math.PI * 2
      const r = 2 + Math.random() * 10
      const bush = createBush(geometryDetail)
      bush.position.set(Math.cos(angle) * r, 0, Math.sin(angle) * r)
      bush.scale.setScalar(0.3 + Math.random() * 0.3)
      group.add(bush)
    }

    // Ground cover plants
    for (let i = 0; i < 30; i++) {
      const angle = Math.random() * Math.PI * 2
      const r = 1 + Math.random() * 10
      const plant = createGroundPlant(geometryDetail)
      plant.position.set(Math.cos(angle) * r, 0, Math.sin(angle) * r)
      plant.scale.setScalar(0.2 + Math.random() * 0.2)
      group.add(plant)
    }

    // Fallen logs
    for (let i = 0; i < 4; i++) {
      const log = createFallenLog(geometryDetail)
      const angle = Math.random() * Math.PI * 2
      const r = 4 + Math.random() * 6
      log.position.set(Math.cos(angle) * r, 0.1, Math.sin(angle) * r)
      log.rotation.y = Math.random() * Math.PI * 2
      group.add(log)
    }

    // Rocks
    for (let i = 0; i < 8; i++) {
      const rock = createRock(geometryDetail)
      const angle = Math.random() * Math.PI * 2
      const r = 2 + Math.random() * 10
      rock.position.set(Math.cos(angle) * r, 0.1, Math.sin(angle) * r)
      rock.scale.setScalar(0.3 + Math.random() * 0.5)
      group.add(rock)
    }

    return group
  }, [geometryDetail])

  // Create animals/interactive elements
  useEffect(() => {
    const elements = [
      // Canopy layer
      { layer: 'canopy', name: 'Canopy Trees', info: 'Uppermost layer of forest. Tall trees form continuous canopy. Captures most sunlight. Home to birds, monkeys, epiphytes.', pos: new THREE.Vector3(-5, 8, -3), type: 'tree' },
      { layer: 'canopy', name: 'Harpy Eagle', info: 'Apex predator of canopy. Hunts monkeys, sloths. Wingspan up to 2m. Requires large territory. Indicator of ecosystem health.', pos: new THREE.Vector3(-3, 10, -4), type: 'bird', creature: 'bird' as const },
      { layer: 'canopy', name: 'Howler Monkey', info: 'Loudest land animal. Howls heard 5km away. Folivore (leaf eater). Prehensile tail acts as 5th limb. Live in troops.', pos: new THREE.Vector3(-6, 7, -2), type: 'mammal', creature: 'mammal' as const },
      { layer: 'canopy', name: 'Epiphytes (Orchids)', info: 'Plants growing on other plants. Not parasites - get nutrients from air/rain. 10% of all plant species. Diverse microhabitats.', pos: new THREE.Vector3(-4, 9, -3), type: 'plant' },

      // Understory
      { layer: 'understory', name: 'Understory Trees', info: 'Shade-tolerant trees 10-20m tall. Large leaves to capture filtered light. Fruits attract seed dispersers.', pos: new THREE.Vector3(3, 5, 4), type: 'tree' },
      { layer: 'understory', name: 'Jaguar', info: 'Largest cat in Americas. Ambush predator. Swims well. Territorial. Keystone species - controls herbivore populations.', pos: new THREE.Vector3(2, 1, 5), type: 'mammal', creature: 'mammal' as const },
      { layer: 'understory', name: 'Poison Dart Frog', info: 'Bright colors warn predators. Toxicity from diet (ants, mites). Some used by indigenous hunters. Parental care - carry tadpoles.', pos: new THREE.Vector3(4, 0.5, 3), type: 'amphibian', creature: 'early' as const },

      // Forest floor
      { layer: 'forest-floor', name: 'Leaf Litter', info: 'Decomposing leaves and wood. Habitat for invertebrates. Fungi/bacteria break down matter. Nutrient recycling zone.', pos: new THREE.Vector3(-2, 0.2, 2), type: 'decomposer' },
      { layer: 'forest-floor', name: 'Leafcutter Ants', info: 'Cut leaves to farm fungus. Fungus is their only food. Complex agriculture. Colonies up to 8 million. Major herbivores.', pos: new THREE.Vector3(-1, 0.3, 3), type: 'insect', creature: 'early' as const },
      { layer: 'forest-floor', name: 'Tapir', info: 'Largest land mammal in S. America. Seed disperser - "gardener of forest". Eats fruits, defecates seeds far away. Nocturnal.', pos: new THREE.Vector3(-3, 1, 1), type: 'mammal', creature: 'mammal' as const },

      // Soil
      { layer: 'soil', name: 'Earthworms', info: 'Ecosystem engineers. Aerate soil, mix organic matter. Castings enrich soil. Can move 10-20 tons soil/hectare/year.', pos: new THREE.Vector3(5, -0.5, -2), type: 'decomposer' },
      { layer: 'soil', name: 'Mycorrhizal Fungi', info: 'Symbiotic with plant roots. Exchange nutrients for carbon. Connect trees in "Wood Wide Web". 90% of plants have partners.', pos: new THREE.Vector3(6, -0.5, -1), type: 'fungi', creature: 'fungi-mold' as const },
      { layer: 'soil', name: 'Nematodes', info: 'Microscopic roundworms. Most abundant animals on Earth. Bacterivores, fungivores, predators. Key in nutrient cycling.', pos: new THREE.Vector3(4, -0.5, -3), type: 'decomposer' },

      // Water
      { layer: 'water', name: 'Freshwater Fish', info: 'Diverse fish in forest streams. Many endemic species. Food for birds, otters. Indicate water quality.', pos: new THREE.Vector3(8, -0.5, -3), type: 'fish', creature: 'fish' as const },
      { layer: 'water', name: 'Dragonfly Nymphs', info: 'Aquatic larvae (1-5 years). Voracious predators. Extendable jaw (labium). Emerge as adults to fly.', pos: new THREE.Vector3(9, -0.3, -4), type: 'insect', creature: 'early' as const },
      { layer: 'water', name: 'Aquatic Plants', info: 'Submerged and floating plants. Oxygenate water. Habitat for invertebrates. Filter pollutants. Base of aquatic food web.', pos: new THREE.Vector3(7, -0.2, -2), type: 'plant' },
    ]

    elements.forEach(e => {
      let element: THREE.Group

      if (e.creature) {
        element = createSimpleCreature(e.creature, geometryDetail)
        element.scale.setScalar(0.5)
      } else {
        element = createMarker(geometryDetail)
      }

      element.position.copy(e.pos)
      element.userData = { name: e.name, info: e.info, type: e.type, layer: e.layer }
      scene.add(element)
      elementRefs.current.set(`${e.layer}-${e.name}`, element)
    })

    return () => {
      elementRefs.current.forEach(group => {
        scene.remove(group)
        group.traverse(child => {
          if (child instanceof THREE.Mesh) {
            child.geometry?.dispose()
            if (Array.isArray(child.material)) child.material.forEach(m => m.dispose())
            else child.material?.dispose()
          }
        })
      })
      elementRefs.current.clear()
    }
  }, [scene, geometryDetail])

  // Scroll camera movement - descend through forest layers
  useFrame(() => {
    if (reducedMotion) return
    const scrollY = window.scrollY
    const maxScroll = document.documentElement.scrollHeight - window.innerHeight
    const progress = Math.min(scrollY / maxScroll, 1)

    if (progress < 0.15) {
      // Overview
      setViewLayer('overview')
      const angle = progress * Math.PI * 4
      camera.position.x = Math.sin(angle) * 12
      camera.position.z = Math.cos(angle) * 12
      camera.position.y = 5 + Math.sin(progress * Math.PI * 6) * 2
      camera.lookAt(0, 2, 0)
    } else if (progress < 0.3) {
      // Canopy
      setViewLayer('canopy')
      const localProgress = (progress - 0.15) / 0.15
      camera.position.x = THREE.MathUtils.lerp(Math.sin(Math.PI * 0.6) * 12, -4, localProgress)
      camera.position.z = THREE.MathUtils.lerp(Math.cos(Math.PI * 0.6) * 12, -3, localProgress)
      camera.position.y = THREE.MathUtils.lerp(5 + Math.sin(Math.PI * 0.9) * 2, 9, localProgress)
      camera.lookAt(-4, 8, -3)
    } else if (progress < 0.45) {
      // Understory
      setViewLayer('understory')
      const localProgress = (progress - 0.3) / 0.15
      camera.position.x = THREE.MathUtils.lerp(-4, 3, localProgress)
      camera.position.z = THREE.MathUtils.lerp(-3, 4, localProgress)
      camera.position.y = THREE.MathUtils.lerp(9, 4, localProgress)
      camera.lookAt(3, 3, 4)
    } else if (progress < 0.6) {
      // Forest floor
      setViewLayer('forest-floor')
      const localProgress = (progress - 0.45) / 0.15
      camera.position.x = THREE.MathUtils.lerp(3, -2, localProgress)
      camera.position.z = THREE.MathUtils.lerp(4, 2, localProgress)
      camera.position.y = THREE.MathUtils.lerp(4, 1.5, localProgress)
      camera.lookAt(-2, 0.5, 2)
    } else if (progress < 0.75) {
      // Soil
      setViewLayer('soil')
      const localProgress = (progress - 0.6) / 0.15
      camera.position.x = THREE.MathUtils.lerp(-2, 5.5, localProgress)
      camera.position.z = THREE.MathUtils.lerp(2, -2, localProgress)
      camera.position.y = THREE.MathUtils.lerp(1.5, 0, localProgress)
      camera.lookAt(5.5, -0.5, -2)
    } else {
      // Water
      setViewLayer('water')
      const localProgress = (progress - 0.75) / 0.25
      camera.position.x = THREE.MathUtils.lerp(5.5, 8, localProgress)
      camera.position.z = THREE.MathUtils.lerp(-2, -3, localProgress)
      camera.position.y = THREE.MathUtils.lerp(0, 0.5, localProgress)
      camera.lookAt(8, -0.5, -3)
    }
  })

  // Raycasting for element interaction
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
      elementRefs.current.forEach(obj => objects.push(obj))
      // Also include ecosystem elements
      ecosystem.traverse(obj => {
        if (obj instanceof THREE.Mesh && obj.userData.name) {
          objects.push(obj)
        }
      })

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
      elementRefs.current.forEach(obj => objects.push(obj))
      ecosystem.traverse(obj => {
        if (obj instanceof THREE.Mesh && obj.userData.name) {
          objects.push(obj)
        }
      })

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
          setSelectedElement({
            name: parent.userData.name,
            position: worldPos,
            info: parent.userData.info,
            type: parent.userData.type,
          })
          onElementClick?.(parent.userData.name, worldPos, parent.userData.info, parent.userData.type)
        }
      }
    }

    gl.domElement.addEventListener('pointermove', handlePointerMove)
    gl.domElement.addEventListener('click', handleClick)

    return () => {
      gl.domElement.removeEventListener('pointermove', handlePointerMove)
      gl.domElement.removeEventListener('click', handleClick)
    }
  }, [camera, gl, onElementClick, ecosystem])

  // Labels for visible elements
  const labels = useMemo(() => {
    const lbls: Array<{ id: string; text: string; position: THREE.Vector3; color: number }> = []
    elementRefs.current.forEach((obj, id) => {
      if (obj.userData.name && (obj.userData.layer === viewLayer || viewLayer === 'overview')) {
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
  }, [viewLayer, ecosystem])

  return (
    <>
      {/* Lights - forest lighting */}
      <ambientLight intensity={0.4} color="#8fbc8f" />
      <directionalLight
        position={[10, 20, 10]}
        intensity={1.2}
        color="#f5f5dc"
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-near={0.1}
        shadow-camera-far={50}
        shadow-camera-left={-20}
        shadow-camera-right={20}
        shadow-camera-top={20}
        shadow-camera-bottom={-20}
      />
      <directionalLight position={[-5, 10, -5]} intensity={0.3} color="#8fbc8f" />
      <hemisphereLight groundColor="#2d5a1a" color="#e8f5e9" intensity={0.4} />

      {/* Ecosystem environment */}
      <primitive object={ecosystem} />

      {/* Interactive elements */}
      {Array.from(elementRefs.current.values()).map((group, i) => (
        <primitive key={i} object={group} />
      ))}

      {/* Ambient particles - pollen, spores, dust */}
      <ParticleField
        count={particleCount}
        radius={25}
        color={0xfef08a}
        size={0.04}
        speed={0.3}
      />

      {/* Floating shapes - spores, seeds */}
      <FloatingShapes
        radius={20}
        count={15}
        shapes={['sphere', 'tetrahedron']}
      />

      {/* Sun rays (god rays) - simplified as cones */}
      <group>
        {[0, 1, 2].map(i => (
          <mesh key={i} position={[(i - 1) * 5, 10, -2]} rotation={[-Math.PI / 2, 0, 0]}>
            <coneGeometry args={[0.1, 15, 8, 1, true]} />
            <meshStandardMaterial
              color="#fff8e1"
              transparent
              opacity={0.03}
              side={THREE.DoubleSide}
            />
          </mesh>
        ))}
      </group>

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

      {/* Selected element info */}
      {selectedElement && (
        <HTMLLabel
          text={`${selectedElement.name}`}
          position={selectedElement.position.clone().add(new THREE.Vector3(0, 2, 0))}
          color="#1e293b"
          className="text-sm font-medium px-3 py-2 bg-white/90 rounded-lg shadow-lg"
          offset={{ x: 0, y: -50 }}
        />
      )}

      {/* Current layer indicator */}
      <HTMLLabel
        text={`Layer: ${viewLayer.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ')}`}
        position={new THREE.Vector3(0, 12, 0)}
        color="#1e293b"
        className="text-sm font-semibold px-4 py-2 bg-white/90 rounded-lg shadow-lg"
        offset={{ x: 0, y: -20 }}
      />

      <MouseParallax enabled={!reducedMotion} intensity={0.1} smoothing={0.03} />
    </>
  )
}

// Ecosystem element creation functions
function createLargeTree(detail: number) {
  const group = new THREE.Group()

  // Trunk
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x3e2723, roughness: 0.9 })
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 1, 12, 8), trunkMat)
  trunk.position.y = 6
  group.add(trunk)

  // Bark texture - vertical ridges
  const barkMat = new THREE.MeshStandardMaterial({ color: 0x2e1a15, roughness: 0.9 })
  for (let i = 0; i < 8; i++) {
    const ridge = new THREE.Mesh(new THREE.BoxGeometry(0.05, 12, 0.1), barkMat)
    const angle = (i / 8) * Math.PI * 2
    ridge.position.set(Math.cos(angle) * 0.8, 6, Math.sin(angle) * 0.8)
    ridge.rotation.y = angle
    group.add(ridge)
  }

  // Branches
  const branchMat = new THREE.MeshStandardMaterial({ color: 0x4e342e, roughness: 0.8 })
  for (let i = 0; i < 5; i++) {
    const branch = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.3, 4, 6), branchMat)
    const angle = (i / 5) * Math.PI * 2 + Math.random() * 0.5
    branch.position.set(
      Math.cos(angle) * 0.8,
      8 + i * 0.8,
      Math.sin(angle) * 0.8
    )
    branch.rotation.set(Math.random() * 0.5, angle, Math.random() * 0.3)
    group.add(branch)
  }

  // Canopy (multiple cloud-like clusters)
  const leafMat = new THREE.MeshStandardMaterial({
    color: 0x1b5e20,
    roughness: 0.8,
    metalness: 0,
  })

  for (let i = 0; i < 8; i++) {
    const cluster = new THREE.Mesh(new THREE.SphereGeometry(1.5 + Math.random(), detail, detail), leafMat)
    cluster.position.set(
      (Math.random() - 0.5) * 3,
      12 + Math.random() * 3,
      (Math.random() - 0.5) * 3
    )
    cluster.scale.set(1, 0.7, 1)
    group.add(cluster)
  }

  // Epiphytes on branches
  const epiMat = new THREE.MeshStandardMaterial({ color: 0xf48fb1, roughness: 0.6 })
  for (let i = 0; i < 10; i++) {
    const epi = new THREE.Mesh(new THREE.SphereGeometry(0.15, detail, detail), epiMat)
    epi.position.set(
      (Math.random() - 0.5) * 2,
      8 + Math.random() * 4,
      (Math.random() - 0.5) * 2
    )
    group.add(epi)
  }

  return group
}

function createMediumTree(detail: number) {
  const group = new THREE.Group()

  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x4e342e, roughness: 0.9 })
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.4, 8, 8), trunkMat)
  trunk.position.y = 4
  group.add(trunk)

  const leafMat = new THREE.MeshStandardMaterial({ color: 0x2e7d32, roughness: 0.8 })
  for (let i = 0; i < 5; i++) {
    const leaves = new THREE.Mesh(new THREE.SphereGeometry(1 + Math.random() * 0.5, detail, detail), leafMat)
    leaves.position.set(
      (Math.random() - 0.5) * 2,
      7 + Math.random() * 2,
      (Math.random() - 0.5) * 2
    )
    leaves.scale.set(1, 0.6, 1)
    group.add(leaves)
  }

  return group
}

function createBush(detail: number) {
  const group = new THREE.Group()
  const mat = new THREE.MeshStandardMaterial({ color: 0x388e3c, roughness: 0.8 })

  for (let i = 0; i < 5; i++) {
    const bush = new THREE.Mesh(new THREE.SphereGeometry(0.5 + Math.random() * 0.3, detail, detail), mat)
    bush.position.set(
      (Math.random() - 0.5) * 1.5,
      0.5 + Math.random() * 1,
      (Math.random() - 0.5) * 1.5
    )
    bush.scale.set(1, 0.8, 1)
    group.add(bush)
  }

  return group
}

function createGroundPlant(detail: number) {
  const group = new THREE.Group()
  const mat = new THREE.MeshStandardMaterial({ color: 0x4caf50, roughness: 0.7 })

  // Fern-like fronds
  for (let i = 0; i < 6; i++) {
    const frond = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.6, 6), mat)
    const angle = (i / 6) * Math.PI * 2
    frond.position.set(Math.cos(angle) * 0.2, 0.3, Math.sin(angle) * 0.2)
    frond.rotation.set(-Math.PI / 6, 0, angle)
    group.add(frond)
  }

  // Central rosette
  const center = new THREE.Mesh(new THREE.SphereGeometry(0.15, detail, detail), mat)
  group.add(center)

  return group
}

function createFallenLog(detail: number) {
  const group = new THREE.Group()
  const mat = new THREE.MeshStandardMaterial({ color: 0x2e1a15, roughness: 0.9 })

  const log = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.4, 4, 8), mat)
  log.rotation.z = Math.PI / 2
  group.add(log)

  // Mushrooms on log
  const mushMat = new THREE.MeshStandardMaterial({ color: 0xf5f5f5, roughness: 0.6 })
  for (let i = 0; i < 3; i++) {
    const mush = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.15, 0.2, 8), mushMat)
    mush.position.set(-1.5 + i * 1.5, 0.3, 0.3)
    group.add(mush)

    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.15, 8), mushMat)
    cap.position.set(-1.5 + i * 1.5, 0.4, 0.3)
    group.add(cap)
  }

  // Moss
  const mossMat = new THREE.MeshStandardMaterial({ color: 0x1b5e20, roughness: 0.9 })
  for (let i = 0; i < 10; i++) {
    const moss = new THREE.Mesh(new THREE.SphereGeometry(0.05, detail, detail), mossMat)
    moss.position.set(
      -2 + Math.random() * 4,
      0.35 + Math.random() * 0.1,
      (Math.random() - 0.5) * 0.5
    )
    group.add(moss)
  }

  return group
}

function createRock(detail: number) {
  const group = new THREE.Group()
  const mat = new THREE.MeshStandardMaterial({ color: 0x5d4e37, roughness: 0.9 })

  // Irregular rock shape using icosphere
  const rockGeo = new THREE.IcosahedronGeometry(0.5, 1)
  const positions = rockGeo.attributes.position.array
  for (let i = 0; i < positions.length; i += 3) {
    positions[i] *= 0.8 + Math.random() * 0.4
    positions[i + 1] *= 0.8 + Math.random() * 0.4
    positions[i + 2] *= 0.8 + Math.random() * 0.4
  }
  rockGeo.computeVertexNormals()

  const rock = new THREE.Mesh(rockGeo, mat)
  group.add(rock)

  // Moss on top
  const mossMat = new THREE.MeshStandardMaterial({ color: 0x2e7d32, roughness: 0.9 })
  for (let i = 0; i < 5; i++) {
    const moss = new THREE.Mesh(new THREE.SphereGeometry(0.08, detail, detail), mossMat)
    const pos = new THREE.Vector3()
    const count = rockGeo.attributes.position.count
    const index = Math.floor(Math.random() * count)
    pos.x = rockGeo.attributes.position.getX(index)
    pos.y = rockGeo.attributes.position.getY(index)
    pos.z = rockGeo.attributes.position.getZ(index)
    pos.normalize().multiplyScalar(0.6)
    moss.position.copy(pos)
    group.add(moss)
  }

  return group
}

function createMarker(detail: number) {
  const group = new THREE.Group()
  const mat = new THREE.MeshStandardMaterial({
    color: 0xf97316,
    roughness: 0.4,
    emissive: 0xf97316,
    emissiveIntensity: 0.2,
  })
  const marker = new THREE.Mesh(new THREE.SphereGeometry(0.2, detail, detail), mat)
  group.add(marker)
  return group
}

function createSimpleCreature(type: 'bird' | 'mammal' | 'early' | 'fish' | 'fungi-mold', detail: number) {
  const group = new THREE.Group()

  switch (type) {
    case 'bird':
      return createSimpleBird(detail)
    case 'mammal':
      return createSimpleMammal(detail)
    case 'fish':
      return createSimpleFish(detail)
    case 'early':
      return createSimpleAmphibian(detail)
    case 'fungi-mold':
      return createSimpleFungi(detail)
    default:
      return group
  }
}

function createSimpleBird(detail: number) {
  const group = new THREE.Group()
  const mat = new THREE.MeshStandardMaterial({ color: 0x3e2723, roughness: 0.5 })

  // Body
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.15, 0.5, 4, detail), mat)
  group.add(body)

  // Wings
  const wingMat = new THREE.MeshStandardMaterial({ color: 0x4e342e, roughness: 0.5, transparent: true, opacity: 0.7 })
  for (let i = 0; i < 2; i++) {
    const wing = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.6, 4), wingMat)
    wing.position.set((i === 0 ? -1 : 1) * 0.2, 0, 0)
    wing.rotation.z = (i === 0 ? 1 : -1) * Math.PI / 4
    wing.rotation.x = -Math.PI / 2
    group.add(wing)
  }

  // Head
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.08, detail, detail), mat)
  head.position.set(0, 0.3, -0.25)
  group.add(head)

  // Beak
  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.1, 4), new THREE.MeshStandardMaterial({ color: 0xf97316 }))
  beak.position.set(0, 0.28, -0.33)
  beak.rotation.x = -Math.PI / 2
  group.add(beak)

  return group
}

function createSimpleMammal(detail: number) {
  const group = new THREE.Group()
  const mat = new THREE.MeshStandardMaterial({ color: 0x795548, roughness: 0.6 })

  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.7, 4, detail), mat)
  body.rotation.x = Math.PI / 2
  group.add(body)

  // Legs
  const legMat = new THREE.MeshStandardMaterial({ color: 0x5d4037, roughness: 0.5 })
  const legs = [
    [-0.2, -0.2, -0.3], [0.2, -0.2, -0.3],
    [-0.2, -0.2, 0.3], [0.2, -0.2, 0.3],
  ]
  legs.forEach(([x, y, z]) => {
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 0.3, 4, detail), legMat)
    leg.position.set(x, y, z)
    group.add(leg)
  })

  // Head
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.12, detail, detail), mat)
  head.position.set(0, 0.1, -0.5)
  group.add(head)

  // Ears
  for (let i = 0; i < 2; i++) {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.15, 4), mat)
    ear.position.set((i === 0 ? -1 : 1) * 0.08, 0.18, -0.45)
    ear.rotation.x = Math.PI / 2
    group.add(ear)
  }

  return group
}

function createSimpleFish(detail: number) {
  const group = new THREE.Group()
  const mat = new THREE.MeshStandardMaterial({ color: 0x1565c0, roughness: 0.4, metalness: 0.2 })

  const bodyGeo = new THREE.CapsuleGeometry(0.15, 0.6, 8, detail)
  bodyGeo.scale(1, 0.6, 1.5)
  const body = new THREE.Mesh(bodyGeo, mat)
  group.add(body)

  // Tail
  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.3, 6), mat)
  tail.position.set(0, 0, 0.5)
  tail.rotation.x = Math.PI / 2
  group.add(tail)

  // Fins
  const finMat = new THREE.MeshStandardMaterial({ color: 0x0d47a1, roughness: 0.5, transparent: true, opacity: 0.6 })
  for (let i = 0; i < 2; i++) {
    const fin = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.2, 4), finMat)
    fin.position.set((i === 0 ? -1 : 1) * 0.15, -0.1, 0)
    fin.rotation.z = (i === 0 ? 1 : -1) * Math.PI / 3
    group.add(fin)
  }

  return group
}

function createSimpleAmphibian(detail: number) {
  const group = new THREE.Group()
  const mat = new THREE.MeshStandardMaterial({ color: 0x43a047, roughness: 0.5 })

  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.12, 0.4, 4, detail), mat)
  group.add(body)

  // Legs
  const legMat = new THREE.MeshStandardMaterial({ color: 0x2e7d32, roughness: 0.5 })
  const legs = [
    [-0.15, -0.1, -0.15], [0.15, -0.1, -0.15],
    [-0.15, -0.1, 0.15], [0.15, -0.1, 0.15],
  ]
  legs.forEach(([x, y, z]) => {
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.04, 0.2, 4, detail), legMat)
    leg.position.set(x, y, z)
    group.add(leg)
  })

  // Head
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.08, detail, detail), mat)
  head.position.set(0, 0.05, -0.25)
  group.add(head)

  // Eyes
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0xf97316, emissive: 0xf97316, emissiveIntensity: 0.3 })
  for (let i = 0; i < 2; i++) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.03, detail, detail), eyeMat)
    eye.position.set((i === 0 ? -1 : 1) * 0.04, 0.08, -0.28)
    group.add(eye)
  }

  return group
}

function createSimpleFungi(_detail: number) {
  const group = new THREE.Group()
  const mat = new THREE.MeshStandardMaterial({ color: 0xab47bc, roughness: 0.5 })

  // Mycelium network
  for (let i = 0; i < 8; i++) {
    const hypha = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.5, 6), mat)
    hypha.position.set(
      (Math.random() - 0.5) * 2,
      -0.1,
      (Math.random() - 0.5) * 2
    )
    hypha.rotation.set(Math.random() * 0.5, Math.random() * Math.PI * 2, Math.random() * 0.5)
    group.add(hypha)
  }

  // Mushroom fruiting bodies
  for (let i = 0; i < 3; i++) {
    const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.3, 8), mat)
    stalk.position.set((Math.random() - 0.5) * 1.5, 0.15, (Math.random() - 0.5) * 1.5)
    group.add(stalk)

    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.15, 8), mat)
    cap.position.copy(stalk.position)
    cap.position.y += 0.22
    group.add(cap)
  }

  return group
}

import { createLazyIsland } from '../3d/Island'
export const LazyEcosystemIsland = createLazyIsland(() => import('./EcosystemIsland').then(m => ({ default: m.EcosystemIsland })) as Promise<{ default: React.ComponentType<any> }>, undefined, 'EcosystemIsland')