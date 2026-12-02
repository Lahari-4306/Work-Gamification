'use client'

import { useRef, useEffect, useMemo, useState } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { CanvasWrapper } from '../3d/CanvasWrapper'
import { ParticleField } from '../3d/ParticleField'
import { useQuality, useReducedMotion } from '../../hooks'
import { HTMLLabel } from '../3d/FloatingLabels'
import { COLORS } from '../../utils'

interface CellExplorerIslandProps {
  cellType?: 'animal' | 'plant'
  onOrganelleClick?: (name: string, position: THREE.Vector3, info: string) => void
  className?: string
}

export function CellExplorerIsland({
  cellType = 'animal',
  onOrganelleClick,
  className = '',
}: CellExplorerIslandProps) {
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
      <CellScene
        cellType={cellType}
        particleCount={particleCount}
        geometryDetail={geometryDetail}
        onOrganelleClick={onOrganelleClick}
        reducedMotion={reducedMotion}
      />
    </CanvasWrapper>
  )
}

function CellScene({
  cellType,
  particleCount,
  geometryDetail,
  onOrganelleClick,
  reducedMotion,
}: {
  cellType: 'animal' | 'plant'
  particleCount: number
  geometryDetail: number
  onOrganelleClick?: (name: string, position: THREE.Vector3, info: string) => void
  reducedMotion: boolean
}) {
  const { camera, gl } = useThree()
  const [_selectedOrganelle, setSelectedOrganelle] = useState<{ name: string; position: THREE.Vector3; info: string } | null>(null)
  const organelleRefs = useRef<Map<string, THREE.Object3D>>(new Map())

  // Initial camera
  useEffect(() => {
    camera.position.set(0, 0, 8)
    camera.lookAt(0, 0, 0)
  }, [camera])

  // Create cell
  const cell = useMemo(() => {
    const group = new THREE.Group()

    // Cell membrane
    const membraneGeo = new THREE.SphereGeometry(2.5, geometryDetail, geometryDetail)
    const membraneMat = new THREE.MeshPhysicalMaterial({
      color: 0x0ea5e9,
      transmission: 0.85,
      opacity: 0.15,
      transparent: true,
      roughness: 0.1,
      metalness: 0,
      clearcoat: 0.3,
    })
    const membrane = new THREE.Mesh(membraneGeo, membraneMat)
    group.add(membrane)

    // Cytoplasm
    const cytoGeo = new THREE.SphereGeometry(2.3, geometryDetail, geometryDetail)
    const cytoMat = new THREE.MeshStandardMaterial({
      color: 0xfef9c3,
      roughness: 0.7,
      metalness: 0,
      transparent: true,
      opacity: 0.15,
    })
    const cytoplasm = new THREE.Mesh(cytoGeo, cytoMat)
    group.add(cytoplasm)

    // Nucleus
    const nucleusGeo = new THREE.SphereGeometry(0.8, geometryDetail, geometryDetail)
    const nucleusMat = new THREE.MeshStandardMaterial({
      color: 0x8b5cf6,
      roughness: 0.4,
      metalness: 0.1,
      emissive: 0x8b5cf6,
      emissiveIntensity: 0.05,
    })
    const nucleus = new THREE.Mesh(nucleusGeo, nucleusMat)
    nucleus.position.set(0, 0.3, 0)
    nucleus.userData = { name: 'Nucleus', info: 'The control center containing DNA. Directs all cell activities including growth, metabolism, and reproduction.' }
    group.add(nucleus)
    organelleRefs.current.set('nucleus', nucleus)

    // Nucleolus
    const nucleolusGeo = new THREE.SphereGeometry(0.25, geometryDetail, geometryDetail)
    const nucleolusMat = new THREE.MeshStandardMaterial({
      color: 0x7c3aed,
      roughness: 0.3,
      metalness: 0.2,
      emissive: 0x7c3aed,
      emissiveIntensity: 0.1,
    })
    const nucleolus = new THREE.Mesh(nucleolusGeo, nucleolusMat)
    nucleolus.position.set(0, 0.3, 0.5)
    nucleolus.userData = { name: 'Nucleolus', info: 'Site of ribosome production. Assembles ribosomal RNA and proteins.' }
    group.add(nucleolus)

    // Mitochondria
    const mitoMat = new THREE.MeshStandardMaterial({
      color: 0xef4444,
      roughness: 0.4,
      metalness: 0.1,
      emissive: 0xef4444,
      emissiveIntensity: 0.05,
    })
    for (let i = 0; i < 6; i++) {
      const angle = (i / 6) * Math.PI * 2 + Math.random() * 0.3
      const r = 1.3 + Math.random() * 0.4
      const mito = new THREE.Mesh(new THREE.CapsuleGeometry(0.12, 0.4, 4, geometryDetail), mitoMat)
      mito.position.set(Math.cos(angle) * r, (Math.random() - 0.5) * 1.5, Math.sin(angle) * r)
      mito.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI)
      mito.userData = { name: 'Mitochondria', info: 'Powerhouse of the cell. Produces ATP through cellular respiration. Has its own DNA.' }
      group.add(mito)
      organelleRefs.current.set(`mitochondria-${i}`, mito)
    }

    // ER (Endoplasmic Reticulum)
    const erMat = new THREE.MeshStandardMaterial({
      color: 0xf97316,
      roughness: 0.5,
      metalness: 0.1,
      transparent: true,
      opacity: 0.6,
    })
    for (let i = 0; i < 4; i++) {
      const er = new THREE.Mesh(new THREE.TorusGeometry(0.5 + i * 0.3, 0.08, 8, 16), erMat)
      er.position.set(0, -0.5 + i * 0.2, 0)
      er.rotation.x = Math.PI / 2
      er.userData = { name: 'Endoplasmic Reticulum', info: 'Network of membranes for protein and lipid synthesis. Rough ER has ribosomes; Smooth ER makes lipids and detoxifies.' }
      group.add(er)
      organelleRefs.current.set(`er-${i}`, er)
    }

    // Golgi Apparatus
    const golgiMat = new THREE.MeshStandardMaterial({
      color: 0xeab308,
      roughness: 0.4,
      metalness: 0.1,
    })
    for (let i = 0; i < 4; i++) {
      const cisterna = new THREE.Mesh(new THREE.CylinderGeometry(0.4 - i * 0.05, 0.4 - i * 0.05, 0.08, 16), golgiMat)
      cisterna.position.set(1.2, -0.6 + i * 0.15, 0)
      cisterna.userData = { name: 'Golgi Apparatus', info: 'Modifies, sorts, and packages proteins and lipids for secretion or delivery to other organelles.' }
      group.add(cisterna)
      organelleRefs.current.set(`golgi-${i}`, cisterna)
    }

    // Lysosomes (animal) or Vacuole (plant)
    if (cellType === 'animal') {
      const lysoMat = new THREE.MeshStandardMaterial({
        color: 0xf43f5e,
        roughness: 0.5,
        metalness: 0.1,
      })
      for (let i = 0; i < 4; i++) {
        const lyso = new THREE.Mesh(new THREE.SphereGeometry(0.15, geometryDetail, geometryDetail), lysoMat)
        const angle = (i / 4) * Math.PI * 2
        lyso.position.set(Math.cos(angle) * 1.8, (Math.random() - 0.5) * 1, Math.sin(angle) * 1.8)
        lyso.userData = { name: 'Lysosome', info: 'Cell\'s recycling center. Contains digestive enzymes to break down waste, debris, and foreign invaders.' }
        group.add(lyso)
        organelleRefs.current.set(`lysosome-${i}`, lyso)
      }
    } else {
      // Plant cell - central vacuole
      const vacuoleGeo = new THREE.SphereGeometry(1.2, geometryDetail, geometryDetail)
      const vacuoleMat = new THREE.MeshPhysicalMaterial({
        color: 0x86efac,
        transmission: 0.9,
        opacity: 0.2,
        transparent: true,
        roughness: 0.1,
      })
      const vacuole = new THREE.Mesh(vacuoleGeo, vacuoleMat)
      vacuole.position.set(0, -0.5, 0)
      vacuole.userData = { name: 'Central Vacuole', info: 'Large organelle maintaining turgor pressure. Stores water, nutrients, and waste. Can occupy 90% of cell volume.' }
      group.add(vacuole)
      organelleRefs.current.set('vacuole', vacuole)

      // Chloroplasts
      const chloroMat = new THREE.MeshStandardMaterial({
        color: 0x22c55e,
        roughness: 0.4,
        metalness: 0.1,
        emissive: 0x22c55e,
        emissiveIntensity: 0.08,
      })
      for (let i = 0; i < 5; i++) {
        const chloro = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.6, 8), chloroMat)
        const angle = (i / 5) * Math.PI * 2
        chloro.position.set(Math.cos(angle) * 1.5, (Math.random() - 0.5) * 0.5, Math.sin(angle) * 1.5)
        chloro.rotation.x = Math.PI / 2
        chloro.userData = { name: 'Chloroplast', info: 'Site of photosynthesis. Contains chlorophyll to capture light energy and convert CO2 + H2O into glucose.' }
        group.add(chloro)
        organelleRefs.current.set(`chloroplast-${i}`, chloro)
      }

      // Cell wall
      const wallGeo = new THREE.SphereGeometry(2.55, geometryDetail, geometryDetail)
      const wallMat = new THREE.MeshStandardMaterial({
        color: 0x84cc16,
        roughness: 0.8,
        metalness: 0,
        transparent: true,
        opacity: 0.3,
        side: THREE.DoubleSide,
      })
      const wall = new THREE.Mesh(wallGeo, wallMat)
      wall.userData = { name: 'Cell Wall', info: 'Rigid structure made of cellulose. Provides shape, protection, and prevents over-expansion.' }
      group.add(wall)
      organelleRefs.current.set('cell-wall', wall)
    }

    // Ribosomes (small dots)
    const riboMat = new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      roughness: 0.6,
    })
    for (let i = 0; i < 30; i++) {
      const ribo = new THREE.Mesh(new THREE.SphereGeometry(0.04, 4, 4), riboMat)
      const r = 0.8 + Math.random() * 1.5
      const angle = Math.random() * Math.PI * 2
      const phi = Math.acos(2 * Math.random() - 1)
      ribo.position.set(
        r * Math.sin(phi) * Math.cos(angle),
        r * Math.cos(phi),
        r * Math.sin(phi) * Math.sin(angle)
      )
      group.add(ribo)
    }

    // Centrioles (animal only)
    if (cellType === 'animal') {
      const centroMat = new THREE.MeshStandardMaterial({
        color: 0x64748b,
        roughness: 0.5,
      })
      for (let j = 0; j < 2; j++) {
        const centro = new THREE.Group()
        for (let i = 0; i < 9; i++) {
          const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.3, 6), centroMat)
          const angle = (i / 9) * Math.PI * 2
          tube.position.set(Math.cos(angle) * 0.12, 0, Math.sin(angle) * 0.12)
          centro.add(tube)
        }
        centro.position.set(j === 0 ? -0.3 : 0.3, 0.5, 0)
        centro.rotation.x = Math.PI / 2
        centro.userData = { name: 'Centrioles', info: 'Cylindrical structures involved in cell division. Organize spindle fibers during mitosis.' }
        group.add(centro)
        organelleRefs.current.set(`centrioles-${j}`, centro)
      }
    }

    return group
  }, [geometryDetail, cellType])

  // Scroll camera movement
  useFrame(() => {
    if (reducedMotion) return
    const scrollY = window.scrollY
    const maxScroll = document.documentElement.scrollHeight - window.innerHeight
    const progress = Math.min(scrollY / maxScroll, 1)

    // Orbit around cell
    const angle = progress * Math.PI * 1.5
    const radius = 8
    camera.position.x = Math.sin(angle) * radius
    camera.position.z = Math.cos(angle) * radius
    camera.position.y = Math.sin(progress * Math.PI * 2) * 1.5
    camera.lookAt(0, 0, 0)
  })

  // Raycasting for organelle interaction
  useEffect(() => {
    const handlePointerMove = (event: MouseEvent) => {
      const rect = gl.domElement.getBoundingClientRect()
      const mouse = new THREE.Vector2()
      mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1
      mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1

      const raycaster = new THREE.Raycaster()
      raycaster.setFromCamera(mouse, camera)

      // Check all organelles
      const objects: THREE.Object3D[] = []
      organelleRefs.current.forEach(obj => objects.push(obj))

      const intersects = raycaster.intersectObjects(objects, true)

      if (intersects.length > 0) {
        const obj = intersects[0].object
        // Find the parent with userData
        let parent = obj
        while (parent && !parent.userData.name) {
          parent = parent.parent!
        }
        if (parent && parent.userData.name) {
          gl.domElement.style.cursor = 'pointer'
          return
        }
      }
      gl.domElement.style.cursor = 'default'
    }

    const handleClick = (event: MouseEvent) => {
      const rect = gl.domElement.getBoundingClientRect()
      const mouse = new THREE.Vector2()
      mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1
      mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1

      const raycaster = new THREE.Raycaster()
      raycaster.setFromCamera(mouse, camera)

      const objects: THREE.Object3D[] = []
      organelleRefs.current.forEach(obj => objects.push(obj))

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
          setSelectedOrganelle({
            name: parent.userData.name,
            position: worldPos,
            info: parent.userData.info,
          })
          onOrganelleClick?.(parent.userData.name, worldPos, parent.userData.info)
        }
      }
    }

    gl.domElement.addEventListener('pointermove', handlePointerMove)
    gl.domElement.addEventListener('click', handleClick)

    return () => {
      gl.domElement.removeEventListener('pointermove', handlePointerMove)
      gl.domElement.removeEventListener('click', handleClick)
    }
  }, [camera, gl, onOrganelleClick])

  // Floating labels for organelles
  const labels = useMemo(() => {
    const lbls: Array<{ id: string; text: string; position: THREE.Vector3; color: number }> = []
    organelleRefs.current.forEach((obj, id) => {
      if (obj.userData.name) {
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
  }, [])

  return (
    <>
      {/* Lights */}
      <ambientLight intensity={0.6} color="#ffffff" />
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

      {/* Cell */}
      <primitive object={cell} />

      {/* Ambient particles inside cell */}
      <ParticleField
        count={particleCount}
        radius={3}
        color={0xfef08a}
        size={0.04}
        speed={0.5}
      />

      {/* Floating labels */}
      {labels.map(label => (
        <HTMLLabel
          key={label.id}
          text={label.text}
          position={label.position}
          color="#1e293b"
          className="text-xs font-medium"
        />
      ))}
    </>
  )
}

import { createLazyIsland } from '../3d/Island'
export const LazyCellExplorerIsland = createLazyIsland(() => import('./CellExplorerIsland').then(m => ({ default: m.CellExplorerIsland })) as Promise<{ default: React.ComponentType<any> }>, undefined, 'CellExplorerIsland')