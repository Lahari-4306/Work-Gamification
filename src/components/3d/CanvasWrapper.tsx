'use client'

import React, { Suspense, useEffect, useState, forwardRef } from 'react'
import { Canvas, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { EffectComposer, Bloom, ToneMapping, SMAA } from '@react-three/postprocessing'
import { FallbackIllustration } from '../ui/FallbackIllustration'
import { CSSLoadingSpinner } from '../ui/LoadingSpinner'

// Inner component that has access to R3F context
function CanvasInner({
  children,
  quality,
  enableShadows,
  onContextLost,
}: {
  children: React.ReactNode
  quality: 'low' | 'medium' | 'high'
  enableShadows: boolean
  onContextLost: () => void
}) {
  const { gl, camera, size } = useThree()

  // Handle WebGL context loss
  useEffect(() => {
    const handleContextLost = (event: Event) => {
      event.preventDefault()
      onContextLost()
    }

    const handleContextRestored = () => {
      // Could attempt to restore, but for now just reload
      window.location.reload()
    }

    gl.domElement.addEventListener('webglcontextlost', handleContextLost)
    gl.domElement.addEventListener('webglcontextrestored', handleContextRestored)

    return () => {
      gl.domElement.removeEventListener('webglcontextlost', handleContextLost)
      gl.domElement.removeEventListener('webglcontextrestored', handleContextRestored)
    }
  }, [gl, onContextLost])

  // Cleanup on unmount - dispose renderer and free WebGL context
  useEffect(() => {
    return () => {
      // Force dispose of Three.js resources
      gl.dispose()
      // Remove canvas from DOM to release WebGL context
      if (gl.domElement.parentNode) {
        gl.domElement.parentNode.removeChild(gl.domElement)
      }
    }
  }, [gl])

  // Configure renderer based on quality
  useEffect(() => {
    gl.setPixelRatio(Math.min(window.devicePixelRatio, quality === 'high' ? 2 : 1.5))
    gl.shadowMap.enabled = enableShadows
    gl.shadowMap.type = THREE.PCFSoftShadowMap
    gl.toneMapping = THREE.ACESFilmicToneMapping
    gl.toneMappingExposure = 1

    // Set background to transparent for light theme integration
    gl.setClearColor(0xffffff, 0)
  }, [gl, quality, enableShadows])

  // Handle resize
  useEffect(() => {
    const handleResize = () => {
      const width = size.width
      const height = size.height
      if ('aspect' in camera) {
        ;(camera as THREE.PerspectiveCamera).aspect = width / height
        camera.updateProjectionMatrix()
      }
      gl.setSize(width, height, false)
    }

    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [camera, gl, size])

  return (
    <>
      {children}
      <EffectComposer multisampling={0}>
        <Bloom
          intensity={quality === 'high' ? 0.6 : 0.4}
          luminanceThreshold={1.0}
          mipmapBlur
        />
        <ToneMapping />
        <SMAA />
      </EffectComposer>
    </>
  )
}

interface CanvasWrapperProps {
  children: React.ReactNode
  className?: string
  style?: React.CSSProperties
  fallback?: React.ReactNode
  quality?: 'low' | 'medium' | 'high'
  enableShadows?: boolean
  onContextLost?: () => void
}

export const CanvasWrapper = forwardRef<HTMLDivElement, CanvasWrapperProps>(({
  children,
  className = '',
  style,
  fallback,
  quality = 'medium',
  enableShadows = true,
  onContextLost,
}, ref) => {
  const [webglFailed, setWebglFailed] = useState(false)
  const [isMounted, setIsMounted] = useState(false)

  useEffect(() => {
    setIsMounted(true)
    // Check WebGL support on mount
    const canvas = document.createElement('canvas')
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl')
    if (!gl) {
      setWebglFailed(true)
    }
  }, [])

  const handleContextLost = () => {
    setWebglFailed(true)
    onContextLost?.()
  }

  if (!isMounted) {
    return (
      <div className={className} style={style} ref={ref}>
        <Suspense fallback={<CSSLoadingSpinner />}>
          <LoadingFallback />
        </Suspense>
      </div>
    )
  }

  if (webglFailed) {
    return (
      <div className={className} style={style} ref={ref}>
        {fallback || <FallbackIllustration />}
      </div>
    )
  }

  return (
    <div className={className} style={style} ref={ref}>
      <Suspense fallback={<CSSLoadingSpinner />}>
        <Canvas
          camera={{ position: [0, 0, 5], fov: 45 }}
          gl={{ preserveDrawingBuffer: false, alpha: true, antialias: true }}
          shadows={enableShadows}
        >
          <CanvasInner
            quality={quality}
            enableShadows={enableShadows}
            onContextLost={handleContextLost}
          >
            {children}
          </CanvasInner>
        </Canvas>
      </Suspense>
    </div>
  )
})

// Static loading fallback that doesn't need R3F context
function LoadingFallback() {
  return (
    <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <CSSLoadingSpinner />
    </div>
  )
}