interface GaugeProps {
  value: number
  target: number
  unit: string
}

// Semicircular (270deg) arc gauge. Colour reflects how close the planned
// value is to the target: green when on/above, amber when close, red when low.
export function Gauge({ value, target, unit }: GaugeProps) {
  const ratio = target > 0 ? value / target : value > 0 ? 1 : 0
  const pct = Math.max(0, Math.min(1, ratio))

  let color = '#22c55e' // green
  if (ratio < 0.6) color = '#ef4444' // red
  else if (ratio < 0.9) color = '#f59e0b' // amber

  const size = 120
  const stroke = 11
  const r = (size - stroke) / 2
  const cx = size / 2
  const cy = size / 2
  // 270deg arc starting bottom-left (135deg) going clockwise
  const startAngle = 135
  const sweep = 270
  const circumference = 2 * Math.PI * r
  const arcLen = (sweep / 360) * circumference

  const polar = (angleDeg: number) => {
    const a = (angleDeg * Math.PI) / 180
    return { x: cx + r * Math.cos(a), y: cy + r * Math.sin(a) }
  }
  const start = polar(startAngle)
  const end = polar(startAngle + sweep)
  const largeArc = sweep > 180 ? 1 : 0
  const trackPath = `M ${start.x} ${start.y} A ${r} ${r} 0 ${largeArc} 1 ${end.x} ${end.y}`

  return (
    <div className="relative flex flex-col items-center">
      <svg width={size} height={size} className="overflow-visible">
        <path
          d={trackPath}
          fill="none"
          stroke="currentColor"
          className="text-slate-200 dark:text-slate-700"
          strokeWidth={stroke}
          strokeLinecap="round"
        />
        <path
          d={trackPath}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={`${arcLen * pct} ${circumference}`}
          style={{ transition: 'stroke-dasharray 0.4s ease, stroke 0.3s ease' }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-2xl font-bold text-slate-900 dark:text-slate-100">
          {Math.round(value)}
        </span>
        <span className="text-xs text-slate-400">{unit}</span>
      </div>
    </div>
  )
}
