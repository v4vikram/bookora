import type { ThreeElements } from '@react-three/fiber'
import * as THREE from 'three'

/** ink outline (inverted hull): a back-face copy pushed out along the normals */
export const outlineMat = new THREE.ShaderMaterial({
  side: THREE.BackSide,
  uniforms: { w: { value: 0.0058 }, c: { value: new THREE.Color('#22140c') } },
  vertexShader: `uniform float w; void main(){ vec3 p = position + normal * w; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`,
  fragmentShader: `uniform vec3 c; void main(){ gl_FragColor = vec4(c, 1.0); }`,
})

export function Inked({ geometry, material, ...rest }: { geometry: THREE.BufferGeometry; material: THREE.Material } & ThreeElements['group']) {
  return (
    <group {...rest}>
      <mesh geometry={geometry} material={material} castShadow />
      <mesh geometry={geometry} material={outlineMat} />
    </group>
  )
}

/** lathe around +y from a bottom → top profile (so normals face out); seam at the back */
export function latheUp(profile: [number, number][], segments = 48, xScale = 1, zScale = 1) {
  const g = new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), segments, Math.PI)
  g.scale(xScale, 1, zScale)
  g.computeVertexNormals()
  return g
}
