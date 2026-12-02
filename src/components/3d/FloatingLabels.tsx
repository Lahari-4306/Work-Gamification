'use client'

import { useRef, useEffect, useMemo } from 'react'
import { useThree, useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { COLORS } from '../../utils'

interface FloatingLabelProps {
  text: string
  position: THREE.Vector3
  color?: number
  fontSize?: number
  alwaysVisible?: boolean
  maxDistance?: number
}

export function FloatingLabel({
  text,
  position,
  color = COLORS.text,
  fontSize = 0.08,
  alwaysVisible = false,
  maxDistance = 50,
}: FloatingLabelProps) {
  const { camera, scene } = useThree()
  const spriteRef = useRef<THREE.Sprite | null>(null)
  const textureRef = useRef<THREE.CanvasTexture | null>(null)

  const material = useMemo(() => {
    const canvas = document.createElement('canvas')
    const context = canvas.getContext('2d')!
    canvas.width = 512
    canvas.height = 128
    context.font = `bold ${fontSize * 4000}px system-ui, sans-serif`
    context.fillStyle = '#' + color.toString(16).padStart(6, '0')
    context.textAlign = 'center'
    context.textBaseline = 'middle'
    context.fillText(text, 256, 64)

    // Add background for readability
    const metrics = context.measureText(text)
    const padding = 20
    context.fillStyle = 'rgba(255, 255, 255, 0.9)'
    context.fillRect(
      256 - metrics.width / 2 - padding,
      64 - 40,
      metrics.width + padding * 2,
      80
    )
    context.fillStyle = '#' + color.toString(16).padStart(6, '0')
    context.fillText(text, 256, 64)

    const texture = new THREE.CanvasTexture(canvas)
    texture.needsUpdate = true
    textureRef.current = texture

    return new THREE.SpriteMaterial({
      map: texture,
      transparent: true,
      depthTest: !alwaysVisible,
      depthWrite: false,
      sizeAttenuation: true,
    })
  }, [text, color, fontSize])

  useEffect(() => {
    const sprite = new THREE.Sprite(material)
    sprite.position.copy(position)
    sprite.scale.set(4, 1, 1)
    sprite.userData = { labelText: text }
    spriteRef.current = sprite
    scene.add(sprite)

    return () => {
      scene.remove(sprite)
      material.dispose()
      textureRef.current?.dispose()
    }
  }, [scene, material, position])

  // Billboard to camera and distance scaling
  useFrame(() => {
    if (!spriteRef.current) return

    const distance = camera.position.distanceTo(position)
    if (distance > maxDistance && !alwaysVisible) {
      spriteRef.current.visible = false
      return
    }
    spriteRef.current.visible = true

    // Scale based on distance for readability
    const scale = Math.max(0.5, Math.min(2, 10 / distance))
    spriteRef.current.scale.set(4 * scale, 1 * scale, 1)
  })

  return null // Sprite is added to scene directly
}

// Multi-label manager for organized label groups
interface LabelGroupProps {
  labels: Array<{
    id: string
    text: string
    position: THREE.Vector3
    color?: number
    visible?: boolean
  }>
  camera: THREE.Camera
  maxDistance?: number
}

export function LabelGroup({ labels, camera, maxDistance = 30 }: LabelGroupProps) {
  const { scene } = useThree()
  const spritesRef = useRef<Map<string, THREE.Sprite>>(new Map())

  useEffect(() => {
    // Create/update sprites
    labels.forEach(label => {
      if (!label.visible) return

      let sprite = spritesRef.current.get(label.id)
      if (!sprite) {
        const canvas = document.createElement('canvas')
        const context = canvas.getContext('2d')!
        canvas.width = 512
        canvas.height = 128
        context.font = 'bold 48px system-ui, sans-serif'
        context.fillStyle = '#' + (label.color || COLORS.text).toString(16).padStart(6, '0')
        context.textAlign = 'center'
        context.textBaseline = 'middle'

        const metrics = context.measureText(label.text)
        const padding = 20
        context.fillStyle = 'rgba(255, 255, 255, 0.9)'
        context.fillRect(
          256 - metrics.width / 2 - padding,
          24,
          metrics.width + padding * 2,
          80
        )
        context.fillStyle = '#' + (label.color || COLORS.text).toString(16).padStart(6, '0')
        context.fillText(label.text, 256, 64)

        const texture = new THREE.CanvasTexture(canvas)
        texture.needsUpdate = true

        const material = new THREE.SpriteMaterial({
          map: texture,
          transparent: true,
          depthTest: true,
          depthWrite: false,
        })

        sprite = new THREE.Sprite(material)
        sprite.userData = { labelId: label.id }
        spritesRef.current.set(label.id, sprite)
        scene.add(sprite)
      }

      sprite.position.copy(label.position)
    })

    // Remove old sprites
    const currentIds = new Set(labels.filter(l => l.visible).map(l => l.id))
    spritesRef.current.forEach((sprite, id) => {
      if (!currentIds.has(id)) {
        scene.remove(sprite)
        sprite.material.dispose()
        if (sprite.material.map) sprite.material.map.dispose()
        spritesRef.current.delete(id)
      }
    })

    return () => {
      spritesRef.current.forEach(sprite => {
        scene.remove(sprite)
        sprite.material.dispose()
        if (sprite.material.map) sprite.material.map.dispose()
      })
      spritesRef.current.clear()
    }
  }, [scene, labels])

  // Update positions and visibility
  useFrame(() => {
    spritesRef.current.forEach(sprite => {
      const distance = camera.position.distanceTo(sprite.position)
      sprite.visible = distance <= maxDistance
      if (sprite.visible) {
        const scale = Math.max(0.5, Math.min(2, 15 / distance))
        sprite.scale.set(4 * scale, 1 * scale, 1)
      }
    })
  })

  return null
}

// HTML overlay labels (better for text quality)
interface HTMLLabelProps {
  text: string
  position: THREE.Vector3
  color?: string
  className?: string
  offset?: { x: number; y: number }
}

export function HTMLLabel({
  text,
  position,
  color = '#1e293b',
  className = '',
  offset = { x: 0, y: -30 },
}: HTMLLabelProps) {
  const { camera, gl } = useThree()
  const divRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const div = document.createElement('div')
    div.textContent = text
    div.style.cssText = `
      position: absolute;
      pointer-events: none;
      font-family: system-ui, sans-serif;
      font-size: 14px;
      font-weight: 600;
      color: ${color};
      background: rgba(255, 255, 255, 0.9);
      padding: 4px 10px;
      border-radius: 6px;
      box-shadow: 0 2px 8px rgba(0,0,0,0.1);
      white-space: nowrap;
      z-index: 100;
      transform: translate(-50%, -100%);
      transition: opacity 0.2s;
      ${className}
    `
    gl.domElement.parentElement?.appendChild(div)

    return () => {
      div.remove()
    }
  }, [gl, className])

  useEffect(() => {
    const updatePosition = () => {
      if (!divRef.current) return

      const vector = position.clone().project(camera)
      const x = (vector.x * 0.5 + 0.5) * gl.domElement.clientWidth
      const y = (-vector.y * 0.5 + 0.5) * gl.domElement.clientHeight

      // Check if behind camera
      const worldPos = position.clone()
      const cameraDir = new THREE.Vector3()
      camera.getWorldDirection(cameraDir)
      const toObject = worldPos.clone().sub(camera.position).normalize()
      const dot = cameraDir.dot(toObject)

      if (dot < 0) {
        divRef.current.style.opacity = '0'
        divRef.current.style.pointerEvents = 'none'
      } else {
        divRef.current.style.opacity = '1'
        divRef.current.style.left = `${x + offset.x}px`
        divRef.current.style.top = `${y + offset.y}px`
        divRef.current.style.pointerEvents = 'none'
      }
    }

    updatePosition()
    const handleRender = () => updatePosition()
    gl.setAnimationLoop(handleRender)

    return () => {
      gl.setAnimationLoop(null)
    }
  }, [camera, gl, position, offset])

  return null
}