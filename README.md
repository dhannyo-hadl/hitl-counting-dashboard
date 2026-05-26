# HITL Counting Dashboard

Plankton-counts dashboard built as a Windmill raw app, using `@hadl/ui` + Recharts.

## Features

- **Per-pond dotted spline charts** — one card per pond, each plotting the selected genera as smooth (`type="monotone"`) lines with dots at every sample.
- **Grouped genus multi-select** — search across all 125 species, or toggle whole taxonomic groups (Diatoms, Dinoflagellates, Cyanobacteria, …).
- **Stockbit-style time range** — quick presets (3D / 7D / 30D) plus a two-month range picker behind a `Custom` toggle.
- **Anomaly markers** — points whose z-score exceeds 3 (per pond, per genus) are rendered as a red `!` badge on the spline.

## Files

| File | Purpose |
|---|---|
| `App.tsx` | Default-exported React component, the raw-app entry. |
| `species.ts` | Canonical list of the 125 tracked species. |
| `groups.ts` | Genus → taxonomic group lookup and grouped index. |
| `data.ts` | Pond list, row shape, and deterministic mock data generator. |
| `anomaly.ts` | Per-(pond, genus) z-score detector. |

## Wiring real data

`data.ts` is a stand-in. Replace `generateMockData` with whatever loads your real rows
— the only contract is:

```ts
type Row = {
  datetime: string // ISO 8601
  pond: string
  [genus: string]: number | string // numeric counts keyed by species name from species.ts
}
```

`App.tsx` consumes `allRows: Row[]`; swap the `useMemo(() => generateMockData(30), [])`
call for a `fetch(...)` / Windmill `useFlow` / your runtime's data source.

## Local dev

```sh
bun install   # or pnpm / npm
bun run dev
```

Note: `@hadl/ui` resolves via the `backoffice-windmill` workspace. Outside that
workspace, point the dep at your local copy of `f/ui` or publish it to your registry.

## Deploying as a Windmill raw app

1. Create a new raw app in Windmill.
2. Paste `App.tsx` as the entry. Add the other `.ts` files alongside it.
3. Declare runtime deps in the raw app's package config: `recharts`, `@hadl/ui`.
