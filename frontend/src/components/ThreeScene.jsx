import { useEffect, useRef, useMemo } from 'react'
import * as THREE from 'three'

/**
 * Mid-immersive Three.js background — a floating constellation/network
 * of particles connected by lines. Represents adaptive learning connections.
 */
export default function ThreeScene() {
  const mountRef = useRef(null)

  useEffect(() => {
    const container = mountRef.current
    if (!container) return

    // ── Setup ──────────────────────────────────────────────────────────
    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(60, container.clientWidth / container.clientHeight, 0.1, 1000)
    camera.position.z = 30

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
    renderer.setSize(container.clientWidth, container.clientHeight)
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.setClearColor(0x000000, 0)
    container.appendChild(renderer.domElement)

    // ── Particles ──────────────────────────────────────────────────────
    const particleCount = 200
    const positions = new Float32Array(particleCount * 3)
    const velocities = new Float32Array(particleCount * 3)
    const colors = new Float32Array(particleCount * 3)

    const purple = new THREE.Color(0x7c3aed)
    const cyan = new THREE.Color(0x06b6d4)

    for (let i = 0; i < particleCount; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 50
      positions[i * 3 + 1] = (Math.random() - 0.5) * 50
      positions[i * 3 + 2] = (Math.random() - 0.5) * 30

      velocities[i * 3] = (Math.random() - 0.5) * 0.02
      velocities[i * 3 + 1] = (Math.random() - 0.5) * 0.02
      velocities[i * 3 + 2] = (Math.random() - 0.5) * 0.01

      const t = Math.random()
      const color = purple.clone().lerp(cyan, t)
      colors[i * 3] = color.r
      colors[i * 3 + 1] = color.g
      colors[i * 3 + 2] = color.b
    }

    const particleGeometry = new THREE.BufferGeometry()
    particleGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
    particleGeometry.setAttribute('color', new THREE.BufferAttribute(colors, 3))

    const particleMaterial = new THREE.PointsMaterial({
      size: 0.15,
      vertexColors: true,
      transparent: true,
      opacity: 0.8,
      blending: THREE.AdditiveBlending,
      sizeAttenuation: true,
    })

    const particles = new THREE.Points(particleGeometry, particleMaterial)
    scene.add(particles)

    // ── Connection Lines ───────────────────────────────────────────────
    const lineMaterial = new THREE.LineBasicMaterial({
      color: 0x7c3aed,
      transparent: true,
      opacity: 0.08,
      blending: THREE.AdditiveBlending,
    })

    // ── Floating Geometries ────────────────────────────────────────────
    const geoGroup = new THREE.Group()

    const icoGeo = new THREE.IcosahedronGeometry(1.2, 0)
    const icoMat = new THREE.MeshBasicMaterial({ color: 0x7c3aed, wireframe: true, transparent: true, opacity: 0.15 })
    const ico = new THREE.Mesh(icoGeo, icoMat)
    ico.position.set(-12, 5, -10)
    geoGroup.add(ico)

    const torusGeo = new THREE.TorusGeometry(1.5, 0.3, 8, 20)
    const torusMat = new THREE.MeshBasicMaterial({ color: 0x06b6d4, wireframe: true, transparent: true, opacity: 0.12 })
    const torus = new THREE.Mesh(torusGeo, torusMat)
    torus.position.set(14, -6, -8)
    geoGroup.add(torus)

    const octGeo = new THREE.OctahedronGeometry(0.9, 0)
    const octMat = new THREE.MeshBasicMaterial({ color: 0xa78bfa, wireframe: true, transparent: true, opacity: 0.18 })
    const oct = new THREE.Mesh(octGeo, octMat)
    oct.position.set(8, 8, -5)
    geoGroup.add(oct)

    scene.add(geoGroup)

    // ── Mouse interaction ──────────────────────────────────────────────
    const mouse = { x: 0, y: 0 }
    const handleMouseMove = (e) => {
      mouse.x = (e.clientX / window.innerWidth) * 2 - 1
      mouse.y = -(e.clientY / window.innerHeight) * 2 + 1
    }
    window.addEventListener('mousemove', handleMouseMove)

    // ── Animation loop ─────────────────────────────────────────────────
    let linesMesh = null
    let animId

    const animate = () => {
      animId = requestAnimationFrame(animate)
      const time = Date.now() * 0.001

      // Update particle positions
      const pos = particleGeometry.attributes.position.array
      for (let i = 0; i < particleCount; i++) {
        pos[i * 3] += velocities[i * 3]
        pos[i * 3 + 1] += velocities[i * 3 + 1]
        pos[i * 3 + 2] += velocities[i * 3 + 2]

        // Boundary wrapping
        for (let j = 0; j < 3; j++) {
          const limit = j === 2 ? 15 : 25
          if (pos[i * 3 + j] > limit) pos[i * 3 + j] = -limit
          if (pos[i * 3 + j] < -limit) pos[i * 3 + j] = limit
        }
      }
      particleGeometry.attributes.position.needsUpdate = true

      // Update connection lines (connect nearby particles)
      if (linesMesh) scene.remove(linesMesh)
      const linePositions = []
      const connectionDist = 8

      for (let i = 0; i < particleCount; i++) {
        for (let j = i + 1; j < particleCount; j++) {
          const dx = pos[i * 3] - pos[j * 3]
          const dy = pos[i * 3 + 1] - pos[j * 3 + 1]
          const dz = pos[i * 3 + 2] - pos[j * 3 + 2]
          const dist = Math.sqrt(dx * dx + dy * dy + dz * dz)
          if (dist < connectionDist) {
            linePositions.push(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2])
            linePositions.push(pos[j * 3], pos[j * 3 + 1], pos[j * 3 + 2])
          }
        }
      }

      if (linePositions.length > 0) {
        const lineGeo = new THREE.BufferGeometry()
        lineGeo.setAttribute('position', new THREE.Float32BufferAttribute(linePositions, 3))
        linesMesh = new THREE.LineSegments(lineGeo, lineMaterial)
        scene.add(linesMesh)
      }

      // Rotate floating geometries
      ico.rotation.x = time * 0.3
      ico.rotation.y = time * 0.2
      torus.rotation.x = time * 0.2
      torus.rotation.z = time * 0.15
      oct.rotation.y = time * 0.4

      // Subtle camera movement based on mouse
      camera.position.x += (mouse.x * 3 - camera.position.x) * 0.02
      camera.position.y += (mouse.y * 2 - camera.position.y) * 0.02
      camera.lookAt(scene.position)

      renderer.render(scene, camera)
    }

    animate()

    // ── Resize handler ─────────────────────────────────────────────────
    const handleResize = () => {
      camera.aspect = container.clientWidth / container.clientHeight
      camera.updateProjectionMatrix()
      renderer.setSize(container.clientWidth, container.clientHeight)
    }
    window.addEventListener('resize', handleResize)

    // ── Cleanup ────────────────────────────────────────────────────────
    return () => {
      cancelAnimationFrame(animId)
      window.removeEventListener('mousemove', handleMouseMove)
      window.removeEventListener('resize', handleResize)
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement)
      }
      renderer.dispose()
    }
  }, [])

  return <div ref={mountRef} className="three-canvas" />
}
