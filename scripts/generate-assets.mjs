import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const root = path.resolve(__dirname, '..')
const artDir = path.join(root, 'public', 'art')
const audioDir = path.join(root, 'public', 'audio')
fs.mkdirSync(artDir, { recursive: true })
fs.mkdirSync(audioDir, { recursive: true })

const palettes = [
  ['#2d0b48', '#7c3aed', '#f0c987'], ['#1c0f36', '#ec4899', '#8b5cf6'],
  ['#0b2536', '#0ea5e9', '#f0c987'], ['#2a1420', '#f472b6', '#fbbf24'],
  ['#14261c', '#34d399', '#f0c987'], ['#241331', '#c084fc', '#f9a8d4'],
  ['#2b1209', '#fb923c', '#fde68a'], ['#0f172a', '#38bdf8', '#a78bfa'],
  ['#23102b', '#e879f9', '#f0c987'], ['#12221f', '#2dd4bf', '#f6dfae'],
  ['#2b1320', '#fb7185', '#f0c987'], ['#17112a', '#a855f7', '#7dd3fc'],
  ['#1b1328', '#d8b4fe', '#f0c987'], ['#0e1c28', '#67e8f9', '#f472b6'],
  ['#2a1810', '#f59e0b', '#fde68a'], ['#1a0f2e', '#8b5cf6', '#f9a8d4'],
]

const motifs = [
  `<circle cx="600" cy="260" r="180" fill="url(#glow)" opacity=".55"/><circle cx="600" cy="260" r="120" fill="none" stroke="#fff" stroke-opacity=".22" stroke-width="2"/><circle cx="600" cy="260" r="220" fill="none" stroke="#fff" stroke-opacity=".1" stroke-width="1"/>`,
  `<path d="M0 420 Q 240 240 480 380 T 960 300 L960 600 L0 600 Z" fill="#000" opacity=".25"/><path d="M0 470 Q 260 310 520 430 T 960 360 L960 600 L0 600 Z" fill="url(#glow)" opacity=".3"/>`,
  `<g opacity=".35" stroke="#fff" fill="none" stroke-width="1.5"><path d="M120 540 L420 120 L720 540"/><path d="M240 540 L540 120 L840 540"/><circle cx="480" cy="330" r="150"/></g>`,
  `<g opacity=".45"><rect x="180" y="90" width="600" height="420" rx="210" fill="none" stroke="#fff" stroke-opacity=".35"/><ellipse cx="480" cy="300" rx="110" ry="210" fill="url(#glow)"/></g>`,
  `<g opacity=".4" stroke="#fff" fill="none"><path d="M480 60 C 620 200, 340 400, 480 540"/><path d="M380 60 C 520 200, 240 400, 380 540"/><path d="M580 60 C 720 200, 440 400, 580 540"/></g>`,
]

function svgCard({ title, subtitle, paletteIndex, motifIndex, width = 960, height = 600, badge = '' }) {
  const [dark, mid, accent] = palettes[paletteIndex % palettes.length]
  const motif = motifs[motifIndex % motifs.length]
  const safeTitle = String(title).replace(/[<>&"]/g, '')
  const safeSub = String(subtitle || '').replace(/[<>&"]/g, '')
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 960 600">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${dark}"/><stop offset="55%" stop-color="${mid}" stop-opacity=".55"/><stop offset="100%" stop-color="#0a0810"/></linearGradient>
    <radialGradient id="glow"><stop offset="0%" stop-color="${accent}" stop-opacity=".95"/><stop offset="100%" stop-color="${accent}" stop-opacity="0"/></radialGradient>
    <radialGradient id="orb"><stop offset="0%" stop-color="#fff" stop-opacity=".2"/><stop offset="100%" stop-color="#fff" stop-opacity="0"/></radialGradient>
  </defs>
  <rect width="960" height="600" fill="url(#bg)"/>
  <circle cx="150" cy="120" r="260" fill="url(#orb)"/>
  ${motif}
  <rect x="0" y="360" width="960" height="240" fill="url(#bg)" opacity=".55"/>
  <text x="64" y="${height - 96}" fill="#ffffff" font-family="Georgia, serif" font-size="48" font-weight="600" opacity=".96">${safeTitle}</text>
  <text x="64" y="${height - 48}" fill="${accent}" font-family="Segoe UI, sans-serif" font-size="20" letter-spacing="4" opacity=".9">${safeSub}</text>
  ${badge ? `<text x="${width - 64}" y="64" text-anchor="end" fill="${accent}" font-family="Segoe UI, sans-serif" font-size="16" letter-spacing="3" opacity=".8">${badge}</text>` : ''}
</svg>`
}

const artTitles = [
  ['Barish Ka Intezaar', 'HINDI SHAYARI'], ['Serenity in Small Rooms', 'ENGLISH VERSE'],
  ['Tere Naam Ki Khushboo', 'HINDI POETRY'], ['Shab-e-Intizar', 'URDU GHAZAL'],
  ['Two Lines at Dusk', 'URDU SHAYARI'], ['अग्निमीळे पूर्वम्', 'SANSKRIT HYMN'],
  ['Śloka on Impermanence', 'SANSKRIT VERSE'], ['Chai at 4 AM', 'ENGLISH POETRY'],
  ['Ishq Ka Safar', 'HINDI SHAYARI'], ['Rain on the Tamarind', 'NATURE VERSE'],
  ['Ek Chhoti Si Khushi', 'HINDI POETRY'], ['Aadhi Raat ka Sawaal', 'LATE NIGHT VERSE'],
  ['The Geography of Missing', 'ENGLISH POETRY'], ['Mehfil-e-Shaam', 'URDU GHAZAL'],
  ['Surya Vandana', 'SANSKRIT VERSE'], ['Letter to My Younger Self', 'ENGLISH VERSE'],
]
artTitles.forEach(([t, s], i) => {
  fs.writeFileSync(path.join(artDir, `art-${i + 1}.svg`), svgCard({ title: t, subtitle: s, paletteIndex: i, motifIndex: i }))
})

const coverTitles = [
  ['Ananya', 'POETRY & SHAYARI'], ['Zoya', 'URDU GHAZAL'], ['Devansh', 'MUSIC & SINGING'],
  ['Meera', 'PAINTINGS'], ['Rohan', 'PHOTOGRAPHY'], ['Isha', 'STORIES'],
  ['Kabir', 'DANCE'], ['Tara', 'DIGITAL ART'], ['Arjun', 'SHORT FILMS'],
  ['Priya', 'CRAFTS & DIY'], ['Sanskriti', 'SANSKRIT POETRY'], ['Neil', 'CALLIGRAPHY'],
]
coverTitles.forEach(([t, s], i) => {
  fs.writeFileSync(path.join(artDir, `cover-${i + 1}.svg`), svgCard({ title: t, subtitle: s, paletteIndex: i + 3, motifIndex: i + 2, badge: 'KALASPHERE CREATOR' }))
})

for (let i = 1; i <= 12; i++) {
  const [dark, mid, accent] = palettes[(i + 5) % palettes.length]
  const initial = (coverTitles[i - 1]?.[0] || 'K')[0]
  fs.writeFileSync(path.join(artDir, `av-${i}.svg`), `<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240" viewBox="0 0 240 240">
  <defs><linearGradient id="a" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${mid}"/><stop offset="100%" stop-color="${dark}"/></linearGradient></defs>
  <rect width="240" height="240" rx="120" fill="url(#a)"/>
  <circle cx="120" cy="120" r="106" fill="none" stroke="${accent}" stroke-opacity=".5" stroke-width="2"/>
  <text x="120" y="152" text-anchor="middle" fill="#fff" font-family="Georgia, serif" font-size="100" font-weight="600">${initial}</text>
</svg>`)
}

const categories = [
  ['poetry', 'Poetry & Shayari', 'VERSES THAT LINGER'], ['paintings', 'Paintings & Sketches', 'COLOUR, LINE & SOUL'],
  ['photography', 'Photography', 'FROZEN LIGHT'], ['music', 'Music & Singing', 'SOUNDSCAPES'],
  ['stories', 'Creative Writing', 'WORLDS IN WORDS'], ['dance', 'Dance & Performance', 'MOVEMENT'],
  ['digital', 'Digital Art', 'IMAGINED REALITIES'], ['films', 'Short Films', 'STORIES IN FRAMES'],
  ['crafts', 'Crafts & DIY', 'MADE BY HAND'], ['other', 'Other Creative Arts', 'BEYOND DEFINITION'],
]
categories.forEach(([id, t, s], i) => {
  fs.writeFileSync(path.join(artDir, `cat-${id}.svg`), svgCard({ title: t, subtitle: s, paletteIndex: i, motifIndex: i + 1, badge: 'CATEGORY' }))
})

// Generate 4 short ambient WAV recitations (soft harmonic pads, ~8 seconds each)
function writeWav(filePath, freqBase, durationSec = 8) {
  const rate = 22050
  const samples = Math.floor(rate * durationSec)
  const buf = Buffer.alloc(44 + samples * 2)
  buf.write('RIFF', 0); buf.writeUInt32LE(36 + samples * 2, 4); buf.write('WAVE', 8)
  buf.write('fmt ', 12); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20)
  buf.writeUInt16LE(1, 22); buf.writeUInt32LE(rate, 24); buf.writeUInt32LE(rate * 2, 28)
  buf.writeUInt16LE(2, 32); buf.writeUInt16LE(16, 34); buf.write('data', 36)
  buf.writeUInt32LE(samples * 2, 40)
  const notes = [1, 1.25, 1.5, 1.875].map((m) => freqBase * m)
  for (let i = 0; i < samples; i++) {
    const t = i / rate
    const env = Math.min(1, t / 1.2) * Math.min(1, (durationSec - t) / 1.5) * (0.85 + 0.15 * Math.sin(t * 1.4))
    let v = 0
    for (let n = 0; n < notes.length; n++) {
      v += Math.sin(2 * Math.PI * notes[n] * t + n * 0.7) / (n + 1.6)
    }
    v *= 0.11 * env
    buf.writeInt16LE(Math.max(-32767, Math.min(32767, Math.round(v * 32767))), 44 + i * 2)
  }
  fs.writeFileSync(filePath, buf)
}
;[196, 220, 174.6, 246.9].forEach((f, i) => writeWav(path.join(audioDir, `recitation-${i + 1}.wav`), f))

console.log('Generated demo assets:', fs.readdirSync(artDir).length, 'SVGs,', fs.readdirSync(audioDir).length, 'WAVs')
