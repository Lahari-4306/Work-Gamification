'use client'

import { useEffect, useRef } from 'react'
import * as THREE from 'three'

interface LoadingSpinnerProps {
  size?: 'sm' | 'md' | 'lg'
  className?: string
  style?: React.CSSProperties
}

export function LoadingSpinner({ size = 'md', className = '', style }: LoadingSpinnerProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const animationRef = useRef<number>()
  const sceneRef = useRef<THREE.Scene>()
  const cameraRef = useRef<THREE.PerspectiveCamera>()
  const rendererRef = useRef<THREE.WebGLRenderer>()
  const dnaRef = useRef<THREE.Group>()

  const sizeMap = { sm: 48, md: 80, lg: 120 }
  const dimension = sizeMap[size]

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    // Scene
    const scene = new THREE.Scene()
    sceneRef.current = scene

    // Camera
    const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100)
    camera.position.set(0, 0, 5)
    cameraRef.current = camera

    // Renderer
    const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true })
    renderer.setSize(dimension, dimension)
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    rendererRef.current = renderer

    // Lights
    const ambient = new THREE.AmbientLight(0xffffff, 0.6)
    scene.add(ambient)
    const dirLight = new THREE.DirectionalLight(0xffffff, 0.8)
    dirLight.position.set(5, 5, 5)
    scene.add(dirLight)

    // Create mini DNA helix
    const dnaGroup = new THREE.Group()
    const radius = 0.4
    const height = 2
    const turns = 2
    const basePairsPerTurn = 8
    const totalBasePairs = turns * basePairsPerTurn
    const heightStep = height / totalBasePairs

    // Strands
    const strandGeometry = new THREE.CylinderGeometry(0.03, 0.03, height, 8, 1, true)
    const strandMaterial = new THREE.MeshStandardMaterial({
      color: 0x64748b,
      roughness: 0.7,
      metalness: 0.05,
    })

    const createStrand = (phase: number) => {
      const positions = strandGeometry.attributes.position.array
      const newPositions = new Float32Array(positions.length)
      for (let i = 0; i < positions.length; i += 3) {
        const y = positions[i + 1]
        const normalizedY = (y + height / 2) / height
        const angle = normalizedY * turns * Math.PI * 2 + phase
        newPositions[i] = Math.cos(angle) * radius
        newPositions[i + 1] = y
        newPositions[i + 2] = Math.sin(angle) * radius
      }
      const geom = strandGeometry.clone()
      geom.setAttribute('position', new THREE.BufferAttribute(newPositions, 3))
      geom.computeVertexNormals()
      return new THREE.Mesh(geom, strandMaterial)
    }

    dnaGroup.add(createStrand(0))
    dnaGroup.add(createStrand(Math.PI))

    // Base pairs
    const baseColors = [0x0ea5e9, 0xf97316, 0x22c55e, 0xeab308]
    const baseGeometry = new THREE.CylinderGeometry(0.08, 0.08, radius * 2, 6)
    for (let i = 0; i < totalBasePairs; i++) {
      const y = -height / 2 + i * heightStep + heightStep / 2
      const baseMesh = new THREE.Mesh(baseGeometry, new THREE.MeshStandardMaterial({
        color: baseColors[i % 4],
        roughness: 0.4,
        metalness: 0.1,
        emissive: baseColors[i % 4],
        emissiveIntensity: 0.1,
      }))
      baseMesh.rotation.z = Math.PI / 2
      baseMesh.position.set(0, y, 0)
      dnaGroup.add(baseMesh)
    }

    scene.add(dnaGroup)
    dnaRef.current = dnaGroup

    // Animation loop
    let lastTime = 0
    const animate = (time: number) => {
      const delta = (time - lastTime) * 0.001
      lastTime = time

      if (dnaRef.current) {
        dnaRef.current.rotation.y += delta * 0.5
      }

      renderer.render(scene, camera)
      animationRef.current = requestAnimationFrame(animate)
    }

    animationRef.current = requestAnimationFrame(animate)

    // Cleanup
    return () => {
      if (animationRef.current) cancelAnimationFrame(animationRef.current)
      renderer.dispose()
      scene.traverse(obj => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry?.dispose()
          if (Array.isArray(obj.material)) obj.material.forEach(m => m.dispose())
          else obj.material?.dispose()
        }
      })
    }
  }, [dimension])

  return (
    <canvas
      ref={canvasRef}
      width={dimension}
      height={dimension}
      className={className}
      style={{ width: dimension, height: dimension, display: 'block', ...style }}
      aria-label="Loading"
      role="status"
    />
  )
}

// Simple CSS-only spinner as fallback
export function CSSLoadingSpinner({ size = 'md', className = '' }: LoadingSpinnerProps) {
  const sizeMap = { sm: 'w-6 h-6', md: 'w-10 h-10', lg: 'w-16 h-16' }
  return (
    <div
      className={`${sizeMap[size]} border-3 border-sky-200 border-t-sky-500 rounded-full animate-spin ${className}`}
      role="status"
      aria-label="Loading"
    >
      <span className="sr-only">Loading...</span>
    </div>
  )
}