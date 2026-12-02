'use client'

import { useRef, useEffect } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { CanvasWrapper } from '../3d/CanvasWrapper'
import { DNAHelix, ParticleField, FloatingShapes, FloatingDNABases } from '../3d'
import { MouseParallax } from '../3d/CameraController'
import { useQuality, useReducedMotion } from '../../hooks'

interface HeroIslandProps {
  onBasePairClick?: (base: 'A' | 'T' | 'G' | 'C', index: number, position: THREE.Vector3) => void
  className?: string
}

export function HeroIsland({
  onBasePairClick,
  className = '',
}: HeroIslandProps) {
  const { particleCount, enableShadows } = useQuality()
  const reducedMotion = useReducedMotion()
  const canvasRef = useRef<HTMLDivElement>(null)

  return (
    <CanvasWrapper
      ref={canvasRef}
      className={className}
      enableShadows={enableShadows}
      style={{ width: '100%', height: '100%', minHeight: '600px' }}
    >
      <HeroScene
        particleCount={particleCount}
        onBasePairClick={onBasePairClick}
        reducedMotion={reducedMotion}
      />
    </CanvasWrapper>
  )
}

function HeroScene({
  particleCount,
  onBasePairClick,
  reducedMotion,
}: {
  particleCount: number
  onBasePairClick?: (base: 'A' | 'T' | 'G' | 'C', index: number, position: THREE.Vector3) => void
  reducedMotion: boolean
}) {
  const { camera } = useThree()
  const dnaRef = useRef<THREE.Group>(null)

  // Set initial camera position
  useEffect(() => {
    camera.position.set(0, 1, 8)
    camera.lookAt(0, 0, 0)
  }, [camera])

  // Scroll-controlled camera movement
  useFrame(() => {
    if (reducedMotion) return
    const scrollY = window.scrollY
    const maxScroll = document.documentElement.scrollHeight - window.innerHeight
    const progress = Math.min(scrollY / maxScroll, 1)

    // Camera moves from above/back to front/side as user scrolls
    const targetY = THREE.MathUtils.lerp(1, 0, progress * 0.5)
    const targetZ = THREE.MathUtils.lerp(8, 5, progress * 0.3)
    camera.position.y = THREE.MathUtils.lerp(camera.position.y, targetY, 0.02)
    camera.position.z = THREE.MathUtils.lerp(camera.position.z, targetZ, 0.02)
    camera.lookAt(0, targetY * 0.5, 0)
  })

  return (
    <>
      {/* Lights */}
      <ambientLight intensity={0.6} color="#ffffff" />
      <directionalLight
        position={[5, 10, 5]}
        intensity={1.2}
        color="#ffffff"
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-near={0.1}
        shadow-camera-far={50}
        shadow-camera-left={-10}
        shadow-camera-right={10}
        shadow-camera-top={10}
        shadow-camera-bottom={-10}
      />
      <directionalLight
        position={[-3, 5, -5]}
        intensity={0.4}
        color="#bae6fd"
      />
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

      {/* Mouse parallax */}
      <MouseParallax enabled={!reducedMotion} intensity={0.3} smoothing={0.05} />
    </>
  )
}

// Lazy-loaded version for Island wrapper
import { createLazyIsland } from '../3d/Island'
export const LazyHeroIsland = createLazyIsland(() => import('./HeroIsland').then(m => ({ default: m.HeroIsland })) as Promise<{ default: React.ComponentType<any> }>, undefined, 'HeroIsland')