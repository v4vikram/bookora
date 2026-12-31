/** what the reader's fingers and keys ask for; the HUD writes it, Visitor.tsx reads it every frame */
export const input = {
  /** joystick, −1…1: x to the right, y forward */
  stick: { x: 0, y: 0 },
  keys: new Set<string>(),
  /** one-time wishes, cleared once they are carried out */
  greet: false,
  ride: false,
  /** back to where the page's scene is */
  home: false,
}

/** the other direction, for the HUD's compass: how far the scene is, and how far to the left of the view (radians) */
export const scene = { metres: 0, left: 0 }

const KEYS: Record<string, [number, number]> = {
  KeyW: [0, 1], ArrowUp: [0, 1], KeyS: [0, -1], ArrowDown: [0, -1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0],
}
export const isWalkKey = (code: string) => code in KEYS || code.startsWith('Shift')

/** where to go, relative to the camera: direction (length 0…1) and whether to run */
export function direction() {
  let { x, y } = input.stick
  // pushing the stick all the way means running
  let run = Math.hypot(x, y) > 0.92
  for (const code of input.keys) {
    x += KEYS[code]?.[0] ?? 0
    y += KEYS[code]?.[1] ?? 0
    if (code.startsWith('Shift')) run = true
  }
  const length = Math.hypot(x, y)
  return length > 1 ? { x: x / length, y: y / length, run } : { x, y, run }
}

export function resetInput() {
  input.stick.x = input.stick.y = 0
  input.keys.clear()
  input.greet = input.ride = input.home = false
}
