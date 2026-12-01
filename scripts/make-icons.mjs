// Generates the app icons (PNG) with no image libraries: draws the neural-map logo and writes PNG files.
import { writeFileSync, mkdirSync } from 'node:fs'
import { deflateSync } from 'node:zlib'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const outDir = join(dirname(fileURLToPath(import.meta.url)), '..', 'public')
mkdirSync(outDir, { recursive: true })

const crcTable = new Uint32Array(256).map((_, n) => {
  let c = n
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
  return c >>> 0
})
const crc32 = (buf) => {
  let c = 0xffffffff
  for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}
const chunk = (type, data) => {
  const len = Buffer.alloc(4)
  len.writeUInt32BE(data.length)
  const td = Buffer.concat([Buffer.from(type), data])
  const crc = Buffer.alloc(4)
  crc.writeUInt32BE(crc32(td))
  return Buffer.concat([len, td, crc])
}
const png = (size, rgba) => {
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(size, 0)
  ihdr.writeUInt32BE(size, 4)
  ihdr[8] = 8
  ihdr[9] = 6
  const raw = Buffer.alloc((size * 4 + 1) * size)
  for (let y = 0; y < size; y++) {
    raw[y * (size * 4 + 1)] = 0
    rgba.copy(raw, y * (size * 4 + 1) + 1, y * size * 4, (y + 1) * size * 4)
  }
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ])
}

const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]
const BG = hex('#26215C')
const LINE = hex('#AFA9EC')
// Nodes in unit coordinates: [x, y, half-diagonal, colour]
const NODES = [
  [0.3, 0.27, 0.095, hex('#1D9E75')],
  [0.7, 0.42, 0.13, hex('#7F77DD')],
  [0.31, 0.62, 0.085, hex('#CECBF6')],
  [0.68, 0.8, 0.085, hex('#CECBF6')],
]

const segDist = (px, py, ax, ay, bx, by) => {
  const dx = bx - ax, dy = by - ay
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy)))
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy))
}

const render = (size, { maskable }) => {
  const SS = 3
  const scale = maskable ? 0.72 : 0.92
  const buf = Buffer.alloc(size * size * 4)
  const lineW = 0.022
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let r = 0, g = 0, b = 0, a = 0
      for (let sy = 0; sy < SS; sy++) {
        for (let sx = 0; sx < SS; sx++) {
          // unit coords, then undo the safe-zone scale around the centre
          const ux = ((x + (sx + 0.5) / SS) / size - 0.5) / scale + 0.5
          const uy = ((y + (sy + 0.5) / SS) / size - 0.5) / scale + 0.5
          let col = null
          for (const [cx, cy, rad, c] of NODES) {
            if (Math.abs(ux - cx) + Math.abs(uy - cy) <= rad) col = c
          }
          if (!col) {
            for (let i = 0; i < NODES.length - 1; i++) {
              const [ax, ay] = NODES[i], [bx, by] = NODES[i + 1]
              if (segDist(ux, uy, ax, ay, bx, by) <= lineW) col = LINE
            }
          }
          // the rounded tile is only for the non-maskable icon; maskable fills the whole square
          let inside = true
          if (!maskable) {
            const rr = 0.2
            const qx = Math.max(Math.abs(x / size + 0.5 / size - 0.5) - (0.5 - rr), 0)
            const qy = Math.max(Math.abs(y / size + 0.5 / size - 0.5) - (0.5 - rr), 0)
            inside = Math.hypot(qx, qy) <= rr
          }
          if (!inside) continue
          const c = col || BG
          r += c[0]; g += c[1]; b += c[2]; a += 255
        }
      }
      const n = SS * SS
      const o = (y * size + x) * 4
      const cov = a / 255 / n
      buf[o] = cov ? Math.round(r / (a / 255)) : 0
      buf[o + 1] = cov ? Math.round(g / (a / 255)) : 0
      buf[o + 2] = cov ? Math.round(b / (a / 255)) : 0
      buf[o + 3] = Math.round(cov * 255)
    }
  }
  return buf
}

for (const [name, size, maskable] of [
  ['icon-192.png', 192, false],
  ['icon-512.png', 512, false],
  ['icon-maskable-512.png', 512, true],
]) {
  writeFileSync(join(outDir, name), png(size, render(size, { maskable })))
  console.log('wrote', name)
}
