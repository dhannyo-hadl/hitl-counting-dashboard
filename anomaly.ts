import type { Row } from "./data"

export type AnomalyKey = `${string}|${string}|${string}` // pond|genus|iso

// z-score per (pond, genus) over the entire provided dataset
export function detectAnomalies(rows: Row[], genera: string[], threshold = 3): Set<AnomalyKey> {
  const byPond: Record<string, Row[]> = {}
  for (const r of rows) {
    ;(byPond[r.pond] ||= []).push(r)
  }

  const flagged = new Set<AnomalyKey>()
  for (const pond of Object.keys(byPond)) {
    const series = byPond[pond]
    for (const g of genera) {
      const values = series.map((r) => Number(r[g] ?? 0))
      const n = values.length
      if (n < 3) continue
      const mean = values.reduce((s, v) => s + v, 0) / n
      const variance = values.reduce((s, v) => s + (v - mean) ** 2, 0) / n
      const std = Math.sqrt(variance)
      if (std === 0) continue
      for (let i = 0; i < n; i++) {
        const z = (values[i] - mean) / std
        if (Math.abs(z) >= threshold) {
          flagged.add(`${pond}|${g}|${series[i].datetime}`)
        }
      }
    }
  }
  return flagged
}

export function isAnomaly(flagged: Set<AnomalyKey>, pond: string, genus: string, iso: string) {
  return flagged.has(`${pond}|${genus}|${iso}`)
}
