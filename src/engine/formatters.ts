// Time formatting helpers for the fueling schedule.

// Format a (negative) pre-start offset in minutes -> "Pre-Start" / "-1 h 30 min"
export const formatPreStart = (r: number | string): string => {
  let t = typeof r === 'string' ? parseInt(r, 10) : r
  if (isNaN(t)) return 'Pre-Start'
  if (t > 0) t = -t
  t = Math.abs(t)
  if (t === 0) return 'Pre-Start'
  const h = Math.floor(t / 60)
  const m = t % 60
  if (h > 0) return m > 0 ? `-${h} h ${m} min` : `-${h} h`
  return `-${m} min`
}

// Format minutes -> "HH:MM"
export const formatMinutes = (r: number): string => {
  if (isNaN(r) || r <= 0) return '00:00'
  const h = Math.floor(r / 60)
    .toString()
    .padStart(2, '0')
  const m = Math.round(r % 60)
    .toString()
    .padStart(2, '0')
  return `${h}:${m}`
}

// Parse a time label back into minutes (negative for pre-start)
export const parseTimeToMinutes = (r: string): number => {
  if (r.includes('Pre-Start (') || r.startsWith('-')) {
    const hMatch = r.match(/(\d+)\s*h/)
    const mMatch = r.match(/(\d+)\s*m/)
    let s = 0
    if (hMatch) s += parseInt(hMatch[1], 10) * 60
    if (mMatch) s += parseInt(mMatch[1], 10)
    if (s === 0) {
      const i = r.match(/-(\d+)/)
      if (i) return -parseInt(i[1], 10)
    }
    return s > 0 ? -s : 0
  }
  if (r === 'Pre-Start' || !r.includes(':')) return 0
  const [t, a] = r.split(':').map(Number)
  if (isNaN(t) || isNaN(a)) return 0
  return t < 0 ? t * 60 - a : t * 60 + a
}
