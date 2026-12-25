import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const artDir = path.resolve(__dirname, '..', 'public', 'art')
const audioDir = path.resolve(__dirname, '..', 'public', 'audio')
fs.mkdirSync(artDir, { recursive: true })
fs.mkdirSync(audioDir, { recursive: true })

const PALETTES = [
  ['#2b1055', '#7597de', '#f0c987', '#f472b6'],
  ['#0f2027', '#203a43', '#2c5364', '#7dd3fc'],
  ['#3a0ca3', '#7209b7', '#f72585', '#f0c987'],
  ['#1a0b2e', '#5a189a', '#c77dff', '#ffd6a5'],
  ['#0b132b', '#1c2541', '#3a506b', '#5bc0be'],
  ['#2d1b4e', '#6d28d9', '#f59e0b', '#fde68a'],
  ['#1b1026', '#4c1d95', '#db2777', '#fbcfe8'],
  ['#081c24', '#0f4c5c', '#22d3ee', '#a7f3d0'],
  ['#2b0a1f', '#831843', '#fb7185', '#fed7aa'],
  ['#141e30', '#243b55', '#a78bfa', '#f0c987'],
  ['#20143a', '#4338ca', '#e879f9', '#fef08a'],
  ['#0d2818', '#166534', '#86efac', '#fde68a'],
]

function svgCover(name, paletteIndex, variant = 0) {
  const [a, b, c, d] = PALETTES[paletteIndex % PALETTES.length]
  const seed = paletteIndex * 17 + variant * 7
  const r1 = 120 + (seed % 90)
  const r2 = 70 + (seed % 60)
  const cx1 = 240 + (seed % 220)
  const cy1 = 140 + (seed % 160)
  const cx2 = 760 - (seed % 180)
  const cy2 = 420 - (seed % 120)
  const motif = variant % 4
  let shapes = ''
  if (motif === 0) {
    shapes = `
      <circle cx="${cx1}" cy="${cy1}" r="${r1}" fill="url(#g2)" opacity=".72"/>
      <circle cx="${cx2}" cy="${cy2}" r="${r2}" fill="${d}" opacity=".35"/>
      <path d="M0 520 Q300 330 640 470 T1200 340 L1200 800 L0 800 Z" fill="${a}" opacity=".55"/>
      <path d="M0 620 Q380 430 720 570 T1200 450 L1200 800 L0 800 Z" fill="${b}" opacity=".45"/>`
  } else if (motif === 1) {
    shapes = `
      <ellipse cx="470" cy="380" rx="360" ry="210" transform="rotate(-18 470 380)" fill="url(#g2)" opacity=".65"/>
      <circle cx="880" cy="180" r="150" fill="${d}" opacity=".28"/>
      <g stroke="${d}" stroke-opacity=".35" fill="none" stroke-width="2">
        ${Array.from({ length: 9 }, (_, i) => `<circle cx="470" cy="380" rx="${60 + i * 38}" ry="${35 + i * 22}" transform="rotate(-18 470 380)"/>`).join('')}
      </g>`
  } else if (motif === 2) {
    shapes = `
      <path d="M120 800 L420 160 L720 800 Z" fill="url(#g2)" opacity=".5"/>
      <path d="M480 800 L820 120 L1140 800 Z" fill="${c}" opacity=".32"/>
      <circle cx="640" cy="250" r="110" fill="${d}" opacity=".5"/>
      <rect x="0" y="640" width="1200" height="160" fill="${a}" opacity=".6"/>`
  } else {
    shapes = `
      <circle cx="600" cy="400" r="290" fill="url(#g2)" opacity=".7"/>
      <circle cx="600" cy="400" r="190" fill="none" stroke="${d}" stroke-opacity=".6" stroke-width="3"/>
      <circle cx="600" cy="400" r="250" fill="none" stroke="${d}" stroke-opacity=".25" stroke-width="1.5"/>
      <path d="M0 400 Q300 250 600 400 T1200 400" stroke="${d}" stroke-opacity=".4" stroke-width="2" fill="none"/>`
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 800" width="1200" height="800">
  <defs>
    <linearGradient id="g1" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>
    <radialGradient id="g2" cx="35%" cy="30%"><stop offset="0" stop-color="${c}"/><stop offset="1" stop-color="${b}" stop-opacity=".2"/></radialGradient>
    <filter id="blur"><feGaussianBlur stdDeviation="42"/></filter>
    <filter id="grain"><feTurbulence type="fractalNoise" baseFrequency="0.75" numOctaves="2" stitchTiles="stitch"/><feColorMatrix type="saturate" values="0"/><feComponentTransfer><feFuncA type="linear" slope="0.06"/></feComponentTransfer></filter>
  </defs>
  <rect width="1200" height="800" fill="url(#g1)"/>
  <g filter="url(#blur)">${shapes}</g>
  ${shapes}
  <rect width="1200" height="800" filter="url(#grain)" opacity=".8"/>
  <rect width="1200" height="800" fill="none" stroke="#ffffff" stroke-opacity=".08" stroke-width="2"/>
</svg>`
}

const CATEGORY_NAMES = ['poetry', 'paintings', 'photography', 'music', 'stories', 'dance', 'digital', 'films', 'crafts', 'other']
CATEGORY_NAMES.forEach((name, i) => {
  fs.writeFileSync(path.join(artDir, `cat-${name}.svg`), svgCover(name, i, i % 4), 'utf8')
})
for (let i = 1; i <= 16; i++) {
  fs.writeFileSync(path.join(artDir, `art-${i}.svg`), svgCover(`art-${i}`, i - 1, (i + 1) % 4), 'utf8')
}
for (let i = 1; i <= 12; i++) {
  fs.writeFileSync(path.join(artDir, `cover-${i}.svg`), svgCover(`cover-${i}`, i + 2, i % 4), 'utf8')
}
for (let i = 1; i <= 12; i++) {
  const [a, b, c] = PALETTES[(i + 3) % PALETTES.length]
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width="200" height="200">
  <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${b}"/><stop offset="1" stop-color="${a}"/></linearGradient></defs>
  <rect width="200" height="200" rx="100" fill="url(#g)"/>
  <circle cx="100" cy="76" r="34" fill="${c}" opacity=".85"/>
  <path d="M36 186 Q100 118 164 186 Z" fill="${c}" opacity=".75"/>
  <circle cx="100" cy="100" r="96" fill="none" stroke="#fff" stroke-opacity=".22" stroke-width="4"/>
</svg>`
  fs.writeFileSync(path.join(artDir, `av-${i}.svg`), svg, 'utf8')
}

// Generate gentle ambient WAV recitation placeholders (5 seconds each, soft chord pad)
function wav(freqs) {
  const rate = 8000
  const seconds = 5
  const n = rate * seconds
  const buf = Buffer.alloc(44 + n * 2)
  buf.write('RIFF', 0); buf.writeUInt32LE(36 + n * 2, 4); buf.write('WAVE', 8)
  buf.write('fmt ', 12); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20)
  buf.writeUInt16LE(1, 22); buf.writeUInt32LE(rate, 24); buf.writeUInt32LE(rate * 2, 28)
  buf.writeUInt16LE(2, 32); buf.writeUInt16LE(16, 34)
  buf.write('data', 36); buf.writeUInt32LE(n * 2, 40)
  for (let i = 0; i < n; i++) {
    const t = i / rate
    const env = Math.min(1, t / 0.6) * Math.min(1, (seconds - t) / 0.8)
    let sample = 0
    for (let k = 0; k < freqs.length; k++) {
      sample += Math.sin(2 * Math.PI * freqs[k] * t) / (freqs.length * (k + 1))
    }
    buf.writeInt16LE(Math.round(sample * env * 9000), 44 + i * 2)
  }
  return buf
}
;[[220, 330, 440], [262, 392, 523], [196, 294, 392], [247, 370, 494]].forEach((chord, i) => {
  fs.writeFileSync(path.join(audioDir, `recitation-${i + 1}.wav`), wav(chord))
})

console.log('Generated 48 SVG artworks/avatars and 4 audio placeholders.')
