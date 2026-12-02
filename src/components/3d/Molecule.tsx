'use client'

import { useRef, useEffect, useMemo } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { createMoleculeGeometry, createCreatureSilhouette, createMicroorganismGeometry, MATERIAL_PRESETS, COLORS } from '../../utils'
import { useQuality, useReducedMotion } from '../../hooks'

interface MoleculeProps {
  type?: 'water' | 'glucose' | 'amino-acid' | 'nucleotide' | 'atp' | 'custom'
  atomCount?: number
  position?: THREE.Vector3
  rotationSpeed?: number
  onClick?: (type: string) => void
}

export function Molecule({
  type = 'custom',
  atomCount = 6,
  position = new THREE.Vector3(0, 0, 0),
  rotationSpeed = 0.3,
  onClick,
}: MoleculeProps) {
  const { geometryDetail } = useQuality()
  const reducedMotion = useReducedMotion()
  const { camera, raycaster, mouse, gl } = useThree()
  const groupRef = useRef<THREE.Group>(null)
  const hoverRef = useRef(false)

  const group = useMemo(() => {
    const g = new THREE.Group()
    g.position.copy(position)

    // Create molecule based on type
    switch (type) {
      case 'water':
        createWaterMolecule(g, geometryDetail)
        break
      case 'glucose':
        createGlucoseMolecule(g, geometryDetail)
        break
      case 'amino-acid':
        createAminoAcidMolecule(g, geometryDetail)
        break
      case 'nucleotide':
        createNucleotideMolecule(g, geometryDetail)
        break
      case 'atp':
        createATPMolecule(g, geometryDetail)
        break
      default:
        const customMol = createMoleculeGeometry(atomCount, 0.5, geometryDetail)
        g.add(customMol)
    }

    return g
  }, [type, atomCount, geometryDetail, position])

  useEffect(() => {
    if (groupRef.current) {
      groupRef.current.add(group)
    }
    return () => {
      if (groupRef.current) {
        groupRef.current.remove(group)
      }
    }
  }, [group])

  // Mouse interaction
  useEffect(() => {
    const handlePointerMove = (event: MouseEvent) => {
      const rect = gl.domElement.getBoundingClientRect()
      mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1
      mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1

      raycaster.setFromCamera(mouse, camera)
      const intersects = raycaster.intersectObject(group, true)

      if (intersects.length > 0 && !hoverRef.current) {
        hoverRef.current = true
        group.traverse(obj => {
          if (obj instanceof THREE.Mesh && obj.material instanceof THREE.MeshStandardMaterial) {
            obj.material.emissiveIntensity = 0.2
          }
        })
      } else if (intersects.length === 0 && hoverRef.current) {
        hoverRef.current = false
        group.traverse(obj => {
          if (obj instanceof THREE.Mesh && obj.material instanceof THREE.MeshStandardMaterial) {
            obj.material.emissiveIntensity = 0
          }
        })
      }
    }

    const handleClick = (event: MouseEvent) => {
      const rect = gl.domElement.getBoundingClientRect()
      mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1
      mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1

      raycaster.setFromCamera(mouse, camera)
      const intersects = raycaster.intersectObject(group, true)

      if (intersects.length > 0) {
        onClick?.(type)
      }
    }

    gl.domElement.addEventListener('pointermove', handlePointerMove)
    gl.domElement.addEventListener('click', handleClick)

    return () => {
      gl.domElement.removeEventListener('pointermove', handlePointerMove)
      gl.domElement.removeEventListener('click', handleClick)
    }
  }, [camera, raycaster, mouse, gl, group, onClick, type])

  // Animation
  useFrame((_, delta) => {
    if (reducedMotion || !groupRef.current) return
    group.rotation.y += rotationSpeed * delta
    group.rotation.x += rotationSpeed * delta * 0.5
  })

  return <group ref={groupRef} />
}

function createWaterMolecule(group: THREE.Group, detail: number) {
  const atomGeo = new THREE.SphereGeometry(0.25, detail, detail)
  const bondGeo = new THREE.CylinderGeometry(0.08, 0.08, 0.5, 8)

  // Oxygen (red)
  const oxygenMat = new THREE.MeshStandardMaterial({
    color: COLORS.accent,
    roughness: 0.4,
    metalness: 0.1,
    emissive: COLORS.accent,
    emissiveIntensity: 0.1,
  })
  const oxygen = new THREE.Mesh(atomGeo, oxygenMat)
  oxygen.position.set(0, 0, 0)
  group.add(oxygen)

  // Hydrogens (white)
  const hydrogenMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.5,
    metalness: 0,
  })

  const angle = 104.5 * Math.PI / 180
  const h1 = new THREE.Mesh(atomGeo, hydrogenMat)
  h1.position.set(Math.sin(angle / 2) * 0.5, 0, Math.cos(angle / 2) * 0.5)
  group.add(h1)

  const h2 = new THREE.Mesh(atomGeo, hydrogenMat)
  h2.position.set(-Math.sin(angle / 2) * 0.5, 0, Math.cos(angle / 2) * 0.5)
  group.add(h2)

  // Bonds
  const bondMat = MATERIAL_PRESETS.dnaBackbone.clone()
  const bond1 = new THREE.Mesh(bondGeo, bondMat)
  bond1.position.set(Math.sin(angle / 2) * 0.25, 0, Math.cos(angle / 2) * 0.25)
  bond1.lookAt(h1.position)
  bond1.rotateX(Math.PI / 2)
  group.add(bond1)

  const bond2 = new THREE.Mesh(bondGeo, bondMat)
  bond2.position.set(-Math.sin(angle / 2) * 0.25, 0, Math.cos(angle / 2) * 0.25)
  bond2.lookAt(h2.position)
  bond2.rotateX(Math.PI / 2)
  group.add(bond2)
}

function createGlucoseMolecule(group: THREE.Group, detail: number) {
  // Simplified glucose ring (6-membered)
  const atomGeo = new THREE.SphereGeometry(0.18, detail, detail)
  const bondGeo = new THREE.CylinderGeometry(0.06, 0.06, 0.45, 8)

  const carbonMat = new THREE.MeshStandardMaterial({
    color: 0x444444,
    roughness: 0.5,
    metalness: 0.1,
  })
  const oxygenMat = new THREE.MeshStandardMaterial({
    color: COLORS.accent,
    roughness: 0.4,
    metalness: 0.1,
  })
  const bondMat = MATERIAL_PRESETS.dnaBackbone.clone()

  // 6-membered ring (pyranose form)
  for (let i = 0; i < 6; i++) {
    const angle = (i / 6) * Math.PI * 2
    const x = Math.cos(angle) * 0.5
    const z = Math.sin(angle) * 0.5

    const isOxygen = i === 0
    const atom = new THREE.Mesh(atomGeo, isOxygen ? oxygenMat : carbonMat)
    atom.position.set(x, 0, z)
    group.add(atom)

    // Bond to next
    const nextAngle = ((i + 1) / 6) * Math.PI * 2
    const nextX = Math.cos(nextAngle) * 0.5
    const nextZ = Math.sin(nextAngle) * 0.5

    const bond = new THREE.Mesh(bondGeo, bondMat)
    bond.position.set((x + nextX) / 2, 0, (z + nextZ) / 2)
    bond.lookAt(nextX, 0, nextZ)
    bond.rotateX(Math.PI / 2)
    group.add(bond)
  }

  // OH groups on carbons (simplified - just show on a few)
  [1, 3, 4].forEach(i => {
    const angle = (i / 6) * Math.PI * 2
    const x = Math.cos(angle) * 0.5
    const z = Math.sin(angle) * 0.5

    const oh = new THREE.Mesh(atomGeo, oxygenMat)
    oh.position.set(x * 1.4, 0, z * 1.4)
    group.add(oh)

    const bond = new THREE.Mesh(bondGeo, bondMat)
    bond.position.set(x * 1.2, 0, z * 1.2)
    bond.lookAt(oh.position)
    bond.rotateX(Math.PI / 2)
    group.add(bond)
  })
}

function createAminoAcidMolecule(group: THREE.Group, detail: number) {
  const atomGeo = new THREE.SphereGeometry(0.15, detail, detail)
  const bondGeo = new THREE.CylinderGeometry(0.05, 0.05, 0.35, 8)

  const carbonMat = new THREE.MeshStandardMaterial({ color: 0x444444, roughness: 0.5 })
  const nitrogenMat = new THREE.MeshStandardMaterial({ color: 0x3b82f6, roughness: 0.4 })
  const oxygenMat = new THREE.MeshStandardMaterial({ color: COLORS.accent, roughness: 0.4 })
  const hydrogenMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5 })
  const bondMat = MATERIAL_PRESETS.dnaBackbone.clone()

  // Central alpha carbon
  const alphaC = new THREE.Mesh(atomGeo, carbonMat)
  alphaC.position.set(0, 0, 0)
  group.add(alphaC)

  // Amino group (NH2)
  const n = new THREE.Mesh(atomGeo, nitrogenMat)
  n.position.set(-0.4, 0, 0.4)
  group.add(n)
  addBond(group, alphaC.position, n.position, bondGeo, bondMat)

  // Carboxyl group (COOH)
  const c = new THREE.Mesh(atomGeo, carbonMat)
  c.position.set(0.4, 0, 0)
  group.add(c)
  addBond(group, alphaC.position, c.position, bondGeo, bondMat)

  const o1 = new THREE.Mesh(atomGeo, oxygenMat)
  o1.position.set(0.4, 0.3, 0)
  group.add(o1)
  addBond(group, c.position, o1.position, bondGeo, bondMat)

  const o2 = new THREE.Mesh(atomGeo, oxygenMat)
  o2.position.set(0.4, -0.3, 0)
  group.add(o2)
  addBond(group, c.position, o2.position, bondGeo, bondMat)

  // Side chain (R group) - simplified as CH3
  const r = new THREE.Mesh(atomGeo, carbonMat)
  r.position.set(0, 0.4, 0)
  group.add(r)
  addBond(group, alphaC.position, r.position, bondGeo, bondMat)

  // Hydrogens on alpha carbon
  const h = new THREE.Mesh(atomGeo, hydrogenMat)
  h.position.set(0, -0.35, 0)
  group.add(h)
  addBond(group, alphaC.position, h.position, bondGeo, bondMat)

  // Hydrogens on amino
  for (let i = 0; i < 2; i++) {
    const h = new THREE.Mesh(atomGeo, hydrogenMat)
    h.position.set(-0.6, 0, 0.4 + (i - 0.5) * 0.3)
    group.add(h)
    addBond(group, n.position, h.position, bondGeo, bondMat)
  }

  // Hydrogens on side chain
  for (let i = 0; i < 3; i++) {
    const h = new THREE.Mesh(atomGeo, hydrogenMat)
    const angle = (i / 3) * Math.PI * 2
    h.position.set(Math.cos(angle) * 0.3, 0.4, Math.sin(angle) * 0.3)
    group.add(h)
    addBond(group, r.position, h.position, bondGeo, bondMat)
  }
}

function createNucleotideMolecule(group: THREE.Group, detail: number) {
  // Simplified nucleotide: phosphate - sugar - base
  const atomGeo = new THREE.SphereGeometry(0.12, detail, detail)
  const bondGeo = new THREE.CylinderGeometry(0.04, 0.04, 0.3, 8)

  const phosphorusMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.4 })
  const oxygenMat = new THREE.MeshStandardMaterial({ color: COLORS.accent, roughness: 0.4 })
  const carbonMat = new THREE.MeshStandardMaterial({ color: 0x444444, roughness: 0.5 })
  const nitrogenMat = new THREE.MeshStandardMaterial({ color: 0x3b82f6, roughness: 0.4 })
  const bondMat = MATERIAL_PRESETS.dnaBackbone.clone()

  // Phosphate group
  const p = new THREE.Mesh(atomGeo, phosphorusMat)
  p.position.set(-0.5, 0, 0)
  group.add(p)

  for (let i = 0; i < 4; i++) {
    const o = new THREE.Mesh(atomGeo, oxygenMat)
    const angle = (i / 4) * Math.PI * 2
    o.position.set(-0.5 + Math.cos(angle) * 0.25, Math.sin(angle) * 0.25, 0)
    group.add(o)
    addBond(group, p.position, o.position, bondGeo, bondMat)
  }

  // Sugar (5-carbon ring) - simplified
  for (let i = 0; i < 5; i++) {
    const c = new THREE.Mesh(atomGeo, carbonMat)
    const angle = (i / 5) * Math.PI * 2
    c.position.set(Math.cos(angle) * 0.3, 0, Math.sin(angle) * 0.3)
    group.add(c)

    const nextAngle = ((i + 1) / 5) * Math.PI * 2
    const nextPos = new THREE.Vector3(Math.cos(nextAngle) * 0.3, 0, Math.sin(nextAngle) * 0.3)
    addBond(group, c.position, nextPos, bondGeo, bondMat)
  }

  // Base (purine - simplified as fused rings)
  for (let i = 0; i < 9; i++) {
    const isNitrogen = [1, 3, 7, 9].includes(i)
    const atom = new THREE.Mesh(atomGeo, isNitrogen ? nitrogenMat : carbonMat)
    // Position in fused ring pattern
    const row = Math.floor(i / 3)
    const col = i % 3
    atom.position.set((col - 1) * 0.25, 0.5, (row - 1) * 0.25)
    group.add(atom)
  }
}

function createATPMolecule(group: THREE.Group, detail: number) {
  // ATP = Adenosine triphosphate
  createNucleotideMolecule(group, detail)

  // Add two more phosphate groups
  const atomGeo = new THREE.SphereGeometry(0.12, detail, detail)
  const bondGeo = new THREE.CylinderGeometry(0.04, 0.04, 0.3, 8)

  const phosphorusMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.4 })
  const oxygenMat = new THREE.MeshStandardMaterial({ color: COLORS.accent, roughness: 0.4 })
  const bondMat = MATERIAL_PRESETS.dnaBackbone.clone()

  // Second phosphate
  const p2 = new THREE.Mesh(atomGeo, phosphorusMat)
  p2.position.set(-1.0, 0, 0)
  group.add(p2)
  for (let i = 0; i < 4; i++) {
    const o = new THREE.Mesh(atomGeo, oxygenMat)
    const angle = (i / 4) * Math.PI * 2
    o.position.set(-1.0 + Math.cos(angle) * 0.25, Math.sin(angle) * 0.25, 0)
    group.add(o)
    addBond(group, p2.position, o.position, bondGeo, bondMat)
  }
  addBond(group, new THREE.Vector3(-0.5, 0, 0), p2.position, bondGeo, bondMat)

  // Third phosphate
  const p3 = new THREE.Mesh(atomGeo, phosphorusMat)
  p3.position.set(-1.5, 0, 0)
  group.add(p3)
  for (let i = 0; i < 4; i++) {
    const o = new THREE.Mesh(atomGeo, oxygenMat)
    const angle = (i / 4) * Math.PI * 2
    o.position.set(-1.5 + Math.cos(angle) * 0.25, Math.sin(angle) * 0.25, 0)
    group.add(o)
    addBond(group, p3.position, o.position, bondGeo, bondMat)
  }
  addBond(group, p2.position, p3.position, bondGeo, bondMat)
}

function addBond(
  group: THREE.Group,
  from: THREE.Vector3,
  to: THREE.Vector3,
  geometry: THREE.BufferGeometry,
  material: THREE.Material
) {
  const bond = new THREE.Mesh(geometry, material)
  bond.position.lerpVectors(from, to, 0.5)
  bond.lookAt(to)
  bond.rotateX(Math.PI / 2)
  group.add(bond)
}

// Creature silhouette for evolution/universe
interface CreatureProps {
  type: 'fish' | 'dinosaur' | 'mammal' | 'human' | 'early' | 'marine'
  position?: THREE.Vector3
  scale?: number
  animationSpeed?: number
  onClick?: (type: string) => void
}

export function Creature({
  type,
  position = new THREE.Vector3(0, 0, 0),
  scale = 1,
  animationSpeed = 1,
  onClick,
}: CreatureProps) {
  const { geometryDetail } = useQuality()
  const reducedMotion = useReducedMotion()
  const { camera, raycaster, mouse, gl } = useThree()
  const groupRef = useRef<THREE.Group>(null)
  const hoverRef = useRef(false)

  const creature = useMemo(() => {
    const g = createCreatureSilhouette(type, geometryDetail)
    g.position.copy(position)
    g.scale.setScalar(scale)
    return g
  }, [type, geometryDetail, position, scale])

  useEffect(() => {
    if (groupRef.current) {
      groupRef.current.add(creature)
    }
    return () => {
      if (groupRef.current) {
        groupRef.current.remove(creature)
      }
    }
  }, [creature])

  // Mouse interaction
  useEffect(() => {
    const handlePointerMove = (event: MouseEvent) => {
      const rect = gl.domElement.getBoundingClientRect()
      mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1
      mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1

      raycaster.setFromCamera(mouse, camera)
      const intersects = raycaster.intersectObject(creature, true)

      if (intersects.length > 0 && !hoverRef.current) {
        hoverRef.current = true
        creature.traverse(obj => {
          if (obj instanceof THREE.Mesh && obj.material instanceof THREE.MeshStandardMaterial) {
            obj.material.emissiveIntensity = 0.2
          }
        })
      } else if (intersects.length === 0 && hoverRef.current) {
        hoverRef.current = false
        creature.traverse(obj => {
          if (obj instanceof THREE.Mesh && obj.material instanceof THREE.MeshStandardMaterial) {
            obj.material.emissiveIntensity = 0
          }
        })
      }
    }

    const handleClick = (event: MouseEvent) => {
      const rect = gl.domElement.getBoundingClientRect()
      mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1
      mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1

      raycaster.setFromCamera(mouse, camera)
      const intersects = raycaster.intersectObject(creature, true)

      if (intersects.length > 0) {
        onClick?.(type)
      }
    }

    gl.domElement.addEventListener('pointermove', handlePointerMove)
    gl.domElement.addEventListener('click', handleClick)

    return () => {
      gl.domElement.removeEventListener('pointermove', handlePointerMove)
      gl.domElement.removeEventListener('click', handleClick)
    }
  }, [camera, raycaster, mouse, gl, creature, onClick, type])

  // Animation
  useFrame((_, delta) => {
    if (reducedMotion || !groupRef.current) return
    groupRef.current.rotation.y += animationSpeed * delta * 0.02

    // Subtle bobbing
    creature.position.y = position.y + Math.sin(performance.now() * 0.0015) * 0.05 * scale
  })

  return <group ref={groupRef} />
}

// Microorganism for microbiology section
interface Microorganism3DProps {
  type: 'bacteria-rod' | 'bacteria-sphere' | 'bacteria-spiral' | 'virus' | 'protozoa' | 'fungi'
  position?: THREE.Vector3
  scale?: number
  animationSpeed?: number
  onClick?: (type: string) => void
}

export function Microorganism3D({
  type,
  position = new THREE.Vector3(0, 0, 0),
  scale = 1,
  animationSpeed = 1,
  onClick,
}: Microorganism3DProps) {
  const { geometryDetail } = useQuality()
  const reducedMotion = useReducedMotion()
  const { camera, raycaster, mouse, gl } = useThree()
  const groupRef = useRef<THREE.Group>(null)
  const hoverRef = useRef(false)

  const microbe = useMemo(() => {
    const g = createMicroorganismGeometry(type, geometryDetail)
    g.position.copy(position)
    g.scale.setScalar(scale)
    return g
  }, [type, geometryDetail, position, scale])

  useEffect(() => {
    if (groupRef.current) {
      groupRef.current.add(microbe)
    }
    return () => {
      if (groupRef.current) {
        groupRef.current.remove(microbe)
      }
    }
  }, [microbe])

  // Mouse interaction
  useEffect(() => {
    const handlePointerMove = (event: MouseEvent) => {
      const rect = gl.domElement.getBoundingClientRect()
      mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1
      mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1

      raycaster.setFromCamera(mouse, camera)
      const intersects = raycaster.intersectObject(microbe, true)

      if (intersects.length > 0 && !hoverRef.current) {
        hoverRef.current = true
        microbe.traverse(obj => {
          if (obj instanceof THREE.Mesh && obj.material instanceof THREE.MeshStandardMaterial) {
            obj.material.emissiveIntensity = 0.2
          }
        })
      } else if (intersects.length === 0 && hoverRef.current) {
        hoverRef.current = false
        microbe.traverse(obj => {
          if (obj instanceof THREE.Mesh && obj.material instanceof THREE.MeshStandardMaterial) {
            obj.material.emissiveIntensity = 0
          }
        })
      }
    }

    const handleClick = (event: MouseEvent) => {
      const rect = gl.domElement.getBoundingClientRect()
      mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1
      mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1

      raycaster.setFromCamera(mouse, camera)
      const intersects = raycaster.intersectObject(microbe, true)

      if (intersects.length > 0) {
        onClick?.(type)
      }
    }

    gl.domElement.addEventListener('pointermove', handlePointerMove)
    gl.domElement.addEventListener('click', handleClick)

    return () => {
      gl.domElement.removeEventListener('pointermove', handlePointerMove)
      gl.domElement.removeEventListener('click', handleClick)
    }
  }, [camera, raycaster, mouse, gl, microbe, onClick, type])

  // Animation
  useFrame((_, delta) => {
    if (reducedMotion || !groupRef.current) return
    const time = performance.now() * 0.001

    // Brownian motion for bacteria/protozoa
    if (type.startsWith('bacteria') || type === 'protozoa') {
      groupRef.current.position.x = position.x + Math.sin(time * 2 + position.x) * 0.1 * scale
      groupRef.current.position.z = position.z + Math.cos(time * 1.7 + position.z) * 0.1 * scale
      groupRef.current.position.y = position.y + Math.sin(time * 2.3) * 0.05 * scale
    }

    // Virus rotation
    if (type === 'virus') {
      groupRef.current.rotation.y += animationSpeed * delta * 0.1
      groupRef.current.rotation.x += animationSpeed * delta * 0.05
    }

    // Fungi gentle sway
    if (type === 'fungi') {
      groupRef.current.rotation.z = Math.sin(time * 0.5) * 0.1
    }
  })

  return <group ref={groupRef} />
}