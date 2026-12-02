'use client'

import { useRef, useEffect, useMemo, useState } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { CanvasWrapper } from '../3d/CanvasWrapper'
import { ParticleField } from '../3d/ParticleField'
import { MouseParallax } from '../3d/CameraController'
import { useQuality, useReducedMotion } from '../../hooks'
import { HTMLLabel } from '../3d/FloatingLabels'
import { COLORS } from '../../utils'

interface HumanBodyIslandProps {
  onOrganClick?: (organ: string, position: THREE.Vector3, info: string) => void
  className?: string
}

export function HumanBodyIsland({
  onOrganClick,
  className = '',
}: HumanBodyIslandProps) {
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
      <HumanBodyScene
        particleCount={particleCount}
        geometryDetail={geometryDetail}
        onOrganClick={onOrganClick}
        reducedMotion={reducedMotion}
      />
    </CanvasWrapper>
  )
}

function HumanBodyScene({
  particleCount,
  geometryDetail,
  onOrganClick,
  reducedMotion,
}: {
  particleCount: number
  geometryDetail: number
  onOrganClick?: (organ: string, position: THREE.Vector3, info: string) => void
  reducedMotion: boolean
}) {
  const { camera, scene, gl } = useThree()
  const [selectedOrgan, setSelectedOrgan] = useState<{ name: string; position: THREE.Vector3; info: string } | null>(null)
  const organRefs = useRef<Map<string, THREE.Group>>(new Map())
  const [currentSystem, setCurrentSystem] = useState<'overview' | 'circulatory' | 'nervous' | 'digestive' | 'respiratory'>('overview')

  // Initial camera
  useEffect(() => {
    camera.position.set(0, 0, 10)
    camera.lookAt(0, -0.5, 0)
  }, [camera])

  // Create body with organ systems
  const body = useMemo(() => {
    const group = new THREE.Group()

    // Create torso
    const torso = createTorso(geometryDetail)
    group.add(torso)

    // Create head
    const head = createHead(geometryDetail)
    head.position.set(0, 3.2, 0)
    group.add(head)

    // Create arms
    const leftArm = createArm(true, geometryDetail)
    leftArm.position.set(-1.8, 1, 0)
    group.add(leftArm)

    const rightArm = createArm(false, geometryDetail)
    rightArm.position.set(1.8, 1, 0)
    group.add(rightArm)

    // Create legs
    const leftLeg = createLeg(true, geometryDetail)
    leftLeg.position.set(-0.6, -3, 0)
    group.add(leftLeg)

    const rightLeg = createLeg(false, geometryDetail)
    rightLeg.position.set(0.6, -3, 0)
    group.add(rightLeg)

    return group
  }, [geometryDetail])

  // Create individual organs
  useEffect(() => {
    // Heart
    const heart = createHeartOrgan(geometryDetail)
    heart.position.set(-0.4, 1.2, 0.5)
    heart.userData = {
      name: 'Heart',
      info: 'Muscular pump that circulates blood. Beats ~100,000 times/day. Four chambers: two atria, two ventricles.',
      system: 'circulatory',
    }
    scene.add(heart)
    organRefs.current.set('heart', heart)

    // Lungs
    const leftLung = createLung(true, geometryDetail)
    leftLung.position.set(-1.1, 1.5, 0)
    leftLung.userData = {
      name: 'Left Lung',
      info: 'Exchanges oxygen and CO2. Two lobes. Receives deoxygenated blood from heart via pulmonary artery.',
      system: 'respiratory',
    }
    scene.add(leftLung)
    organRefs.current.set('left-lung', leftLung)

    const rightLung = createLung(false, geometryDetail)
    rightLung.position.set(1.1, 1.5, 0)
    rightLung.userData = {
      name: 'Right Lung',
      info: 'Exchanges oxygen and CO2. Three lobes. Sends oxygenated blood to heart via pulmonary veins.',
      system: 'respiratory',
    }
    scene.add(rightLung)
    organRefs.current.set('right-lung', rightLung)

    // Brain
    const brain = createBrain(geometryDetail)
    brain.position.set(0, 3.5, 0)
    brain.userData = {
      name: 'Brain',
      info: 'Control center of nervous system. ~86 billion neurons. Processes sensory info, controls movement, cognition, emotion.',
      system: 'nervous',
    }
    scene.add(brain)
    organRefs.current.set('brain', brain)

    // Liver
    const liver = createLiver(geometryDetail)
    liver.position.set(1.2, 0.2, 0)
    liver.userData = {
      name: 'Liver',
      info: 'Largest internal organ. Detoxifies blood, produces bile, stores glycogen, synthesizes proteins. Over 500 functions.',
      system: 'digestive',
    }
    scene.add(liver)
    organRefs.current.set('liver', liver)

    // Stomach
    const stomach = createStomach(geometryDetail)
    stomach.position.set(-0.3, -0.3, 0.3)
    stomach.userData = {
      name: 'Stomach',
      info: 'J-shaped muscular sac. Secretes acid and enzymes to break down food. Holds ~1.5 liters. Churns food into chyme.',
      system: 'digestive',
    }
    scene.add(stomach)
    organRefs.current.set('stomach', stomach)

    // Intestines
    const intestines = createIntestines(geometryDetail)
    intestines.position.set(0, -1.5, -0.2)
    intestines.userData = {
      name: 'Intestines',
      info: 'Small intestine (6m): absorbs nutrients. Large intestine (1.5m): absorbs water, forms feces. Home to trillions of microbes.',
      system: 'digestive',
    }
    scene.add(intestines)
    organRefs.current.set('intestines', intestines)

    // Kidneys
    const leftKidney = createKidney(true, geometryDetail)
    leftKidney.position.set(-0.8, -0.5, -0.3)
    leftKidney.userData = {
      name: 'Left Kidney',
      info: 'Filters blood, removes waste, balances electrolytes and fluid. Produces urine. Filters ~180L blood/day.',
      system: 'circulatory',
    }
    scene.add(leftKidney)
    organRefs.current.set('left-kidney', leftKidney)

    const rightKidney = createKidney(false, geometryDetail)
    rightKidney.position.set(0.8, -0.5, -0.3)
    rightKidney.userData = {
      name: 'Right Kidney',
      info: 'Filters blood, removes waste, balances electrolytes and fluid. Slightly lower due to liver above.',
      system: 'circulatory',
    }
    scene.add(rightKidney)
    organRefs.current.set('right-kidney', rightKidney)

    // Spinal cord
    const spinalCord = createSpinalCord(geometryDetail)
    spinalCord.position.set(0, 0.5, 0.8)
    spinalCord.userData = {
      name: 'Spinal Cord',
      info: 'Main communication highway between brain and body. 31 pairs of spinal nerves. Protected by vertebral column.',
      system: 'nervous',
    }
    scene.add(spinalCord)
    organRefs.current.set('spinal-cord', spinalCord)

    // Blood vessels (major)
    const vessels = createMajorVessels(geometryDetail)
    scene.add(vessels)
    organRefs.current.set('major-vessels', vessels)

    return () => {
      organRefs.current.forEach(group => {
        scene.remove(group)
        group.traverse(child => {
          if (child instanceof THREE.Mesh) {
            child.geometry?.dispose()
            if (Array.isArray(child.material)) child.material.forEach(m => m.dispose())
            else child.material?.dispose()
          }
        })
      })
      organRefs.current.clear()
    }
  }, [scene, geometryDetail])

  // Scroll camera movement - tour through body systems
  useFrame(() => {
    if (reducedMotion) return
    const scrollY = window.scrollY
    const maxScroll = document.documentElement.scrollHeight - window.innerHeight
    const progress = Math.min(scrollY / maxScroll, 1)

    if (progress < 0.2) {
      // Overview
      setCurrentSystem('overview')
      const angle = progress * Math.PI * 2
      camera.position.x = Math.sin(angle) * 10
      camera.position.z = Math.cos(angle) * 10
      camera.position.y = 0
      camera.lookAt(0, -0.5, 0)
    } else if (progress < 0.4) {
      // Circulatory
      setCurrentSystem('circulatory')
      const localProgress = (progress - 0.2) / 0.2
      camera.position.x = THREE.MathUtils.lerp(Math.sin(Math.PI * 0.4) * 10, -0.5, localProgress)
      camera.position.z = THREE.MathUtils.lerp(Math.cos(Math.PI * 0.4) * 10, 2, localProgress)
      camera.position.y = THREE.MathUtils.lerp(0, 1, localProgress)
      camera.lookAt(-0.4, 1.2, 0.5)
    } else if (progress < 0.6) {
      // Respiratory
      setCurrentSystem('respiratory')
      const localProgress = (progress - 0.4) / 0.2
      camera.position.x = THREE.MathUtils.lerp(-0.5, 0, localProgress)
      camera.position.z = THREE.MathUtils.lerp(2, 2.5, localProgress)
      camera.position.y = THREE.MathUtils.lerp(1, 1.5, localProgress)
      camera.lookAt(0, 1.5, 0)
    } else if (progress < 0.8) {
      // Digestive
      setCurrentSystem('digestive')
      const localProgress = (progress - 0.6) / 0.2
      camera.position.x = THREE.MathUtils.lerp(0, 1, localProgress)
      camera.position.z = THREE.MathUtils.lerp(2.5, 2, localProgress)
      camera.position.y = THREE.MathUtils.lerp(1.5, -0.5, localProgress)
      camera.lookAt(0, -0.5, 0)
    } else {
      // Nervous
      setCurrentSystem('nervous')
      const localProgress = (progress - 0.8) / 0.2
      camera.position.x = THREE.MathUtils.lerp(1, 0, localProgress)
      camera.position.z = THREE.MathUtils.lerp(2, 4, localProgress)
      camera.position.y = THREE.MathUtils.lerp(-0.5, 3.5, localProgress)
      camera.lookAt(0, 3.5, 0)
    }
  })

  // Raycasting for organ interaction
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
      organRefs.current.forEach(obj => objects.push(obj))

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
      organRefs.current.forEach(obj => objects.push(obj))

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
          setSelectedOrgan({
            name: parent.userData.name,
            position: worldPos,
            info: parent.userData.info,
          })
          onOrganClick?.(parent.userData.name, worldPos, parent.userData.info)
        }
      }
    }

    gl.domElement.addEventListener('pointermove', handlePointerMove)
    gl.domElement.addEventListener('click', handleClick)

    return () => {
      gl.domElement.removeEventListener('pointermove', handlePointerMove)
      gl.domElement.removeEventListener('click', handleClick)
    }
  }, [camera, gl, onOrganClick])

  // Labels for visible organs
  const labels = useMemo(() => {
    const lbls: Array<{ id: string; text: string; position: THREE.Vector3; color: number }> = []
    organRefs.current.forEach((obj, id) => {
      if (obj.userData.name && (obj.userData.system === currentSystem || currentSystem === 'overview')) {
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
  }, [currentSystem])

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

      {/* Body silhouette */}
      <primitive object={body} />

      {/* Organs */}
      {Array.from(organRefs.current.values()).map((group, i) => (
        <primitive key={i} object={group} />
      ))}

      {/* Blood particle flow */}
      <ParticleField
        count={particleCount}
        radius={5}
        color={0xef4444}
        size={0.03}
        speed={1.5}
      />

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

      {/* Selected organ info */}
      {selectedOrgan && (
        <HTMLLabel
          text={`${selectedOrgan.name}`}
          position={selectedOrgan.position.clone().add(new THREE.Vector3(0, 1.5, 0))}
          color="#1e293b"
          className="text-sm font-medium px-3 py-2 bg-white/90 rounded-lg shadow-lg"
          offset={{ x: 0, y: -50 }}
        />
      )}

      {/* Current system indicator */}
      <HTMLLabel
        text={`System: ${currentSystem.charAt(0).toUpperCase() + currentSystem.slice(1)}`}
        position={new THREE.Vector3(0, 4.5, 0)}
        color="#1e293b"
        className="text-sm font-semibold px-4 py-2 bg-white/90 rounded-lg shadow-lg"
        offset={{ x: 0, y: -20 }}
      />

      <MouseParallax enabled={!reducedMotion} intensity={0.1} smoothing={0.03} />
    </>
  )
}

// Body part creation functions
function createTorso(detail: number) {
  const group = new THREE.Group()
  const mat = new THREE.MeshStandardMaterial({
    color: 0xf5e6d3,
    roughness: 0.8,
    metalness: 0,
    transparent: true,
    opacity: 0.3,
  })

  // Torso main
  const torsoGeo = new THREE.CapsuleGeometry(1.2, 2.5, 4, detail)
  const torso = new THREE.Mesh(torsoGeo, mat)
  group.add(torso)

  // Shoulders
  const shoulderGeo = new THREE.SphereGeometry(0.5, detail, detail)
  const leftShoulder = new THREE.Mesh(shoulderGeo, mat)
  leftShoulder.position.set(-1.6, 1.5, 0)
  leftShoulder.scale.set(1, 0.8, 1)
  group.add(leftShoulder)

  const rightShoulder = new THREE.Mesh(shoulderGeo, mat)
  rightShoulder.position.set(1.6, 1.5, 0)
  rightShoulder.scale.set(1, 0.8, 1)
  group.add(rightShoulder)

  // Hips
  const hipGeo = new THREE.CapsuleGeometry(1.3, 0.3, 4, detail)
  const hips = new THREE.Mesh(hipGeo, mat)
  hips.position.set(0, -2, 0)
  group.add(hips)

  return group
}

function createHead(detail: number) {
  const group = new THREE.Group()
  const mat = new THREE.MeshStandardMaterial({
    color: 0xf5e6d3,
    roughness: 0.8,
    metalness: 0,
    transparent: true,
    opacity: 0.3,
  })

  const headGeo = new THREE.SphereGeometry(0.9, detail, detail)
  headGeo.scale(1, 1.1, 1)
  const head = new THREE.Mesh(headGeo, mat)
  group.add(head)

  // Neck
  const neckGeo = new THREE.CylinderGeometry(0.3, 0.4, 0.5, detail)
  const neck = new THREE.Mesh(neckGeo, mat)
  neck.position.set(0, -1.2, 0)
  group.add(neck)

  return group
}

function createArm(isLeft: boolean, detail: number) {
  const group = new THREE.Group()
  const mat = new THREE.MeshStandardMaterial({
    color: 0xf5e6d3,
    roughness: 0.8,
    metalness: 0,
    transparent: true,
    opacity: 0.3,
  })

  const upperArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.25, 1.2, 4, detail), mat)
  upperArm.position.set(0, -0.6, 0)
  group.add(upperArm)

  const lowerArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 1, 4, detail), mat)
  lowerArm.position.set(0, -1.8, 0)
  group.add(lowerArm)

  const hand = new THREE.Mesh(new THREE.SphereGeometry(0.25, detail, detail), mat)
  hand.position.set(0, -2.3, 0)
  group.add(hand)

  if (!isLeft) {
    group.scale.x = -1
  }

  return group
}

function createLeg(isLeft: boolean, detail: number) {
  const group = new THREE.Group()
  const mat = new THREE.MeshStandardMaterial({
    color: 0xf5e6d3,
    roughness: 0.8,
    metalness: 0,
    transparent: true,
    opacity: 0.3,
  })

  const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.3, 1.5, 4, detail), mat)
  thigh.position.set(0, -0.75, 0)
  group.add(thigh)

  const shin = new THREE.Mesh(new THREE.CapsuleGeometry(0.25, 1.3, 4, detail), mat)
  shin.position.set(0, -2.1, 0)
  group.add(shin)

  const foot = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.2, 0.6), mat)
  foot.position.set(0, -2.9, 0.15)
  group.add(foot)

  if (!isLeft) {
    group.scale.x = -1
  }

  return group
}

function createHeartOrgan(detail: number) {
  const group = new THREE.Group()
  const mat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    roughness: 0.4,
    metalness: 0.1,
    emissive: 0xef4444,
    emissiveIntensity: 0.1,
  })

  const heartGeo = new THREE.SphereGeometry(0.4, detail, detail)
  heartGeo.scale(1, 1.2, 0.7)
  group.add(new THREE.Mesh(heartGeo, mat))

  // Aorta
  const aorta = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.08, 0.6, detail), mat)
  aorta.position.set(0, 0.8, 0.1)
  aorta.rotation.x = -Math.PI / 6
  group.add(aorta)

  return group
}

function createLung(isLeft: boolean, detail: number) {
  const group = new THREE.Group()
  const mat = new THREE.MeshStandardMaterial({
    color: isLeft ? 0xfb923c : 0xf97316,
    roughness: 0.6,
    metalness: 0,
    transparent: true,
    opacity: 0.5,
  })

  const lobeCount = isLeft ? 2 : 3
  for (let i = 0; i < lobeCount; i++) {
    const lobe = new THREE.Mesh(new THREE.SphereGeometry(0.35, detail, detail), mat)
    lobe.position.set((isLeft ? -1 : 1) * 0.1, i * 0.3 - 0.3, 0)
    lobe.scale.set(1, 1.3, 0.8)
    group.add(lobe)
  }

  // Trachea/bronchus
  const bronchi = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.1, 0.5, detail), mat)
  bronchi.position.set((isLeft ? -1 : 1) * 0.2, 0.5, 0)
  group.add(bronchi)

  return group
}

function createBrain(detail: number) {
  const group = new THREE.Group()
  const mat = new THREE.MeshStandardMaterial({
    color: 0xe5e5e5,
    roughness: 0.7,
    metalness: 0,
    transparent: true,
    opacity: 0.4,
  })

  // Cerebrum (two hemispheres)
  const hemiGeo = new THREE.SphereGeometry(0.6, detail, detail)
  hemiGeo.scale(1, 0.8, 1.2)

  const leftHemi = new THREE.Mesh(hemiGeo, mat)
  leftHemi.position.set(-0.3, 0, 0)
  group.add(leftHemi)

  const rightHemi = new THREE.Mesh(hemiGeo, mat)
  rightHemi.position.set(0.3, 0, 0)
  group.add(rightHemi)

  // Cerebellum
  const cerebellumGeo = new THREE.SphereGeometry(0.3, detail, detail)
  cerebellumGeo.scale(1.2, 0.6, 1)
  const cerebellum = new THREE.Mesh(cerebellumGeo, mat)
  cerebellum.position.set(0, -0.4, 0.7)
  group.add(cerebellum)

  // Brainstem
  const stemGeo = new THREE.CylinderGeometry(0.15, 0.2, 0.5, detail)
  const stem = new THREE.Mesh(stemGeo, mat)
  stem.position.set(0, -0.7, 0)
  group.add(stem)

  // Wrinkles (gyri) - simplified as small bumps
  const wrinkleMat = new THREE.MeshStandardMaterial({
    color: 0xd4d4d4,
    roughness: 0.7,
  })
  for (let i = 0; i < 12; i++) {
    const wr = new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 0.3, 4, detail), wrinkleMat)
    const angle = (i / 12) * Math.PI * 2
    wr.position.set(Math.cos(angle) * 0.5, (Math.random() - 0.5) * 0.4, Math.sin(angle) * 0.5 + 0.3)
    wr.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI)
    group.add(wr)
  }

  return group
}

function createLiver(detail: number) {
  const group = new THREE.Group()
  const mat = new THREE.MeshStandardMaterial({
    color: 0x9a3412,
    roughness: 0.5,
    metalness: 0.1,
  })

  const liverGeo = new THREE.SphereGeometry(0.6, detail, detail)
  liverGeo.scale(1.5, 0.7, 1)
  group.add(new THREE.Mesh(liverGeo, mat))

  return group
}

function createStomach(_detail: number) {
  const group = new THREE.Group()
  const mat = new THREE.MeshStandardMaterial({
    color: 0xf97316,
    roughness: 0.5,
    metalness: 0.1,
    transparent: true,
    opacity: 0.6,
  })

  // J-shaped stomach
  const stomachGeo = new THREE.TorusGeometry(0.4, 0.2, 8, 16, Math.PI * 1.5)
  const stomach = new THREE.Mesh(stomachGeo, mat)
  stomach.rotation.x = -Math.PI / 2
  group.add(stomach)

  return group
}

function createIntestines(_detail: number) {
  const group = new THREE.Group()

  // Small intestine - coiled tube
  const smallMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    roughness: 0.6,
    metalness: 0,
    transparent: true,
    opacity: 0.5,
  })

  const tubeGeo = new THREE.CylinderGeometry(0.15, 0.15, 0.5, 8)
  const tubeMat = smallMat

  // Create coiled path
  for (let i = 0; i < 10; i++) {
    const segment = new THREE.Mesh(tubeGeo, tubeMat)
    const angle = i * 0.5
    const r = 0.3 + i * 0.05
    segment.position.set(Math.cos(angle) * r, -0.5 - i * 0.3, Math.sin(angle) * r)
    segment.lookAt(
      Math.cos(angle + 0.5) * (r + 0.05),
      -0.5 - (i + 1) * 0.3,
      Math.sin(angle + 0.5) * (r + 0.05)
    )
    segment.rotateX(Math.PI / 2)
    group.add(segment)
  }

  // Large intestine - frame around small
  const largeMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    roughness: 0.6,
    metalness: 0,
    transparent: true,
    opacity: 0.4,
  })

  const largeGeo = new THREE.TorusGeometry(0.8, 0.12, 8, 32)
  const large = new THREE.Mesh(largeGeo, largeMat)
  large.rotation.x = -Math.PI / 2
  large.position.set(0, -1.5, 0)
  group.add(large)

  return group
}

function createKidney(isLeft: boolean, detail: number) {
  const group = new THREE.Group()
  const mat = new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    roughness: 0.5,
    metalness: 0.1,
  })

  const kidneyGeo = new THREE.CapsuleGeometry(0.25, 0.5, 4, detail)
  const kidney = new THREE.Mesh(kidneyGeo, mat)
  kidney.rotation.z = isLeft ? -0.3 : 0.3
  group.add(kidney)

  // Ureter
  const ureter = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.6, detail), mat)
  ureter.position.set(isLeft ? -0.1 : 0.1, -0.5, -0.1)
  group.add(ureter)

  return group
}

function createSpinalCord(detail: number) {
  const group = new THREE.Group()
  const mat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    roughness: 0.5,
    metalness: 0.1,
    emissive: 0xfef08a,
    emissiveIntensity: 0.05,
  })

  const cordGeo = new THREE.CylinderGeometry(0.12, 0.12, 4, detail)
  const cord = new THREE.Mesh(cordGeo, mat)
  cord.rotation.x = Math.PI / 2
  group.add(cord)

  // Spinal nerves
  const nerveMat = new THREE.MeshStandardMaterial({
    color: 0xfde047,
    roughness: 0.5,
    emissive: 0xfde047,
    emissiveIntensity: 0.1,
  })
  for (let i = 0; i < 8; i++) {
    const nerve = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.8, 6), nerveMat)
    nerve.position.set(0, -1.8 + i * 0.5, 0)
    nerve.rotation.z = Math.PI / 2
    group.add(nerve)

    const nerve2 = nerve.clone()
    nerve2.scale.x = -1
    group.add(nerve2)
  }

  return group
}

function createMajorVessels(detail: number) {
  const group = new THREE.Group()

  // Aorta (red - oxygenated)
  const aortaMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    roughness: 0.4,
    emissive: 0xef4444,
    emissiveIntensity: 0.1,
  })
  const aortaGeo = new THREE.CylinderGeometry(0.12, 0.1, 4, detail)
  const aorta = new THREE.Mesh(aortaGeo, aortaMat)
  aorta.position.set(-0.2, -0.5, 0.3)
  aorta.rotation.x = Math.PI / 2
  group.add(aorta)

  // Vena cava (blue - deoxygenated)
  const venaMat = new THREE.MeshStandardMaterial({
    color: 0x3b82f6,
    roughness: 0.4,
    emissive: 0x3b82f6,
    emissiveIntensity: 0.1,
  })
  const venaGeo = new THREE.CylinderGeometry(0.15, 0.13, 4, detail)
  const vena = new THREE.Mesh(venaGeo, venaMat)
  vena.position.set(0.2, -0.5, 0.3)
  vena.rotation.x = Math.PI / 2
  group.add(vena)

  // Pulmonary artery
  const pulmArt = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1, detail), venaMat)
  pulmArt.position.set(-0.4, 1.5, 0.2)
  pulmArt.rotation.x = -Math.PI / 3
  group.add(pulmArt)

  // Pulmonary veins
  for (let i = 0; i < 4; i++) {
    const pv = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.8, detail), aortaMat)
    pv.position.set((i - 1.5) * 0.3, 1.2, -0.2)
    pv.rotation.x = Math.PI / 4
    group.add(pv)
  }

  return group
}

import { createLazyIsland } from '../3d/Island'
export const LazyHumanBodyIsland = createLazyIsland(() => import('./HumanBodyIsland').then(m => ({ default: m.HumanBodyIsland })) as Promise<{ default: React.ComponentType<any> }>, undefined, 'HumanBodyIsland')