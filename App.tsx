// Plankton counts dashboard — Windmill raw app entry.
// Deploy as a raw app in Windmill or run locally with Vite (see README.md).

import "@hadl/ui/styles.css"
import { memo, useDeferredValue, useMemo, useState } from "react"
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
  Badge,
  Button,
  Calendar,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Checkbox,
  Input,
  Label,
  Popover,
  PopoverContent,
  PopoverTrigger,
  ScrollArea,
  Separator,
  ToggleGroup,
  ToggleGroupItem,
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@hadl/ui"
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip as RTooltip,
  XAxis,
  YAxis,
} from "recharts"

import { SPECIES } from "./species"
import { GROUP_ORDER, SPECIES_BY_GROUP, type Group } from "./groups"
import { PONDS, generateMockData, type Row } from "./data"
import { detectAnomalies, isAnomaly, type AnomalyKey } from "./anomaly"

// ---------- helpers ----------

const PALETTE = [
  "#2563eb",
  "#16a34a",
  "#dc2626",
  "#7c3aed",
  "#ea580c",
  "#0891b2",
  "#db2777",
  "#65a30d",
  "#d97706",
  "#475569",
]

function colorFor(genus: string): string {
  let h = 0
  for (let i = 0; i < genus.length; i++) h = (h * 31 + genus.charCodeAt(i)) >>> 0
  return PALETTE[h % PALETTE.length]
}

function fmtDay(iso: string): string {
  const d = new Date(iso)
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric" })
}

type Preset = "3d" | "7d" | "30d" | "custom"

type Range = { from: Date; to: Date }

function presetRange(p: Exclude<Preset, "custom">, endDate: Date): Range {
  const to = new Date(endDate)
  to.setHours(23, 59, 59, 999)
  const from = new Date(to)
  const days = p === "3d" ? 3 : p === "7d" ? 7 : 30
  from.setDate(to.getDate() - (days - 1))
  from.setHours(0, 0, 0, 0)
  return { from, to }
}

// ---------- Time range selector (Stockbit-style) ----------

function TimeRange({
  value,
  onChange,
  endDate,
}: {
  value: { preset: Preset; range: Range }
  onChange: (v: { preset: Preset; range: Range }) => void
  endDate: Date
}) {
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState<Partial<Range>>({})

  const handleValueChange = (vals: string[]) => {
    const v = vals[0] as Preset | undefined
    if (!v || v === "custom") return
    onChange({ preset: v, range: presetRange(v, endDate) })
  }

  const customLabel =
    value.preset === "custom"
      ? `${value.range.from.toLocaleDateString()} – ${value.range.to.toLocaleDateString()}`
      : "Custom"

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <ToggleGroup
        value={[value.preset]}
        onValueChange={handleValueChange}
        variant="outline"
        size="sm"
      >
        <ToggleGroupItem value="3d">3D</ToggleGroupItem>
        <ToggleGroupItem value="7d">7D</ToggleGroupItem>
        <ToggleGroupItem value="30d">30D</ToggleGroupItem>
        <PopoverTrigger
          className={`relative inline-flex h-8 shrink-0 cursor-pointer select-none items-center justify-center gap-2 whitespace-nowrap rounded-lg border border-input bg-background px-2 text-sm font-medium text-foreground outline-none transition-shadow shadow-xs/5 hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 focus-visible:ring-offset-background sm:h-7 ${
            value.preset === "custom" ? "bg-input/64 text-accent-foreground" : ""
          }`}
          onClick={() => {
            if (value.preset !== "custom") {
              onChange({ preset: "custom", range: value.range })
            }
          }}
        >
          {customLabel}
        </PopoverTrigger>
      </ToggleGroup>
      <PopoverContent align="end" className="w-auto p-3">
        <div className="flex flex-col gap-3">
          <Calendar
            mode="range"
            numberOfMonths={2}
            selected={
              draft.from || draft.to
                ? ({ from: draft.from, to: draft.to } as any)
                : ({ from: value.range.from, to: value.range.to } as any)
            }
            onSelect={(r: any) => setDraft({ from: r?.from, to: r?.to })}
            defaultMonth={value.range.from}
          />
          <div className="flex justify-end gap-2">
            <Button variant="outline" size="sm" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button
              size="sm"
              disabled={!draft.from || !draft.to}
              onClick={() => {
                if (!draft.from || !draft.to) return
                const from = new Date(draft.from)
                from.setHours(0, 0, 0, 0)
                const to = new Date(draft.to)
                to.setHours(23, 59, 59, 999)
                onChange({ preset: "custom", range: { from, to } })
                setOpen(false)
              }}
            >
              Apply
            </Button>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  )
}

// ---------- Grouped genus multi-select ----------

function GenusSelect({
  selected,
  onChange,
}: {
  selected: Set<string>
  onChange: (s: Set<string>) => void
}) {
  const [query, setQuery] = useState("")

  const filteredByGroup = useMemo(() => {
    const q = query.trim().toLowerCase()
    const out: Record<Group, string[]> = {} as any
    for (const g of GROUP_ORDER) {
      const list = SPECIES_BY_GROUP[g].filter((s) => !q || s.toLowerCase().includes(q))
      if (list.length) out[g] = list
    }
    return out
  }, [query])

  const toggle = (sp: string) => {
    const next = new Set(selected)
    next.has(sp) ? next.delete(sp) : next.add(sp)
    onChange(next)
  }

  const toggleGroup = (g: Group) => {
    const list = SPECIES_BY_GROUP[g]
    const allOn = list.every((s) => selected.has(s))
    const next = new Set(selected)
    for (const s of list) (allOn ? next.delete(s) : next.add(s))
    onChange(next)
  }

  const buttonLabel =
    selected.size === 0
      ? "Select genera"
      : selected.size === 1
        ? Array.from(selected)[0]
        : `${selected.size} genera selected`

  return (
    <Popover>
      <PopoverTrigger
        className="inline-flex h-8 min-w-56 cursor-pointer items-center justify-between gap-2 whitespace-nowrap rounded-lg border border-input bg-popover px-2.5 text-sm font-medium text-foreground shadow-xs/5 outline-none transition-shadow hover:bg-accent/50 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 focus-visible:ring-offset-background data-popup-open:bg-accent/50 sm:h-7"
      >
        <span className="truncate">{buttonLabel}</span>
        <Badge variant="secondary" className="ml-2">
          {selected.size}
        </Badge>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-96 p-0">
        <div className="border-b p-2">
          <Input
            placeholder="Search genus…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="h-8"
          />
          <div className="mt-2 flex gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onChange(new Set(SPECIES))}
              className="h-7 px-2 text-xs"
            >
              Select all
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onChange(new Set())}
              className="h-7 px-2 text-xs"
            >
              Clear
            </Button>
          </div>
        </div>
        <ScrollArea className="h-80">
          <Accordion multiple className="px-2 py-1">
            {GROUP_ORDER.filter((g) => filteredByGroup[g]?.length).map((g) => {
              const list = filteredByGroup[g]
              const selectedInGroup = list.filter((s) => selected.has(s)).length
              const allOn = selectedInGroup === list.length
              const someOn = selectedInGroup > 0 && !allOn
              return (
                <AccordionItem key={g} value={g} className="border-b-0">
                  <div className="flex items-center gap-2">
                    <Checkbox
                      checked={allOn}
                      indeterminate={someOn}
                      onCheckedChange={() => toggleGroup(g)}
                    />
                    <AccordionTrigger className="flex-1 py-2 text-sm hover:no-underline">
                      <span className="flex items-center gap-2">
                        {g}
                        <Badge variant="secondary" className="h-5 px-1.5 text-xs">
                          {selectedInGroup}/{list.length}
                        </Badge>
                      </span>
                    </AccordionTrigger>
                  </div>
                  <AccordionContent className="pb-2 pl-7">
                    <div className="flex flex-col gap-1">
                      {list.map((sp) => (
                        <label
                          key={sp}
                          className="flex cursor-pointer items-center gap-2 rounded px-1.5 py-1 text-sm hover:bg-muted"
                        >
                          <Checkbox checked={selected.has(sp)} onCheckedChange={() => toggle(sp)} />
                          <span className="italic">{sp}</span>
                        </label>
                      ))}
                    </div>
                  </AccordionContent>
                </AccordionItem>
              )
            })}
          </Accordion>
        </ScrollArea>
      </PopoverContent>
    </Popover>
  )
}

// ---------- Chart ----------

function AnomalyDot({
  cx,
  cy,
  stroke,
  payload,
  pond,
  genus,
  flagged,
}: any) {
  if (typeof cx !== "number" || typeof cy !== "number") return null
  const anomaly = isAnomaly(flagged, pond, genus, payload.datetime)
  if (anomaly) {
    return (
      <g>
        <circle cx={cx} cy={cy} r={9} fill="#fee2e2" stroke="#dc2626" strokeWidth={1.5} />
        <text
          x={cx}
          y={cy + 4}
          textAnchor="middle"
          fontSize={11}
          fontWeight={700}
          fill="#dc2626"
        >
          !
        </text>
      </g>
    )
  }
  return <circle cx={cx} cy={cy} r={3} fill={stroke} />
}

const PondChart = memo(function PondChart({
  pond,
  rows,
  genera,
  flagged,
}: {
  pond: string
  rows: Row[]
  genera: string[]
  flagged: Set<AnomalyKey>
}) {
  const data = useMemo(
    () =>
      rows.map((r) => {
        const out: Record<string, any> = { datetime: r.datetime, label: fmtDay(r.datetime) }
        for (const g of genera) out[g] = Number(r[g] ?? 0)
        return out
      }),
    [rows, genera],
  )

  const anomalyCount = useMemo(
    () =>
      data.reduce(
        (n, d) => n + genera.reduce((m, g) => m + (isAnomaly(flagged, pond, g, d.datetime) ? 1 : 0), 0),
        0,
      ),
    [data, genera, flagged, pond],
  )

  return (
    <Card className="overflow-hidden">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-base">{pond}</CardTitle>
        {anomalyCount > 0 && (
          <Tooltip>
            <TooltipTrigger
              render={
                <Badge variant="destructive" className="gap-1">
                  <span className="font-bold">!</span>
                  {anomalyCount} anomal{anomalyCount === 1 ? "y" : "ies"}
                </Badge>
              }
            />
            <TooltipContent>z-score &gt; 3 vs pond+genus mean</TooltipContent>
          </Tooltip>
        )}
      </CardHeader>
      <CardContent className="pb-3 pl-0 pr-2">
        <div style={{ height: 240 }}>
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis dataKey="label" fontSize={11} tickMargin={4} />
              <YAxis fontSize={11} width={48} />
              <RTooltip
                labelFormatter={(_, payload) => {
                  const iso = payload?.[0]?.payload?.datetime
                  return iso ? new Date(iso).toLocaleDateString() : ""
                }}
                contentStyle={{ fontSize: 12 }}
              />
              <Legend wrapperStyle={{ fontSize: 11 }} />
              {genera.map((g) => (
                <Line
                  key={g}
                  type="monotone"
                  dataKey={g}
                  stroke={colorFor(g)}
                  strokeWidth={2}
                  isAnimationActive={false}
                  dot={(props: any) => (
                    <AnomalyDot
                      key={`${pond}-${g}-${props.payload?.datetime}`}
                      {...props}
                      pond={pond}
                      genus={g}
                      flagged={flagged}
                    />
                  )}
                  activeDot={{ r: 5 }}
                />
              ))}
            </LineChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  )
})

// ---------- App ----------

export default function App() {
  const allRows = useMemo(() => generateMockData(30), [])
  const endDate = useMemo(
    () => new Date(allRows[allRows.length - 1]?.datetime ?? Date.now()),
    [allRows],
  )

  const [time, setTime] = useState<{ preset: Preset; range: Range }>(() => ({
    preset: "7d",
    range: presetRange("7d", endDate),
  }))

  // Reasonable default: a handful of common genera so the chart isn't empty on load.
  const [selected, setSelected] = useState<Set<string>>(
    () => new Set(["Chlorella sp", "Chaetoceros sp", "Microcystis sp", "Gymnodinium sp"]),
  )
  // Defer the heavy downstream work (anomaly detection + 24 chart re-renders) so
  // rapid checkbox clicks in GenusSelect feel instant — React 19 will interrupt
  // an in-flight chart render when a newer click comes in.
  const deferredSelected = useDeferredValue(selected)
  const genera = useMemo(() => Array.from(deferredSelected), [deferredSelected])

  const filteredRows = useMemo(() => {
    const fromT = time.range.from.getTime()
    const toT = time.range.to.getTime()
    return allRows.filter((r) => {
      const t = new Date(r.datetime).getTime()
      return t >= fromT && t <= toT
    })
  }, [allRows, time])

  const rowsByPond = useMemo(() => {
    const m: Record<string, Row[]> = {}
    for (const r of filteredRows) (m[r.pond] ||= []).push(r)
    for (const p of Object.keys(m)) m[p].sort((a, b) => a.datetime.localeCompare(b.datetime))
    return m
  }, [filteredRows])

  // Compute anomalies on the full dataset so flagging is stable across zooming.
  const flagged = useMemo(() => detectAnomalies(allRows, genera, 3), [allRows, genera])

  const totalAnomalies = useMemo(() => {
    let n = 0
    for (const r of filteredRows)
      for (const g of genera) if (isAnomaly(flagged, r.pond, g, r.datetime)) n++
    return n
  }, [filteredRows, genera, flagged])

  return (
    <TooltipProvider>
      <div className="flex h-screen flex-col text-foreground" style={{ background: "#f0f9ff" }}>
        <div
          style={{
            background: "linear-gradient(135deg, #0c4a6e 0%, #0e7490 55%, #0891b2 100%)",
            flexShrink: 0,
            position: "relative",
            overflow: "hidden",
          }}
        >
          <svg
            aria-hidden
            style={{
              position: "absolute",
              right: -40,
              bottom: -60,
              opacity: 0.12,
              pointerEvents: "none",
            }}
            width="420"
            height="220"
            viewBox="0 0 420 220"
            fill="none"
          >
            <path
              d="M0 140 Q60 100 120 140 T240 140 T360 140 T480 140 V220 H0 Z"
              fill="white"
            />
            <path
              d="M0 170 Q60 130 120 170 T240 170 T360 170 T480 170 V220 H0 Z"
              fill="white"
              opacity="0.6"
            />
          </svg>
          <div
            className="mx-auto w-full"
            style={{ maxWidth: 1600, position: "relative", padding: "24px 24px 28px" }}
          >
            <header style={{ display: "flex", alignItems: "center", gap: 14, marginBottom: 20 }}>
              <div
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  width: 44,
                  height: 44,
                  borderRadius: 12,
                  background: "rgba(255,255,255,0.18)",
                  border: "1px solid rgba(255,255,255,0.28)",
                  fontSize: 24,
                  flexShrink: 0,
                }}
              >
                🌊
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
                <h1
                  style={{
                    color: "white",
                    fontSize: 24,
                    fontWeight: 600,
                    letterSpacing: "-0.01em",
                    margin: 0,
                    lineHeight: 1.2,
                  }}
                >
                  Plankton Counts
                </h1>
                <p
                  style={{
                    color: "rgba(255,255,255,0.78)",
                    fontSize: 13,
                    margin: 0,
                    lineHeight: 1.4,
                  }}
                >
                  HITL counting dashboard — anomalous samples flagged with{" "}
                  <span
                    style={{
                      display: "inline-flex",
                      width: 16,
                      height: 16,
                      alignItems: "center",
                      justifyContent: "center",
                      borderRadius: "50%",
                      verticalAlign: "middle",
                      fontSize: 10,
                      fontWeight: 700,
                      background: "#fecaca",
                      color: "#dc2626",
                    }}
                  >
                    !
                  </span>
                </p>
              </div>
            </header>

            <div
              style={{
                background: "rgba(255,255,255,0.96)",
                borderRadius: 12,
                border: "1px solid rgba(255,255,255,0.6)",
                boxShadow: "0 8px 24px -8px rgba(8, 47, 73, 0.35)",
                backdropFilter: "blur(8px)",
              }}
            >
              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  alignItems: "flex-end",
                  gap: 20,
                  padding: "16px 18px",
                }}
              >
                <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                  <Label
                    className="text-xs"
                    style={{ color: "#0e7490", fontWeight: 600, letterSpacing: "0.02em" }}
                  >
                    Genera
                  </Label>
                  <GenusSelect selected={selected} onChange={setSelected} />
                </div>
                <Separator orientation="vertical" className="h-8" />
                <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                  <Label
                    className="text-xs"
                    style={{ color: "#0e7490", fontWeight: 600, letterSpacing: "0.02em" }}
                  >
                    Time range
                  </Label>
                  <TimeRange value={time} onChange={setTime} endDate={endDate} />
                </div>
                <div
                  style={{
                    marginLeft: "auto",
                    display: "flex",
                    alignItems: "center",
                    gap: 10,
                  }}
                >
                  <Stat label="Ponds" value={PONDS.length} accent="#0891b2" />
                  <Stat label="Genera" value={selected.size} accent="#0e7490" />
                  <Stat
                    label="Anomalies"
                    value={totalAnomalies}
                    accent={totalAnomalies > 0 ? "#dc2626" : "#64748b"}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        <ScrollArea className="min-h-0 flex-1">
          <div
            className="mx-auto w-full"
            style={{ maxWidth: 1600, padding: "20px 24px 24px" }}
          >
            {selected.size === 0 ? (
              <Card>
                <CardContent className="py-12 text-center text-sm text-muted-foreground">
                  Pick one or more genera from the selector above to plot.
                </CardContent>
              </Card>
            ) : (
              <div
                style={{
                  display: "grid",
                  gap: 16,
                  gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))",
                }}
              >
                {PONDS.map((p) => (
                  <PondChart
                    key={p}
                    pond={p}
                    rows={rowsByPond[p] ?? []}
                    genera={genera}
                    flagged={flagged}
                  />
                ))}
              </div>
            )}
          </div>
        </ScrollArea>
      </div>
    </TooltipProvider>
  )
}

function Stat({
  label,
  value,
  accent,
}: {
  label: string
  value: number
  accent: string
}) {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "flex-start",
        gap: 2,
        padding: "8px 14px",
        borderRadius: 10,
        background: `${accent}14`,
        border: `1px solid ${accent}33`,
        minWidth: 72,
        lineHeight: 1.1,
      }}
    >
      <span
        className="font-semibold tabular-nums"
        style={{ color: accent, fontSize: 18, lineHeight: 1 }}
      >
        {value}
      </span>
      <span
        style={{
          fontSize: 10,
          letterSpacing: "0.06em",
          textTransform: "uppercase",
          color: accent,
          opacity: 0.75,
          fontWeight: 600,
          lineHeight: 1,
        }}
      >
        {label}
      </span>
    </div>
  )
}
