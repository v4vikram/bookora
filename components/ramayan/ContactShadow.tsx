import * as THREE from 'three'

let mat: THREE.MeshBasicMaterial | null = null
function material() {
  if (!mat) {
    const c = document.createElement('canvas')
    c.width = c.height = 64
    const ctx = c.getContext('2d')!
    const g = ctx.createRadialGradient(32, 32, 4, 32, 32, 32)
    g.addColorStop(0, 'rgba(20,8,4,0.6)')
    g.addColorStop(1, 'rgba(20,8,4,0)')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, 64, 64)
    mat = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false })
  }
  return mat
}

/** a soft dark spot under the feet, so nobody floats */
export function ContactShadow() {
  return (
    <mesh material={material()} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]} renderOrder={1}>
      <planeGeometry args={[1, 0.9]} />
    </mesh>
  )
}
