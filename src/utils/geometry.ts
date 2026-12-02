import * as THREE from 'three'
import { COLORS } from './colors'
import { MATERIAL_PRESETS } from './materials'

// Procedural geometry helpers for biological structures

export function createDNAHelix(
  radius: number = 1,
  height: number = 10,
  turns: number = 3,
  basePairsPerTurn: number = 10,
  strandThickness: number = 0.08,
  baseThickness: number = 0.15,
  geometryDetail: number = 16
): { group: THREE.Group; basePairs: THREE.Mesh[] } {
  const group = new THREE.Group()
  const basePairs: THREE.Mesh[] = []
  const totalBasePairs = turns * basePairsPerTurn
  const heightStep = height / totalBasePairs

  // Create two strands
  const strandGeometry = new THREE.CylinderGeometry(strandThickness, strandThickness, height, geometryDetail, 1, true)
  const strandMaterial = MATERIAL_PRESETS.dnaBackbone

  // Position strands in helix formation
  const strandPositions = new Float32Array(strandGeometry.attributes.position.count * 3)
  const strandPositions2 = new Float32Array(strandGeometry.attributes.position.count * 3)
  const originalPositions = strandGeometry.attributes.position.array

  for (let i = 0; i < originalPositions.length; i += 3) {
    const y = originalPositions[i + 1]
    const normalizedY = (y + height / 2) / height
    const angle = normalizedY * turns * Math.PI * 2
    const x = Math.cos(angle) * radius
    const z = Math.sin(angle) * radius

    // Strand 1
    strandPositions[i] = x
    strandPositions[i + 1] = y
    strandPositions[i + 2] = z

    // Strand 2 (opposite phase)
    const angle2 = angle + Math.PI
    strandPositions2[i] = Math.cos(angle2) * radius
    strandPositions2[i + 1] = y
    strandPositions2[i + 2] = Math.sin(angle2) * radius
  }

  strandGeometry.setAttribute('position', new THREE.BufferAttribute(strandPositions, 3))
  strandGeometry.computeVertexNormals()

  const strandGeometry2 = strandGeometry.clone()
  strandGeometry2.setAttribute('position', new THREE.BufferAttribute(strandPositions2, 3))
  strandGeometry2.computeVertexNormals()

  const strandMesh1 = new THREE.Mesh(strandGeometry, strandMaterial)
  const strandMesh2 = new THREE.Mesh(strandGeometry2, strandMaterial)

  group.add(strandMesh1)
  group.add(strandMesh2)

  // Create base pairs
  const baseMaterials = [
    MATERIAL_PRESETS.dnaBaseA,
    MATERIAL_PRESETS.dnaBaseT,
    MATERIAL_PRESETS.dnaBaseG,
    MATERIAL_PRESETS.dnaBaseC,
  ]

  for (let i = 0; i < totalBasePairs; i++) {
    const y = -height / 2 + i * heightStep + heightStep / 2

    // Random base pair (A-T or G-C)
    const isAT = Math.random() > 0.5
    const baseIndex = isAT ? (Math.random() > 0.5 ? 0 : 1) : (Math.random() > 0.5 ? 2 : 3)
    const baseMaterial = baseMaterials[baseIndex]

    const baseGeometry = new THREE.CylinderGeometry(baseThickness, baseThickness, radius * 2, 6)
    const baseMesh = new THREE.Mesh(baseGeometry, baseMaterial)
    baseMesh.rotation.z = Math.PI / 2
    baseMesh.position.set(0, y, 0)
    baseMesh.userData = { baseIndex, basePairIndex: i, isAT }

    group.add(baseMesh)
    basePairs.push(baseMesh)
  }

  return { group, basePairs }
}

export function createOrganelleGeometry(type: string, detail: number = 16): THREE.BufferGeometry {
  switch (type) {
    case 'nucleus':
      return new THREE.SphereGeometry(1.2, detail, detail)
    case 'mitochondria':
      return new THREE.CapsuleGeometry(0.3, 1.2, 4, detail)
    case 'ribosomes':
      return new THREE.SphereGeometry(0.15, 8, 8)
    case 'golgi':
      return new THREE.BoxGeometry(0.8, 0.15, 0.4, 1, 1, 1)
    case 'er':
      return new THREE.TorusGeometry(0.6, 0.1, 8, detail)
    case 'chloroplasts':
      return new THREE.CylinderGeometry(0.4, 0.4, 0.8, 8)
    case 'vacuole':
      return new THREE.SphereGeometry(0.8, detail, detail)
    case 'membrane':
      return new THREE.SphereGeometry(3, detail, detail)
    case 'cytoplasm':
      return new THREE.SphereGeometry(2.8, detail, detail)
    default:
      return new THREE.SphereGeometry(1, detail, detail)
  }
}

export function createMoleculeGeometry(atomCount: number = 6, bondLength: number = 0.5, detail: number = 12): THREE.Group {
  const group = new THREE.Group()
  const atomGeometry = new THREE.SphereGeometry(0.15, detail, detail)
  const bondGeometry = new THREE.CylinderGeometry(0.05, 0.05, bondLength, 8)

  // Create a simple ring molecule (like benzene)
  for (let i = 0; i < atomCount; i++) {
    const angle = (i / atomCount) * Math.PI * 2
    const x = Math.cos(angle) * bondLength
    const z = Math.sin(angle) * bondLength

    const atomMaterial = MATERIAL_PRESETS.dnaBackbone.clone()
    atomMaterial.color.setHex(i % 2 === 0 ? COLORS.accent : COLORS.text)

    const atom = new THREE.Mesh(atomGeometry, atomMaterial)
    atom.position.set(x, 0, z)
    group.add(atom)

    // Bond to next atom
    if (i < atomCount - 1) {
      const nextAngle = ((i + 1) / atomCount) * Math.PI * 2
      const nextX = Math.cos(nextAngle) * bondLength
      const nextZ = Math.sin(nextAngle) * bondLength

      const bond = new THREE.Mesh(bondGeometry, MATERIAL_PRESETS.dnaBackbone)
      bond.position.set((x + nextX) / 2, 0, (z + nextZ) / 2)
      bond.lookAt(nextX, 0, nextZ)
      bond.rotateX(Math.PI / 2)
      group.add(bond)
    }
  }

  // Close the ring
  const lastAngle = ((atomCount - 1) / atomCount) * Math.PI * 2
  const lastX = Math.cos(lastAngle) * bondLength
  const lastZ = Math.sin(lastAngle) * bondLength
  const bond = new THREE.Mesh(bondGeometry, MATERIAL_PRESETS.dnaBackbone)
  bond.position.set(lastX / 2, 0, lastZ / 2)
  bond.lookAt(bondLength, 0, 0)
  bond.rotateX(Math.PI / 2)
  group.add(bond)

  return group
}

export function createCreatureSilhouette(type: string, detail: number = 12): THREE.Group {
  const group = new THREE.Group()

  switch (type) {
    case 'fish': {
      // Simple fish shape
      const bodyGeometry = new THREE.SphereGeometry(1, detail, detail)
      bodyGeometry.scale(2, 0.6, 0.4)
      const body = new THREE.Mesh(bodyGeometry, MATERIAL_PRESETS.earlyLife)
      group.add(body)

      // Tail
      const tailGeometry = new THREE.ConeGeometry(0.4, 0.8, 4)
      tailGeometry.rotateZ(Math.PI / 2)
      const tail = new THREE.Mesh(tailGeometry, MATERIAL_PRESETS.earlyLife)
      tail.position.set(-2, 0, 0)
      group.add(tail)

      // Fin
      const finGeometry = new THREE.ConeGeometry(0.3, 0.5, 4)
      finGeometry.rotateX(Math.PI / 2)
      const fin = new THREE.Mesh(finGeometry, MATERIAL_PRESETS.earlyLife)
      fin.position.set(0, 0.4, 0)
      group.add(fin)
      break
    }
    case 'dinosaur': {
      // Simple dinosaur
      const bodyGeometry = new THREE.CapsuleGeometry(0.5, 1.5, 4, detail)
      const body = new THREE.Mesh(bodyGeometry, MATERIAL_PRESETS.dinosaur)
      body.rotation.z = Math.PI / 2
      group.add(body)

      // Head
      const headGeometry = new THREE.SphereGeometry(0.4, 8, 8)
      const head = new THREE.Mesh(headGeometry, MATERIAL_PRESETS.dinosaur)
      head.position.set(1.2, 0.5, 0)
      group.add(head)

      // Tail
      const tailGeometry = new THREE.ConeGeometry(0.3, 1.5, 4)
      tailGeometry.rotateZ(Math.PI / 2)
      const tail = new THREE.Mesh(tailGeometry, MATERIAL_PRESETS.dinosaur)
      tail.position.set(-1.5, 0, 0)
      group.add(tail)
      break
    }
    case 'mammal': {
      // Simple mammal
      const bodyGeometry = new THREE.CapsuleGeometry(0.4, 1.2, 4, detail)
      const body = new THREE.Mesh(bodyGeometry, MATERIAL_PRESETS.mammal)
      body.rotation.z = Math.PI / 2
      group.add(body)

      const headGeometry = new THREE.SphereGeometry(0.3, 8, 8)
      const head = new THREE.Mesh(headGeometry, MATERIAL_PRESETS.mammal)
      head.position.set(0.9, 0.3, 0)
      group.add(head)
      break
    }
    case 'human': {
      // Simple human silhouette
      const torsoGeometry = new THREE.CapsuleGeometry(0.3, 1, 4, detail)
      const torso = new THREE.Mesh(torsoGeometry, MATERIAL_PRESETS.human)
      group.add(torso)

      const headGeometry = new THREE.SphereGeometry(0.25, 8, 8)
      const head = new THREE.Mesh(headGeometry, MATERIAL_PRESETS.human)
      head.position.set(0, 0.8, 0)
      group.add(head)

      const legGeometry = new THREE.CapsuleGeometry(0.1, 0.8, 4, detail)
      const leg1 = new THREE.Mesh(legGeometry, MATERIAL_PRESETS.human)
      leg1.position.set(-0.15, -0.9, 0)
      group.add(leg1)

      const leg2 = new THREE.Mesh(legGeometry, MATERIAL_PRESETS.human)
      leg2.position.set(0.15, -0.9, 0)
      group.add(leg2)
      break
    }
    default: {
      const geometry = new THREE.SphereGeometry(1, detail, detail)
      const mesh = new THREE.Mesh(geometry, MATERIAL_PRESETS.earlyLife)
      group.add(mesh)
    }
  }

  return group
}

export function createMicroorganismGeometry(type: string, detail: number = 12): THREE.Group {
  const group = new THREE.Group()

  switch (type) {
    case 'bacteria-rod': {
      const geometry = new THREE.CapsuleGeometry(0.2, 0.8, 4, detail)
      const mesh = new THREE.Mesh(geometry, MATERIAL_PRESETS.bacteria)
      group.add(mesh)
      break
    }
    case 'bacteria-sphere': {
      const geometry = new THREE.SphereGeometry(0.3, detail, detail)
      const mesh = new THREE.Mesh(geometry, MATERIAL_PRESETS.bacteria)
      group.add(mesh)
      break
    }
    case 'bacteria-spiral': {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, -0.5, 0),
        new THREE.Vector3(0.2, -0.25, 0.2),
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(-0.2, 0.25, -0.2),
        new THREE.Vector3(0, 0.5, 0),
      ])
      const geometry = new THREE.TubeGeometry(curve, 20, 0.1, 8, false)
      const mesh = new THREE.Mesh(geometry, MATERIAL_PRESETS.bacteria)
      group.add(mesh)
      break
    }
    case 'virus': {
      // Icosahedral virus capsid
      const geometry = new THREE.IcosahedronGeometry(0.5, 1)
      const mesh = new THREE.Mesh(geometry, MATERIAL_PRESETS.virus)
      group.add(mesh)

      // Spike proteins
      const spikeGeometry = new THREE.ConeGeometry(0.05, 0.2, 4)
      for (let i = 0; i < 12; i++) {
        const spike = new THREE.Mesh(spikeGeometry, MATERIAL_PRESETS.virus)
        const vertex = geometry.attributes.position.array
        const x = vertex[i * 3]
        const y = vertex[i * 3 + 1]
        const z = vertex[i * 3 + 2]
        spike.position.set(x * 1.2, y * 1.2, z * 1.2)
        spike.lookAt(0, 0, 0)
        spike.rotateX(Math.PI / 2)
        group.add(spike)
      }
      break
    }
    case 'protozoa': {
      // Amoeba-like shape with pseudopods
      const geometry = new THREE.SphereGeometry(0.5, detail, detail)
      const positions = geometry.attributes.position.array
      for (let i = 0; i < positions.length; i += 3) {
        positions[i] += (Math.random() - 0.5) * 0.3
        positions[i + 1] += (Math.random() - 0.5) * 0.3
        positions[i + 2] += (Math.random() - 0.5) * 0.3
      }
      geometry.attributes.position.needsUpdate = true
      geometry.computeVertexNormals()
      const mesh = new THREE.Mesh(geometry, MATERIAL_PRESETS.protozoa)
      group.add(mesh)
      break
    }
    case 'fungi': {
      // Hyphae-like branching
      const trunkGeometry = new THREE.CylinderGeometry(0.1, 0.15, 1, 8)
      const trunk = new THREE.Mesh(trunkGeometry, MATERIAL_PRESETS.fungi)
      group.add(trunk)

      for (let i = 0; i < 3; i++) {
        const branchGeometry = new THREE.CylinderGeometry(0.05, 0.08, 0.6, 6)
        const branch = new THREE.Mesh(branchGeometry, MATERIAL_PRESETS.fungi)
        branch.position.set(
          (Math.random() - 0.5) * 0.3,
          0.3 + i * 0.2,
          (Math.random() - 0.5) * 0.3
        )
        branch.rotation.set(
          (Math.random() - 0.5) * 0.5,
          0,
          (Math.random() - 0.5) * 0.5
        )
        group.add(branch)
      }
      break
    }
  }

  return group
}

export function createParticleField(
  count: number,
  radius: number = 20,
  color: number = COLORS.particles.default,
  size: number = 0.1
): THREE.Points {
  const geometry = new THREE.BufferGeometry()
  const positions = new Float32Array(count * 3)
  const colors = new Float32Array(count * 3)
  const sizes = new Float32Array(count)

  for (let i = 0; i < count; i++) {
    // Spherical distribution
    const theta = Math.random() * Math.PI * 2
    const phi = Math.acos(2 * Math.random() - 1)
    const r = Math.pow(Math.random(), 1 / 3) * radius

    positions[i * 3] = r * Math.sin(phi) * Math.cos(theta)
    positions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta)
    positions[i * 3 + 2] = r * Math.cos(phi)

    // Random color variation
    const colorVariation = 0.8 + Math.random() * 0.4
    colors[i * 3] = ((color >> 16) & 255) / 255 * colorVariation
    colors[i * 3 + 1] = ((color >> 8) & 255) / 255 * colorVariation
    colors[i * 3 + 2] = (color & 255) / 255 * colorVariation

    sizes[i] = size * (0.5 + Math.random() * 1.5)
  }

  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3))
  geometry.setAttribute('size', new THREE.BufferAttribute(sizes, 1))

  const material = new THREE.PointsMaterial({
    size: size,
    vertexColors: true,
    transparent: true,
    opacity: 0.6,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    sizeAttenuation: true,
  })

  return new THREE.Points(geometry, material)
}

export function createFloatingLabel(
  text: string,
  position: THREE.Vector3,
  color: number = COLORS.text,
  fontSize: number = 0.1
): THREE.Sprite {
  const canvas = document.createElement('canvas')
  const context = canvas.getContext('2d')!
  canvas.width = 256
  canvas.height = 128
  context.font = `bold ${fontSize * 1000}px system-ui, sans-serif`
  context.fillStyle = '#' + color.toString(16).padStart(6, '0')
  context.textAlign = 'center'
  context.textBaseline = 'middle'
  context.fillText(text, 128, 64)

  const texture = new THREE.CanvasTexture(canvas)
  texture.needsUpdate = true

  const material = new THREE.SpriteMaterial({
    map: texture,
    transparent: true,
    depthTest: false,
    depthWrite: false,
  })

  const sprite = new THREE.Sprite(material)
  sprite.position.copy(position)
  sprite.scale.set(2, 1, 1)
  sprite.userData = { text }

  return sprite
}