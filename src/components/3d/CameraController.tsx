'use client'

import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { useReducedMotion } from '../../hooks'
import { useRef, useEffect } from 'react'
import gsap from 'gsap'

interface CameraControllerProps {
  enabled?: boolean
  targetPosition?: THREE.Vector3
  targetLookAt?: THREE.Vector3
  duration?: number
  ease?: string
  onComplete?: () => void
  scrollControlled?: boolean
  scrollRange?: { start: number; end: number }
  scrollTargetPositions?: Array<{ progress: number; position: THREE.Vector3; lookAt: THREE.Vector3 }>
}

export function CameraController({
  enabled = true,
  targetPosition,
  targetLookAt,
  duration = 2,
  ease = 'power2.inOut',
  onComplete,
  scrollControlled = false,
  scrollRange = { start: 0, end: 1 },
  scrollTargetPositions = [],
}: CameraControllerProps) {
  const { camera } = useThree()
  const reducedMotion = useReducedMotion()
  const animatingRef = useRef(false)
  const scrollProgressRef = useRef(0)

  // Direct camera animation
  useEffect(() => {
    if (!enabled || !targetPosition || animatingRef.current) return

    if (reducedMotion) {
      camera.position.copy(targetPosition)
      if (targetLookAt) camera.lookAt(targetLookAt)
      onComplete?.()
      return
    }

    animatingRef.current = true
    gsap.to(camera.position, {
      x: targetPosition.x,
      y: targetPosition.y,
      z: targetPosition.z,
      duration,
      ease,
      onUpdate: () => {
        if (targetLookAt) camera.lookAt(targetLookAt)
      },
      onComplete: () => {
        animatingRef.current = false
        onComplete?.()
      },
    })
  }, [targetPosition, targetLookAt, enabled, duration, ease, reducedMotion, camera, onComplete])

  // Scroll-controlled camera
  useFrame(() => {
    if (!scrollControlled || scrollTargetPositions.length < 2) return

    const progress = scrollProgressRef.current
    const clampedProgress = THREE.MathUtils.clamp(
      (progress - scrollRange.start) / (scrollRange.end - scrollRange.start),
      0,
      1
    )

    // Find the two keyframes to interpolate between
    let prev = scrollTargetPositions[0]
    let next = scrollTargetPositions[scrollTargetPositions.length - 1]

    for (let i = 0; i < scrollTargetPositions.length - 1; i++) {
      if (clampedProgress >= scrollTargetPositions[i].progress &&
          clampedProgress <= scrollTargetPositions[i + 1].progress) {
        prev = scrollTargetPositions[i]
        next = scrollTargetPositions[i + 1]
        break
      }
    }

    // Interpolate between keyframes
    const localProgress = (clampedProgress - prev.progress) / (next.progress - prev.progress)
    const easedProgress = localProgress < 0.5
      ? 2 * localProgress * localProgress
      : 1 - Math.pow(-2 * localProgress + 2, 2) / 2

    camera.position.lerpVectors(prev.position, next.position, easedProgress)
    camera.lookAt(
      new THREE.Vector3().lerpVectors(prev.lookAt, next.lookAt, easedProgress)
    )
  })

  return null
}

// Mouse parallax camera effect
interface MouseParallaxProps {
  enabled?: boolean
  intensity?: number
  smoothing?: number
}

export function MouseParallax({
  enabled = true,
  intensity = 0.5,
  smoothing = 0.1,
}: MouseParallaxProps) {
  const { camera } = useThree()
  const mouseRef = useRef({ x: 0, y: 0 })
  const targetRef = useRef({ x: 0, y: 0 })

  useEffect(() => {
    const handleMouseMove = (event: MouseEvent) => {
      mouseRef.current.x = (event.clientX / window.innerWidth) * 2 - 1
      mouseRef.current.y = -(event.clientY / window.innerHeight) * 2 + 1
    }

    window.addEventListener('mousemove', handleMouseMove)
    return () => window.removeEventListener('mousemove', handleMouseMove)
  }, [])

  useFrame(() => {
    if (!enabled) return

    targetRef.current.x = THREE.MathUtils.lerp(targetRef.current.x, mouseRef.current.x * intensity, smoothing)
    targetRef.current.y = THREE.MathUtils.lerp(targetRef.current.y, mouseRef.current.y * intensity, smoothing)

    camera.position.x = THREE.MathUtils.lerp(camera.position.x, targetRef.current.x, smoothing)
    camera.position.y = THREE.MathUtils.lerp(camera.position.y, targetRef.current.y, smoothing)
  })

  return null
}

// Auto-rotate camera around a target
interface AutoRotateProps {
  enabled?: boolean
  target?: THREE.Vector3
  speed?: number
  radius?: number
  phi?: number // vertical angle
}

export function AutoRotate({
  enabled = true,
  target = new THREE.Vector3(0, 0, 0),
  speed = 0.1,
  radius = 10,
  phi = Math.PI / 3,
}: AutoRotateProps) {
  const { camera } = useThree()
  const reducedMotion = useReducedMotion()
  const thetaRef = useRef(0)

  useFrame((_, delta) => {
    if (!enabled || reducedMotion) return

    thetaRef.current += speed * delta

    camera.position.x = target.x + radius * Math.sin(phi) * Math.cos(thetaRef.current)
    camera.position.y = target.y + radius * Math.cos(phi)
    camera.position.z = target.z + radius * Math.sin(phi) * Math.sin(thetaRef.current)
    camera.lookAt(target)
  })
}

// Smooth camera follow for moving objects
interface CameraFollowProps {
  target: THREE.Object3D
  offset?: THREE.Vector3
  lerpFactor?: number
  lookAtTarget?: boolean
}

export function CameraFollow({
  target,
  offset = new THREE.Vector3(0, 2, 5),
  lerpFactor = 0.05,
  lookAtTarget = true,
}: CameraFollowProps) {
  const { camera } = useThree()
  const desiredPosition = new THREE.Vector3()

  useFrame(() => {
    target.getWorldPosition(desiredPosition)
    desiredPosition.add(offset)

    camera.position.lerp(desiredPosition, lerpFactor)
    if (lookAtTarget) {
      camera.lookAt(target.position)
    }
  })
}

// Cinematic camera shake
interface CameraShakeProps {
  intensity?: number
  duration?: number
  frequency?: number
}

export function CameraShake({
  intensity = 0.1,
  duration = 500,
  frequency = 20,
}: CameraShakeProps) {
  const { camera } = useThree()
  const originalPosition = new THREE.Vector3()
  const shakingRef = useRef(false)
  const startTimeRef = useRef(0)

  const shake = (customIntensity?: number, customDuration?: number) => {
    if (shakingRef.current) return
    shakingRef.current = true
    originalPosition.copy(camera.position)
    startTimeRef.current = Date.now()

    const shakeIntensity = customIntensity ?? intensity
    const shakeDuration = customDuration ?? duration

    const animateShake = () => {
      if (!shakingRef.current) return

      const elapsed = Date.now() - startTimeRef.current
      const progress = elapsed / shakeDuration

      if (progress >= 1) {
        shakingRef.current = false
        camera.position.copy(originalPosition)
        return
      }

      const currentIntensity = shakeIntensity * (1 - progress)
      const time = elapsed * frequency * 0.001

      camera.position.x = originalPosition.x + Math.sin(time) * currentIntensity
      camera.position.y = originalPosition.y + Math.cos(time * 1.5) * currentIntensity
      camera.position.z = originalPosition.z + Math.sin(time * 0.7) * currentIntensity

      requestAnimationFrame(animateShake)
    }

    animateShake()
  }

  return { shake }
}

// Camera path animation for guided tours
interface CameraPathProps {
  path: Array<{ position: THREE.Vector3; lookAt: THREE.Vector3; duration: number }>
  autoPlay?: boolean
  loop?: boolean
  onComplete?: () => void
}

export function CameraPath({
  path,
  autoPlay = false,
  loop = false,
  onComplete,
}: CameraPathProps) {
  const { camera } = useThree()
  const currentIndexRef = useRef(0)
  const playingRef = useRef(autoPlay)
  const animatingRef = useRef(false)

  const play = () => {
    playingRef.current = true
    animateToNext()
  }

  const pause = () => {
    playingRef.current = false
  }

  const animateToNext = () => {
    if (!playingRef.current || animatingRef.current || path.length === 0) return

    const current = path[currentIndexRef.current]
    animatingRef.current = true

    gsap.to(camera.position, {
      x: current.position.x,
      y: current.position.y,
      z: current.position.z,
      duration: current.duration,
      ease: 'power2.inOut',
      onUpdate: () => camera.lookAt(current.lookAt),
      onComplete: () => {
        animatingRef.current = false
        currentIndexRef.current++

        if (currentIndexRef.current >= path.length) {
          if (loop) {
            currentIndexRef.current = 0
            animateToNext()
          } else {
            playingRef.current = false
            onComplete?.()
          }
        } else {
          animateToNext()
        }
      },
    })
  }

  return { play, pause }
}

