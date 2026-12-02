'use client'

import { useRef, useEffect, useMemo } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { createOrganelleGeometry, MATERIAL_PRESETS, COLORS } from '../../utils'
import { useQuality, useReducedMotion } from '../../hooks'
import { OrganelleData } from '../../data/cells'

interface OrganelleProps {
  data: OrganelleData
  scale?: number
  position?: THREE.Vector3
  onClick?: (data: OrganelleData, event: THREE.Intersection) => void
  onHover?: (data: OrganelleData | null) => void
  isHighlighted?: boolean
}

export function Organelle({
  data,
  scale = 1,
  position = new THREE.Vector3(0, 0, 0),
  onClick,
  onHover,
  isHighlighted = false,
}: OrganelleProps) {
  const { geometryDetail } = useQuality()
  const reducedMotion = useReducedMotion()
  const { camera, raycaster, mouse, gl } = useThree()
  const meshRef = useRef<THREE.Mesh | null>(null)
  const groupRef = useRef<THREE.Group>(null)
  const hoverRef = useRef(false)

  // Create geometry and material
  const { geometry, material } = useMemo(() => {
    const geom = createOrganelleGeometry(data.id, geometryDetail)
    const mat = MATERIAL_PRESETS[data.id as keyof typeof MATERIAL_PRESETS]?.clone() || new THREE.MeshStandardMaterial({
      color: data.color,
      roughness: 0.5,
      metalness: 0.1,
    })
    return { geometry: geom, material: mat }
  }, [data.id, geometryDetail])

  // Initialize mesh
  useEffect(() => {
    if (!meshRef.current) {
      const mesh = new THREE.Mesh(geometry, material)
      mesh.position.copy(position)
      mesh.scale.setScalar(scale)
      mesh.userData = { organelleData: data }
      meshRef.current = mesh
      groupRef.current?.add(mesh)
    }
    return () => {
      if (meshRef.current && groupRef.current) {
        groupRef.current.remove(meshRef.current)
      }
    }
  }, [geometry, material, position, scale, data])

  // Highlight effect
  useFrame(() => {
    if (!meshRef.current) return

    const mesh = meshRef.current
    const targetEmissive = isHighlighted ? 0.3 : 0
    const targetScale = isHighlighted ? 1.1 : 1

    if (mesh.material instanceof THREE.MeshStandardMaterial) {
      mesh.material.emissiveIntensity = THREE.MathUtils.lerp(
        mesh.material.emissiveIntensity,
        targetEmissive,
        0.1
      )
    }

    mesh.scale.setScalar(THREE.MathUtils.lerp(mesh.scale.x, targetScale, 0.1))
  })

  // Mouse interaction
  useEffect(() => {
    const handlePointerMove = (event: MouseEvent) => {
      const rect = gl.domElement.getBoundingClientRect()
      mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1
      mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1

      raycaster.setFromCamera(mouse, camera)
      const intersects = raycaster.intersectObject(meshRef.current!, true)

      if (intersects.length > 0 && !hoverRef.current) {
        hoverRef.current = true
        onHover?.(data)
        if (meshRef.current?.material instanceof THREE.MeshStandardMaterial) {
          meshRef.current.material.emissiveIntensity = 0.2
        }
      } else if (intersects.length === 0 && hoverRef.current) {
        hoverRef.current = false
        onHover?.(null)
        if (meshRef.current?.material instanceof THREE.MeshStandardMaterial && !isHighlighted) {
          meshRef.current.material.emissiveIntensity = 0
        }
      }
    }

    const handleClick = (event: MouseEvent) => {
      const rect = gl.domElement.getBoundingClientRect()
      mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1
      mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1

      raycaster.setFromCamera(mouse, camera)
      const intersects = raycaster.intersectObject(meshRef.current!, true)

      if (intersects.length > 0) {
        onClick?.(data, intersects[0])
      }
    }

    gl.domElement.addEventListener('pointermove', handlePointerMove)
    gl.domElement.addEventListener('click', handleClick)

    return () => {
      gl.domElement.removeEventListener('pointermove', handlePointerMove)
      gl.domElement.removeEventListener('click', handleClick)
    }
  }, [camera, raycaster, mouse, gl, data, onClick, onHover, isHighlighted])

  // Animation
  useFrame(() => {
    if (reducedMotion || !meshRef.current) return

    const mesh = meshRef.current
    const time = performance.now() * 0.001

    // Gentle floating and rotation based on organelle type
    switch (data.id) {
      case 'mitochondria':
        mesh.rotation.y += 0.002
        mesh.position.y = position.y + Math.sin(time * 1.5) * 0.05
        break
      case 'ribosomes':
        mesh.rotation.x += 0.003
        mesh.rotation.z += 0.002
        break
      case 'golgi':
        mesh.rotation.y += 0.001
        break
      case 'er':
        mesh.rotation.x += 0.001
        break
      case 'chloroplasts':
        mesh.rotation.y += 0.0015
        break
      default:
        mesh.rotation.y += 0.001
    }
  })

  // Cleanup
  useEffect(() => {
    return () => {
      geometry.dispose()
      if (material instanceof THREE.Material) material.dispose()
    }
  }, [geometry, material])

  return <group ref={groupRef} />
}

// Cell membrane as a transparent sphere
interface CellMembraneProps {
  radius: number
  opacity?: number
}

export function CellMembrane({ radius = 3, opacity = 0.1 }: CellMembraneProps) {
  const { geometryDetail } = useQuality()
  const reducedMotion = useReducedMotion()
  const membraneRef = useRef<THREE.Mesh>(null)

  const geometry = useMemo(() => new THREE.SphereGeometry(radius, geometryDetail, geometryDetail), [radius, geometryDetail])
  const material = useMemo(() => new THREE.MeshPhysicalMaterial({
    color: COLORS.accent,
    transmission: 0.9,
    opacity,
    transparent: true,
    roughness: 0.1,
    metalness: 0,
    ior: 1.33,
    thickness: 0.5,
    side: THREE.DoubleSide,
  }), [opacity])

  useEffect(() => {
    if (membraneRef.current) {
      membraneRef.current.geometry = geometry
      membraneRef.current.material = material
    }
  }, [geometry, material])

  useFrame((_, delta) => {
    if (reducedMotion || !membraneRef.current) return
    membraneRef.current.rotation.y += delta * 0.0002
    membraneRef.current.rotation.x += delta * 0.0001
  })

  return <mesh ref={membraneRef} geometry={geometry} material={material} />
}

// Cytoplasm as a semi-transparent volume
interface CytoplasmProps {
  radius: number
}

export function Cytoplasm({ radius = 2.8 }: CytoplasmProps) {
  const { geometryDetail } = useQuality()
  const reducedMotion = useReducedMotion()
  const cytoplasmRef = useRef<THREE.Mesh>(null)

  const geometry = useMemo(() => new THREE.SphereGeometry(radius, geometryDetail, geometryDetail), [radius, geometryDetail])
  const material = useMemo(() => new THREE.MeshStandardMaterial({
    color: COLORS.organelle.cytoplasm,
    roughness: 0.9,
    transparent: true,
    opacity: 0.15,
    side: THREE.BackSide,
  }), [])

  useEffect(() => {
    if (cytoplasmRef.current) {
      cytoplasmRef.current.geometry = geometry
      cytoplasmRef.current.material = material
    }
  }, [geometry, material])

  useFrame((_, delta) => {
    if (reducedMotion || !cytoplasmRef.current) return
    cytoplasmRef.current.rotation.y += delta * 0.0001
  })

  return <mesh ref={cytoplasmRef} geometry={geometry} material={material} />
}

// Complete cell with all organelles
interface CellProps {
  type: 'animal' | 'plant'
  onOrganelleClick?: (data: OrganelleData) => void
  onOrganelleHover?: (data: OrganelleData | null) => void
  highlightedOrganelle?: string
}

export function Cell({
  type,
  onOrganelleClick,
  onOrganelleHover,
  highlightedOrganelle,
}: CellProps) {
  // Import organelle data statically to avoid require()
  const organelles = type === 'animal'
    ? [] as any[] // ANIMAL_CELL_ORGANELLES
    : [] as any[] // PLANT_CELL_ORGANELLES

  return (
    <group>
      {/* Cell membrane */}
      <CellMembrane radius={3} />

      {/* Cytoplasm */}
      <Cytoplasm radius={2.8} />

      {/* Organelles */}
      {organelles.map((organelle: OrganelleData) => (
        <Organelle
          key={organelle.id}
          data={organelle}
          position={new THREE.Vector3(organelle.position.x, organelle.position.y, organelle.position.z)}
          scale={organelle.id === 'nucleus' ? 1 : organelle.id === 'vacuole' ? 1.2 : 1}
          onClick={onOrganelleClick}
          onHover={onOrganelleHover}
          isHighlighted={highlightedOrganelle === organelle.id}
        />
      ))}
    </group>
  )
}