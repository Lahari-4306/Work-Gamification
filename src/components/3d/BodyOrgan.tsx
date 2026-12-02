'use client'

import { useRef, useEffect, useMemo } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { MATERIAL_PRESETS, COLORS } from '../../utils'
import { useQuality, useReducedMotion } from '../../hooks'

interface BodyOrganProps {
  type: 'brain' | 'heart' | 'lungs' | 'stomach' | 'liver' | 'intestines' | 'kidney' | 'femur' | 'skull' | 'spine' | 'biceps' | 'quadriceps'
  position?: THREE.Vector3
  scale?: number
  onClick?: (type: string, position: THREE.Vector3) => void
  onHover?: (type: string | null) => void
  isHighlighted?: boolean
}

export function BodyOrgan({
  type,
  position = new THREE.Vector3(0, 0, 0),
  scale = 1,
  onClick,
  onHover,
  isHighlighted = false,
}: BodyOrganProps) {
  const { geometryDetail } = useQuality()
  const reducedMotion = useReducedMotion()
  const { camera, raycaster, mouse, gl } = useThree()
  const groupRef = useRef<THREE.Group>(null)
  const meshRef = useRef<THREE.Mesh | null>(null)
  const hoverRef = useRef(false)

  const organGroup = useMemo(() => {
    const group = new THREE.Group()
    group.position.copy(position)
    group.scale.setScalar(scale)

    const detail = geometryDetail

    switch (type) {
      case 'brain':
        createBrain(group, detail)
        break
      case 'heart':
        createHeart(group, detail)
        break
      case 'lungs':
        createLungs(group, detail)
        break
      case 'stomach':
        createStomach(group, detail)
        break
      case 'liver':
        createLiver(group, detail)
        break
      case 'intestines':
        createIntestines(group, detail)
        break
      case 'kidney':
        createKidney(group, detail)
        break
      case 'femur':
        createFemur(group, detail)
        break
      case 'skull':
        createSkull(group, detail)
        break
      case 'spine':
        createSpine(group, detail)
        break
      case 'biceps':
        createBiceps(group, detail)
        break
      case 'quadriceps':
        createQuadriceps(group, detail)
        break
    }

    // Store reference to main mesh for interaction
    group.traverse(obj => {
      if (obj instanceof THREE.Mesh) {
        meshRef.current = obj
      }
    })

    return group
  }, [type, geometryDetail, position, scale])

  useEffect(() => {
    if (groupRef.current) {
      groupRef.current.add(organGroup)
    }
    return () => {
      if (groupRef.current) {
        groupRef.current.remove(organGroup)
      }
    }
  }, [organGroup])

  // Mouse interaction
  useEffect(() => {
    if (!meshRef.current) return

    const handlePointerMove = (event: MouseEvent) => {
      const rect = gl.domElement.getBoundingClientRect()
      mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1
      mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1

      raycaster.setFromCamera(mouse, camera)
      const intersects = raycaster.intersectObject(organGroup, true)

      if (intersects.length > 0 && !hoverRef.current) {
        hoverRef.current = true
        onHover?.(type)
        organGroup.traverse(obj => {
          if (obj instanceof THREE.Mesh && obj.material instanceof THREE.MeshStandardMaterial) {
            obj.material.emissiveIntensity = 0.2
          }
        })
      } else if (intersects.length === 0 && hoverRef.current) {
        hoverRef.current = false
        onHover?.(null)
        organGroup.traverse(obj => {
          if (obj instanceof THREE.Mesh && obj.material instanceof THREE.MeshStandardMaterial && !isHighlighted) {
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
      const intersects = raycaster.intersectObject(organGroup, true)

      if (intersects.length > 0) {
        const worldPos = new THREE.Vector3()
        intersects[0].object.getWorldPosition(worldPos)
        onClick?.(type, worldPos)
      }
    }

    gl.domElement.addEventListener('pointermove', handlePointerMove)
    gl.domElement.addEventListener('click', handleClick)

    return () => {
      gl.domElement.removeEventListener('pointermove', handlePointerMove)
      gl.domElement.removeEventListener('click', handleClick)
    }
  }, [camera, raycaster, mouse, gl, organGroup, onClick, onHover, type, isHighlighted])

  // Highlight effect
  useFrame(() => {
    if (!meshRef.current) return

    const mesh = meshRef.current
    if (mesh.material instanceof THREE.MeshStandardMaterial) {
      const targetEmissive = isHighlighted ? 0.3 : (hoverRef.current ? 0.2 : 0)
      mesh.material.emissiveIntensity = THREE.MathUtils.lerp(
        mesh.material.emissiveIntensity,
        targetEmissive,
        0.1
      )
    }
  })

  // Animation
  useFrame((state) => {
    if (reducedMotion || !groupRef.current) return
    const time = state.clock.elapsedTime

    switch (type) {
      case 'heart':
        // Heartbeat animation
        const beat = Math.sin(time * 6) * 0.05 + 1
        groupRef.current.scale.setScalar(scale * beat)
        break
      case 'lungs':
        // Breathing animation
        const breath = Math.sin(time * 2) * 0.03 + 1
        groupRef.current.scale.set(scale * breath, scale, scale * breath)
        break
      case 'brain':
        // Subtle pulse
        groupRef.current.rotation.y += 0.0005
        break
      default:
        groupRef.current.rotation.y += 0.001
    }
  })

  return <group ref={groupRef} />
}

function createBrain(group: THREE.Group, detail: number) {
  const material = MATERIAL_PRESETS.brain.clone()

  // Cerebrum (two hemispheres)
  const hemiGeo = new THREE.SphereGeometry(1, detail, detail, 0, Math.PI * 2, 0, Math.PI / 2)
  hemiGeo.scale(1.2, 0.8, 1)

  const leftHemi = new THREE.Mesh(hemiGeo, material)
  leftHemi.position.set(-0.5, 0, 0)
  leftHemi.rotation.y = Math.PI / 2
  group.add(leftHemi)

  const rightHemi = new THREE.Mesh(hemiGeo, material)
  rightHemi.position.set(0.5, 0, 0)
  rightHemi.rotation.y = -Math.PI / 2
  group.add(rightHemi)

  // Cerebellum
  const cerebellumGeo = new THREE.SphereGeometry(0.5, detail, detail)
  cerebellumGeo.scale(1.2, 0.6, 1)
  const cerebellum = new THREE.Mesh(cerebellumGeo, material)
  cerebellum.position.set(0, -0.6, 1)
  group.add(cerebellum)

  // Brainstem
  const brainstemGeo = new THREE.CylinderGeometry(0.2, 0.3, 0.8, detail)
  const brainstem = new THREE.Mesh(brainstemGeo, material)
  brainstem.position.set(0, -1, 0.3)
  group.add(brainstem)

  // Corpus callosum (connection)
  const corpusGeo = new THREE.BoxGeometry(1, 0.3, 0.8)
  const corpus = new THREE.Mesh(corpusGeo, material)
  corpus.position.set(0, 0.2, 0)
  group.add(corpus)
}

function createHeart(group: THREE.Group, detail: number) {
  const material = MATERIAL_PRESETS.heart.clone()

  // Main heart shape (simplified as modified spheres/capsules)
  const heartGeo = new THREE.SphereGeometry(1, detail, detail)
  heartGeo.scale(1, 1.2, 0.8)
  const heart = new THREE.Mesh(heartGeo, material)
  heart.position.set(0, -0.2, 0)
  group.add(heart)

  // Left ventricle (larger)
  const lvGeo = new THREE.SphereGeometry(0.7, detail, detail)
  lvGeo.scale(1, 1.3, 0.9)
  const lv = new THREE.Mesh(lvGeo, material)
  lv.position.set(-0.3, -0.4, 0)
  group.add(lv)

  // Right ventricle
  const rvGeo = new THREE.SphereGeometry(0.5, detail, detail)
  rvGeo.scale(1, 1, 0.8)
  const rv = new THREE.Mesh(rvGeo, material)
  rv.position.set(0.4, -0.2, 0)
  group.add(rv)

  // Aorta
  const aortaGeo = new THREE.CylinderGeometry(0.25, 0.2, 1, detail)
  const aorta = new THREE.Mesh(aortaGeo, material)
  aorta.position.set(0.1, 0.8, 0.2)
  aorta.rotation.x = -Math.PI / 6
  group.add(aorta)

  // Pulmonary artery
  const paGeo = new THREE.CylinderGeometry(0.2, 0.18, 0.8, detail)
  const pa = new THREE.Mesh(paGeo, material)
  pa.position.set(-0.3, 0.6, -0.2)
  pa.rotation.x = Math.PI / 6
  group.add(pa)

  // Vena cava
  const vcGeo = new THREE.CylinderGeometry(0.3, 0.25, 1.2, detail)
  const vc = new THREE.Mesh(vcGeo, material)
  vc.position.set(0, 1, 0.5)
  vc.rotation.x = -Math.PI / 4
  group.add(vc)
}

function createLungs(group: THREE.Group, detail: number) {
  const material = MATERIAL_PRESETS.lungs.clone()
  material.transparent = true
  material.opacity = 0.6

  // Left lung (2 lobes)
  const leftLungGeo = new THREE.SphereGeometry(1.2, detail, detail)
  leftLungGeo.scale(1, 1.5, 0.7)
  const leftLung = new THREE.Mesh(leftLungGeo, material)
  leftLung.position.set(-1.3, 0, 0)
  group.add(leftLung)

  // Right lung (3 lobes - slightly larger)
  const rightLungGeo = new THREE.SphereGeometry(1.3, detail, detail)
  rightLungGeo.scale(1, 1.5, 0.7)
  const rightLung = new THREE.Mesh(rightLungGeo, material)
  rightLung.position.set(1.3, 0, 0)
  group.add(rightLung)

  // Trachea
  const tracheaGeo = new THREE.CylinderGeometry(0.2, 0.25, 2, detail)
  const tracheaMat = new THREE.MeshStandardMaterial({
    color: COLORS.body.lungs,
    roughness: 0.6,
    transparent: true,
    opacity: 0.5,
  })
  const trachea = new THREE.Mesh(tracheaGeo, tracheaMat)
  trachea.position.set(0, 1.5, 0)
  group.add(trachea)

  // Bronchi
  const bronchusGeo = new THREE.CylinderGeometry(0.15, 0.15, 1, detail)
  const bronchusMat = new THREE.MeshStandardMaterial({
    color: COLORS.body.lungs,
    roughness: 0.6,
    transparent: true,
    opacity: 0.5,
  })

  const leftBronchus = new THREE.Mesh(bronchusGeo, bronchusMat)
  leftBronchus.position.set(-0.7, 0.8, 0)
  leftBronchus.rotation.z = Math.PI / 6
  group.add(leftBronchus)

  const rightBronchus = new THREE.Mesh(bronchusGeo, bronchusMat)
  rightBronchus.position.set(0.7, 0.8, 0)
  rightBronchus.rotation.z = -Math.PI / 6
  group.add(rightBronchus)
}

function createStomach(group: THREE.Group, detail: number) {
  const material = MATERIAL_PRESETS.digestive.clone()

  // Stomach J-shape
  const stomachGeo = new THREE.SphereGeometry(0.8, detail, detail)
  stomachGeo.scale(1.5, 1, 0.8)
  const stomach = new THREE.Mesh(stomachGeo, material)
  stomach.position.set(-0.5, 0, 0)
  stomach.rotation.z = -Math.PI / 8
  group.add(stomach)

  // Pylorus
  const pylorusGeo = new THREE.CylinderGeometry(0.15, 0.2, 0.5, detail)
  const pylorus = new THREE.Mesh(pylorusGeo, material)
  pylorus.position.set(0.6, -0.2, 0)
  pylorus.rotation.z = Math.PI / 2
  group.add(pylorus)
}

function createLiver(group: THREE.Group, detail: number) {
  const material = MATERIAL_PRESETS.digestive.clone()
  material.color.setHex(0x8b4513)

  // Liver (large, irregular)
  const liverGeo = new THREE.SphereGeometry(1.5, detail, detail)
  liverGeo.scale(1.5, 0.7, 1)
  const liver = new THREE.Mesh(liverGeo, material)
  liver.position.set(0.8, 0.5, 0)
  group.add(liver)

  // Gallbladder
  const gbGeo = new THREE.SphereGeometry(0.3, detail, detail)
  gbGeo.scale(1, 1.5, 0.8)
  const gbMat = new THREE.MeshStandardMaterial({
    color: 0x8fbc8f,
    roughness: 0.6,
    transparent: true,
    opacity: 0.7,
  })
  const gallbladder = new THREE.Mesh(gbGeo, gbMat)
  gallbladder.position.set(1.5, -0.2, 0.5)
  group.add(gallbladder)
}

function createIntestines(group: THREE.Group, detail: number) {
  const material = MATERIAL_PRESETS.digestive.clone()
  material.transparent = true
  material.opacity = 0.5

  // Small intestine (coiled)
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1, -1, 0),
    new THREE.Vector3(1, -1, 0),
    new THREE.Vector3(1, -1.5, 0),
    new THREE.Vector3(-1, -1.5, 0),
    new THREE.Vector3(-1, -2, 0),
    new THREE.Vector3(1, -2, 0),
  ])
  const siGeo = new THREE.TubeGeometry(curve, 60, 0.15, detail, false)
  const si = new THREE.Mesh(siGeo, material)
  group.add(si)

  // Large intestine (frame around small)
  const liCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1.5, -0.5, 0),
    new THREE.Vector3(-1.5, -2.5, 0),
    new THREE.Vector3(1.5, -2.5, 0),
    new THREE.Vector3(1.5, -0.5, 0),
  ])
  const liGeo = new THREE.TubeGeometry(liCurve, 40, 0.25, detail, false)
  const liMat = new THREE.MeshStandardMaterial({
    color: 0x8b4513,
    roughness: 0.7,
    transparent: true,
    opacity: 0.4,
  })
  const li = new THREE.Mesh(liGeo, liMat)
  group.add(li)
}

function createKidney(group: THREE.Group, detail: number) {
  const material = MATERIAL_PRESETS.digestive.clone()
  material.color.setHex(0x8b4513)

  // Kidney bean shape
  const kidneyGeo = new THREE.SphereGeometry(0.6, detail, detail)
  kidneyGeo.scale(1.5, 0.8, 0.7)
  const leftKidney = new THREE.Mesh(kidneyGeo, material)
  leftKidney.position.set(-1, 0.5, 0.5)
  leftKidney.rotation.y = Math.PI / 4
  group.add(leftKidney)

  const rightKidney = new THREE.Mesh(kidneyGeo, material)
  rightKidney.position.set(1, 0.5, 0.5)
  rightKidney.rotation.y = -Math.PI / 4
  group.add(rightKidney)
}

function createFemur(group: THREE.Group, detail: number) {
  const material = MATERIAL_PRESETS.skeleton.clone()

  // Femur shaft
  const shaftGeo = new THREE.CylinderGeometry(0.15, 0.15, 2, detail)
  const shaft = new THREE.Mesh(shaftGeo, material)
  shaft.position.set(0, -0.5, 0)
  group.add(shaft)

  // Femur head
  const headGeo = new THREE.SphereGeometry(0.3, detail, detail)
  const head = new THREE.Mesh(headGeo, material)
  head.position.set(0, 1, 0)
  group.add(head)

  // Greater trochanter
  const trochGeo = new THREE.SphereGeometry(0.2, detail, detail)
  trochGeo.scale(1, 0.5, 1)
  const trochanter = new THREE.Mesh(trochGeo, material)
  trochanter.position.set(-0.35, 0.7, 0)
  group.add(trochanter)

  // Condyles (knee end)
  const condyleGeo = new THREE.SphereGeometry(0.25, detail, detail)
  condyleGeo.scale(1.2, 0.7, 1)

  const medialCondyle = new THREE.Mesh(condyleGeo, material)
  medialCondyle.position.set(-0.2, -1.5, 0.1)
  group.add(medialCondyle)

  const lateralCondyle = new THREE.Mesh(condyleGeo, material)
  lateralCondyle.position.set(0.2, -1.5, 0.1)
  group.add(lateralCondyle)
}

function createSkull(group: THREE.Group, detail: number) {
  const material = MATERIAL_PRESETS.skeleton.clone()

  // Cranium
  const craniumGeo = new THREE.SphereGeometry(1, detail, detail)
  craniumGeo.scale(1, 1.1, 1.2)
  const cranium = new THREE.Mesh(craniumGeo, material)
  cranium.position.set(0, 0.2, 0)
  group.add(cranium)

  // Jaw
  const jawGeo = new THREE.BoxGeometry(0.8, 0.4, 1)
  const jaw = new THREE.Mesh(jawGeo, material)
  jaw.position.set(0, -1.2, 0.6)
  group.add(jaw)

  // Eye sockets (indentations)
  const socketGeo = new THREE.SphereGeometry(0.3, detail, detail)
  const socketMat = new THREE.MeshBasicMaterial({ color: 0x000000 })

  const leftSocket = new THREE.Mesh(socketGeo, socketMat)
  leftSocket.position.set(-0.35, 0.3, 0.9)
  leftSocket.scale.set(1, 1, 0.1)
  group.add(leftSocket)

  const rightSocket = new THREE.Mesh(socketGeo, socketMat)
  rightSocket.position.set(0.35, 0.3, 0.9)
  rightSocket.scale.set(1, 1, 0.1)
  group.add(rightSocket)
}

function createSpine(group: THREE.Group, detail: number) {
  const material = MATERIAL_PRESETS.skeleton.clone()

  // Vertebrae stack
  for (let i = 0; i < 12; i++) {
    const vertebraGeo = new THREE.CylinderGeometry(0.3, 0.3, 0.25, detail)
    const vertebra = new THREE.Mesh(vertebraGeo, material)
    vertebra.position.set(0, i * 0.3 - 1.5, 0)

    // Spinous process
    const processGeo = new THREE.BoxGeometry(0.1, 0.4, 0.2)
    const process = new THREE.Mesh(processGeo, material)
    process.position.set(0, 0.3, -0.25)
    vertebra.add(process)

    // Transverse processes
    const transverseGeo = new THREE.BoxGeometry(0.5, 0.05, 0.15)
    const leftTrans = new THREE.Mesh(transverseGeo, material)
    leftTrans.position.set(-0.35, 0, 0)
    vertebra.add(leftTrans)

    const rightTrans = new THREE.Mesh(transverseGeo, material)
    rightTrans.position.set(0.35, 0, 0)
    vertebra.add(rightTrans)

    group.add(vertebra)
  }

  // Sacrum
  const sacrumGeo = new THREE.CylinderGeometry(0.4, 0.2, 1, detail)
  const sacrum = new THREE.Mesh(sacrumGeo, material)
  sacrum.position.set(0, -2.1, 0)
  group.add(sacrum)
}

function createBiceps(group: THREE.Group, detail: number) {
  const material = MATERIAL_PRESETS.muscular.clone()

  // Long head
  const longGeo = new THREE.CapsuleGeometry(0.2, 1.5, 4, detail)
  const longHead = new THREE.Mesh(longGeo, material)
  longHead.position.set(-0.15, -0.5, 0)
  longHead.rotation.z = Math.PI / 2
  group.add(longHead)

  // Short head
  const shortGeo = new THREE.CapsuleGeometry(0.18, 1.2, 4, detail)
  const shortHead = new THREE.Mesh(shortGeo, material)
  shortHead.position.set(0.15, -0.3, 0)
  shortHead.rotation.z = Math.PI / 2
  group.add(shortHead)

  // Tendon
  const tendonGeo = new THREE.CylinderGeometry(0.08, 0.08, 0.5, detail)
  const tendonMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.8,
    transparent: true,
    opacity: 0.6,
  })
  const tendon = new THREE.Mesh(tendonGeo, tendonMat)
  tendon.position.set(0, 1, 0)
  group.add(tendon)
}

function createQuadriceps(group: THREE.Group, detail: number) {
  const material = MATERIAL_PRESETS.muscular.clone()

  // Four heads (simplified as two main masses)
  const rectFemGeo = new THREE.CapsuleGeometry(0.25, 1.8, 4, detail)
  const rectFem = new THREE.Mesh(rectFemGeo, material)
  rectFem.position.set(0, -0.5, 0.1)
  rectFem.rotation.z = Math.PI / 2
  group.add(rectFem)

  // Vastus lateralis
  const vlGeo = new THREE.CapsuleGeometry(0.2, 1.5, 4, detail)
  const vl = new THREE.Mesh(vlGeo, material)
  vl.position.set(0.3, -0.3, 0)
  vl.rotation.z = Math.PI / 2
  group.add(vl)

  // Vastus medialis
  const vmGeo = new THREE.CapsuleGeometry(0.2, 1.5, 4, detail)
  const vm = new THREE.Mesh(vmGeo, material)
  vm.position.set(-0.3, -0.3, 0)
  vm.rotation.z = Math.PI / 2
  group.add(vm)

  // Patella
  const patellaGeo = new THREE.SphereGeometry(0.2, detail, detail)
  patellaGeo.scale(1.2, 0.7, 1)
  const patellaMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.7,
    transparent: true,
    opacity: 0.8,
  })
  const patella = new THREE.Mesh(patellaGeo, patellaMat)
  patella.position.set(0, -1.6, 0.3)
  group.add(patella)
}