// Performance monitoring and optimization utilities

export class FPSMonitor {
  private frames: number[] = []
  private lastTime: number = 0
  private callback: ((fps: number) => void) | null = null
  private animationId: number | null = null

  constructor(callback?: (fps: number) => void) {
    this.callback = callback || null
  }

  start(): void {
    this.lastTime = performance.now()
    this.tick()
  }

  stop(): void {
    if (this.animationId) {
      cancelAnimationFrame(this.animationId)
      this.animationId = null
    }
  }

  private tick = (): void => {
    const now = performance.now()
    const delta = now - this.lastTime
    this.lastTime = now

    const fps = 1000 / delta
    this.frames.push(fps)

    // Keep last 60 frames
    if (this.frames.length > 60) {
      this.frames.shift()
    }

    if (this.callback && this.frames.length >= 10) {
      const avgFPS = this.frames.reduce((a, b) => a + b, 0) / this.frames.length
      this.callback(Math.round(avgFPS))
    }

    this.animationId = requestAnimationFrame(this.tick)
  }

  getFPS(): number {
    if (this.frames.length === 0) return 60
    return Math.round(this.frames.reduce((a, b) => a + b, 0) / this.frames.length)
  }
}

export function estimateDeviceTier(): 'low' | 'medium' | 'high' {
  const cores = navigator.hardwareConcurrency || 4
  const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory || 4
  const isMobile = /Android|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent)

  if (isMobile || cores <= 2 || memory <= 2) return 'low'
  if (cores >= 8 && memory >= 8) return 'high'
  return 'medium'
}

export function checkWebGLSupport(): boolean {
  try {
    const canvas = document.createElement('canvas')
    const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl')
    return !!gl
  } catch {
    return false
  }
}

export function checkWebGL2Support(): boolean {
  try {
    const canvas = document.createElement('canvas')
    const gl = canvas.getContext('webgl2')
    return !!gl
  } catch {
    return false
  }
}

export function getMaxTextureSize(): number {
  try {
    const canvas = document.createElement('canvas')
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl')
    if (gl) return gl.getParameter(gl.MAX_TEXTURE_SIZE)
  } catch {}
  return 2048
}

export function disposeThreeObject(obj: THREE.Object3D): void {
  if (obj instanceof THREE.Mesh) {
    obj.geometry?.dispose()
    if (obj.material) {
      if (Array.isArray(obj.material)) {
        obj.material.forEach(m => m.dispose())
      } else {
        obj.material.dispose()
      }
    }
  }
  obj.children.forEach(child => disposeThreeObject(child))
}

import * as THREE from 'three'

// Memory tracking
export function getMemoryInfo(): { used: number; total: number; limit: number } | null {
  if ('memory' in performance) {
    const mem = (performance as Performance & { memory: { usedJSHeapSize: number; totalJSHeapSize: number; jsHeapSizeLimit: number } }).memory
    return {
      used: Math.round(mem.usedJSHeapSize / 1024 / 1024),
      total: Math.round(mem.totalJSHeapSize / 1024 / 1024),
      limit: Math.round(mem.jsHeapSizeLimit / 1024 / 1024),
    }
  }
  return null
}

// Throttle function for performance
export function throttle<T extends (...args: unknown[]) => void>(
  fn: T,
  limit: number
): (...args: Parameters<T>) => void {
  let inThrottle = false
  return (...args: Parameters<T>) => {
    if (!inThrottle) {
      fn(...args)
      inThrottle = true
      setTimeout(() => (inThrottle = false), limit)
    }
  }
}

// Debounce function
export function debounce<T extends (...args: unknown[]) => void>(
  fn: T,
  delay: number
): (...args: Parameters<T>) => void {
  let timeoutId: ReturnType<typeof setTimeout> | null = null
  return (...args: Parameters<T>) => {
    if (timeoutId) clearTimeout(timeoutId)
    timeoutId = setTimeout(() => fn(...args), delay)
  }
}