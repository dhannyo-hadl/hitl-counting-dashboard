import { SPECIES } from "./species"

export type Row = {
  datetime: string // ISO
  pond: string
} & Record<string, number | string> // dynamic genus columns

export const PONDS = (() => {
  const blocks = ["A", "B", "C", "D", "E", "F"]
  const out: string[] = []
  for (const b of blocks) for (let i = 1; i <= 4; i++) out.push(`Pond ${b}${i}`)
  return out
})()

// Deterministic PRNG so the mock dataset is stable across reloads.
function mulberry32(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function hashSeed(...parts: string[]): number {
  let h = 2166136261
  for (const p of parts) {
    for (let i = 0; i < p.length; i++) {
      h ^= p.charCodeAt(i)
      h = Math.imul(h, 16777619)
    }
  }
  return h >>> 0
}

export function generateMockData(days = 30, endDate = new Date()): Row[] {
  const rows: Row[] = []
  const start = new Date(endDate)
  start.setHours(0, 0, 0, 0)
  start.setDate(start.getDate() - (days - 1))

  for (const pond of PONDS) {
    // Per-pond baselines for each species
    const baselines: Record<string, number> = {}
    const pondRng = mulberry32(hashSeed(pond))
    for (const sp of SPECIES) {
      // Sparse "presence": ~35% of species are actively counted in a pond
      const present = pondRng() < 0.35
      baselines[sp] = present ? Math.round(20 + pondRng() * 480) : Math.round(pondRng() * 8)
    }

    for (let d = 0; d < days; d++) {
      const date = new Date(start)
      date.setDate(start.getDate() + d)
      const iso = date.toISOString()
      const row: Row = { datetime: iso, pond }

      for (const sp of SPECIES) {
        const rng = mulberry32(hashSeed(pond, sp, String(d)))
        const base = baselines[sp]
        // Gentle wave + noise
        const wave = Math.sin((d / days) * Math.PI * 2 + hashSeed(pond, sp) % 7) * base * 0.25
        let value = base + wave + (rng() - 0.5) * base * 0.3
        // Occasional spike (~3% chance) to demo anomaly markers
        if (rng() < 0.03 && base > 30) value = base * (4 + rng() * 4)
        row[sp] = Math.max(0, Math.round(value))
      }
      rows.push(row)
    }
  }
  return rows
}
