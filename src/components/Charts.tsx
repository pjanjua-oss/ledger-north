import { money } from '../domain/money'

/**
 * Charts drawn as inline SVG.
 *
 * No charting library: the shapes here are arcs and rectangles, and a library
 * would cost more in bundle size than the whole rest of the app's UI. Inline SVG
 * also inherits the theme tokens and scales cleanly on a phone screen.
 *
 * The palette is categorical — hues chosen to stay distinguishable next to each
 * other, and each is dark enough for white text to sit on it, since the labels
 * do exactly that.
 */
export const CHART_COLORS = [
  '#2f9d5c',
  '#4f8cff',
  '#c98f1f',
  '#d9534f',
  '#8b5cf6',
  '#0f9b8e',
  '#e8762c',
  '#d6469b',
  '#5b7186',
  '#6aa221',
]

export function colorAt(index: number): string {
  return CHART_COLORS[index % CHART_COLORS.length]
}

interface Slice {
  label: string
  value: number
  emoji?: string
}

/** Polar to cartesian on a unit circle, starting at 12 o'clock. */
function point(cx: number, cy: number, r: number, fraction: number) {
  const angle = fraction * Math.PI * 2 - Math.PI / 2
  return { x: cx + r * Math.cos(angle), y: cy + r * Math.sin(angle) }
}

export function DonutChart({
  slices,
  total,
  caption,
}: {
  slices: Slice[]
  total: number
  caption?: string
}) {
  const size = 190
  const cx = size / 2
  const cy = size / 2
  const outer = 84
  const inner = 52

  const shown = slices.slice(0, 8)
  const restValue = slices.slice(8).reduce((sum, slice) => sum + slice.value, 0)
  const data = restValue > 0 ? [...shown, { label: 'Everything else', value: restValue }] : shown
  const sum = data.reduce((acc, slice) => acc + slice.value, 0) || 1

  let cursor = 0
  const arcs = data.map((slice, index) => {
    const start = cursor / sum
    cursor += slice.value
    const end = cursor / sum
    // A slice at or above a full turn cannot be drawn as an arc; a ring is the
    // honest rendering of "this is everything".
    const isWhole = end - start >= 0.9999
    const p1 = point(cx, cy, outer, start)
    const p2 = point(cx, cy, outer, end)
    const p3 = point(cx, cy, inner, end)
    const p4 = point(cx, cy, inner, start)
    const large = end - start > 0.5 ? 1 : 0
    const d = isWhole
      ? `M ${cx - outer} ${cy} a ${outer} ${outer} 0 1 0 ${outer * 2} 0 a ${outer} ${outer} 0 1 0 ${-outer * 2} 0 M ${cx - inner} ${cy} a ${inner} ${inner} 0 1 1 ${inner * 2} 0 a ${inner} ${inner} 0 1 1 ${-inner * 2} 0`
      : `M ${p1.x} ${p1.y} A ${outer} ${outer} 0 ${large} 1 ${p2.x} ${p2.y} L ${p3.x} ${p3.y} A ${inner} ${inner} 0 ${large} 0 ${p4.x} ${p4.y} Z`
    return { d, color: colorAt(index), slice, pct: Math.round((slice.value / sum) * 100) }
  })

  return (
    <div className="donut-wrap">
      <svg viewBox={`0 0 ${size} ${size}`} className="donut" role="img" aria-label={caption ?? 'Breakdown'}>
        {arcs.map((arc, index) => (
          <path key={index} d={arc.d} fill={arc.color} fillRule="evenodd" />
        ))}
        <text x={cx} y={cy - 4} textAnchor="middle" className="donut-total">
          {money(total)}
        </text>
        <text x={cx} y={cy + 14} textAnchor="middle" className="donut-sub">
          total
        </text>
      </svg>

      <ul className="legend">
        {arcs.map((arc, index) => (
          <li key={index}>
            <span className="legend-dot" style={{ background: arc.color }} />
            <span className="legend-label">
              {arc.slice.emoji ? `${arc.slice.emoji} ` : ''}
              {arc.slice.label}
            </span>
            <span className="legend-value">
              {money(arc.slice.value)} <span className="muted">{arc.pct}%</span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}

/** Vertical bars for a time series, with the tallest scaled to full height. */
export function BarChart({ bars }: { bars: { label: string; value: number }[] }) {
  const max = Math.max(1, ...bars.map((bar) => bar.value))
  return (
    <div className="barchart">
      {bars.map((bar, index) => (
        <div className="barchart-col" key={bar.label}>
          <div className="barchart-value">{money(bar.value)}</div>
          <div className="barchart-track">
            <div
              className="barchart-fill"
              style={{
                height: `${Math.max(3, (bar.value / max) * 100)}%`,
                background: colorAt(index),
              }}
            />
          </div>
          <div className="barchart-label">{bar.label}</div>
        </div>
      ))}
    </div>
  )
}
