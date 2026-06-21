// Core fueling calculation engine: carb / fluid / sodium targets, sweat-rate
// estimation, and the schedule (plan/segment) builder.
import {
  CONSTANTS as E,
  SWEAT_RATE_TABLE as SWEAT_TABLE,
  PLAN_INFO_CARDS as INFO,
} from '../data/constants'
import { GELS, DRINKS, CHEWS, SODIUM_PRODUCTS, BICARBS } from '../data/products'
import { formatMinutes as W, formatPreStart as B, parseTimeToMinutes as J } from './formatters'
import type {
  Calculated,
  FuelingInputs,
  FuelingResult,
  PlanSegment,
  Product,
  SodiumMetric,
  TargetMetric,
} from '../types'

const clamp = (t: number, r: number, l: number) =>
  isNaN(t) ? r : Math.max(r, Math.min(t, l))
const roundTo = (t: number, r: number) =>
  isNaN(t) || isNaN(r) || r <= 0 ? 0 : Math.round(t / r) * r
const lbsToKg = (t: number) => (isNaN(t) ? 0 : t / 2.20462)
const fToC = (t: number) => (isNaN(t) ? 0 : ((t - 32) * 5) / 9)

const interp = (t: [number, number][], r: number): number => {
  if (isNaN(r) || !t || t.length === 0) return t?.[0]?.[1] ?? 0
  if (r <= t[0][0]) return t[0][1]
  if (r >= t[t.length - 1][0]) return t[t.length - 1][1]
  const l = t.findIndex((m) => m[0] >= r)
  if (l <= 0) return t[0][1]
  const g = t[l - 1]
  const c = t[l]
  if (!g || !c) return t[0][1]
  const [n, b] = g
  const [f, m] = c
  return b + ((r - n) * (m - b)) / (f - n)
}

// Find caffeine variant of a (caffeine-free) product
const findCaffeineVariant = (t: string, r: Product[]): Product | null => {
  const l = r.find((n) => n.id === t)
  if (!l || l.caffeine) return null
  const g = l.name.split(' ')[0]
  if (!g) return null
  const c = r.filter(
    (n) =>
      n.id !== t &&
      n.productType === l.productType &&
      n.name.startsWith(g) &&
      (n.name.toLowerCase().includes('caffeine') ||
        n.name.toLowerCase().includes('caf') ||
        n.name.toLowerCase().includes('doppio')) &&
      n.caffeine &&
      n.caffeine > 0 &&
      !!n.servingSizeMl === !!l.servingSizeMl,
  )
  if (c.length > 0) {
    c.sort((n, b) => n.name.length - b.name.length)
    return c[0]
  }
  return null
}

export const estimateSweatRate = (
  t: number,
  r: string,
  l: number,
  g: string,
  c: number | undefined,
  n: string,
): number => {
  const b = r === 'F' ? fToC(t) : t
  let f = interp(SWEAT_TABLE, b)
  if (l > 0) {
    if (l > 80) f += 0.1
    if (l < 55) f -= 0.1
  }
  switch (g) {
    case '50-60%':
      f *= 0.85
      break
    case '60-70%':
      f *= 0.95
      break
    case '70-80%':
      f *= 1
      break
    case '80-90%':
      f *= 1.1
      break
    case '90-100%':
      f *= 1.2
      break
  }
  const m = c !== undefined ? c : 40
  const x = Math.max(0, Math.min(1, (b - 5) / 15))
  const M = (((m - 40) / 100) * 0.3) * x
  f *= 1 + M
  if (n === 'low') f *= 0.7
  else if (n === 'low-medium') f *= 0.85
  else if (n === 'medium-high') f *= 1.175
  else if (n === 'high') f *= 1.35
  return clamp(f, E.SWEAT_RATE_BOUNDS[0], E.SWEAT_RATE_BOUNDS[1])
}

export const carbsHighIntensity = (t: string, r: string): number => {
  if (r === 'High Carb Machine') return 120
  const l = E.CARB_G_PER_HR[t as keyof typeof E.CARB_G_PER_HR]
  let g = 0.5
  if (r === 'Not') g = 0.15
  if (r === 'Well') g = 0.85
  const c = l[0] + (l[1] - l[0]) * g
  return roundTo(c, 5)
}

const normalizeDuration = (t: FuelingInputs) => {
  const { durationHours: r, durationMinutes: l } = t
  const g = (r || 0) * 60 + (l || 0)
  const c: string[] = []
  const [n, b] = E.DURATION_BOUNDS_MIN
  const f = clamp(g, n, b)
  if (f !== g && g > 0)
    c.push(`Duration out of bounds (max 72 hours). Plan calculated for ${W(f)}.`)
  return { durationMinutes: f, warnings: c }
}

const computeCarbTarget = (t: number, r: FuelingInputs): TargetMetric => {
  const { heartRateZone: l, giTraining: g, customCarbTarget: c } = r
  let n: number
  let b: [number, number]
  if (c > 0) {
    n = c
    b = [Math.max(0, n - 10), n + 10]
  } else if (t < 90) {
    switch (g) {
      case 'Not':
        n = 30
        break
      case 'Moderate':
        n = 45
        break
      case 'Well':
        n = 60
        break
      case 'High Carb Machine':
        n = 90
        break
      default:
        n = 45
    }
    b = [30, 60]
  } else {
    n = carbsHighIntensity(l, g)
    b = E.CARB_G_PER_HR[l]
  }
  const f = roundTo(n, 5)
  return {
    target: f,
    perHourFromPlan: 0,
    totalFromPlan: 0,
    range: [roundTo(b[0], 5), roundTo(b[1], 5)],
    total: roundTo(f * (t / 60), 10),
  }
}

const computeFluidTarget = (
  t: number,
  r: number,
  l: number,
  g: number,
  c: string,
): { fluidTarget: TargetMetric; warnings: string[] } => {
  const n: string[] = []
  if (isNaN(t) || t <= 0)
    return {
      fluidTarget: { target: 0, perHourFromPlan: 0, totalFromPlan: 0, range: [0, 0], total: 0 },
      warnings: n,
    }
  if (l <= 0) {
    n.push('Body weight must be provided to calculate fluid targets. Please enter a valid weight.')
    return {
      fluidTarget: { target: 0, perHourFromPlan: 0, totalFromPlan: 0, range: [0, 0], total: 0 },
      warnings: n,
    }
  }
  const b = t / 60
  const f = c === 'F' ? fToC(g) : g
  let m: number
  let x: number
  const M = b > 5
  if (f <= 10) {
    m = M ? 0.02 : 0.015
    x = M ? 0.035 : 0.025
  } else if (f <= 20) {
    m = M ? 0.018 : 0.012
    x = M ? 0.03 : 0.022
  } else {
    m = M ? 0.015 : 0.01
    x = M ? 0.028 : 0.019
  }
  const y = r * b
  const H = Math.max(0, y - l * x)
  const G = Math.max(0, y - l * m)
  const e = (H / b + G / b) / 2
  const s = 0.95
  let a = Math.max(e, 0.35)
  if (a > s)
    n.push(
      'Your sweat rate is very high. Gut absorption is limited to ~900-1000ml/hr; drinking more increases GI risk.',
    )
  a = Math.min(a, s, r)
  const u = r * 1e3
  const d = Math.max(300, roundTo(u * 0.85, 50))
  let i = roundTo(a * 1e3, 50)
  i = Math.min(i, d, roundTo(u, 50))
  const o = Math.max(300, i - 150)
  const h = Math.min(1e3, i + 150)
  return {
    fluidTarget: { target: i, perHourFromPlan: 0, totalFromPlan: 0, range: [o, h], total: 0 },
    warnings: n,
  }
}

const computeSodium = (t: FuelingInputs, r: number): SodiumMetric => {
  let l: number
  let g = t.sodiumLossPerLiter
  if (!(g > 0)) {
    const b = t.tempUnit === 'F' ? fToC(t.temperature) : t.temperature
    let f = 900
    if (t.saltCategory === 'low') f = 450
    else if (t.saltCategory === 'low-medium') f = 650
    else if (t.saltCategory === 'medium-high') f = 1150
    else if (t.saltCategory === 'high') f = 1450
    const m = 1 + Math.max(0, b - 15) * 0.015
    g = Math.round(f * m)
  }
  if (r > 0) l = roundTo(g * r, 50)
  else l = 600
  const c = roundTo(clamp(l * 0.6, 300, 1100), 50)
  const n: [number, number] = [roundTo(Math.max(200, c - 200), 50), roundTo(c + 200, 50)]
  return { estimatedLoss: l, target: c, range: n, totalLoss: 0, perHourFromPlan: 0, totalFromPlan: 0 }
}

// Is this a solid food (no "packet of" prefix)
const isSolid = (t: string): boolean => {
  const r = t.toLowerCase()
  return (
    r.includes('bar') ||
    r.includes('solid') ||
    r.includes('waffle') ||
    r.includes('bake') ||
    r.includes('flapjack')
  )
}

type CalcLite = {
  carbs: TargetMetric
  fluids: TargetMetric
  sodium: SodiumMetric
}

const buildPlan = (
  t: number,
  r: FuelingInputs,
  l: CalcLite,
  g: Product[],
): { plan: PlanSegment[]; segmentIntervalMinutes: number } => {
  const c: PlanSegment[] = []
  let n: string = r.fuelFormat
  const b = l.carbs
  let f: Product =
    g.find((e) => e.id === r.gelProductId) || GELS.find((e) => e.id === 'gel-generic')!
  let m: Product =
    g.find((e) => e.id === r.drinkProductId) || DRINKS.find((e) => e.id === 'drink-generic')!
  const x: Product = g.find((e) => e.id === r.chewProductId) || CHEWS[0]

  if (r.useHomemadeGel) {
    if (n === 'Chews/Bars') n = 'Gels'
    if (r.fuelFormat === 'Mixed' && r.mixedFuelType === 'Chew/Bar') r.mixedFuelType = 'Gel'
    f = {
      id: 'homemade-gel',
      name: 'Homemade Energy Gel',
      carbs: r.homemadeGelServingSize || 40,
      sodium: 0,
      servingSizeMl: 50,
      price: 0.1,
      productType: 'gel',
    }
  }
  if (r.useHomemadeDrink) {
    if (!r.useHomemadeGel) n = 'Drink'
    m = {
      id: 'homemade-drink',
      name: 'Homemade Sports Drink',
      carbs: l.carbs.target,
      sodium: r.useBicarb ? 0 : l.sodium.target,
      servingSizeMl: l.fluids.target > 0 ? l.fluids.target : 500,
      price: 0.1,
      productType: 'drink',
    }
  }
  if (r.useHomemadeGel && r.useHomemadeDrink) {
    n = 'Mixed'
    r.mixedFuelType = 'Gel'
  }
  if (r.useHomemadeGel && !r.useHomemadeDrink) n = 'Gels'

  if (b.target <= 0 && !r.useCaffeine && !r.useBicarb) return { plan: [], segmentIntervalMinutes: 0 }

  let M = 0

  if (t >= 60 || r.useCaffeine || b.target > 0) {
    if (r.useCaffeine) {
      const e = r.units === 'Imperial' ? lbsToKg(r.bodyWeight) : r.bodyWeight
      if (e > 0) {
        const s = Math.round((e * 3) / 25) * 25
        c.push({
          id: 'caffeine--60',
          time: B(-60),
          carbs: 0,
          fluids: 0,
          sodium: 0,
          fuelSuggestion: `Caffeine Pre-load: ~${s}mg (pill/coffee)`,
          fuelType: 'caffeine',
          quantity: 1,
          productId: 'caffeine',
        })
      }
    }

    if (b.target > 0) {
      if (n === 'Drink') {
        if (r.drinkMixMode !== 'flexible' || r.useHomemadeDrink) {
          let e = 150
          if (r.useHomemadeDrink && m.carbs > 0) e = Math.round((20 / m.carbs) * (m.servingSizeMl || 500))
          const s = e / (m.servingSizeMl || 500)
          c.push({
            id: 'pre-start-drink',
            time: B(-5),
            carbs: Math.round(m.carbs * s),
            fluids: e,
            sodium: Math.round((m.sodium || 0) * s),
            fuelSuggestion: `Drink ~${e}ml of ${m.name} ~5 mins before start`,
            fuelType: 'drink',
            quantity: e,
            productId: m.id,
          })
        }
      } else {
        const e = n === 'Chews/Bars' || (n === 'Mixed' && r.mixedFuelType === 'Chew/Bar') ? x : f
        const s = isSolid(e.name) ? '' : 'packet of '
        c.push({
          id: 'pre-start-product',
          time: B(-5),
          carbs: e.carbs,
          fluids: 0,
          sodium: e.sodium || 0,
          fuelSuggestion: `Take 1 ${s}${e.name} ~5 mins before start`,
          fuelType: e.productType,
          quantity: 1,
          productId: e.id,
        })
      }
    }

    const y = t - 15

    if (b.target > 0) {
      if (n === 'Gels' || n === 'Chews/Bars') {
        const e = n === 'Gels' ? f : x
        const s = e.carbs || (n === 'Gels' ? E.DEFAULT_GEL_CARBS : E.DEFAULT_CHEW_CARBS)
        if (s > 0 && y > 0) {
          const a = c.find((i) => i.id === 'pre-start-drink' || i.id === 'pre-start-product')?.carbs || 0
          const u = b.target * (t / 60) - a
          const d = Math.max(0, Math.round(u / s))
          if (d > 0) {
            const items: { time: number; quantity: number }[] = []
            const o = n === 'Gels'
            const h = n === 'Chews/Bars' && isSolid(e.name)
            const T = o || (n === 'Chews/Bars' && !h)
            const I = o ? 15 : 20
            const P = y / d
            if (!T || P >= I) {
              M = Math.round(P)
              for (let S = 0; S < d; S++) items.push({ time: Math.round((S + 1) * P), quantity: 1 })
            } else {
              M = d > (y / 25) * 2 ? 20 : 25
              const S = Math.floor(y / M)
              if (S > 0) {
                const k = Math.floor(d / S)
                const C = d % S
                const $: number[] = new Array(S).fill(k)
                for (let p = 0; p < C; p++) $[Math.round(p * (S / C))]++
                for (let p = 0; p < S; p++)
                  if ($[p] > 0) items.push({ time: (p + 1) * M, quantity: Math.min(2, $[p]) })
              }
            }
            items.forEach(({ time: S, quantity: k }) => {
              const C = !o && isSolid(e.name) ? '' : 'packet of '
              c.push({
                id: `segment-${S}`,
                time: W(S),
                carbs: e.carbs * k,
                fluids: 0,
                sodium: (e.sodium || 0) * k,
                fuelSuggestion: `Take ${k} ${o ? '' : C}${e.name}${k > 1 ? 's' : ''}`,
                fuelType: o ? 'gel' : 'chew',
                quantity: k,
                productId: e.id,
              })
            })
          }
        }
      } else if (n === 'Drink') {
        M = r.preferredInterval || 15
        if (r.useHomemadeDrink) {
          const e = Math.floor(y / M)
          if (e > 0) {
            const s = c.find((T) => T.id === 'pre-start-drink' || T.id === 'pre-start-product')
            const a = l.carbs.target * (t / 60) - (s?.carbs || 0)
            const u = l.fluids.target * (t / 60) - (s?.fluids || 0)
            const d = Math.max(0, (r.useBicarb ? 0 : l.sodium.target) * (t / 60) - (s?.sodium || 0))
            let i = 0
            let o = 0
            let hh = 0
            for (let T = 0; T < e; T++) {
              const I = Math.round((a / e) * (T + 1) - i)
              const P = Math.round((u / e) * (T + 1) - o)
              const S = Math.round((d / e) * (T + 1) - hh)
              c.push({
                id: `segment-${(T + 1) * M}`,
                time: W((T + 1) * M),
                carbs: I,
                fluids: P,
                sodium: S,
                fuelSuggestion: `Drink ~${P}ml of ${m.name}`,
                fuelType: 'drink',
                quantity: P,
                productId: m.id,
              })
              i += I
              o += P
              hh += S
            }
          }
        } else if (r.drinkMixMode === 'flexible') {
          const e = t / 60
          const s = l.carbs.target * e
          const a = l.fluids.target * e
          const u = l.sodium.target * e
          let d = 0
          for (let p = M; p < y; p += M) d++
          const i = Math.max(1, d)
          const o = 150
          const h = Math.max(0, a - o)
          const T = Math.max(100, roundTo(h / i, 25))
          const I = o + T * i
          const P = s / I
          const k = (s / (m.carbs || 1)) * (m.sodium || 0)
          const $ = (r.useBicarb ? 0 : Math.max(u, k)) / I
          c.push({
            id: 'pre-start-drink',
            time: B(-5),
            carbs: Math.round(o * P),
            fluids: o,
            sodium: Math.round(o * $),
            fuelSuggestion: `Drink ~${o}ml of your custom-mixed ${m.name} (adjusted mix)`,
            fuelType: 'drink',
            quantity: o,
            productId: m.id,
          })
          for (let p = M; p < y; p += M) {
            const z = Math.round(T * P)
            const D = Math.round(T * $)
            c.push({
              id: `segment-${p}`,
              time: W(p),
              carbs: z,
              fluids: T,
              sodium: D,
              fuelSuggestion: `Drink ~${T}ml of your custom-mixed ${m.name} (adjusted mix)`,
              fuelType: 'drink',
              quantity: T,
              productId: m.id,
            })
          }
        } else {
          const e = m.servingSizeMl || 500
          let s = (b.target * e) / (m.carbs || 1)
          if (s > 1e3) s = 1e3
          const a = 60 / M
          const u = roundTo(s / a, 25)
          let d = 0
          for (let S = M; S < y; S += M) d++
          const i = Math.max(1, d)
          const o = c.find((S) => S.id === 'pre-start-drink' || S.id === 'pre-start-product')
          const h = o?.fluids || 0
          const T = l.fluids.target * (t / 60)
          const I = Math.max(0, T - u * i - h)
          const P = I > 0 ? Math.max(25, roundTo(I / i, 25)) : 0
          for (let S = M; S < y; S += M) {
            const k = u / e
            let C = `Drink ~${u}ml of ${m.name}`
            if (P > 25) C += ` + ~${P}ml water`
            c.push({
              id: `segment-${S}`,
              time: W(S),
              carbs: Math.round(m.carbs * k),
              fluids: u + P,
              sodium: Math.round((m.sodium || 0) * k),
              fuelSuggestion: C,
              fuelType: 'drink',
              quantity: u,
              productId: m.id,
            })
          }
        }
      } else {
        // Mixed
        M = r.preferredInterval || 15
        const e = r.mixedFuelType === 'Chew/Bar'
        const s = e ? x : f
        const a = s.carbs || 25
        const u = (m.carbs || 1) / (m.servingSizeMl || 500)
        const d = l.fluids.target
        const i = 60 / M
        let o = 0
        for (let w = M; w < y; w += M) o++
        const h = Math.max(1, o)
        const I = (e ? x : f).carbs || 0
        const P = 0
        const S = Math.max(0, b.target * (t / 60) - I)
        const k = Math.max(0, l.fluids.target * (t / 60) - P)
        const C = b.target * (t / 60)
        const $ = u > 0 && u <= 0.055
        let pBest: { S: number; dPS: number; wPS?: number; cost: number } = { S: 0, dPS: 0, cost: 1 / 0 }
        const z = Math.ceil(S / a)
        for (let w = 0; w <= Math.min(2 * h, z + 2); w++) {
          const R = w * a
          const Q = Math.max(0, S - R) / u / h
          const q = k / h
          const fe = Math.max(0, q - Q)
          const ge = q
          const he = 0
          const be = Math.min(100, q)
          const re = Math.max(Q, be)
          const Me = Math.max(0, q - re)
          let ae: { d: number; w: number }[] = [
            { d: Q, w: fe },
            { d: ge, w: he },
            { d: re, w: Me },
          ]
          if ($) ae = [{ d: q, w: 0 }]
          for (const oe of ae) {
            const ie = 1e3 / i
            const L = Math.min(oe.d, ie)
            const V = Math.min(oe.w, Math.max(0, ie - L))
            const se = R + L * h * u + I
            const Se = (L + V) * h
            const Te = se / (t / 60)
            const ne = Se / (t / 60)
            const O = Te - b.target
            let Y = 0
            if (O > 0) {
              if (O <= 12) Y = O * 8
              else Y = 96 + (O - 12) * 25
            } else Y = Math.abs(O) * 22
            const pe = Math.max(0, ne - d)
            const Pe = Math.max(0, d - ne)
            const ye = pe * 12 + Pe * 2
            let Z = 0
            if (L * i < 100 && w > 0) Z += 150
            if (L === 0 && w > 0) Z += 500
            if (se < C * 0.7 && C > 30) Z += 400
            if (L + V > 950 / i) Z += ((L + V) * i - 950) * 10
            const le = Y + ye / 2 + Z
            if (le < pBest.cost) pBest = { S: w, dPS: L, wPS: V, cost: le }
          }
        }
        let D = pBest.dPS > 0 ? Math.max(25, roundTo(pBest.dPS, 25)) : 0
        let v = 0
        if ($) {
          D = Math.max(25, roundTo(k / h, 25))
          v = 0
        } else {
          const w = Math.max(0, k - D * h)
          v = w > 0 ? Math.max(25, roundTo(w / h, 25)) : 0
        }
        const N: number[] = new Array(h).fill(0)
        if (pBest.S > 0) {
          const w = Math.floor(pBest.S / h)
          N.fill(w)
          const R = pBest.S % h
          for (let _ = 0; _ < R; _++) N[Math.round(_ * (h / R))]++
        }
        let te = 0
        for (let w = M; w < y; w += M) {
          const R = N[te]
          const _ = D / (m.servingSizeMl || 500)
          let U = `Drink ~${D}ml of ${m.name}`
          if (v > 25) U += ` + ~${v}ml water`
          if (R > 0) U = `Take ${R} ${e && isSolid(s.name) ? '' : 'packet of '}${s.name} + ` + U
          c.push({
            id: `segment-${w}`,
            time: W(w),
            carbs: Math.round(m.carbs * _) + s.carbs * R,
            fluids: D + v,
            sodium: Math.round((m.sodium || 0) * _) + (s.sodium || 0) * R,
            fuelSuggestion: U,
            fuelType: R > 0 ? 'mixed' : 'drink',
            quantity: D,
            productId: m.id,
          })
          te++
        }
      }
    }

    // Caffeine swaps
    if (r.useCaffeine) {
      const e = t
      if (e > 180) {
        let s = 90
        for (const a of c) {
          if (a.time.startsWith('Pre-Start') || a.time.startsWith('-') || a.fuelType === 'water' || !a.productId)
            continue
          const u = J(a.time)
          if (u >= s && u < e - 75) {
            const d = findCaffeineVariant(a.productId, g)
            if (d) {
              a.productId = d.id
              const i = a.quantity || 1
              if (a.fuelType === 'drink') {
                const o = i / (d.servingSizeMl || 500)
                a.carbs = Math.round(d.carbs * o)
                a.sodium = Math.round((d.sodium || 0) * o)
                a.fuelSuggestion = `Drink ~${i}ml of ${d.name}${a.fluids > i ? ` + ~${a.fluids - i}ml water` : ''}`
              } else {
                a.carbs = Math.round(d.carbs * i)
                a.sodium = Math.round((d.sodium || 0) * i)
                const o = a.fuelType === 'chew' && isSolid(d.name) ? '' : 'packet of '
                a.fuelSuggestion = `Take ${i} ${a.fuelType === 'chew' ? o : ''}${d.name}${i > 1 ? 's' : ''}${a.fluids > 0 ? ` + ~${a.fluids}ml water` : ''}`
              }
              a.caffeineSuggestion = `Swapped for caffeine version (~${d.caffeine}mg).`
            } else a.caffeineSuggestion = 'Caffeine Top-up: Consider ~75mg here.'
            s += 90
          }
        }
      } else if (e >= 90 && e <= 180) {
        const s = e - 80
        let a: PlanSegment | null = null
        let u = -1
        let d = 1 / 0
        c.forEach((i, o) => {
          if (i.time.startsWith('Pre-Start') || i.time.startsWith('-') || !i.productId) return
          const h = Math.abs(J(i.time) - s)
          if (h < d) {
            d = h
            a = i
            u = o
          }
        })
        if (a && u !== -1) {
          const seg = a as PlanSegment
          const i = findCaffeineVariant(seg.productId, g)
          if (i) {
            const o = { ...seg }
            const h = o.quantity || 1
            o.productId = i.id
            if (o.fuelType === 'drink') {
              const T = h / (i.servingSizeMl || 500)
              o.carbs = Math.round(i.carbs * T)
              o.sodium = Math.round((i.sodium || 0) * T)
              o.fuelSuggestion = `Drink ~${h}ml of ${i.name}${o.fluids > h ? ` + ~${o.fluids - h}ml water` : ''}`
            } else {
              o.carbs = Math.round(i.carbs * h)
              o.sodium = Math.round((i.sodium || 0) * h)
              const T = o.fuelType === 'chew' && isSolid(i.name) ? '' : 'packet of '
              o.fuelSuggestion = `Take ${h} ${o.fuelType === 'chew' ? T : ''}${i.name}${h > 1 ? 's' : ''}${o.fluids > 0 ? ` + ~${o.fluids}ml water` : ''}`
            }
            o.caffeineSuggestion = `Swapped for caffeine version (~${i.caffeine}mg).`
            c[u] = o
          } else c[u].caffeineSuggestion = 'Caffeine Top-up: ~75mg.'
        }
      }
    }

    // Sodium supplements
    if (r.useSodiumSupplement && r.sodiumProductId) {
      const e = g.find((s) => s.id === r.sodiumProductId)
      if (e && e.sodium) {
        const s = l.sodium.target * (t / 60) - c.reduce((u, d) => u + d.sodium, 0)
        const a = Math.ceil(s / e.sodium)
        if (a > 0 && y > 0) {
          const u = y / a
          for (let d = 0; d < a; d++) {
            const i = Math.round(20 + d * u + u / 2)
            if (i < t - 15)
              c.push({
                id: `sodium-${i}`,
                time: W(i),
                carbs: e.carbs || 0,
                fluids: e.productType === 'drink' ? e.servingSizeMl || 500 : 0,
                sodium: e.sodium,
                fuelSuggestion: e.productType === 'drink' ? `Mix and drink 1 ${e.name}` : `Take 1 ${e.name}`,
                fuelType: e.productType === 'drink' ? 'drink' : 'sodium',
                quantity: e.productType === 'drink' ? e.servingSizeMl || 500 : 1,
                productId: e.id,
              })
          }
        }
      }
    }

    // Bicarb protocols
    if (r.useBicarb) {
      let e: Product | undefined
      let s = 0
      let a = 0
      let u = 0
      let d = ''
      let i: string = 'standard'
      if (r.useHomemadeBicarb) {
        e = {
          id: 'homemade-bicarb',
          name: 'GW Bicarb Protocol',
          carbs: 80,
          sodium: 5500,
          servingSizeMl: 750,
          productType: 'bicarb',
          price: 2,
        }
        d = e.name.toLowerCase()
        s = e.carbs
        a = e.sodium || 0
        u = e.servingSizeMl || 750
        i = 'gw'
      } else if (r.bicarbProductId) {
        e = g.find((o) => o.id === r.bicarbProductId)
        if (e) {
          d = e.name.toLowerCase()
          s = e.carbs || 0
          a = e.sodium || 0
          u = e.servingSizeMl || (d.includes('racefuel') ? 500 : 0)
          if (d.includes('fuel of norway') || d.includes('racefuel')) i = 'norway'
          else if (
            d.includes('maurten') ||
            d.includes('flycarb') ||
            d.includes('blank') ||
            d.includes('bicarb.shop') ||
            d.includes('santa madre')
          )
            i = 'single'
          else i = 'split'
        }
      }
      if (e) {
        if (i === 'gw') {
          for (let o = -170; o <= -30; o += 20)
            c.push({
              id: `bicarb-${o}`,
              time: B(o),
              carbs: Math.round(s / 8),
              fluids: Math.round(u / 8),
              sodium: Math.round(a / 8),
              fuelSuggestion: 'Drink ~94ml (1/8) of GW Bicarb Protocol',
              fuelType: 'bicarb',
              quantity: 1 / 8,
              productId: e.id,
              bicarbSuggestion: 'GW Bicarb Protocol (v1)',
            })
        } else if (i === 'norway') {
          for (let o = -180; o <= -30; o += 30)
            c.push({
              id: `bicarb-${o}`,
              time: B(o),
              carbs: Math.round(s / 6),
              fluids: Math.round(u / 6),
              sodium: Math.round(a / 6),
              fuelSuggestion: `Drink ~83ml (1/6) of ${e.name}`,
              fuelType: 'bicarb',
              quantity: 1 / 6,
              productId: e.id,
              bicarbSuggestion: 'Gradual bicarb load protocol.',
            })
        } else if (i === 'single') {
          c.push({
            id: 'bicarb--120',
            time: B(-120),
            carbs: s,
            fluids: u,
            sodium: a,
            fuelSuggestion: `Consume 1 serving of ${e.name}`,
            fuelType: 'bicarb',
            quantity: 1,
            productId: e.id,
            bicarbSuggestion: 'Take 90-120 minutes before exercise.',
          })
        } else if (i === 'split') {
          c.push({
            id: 'bicarb--180',
            time: B(-180),
            carbs: Math.round(s * 0.6),
            fluids: 0,
            sodium: Math.round(a * 0.6),
            fuelSuggestion: `Take 60% of your ${e.name} dose with meal/water.`,
            fuelType: 'bicarb',
            quantity: 0.6,
            productId: e.id,
            bicarbSuggestion: 'Capsule split dose protocol.',
          })
          c.push({
            id: 'bicarb--60',
            time: B(-60),
            carbs: Math.round(s * 0.4),
            fluids: 0,
            sodium: Math.round(a * 0.4),
            fuelSuggestion: `Take 40% of your ${e.name} dose.`,
            fuelType: 'bicarb',
            quantity: 0.4,
            productId: e.id,
            bicarbSuggestion: 'Capsule split dose protocol.',
          })
        }
      }
    }
  }

  // Distribute remaining fluid for gel/chew plans
  if (n === 'Gels' || n === 'Chews/Bars') {
    const e = Math.max(0, l.fluids.target * (t / 60) - c.reduce((a, u) => a + u.fluids, 0))
    const s = c.filter(
      (a) => (a.fuelType === 'gel' || a.fuelType === 'chew') && !a.time.startsWith('Pre-Start') && !a.time.startsWith('-'),
    )
    if (e > 50 && s.length > 0) {
      const a = e / s.length
      const u = roundTo(Math.max(70, a), 25)
      const d = new Set<number>()
      if (a < 70) {
        const i = Math.max(1, Math.round(e / 70))
        for (let o = 0; o < i; o++) d.add(Math.round(o * (s.length / i)))
      } else s.forEach((_i, o) => d.add(o))
      s.forEach((i, o) => {
        if (d.has(o)) {
          const h = c.find((T) => T.id === i.id)
          if (h) {
            h.fluids += u
            h.fuelSuggestion += ` + ~${u}ml water`
          }
        }
      })
    }
  }

  // Percentage-of-total annotation for drink segments
  const H = c.reduce(
    (e, s) => (s.fuelType === 'drink' || s.fuelType === 'mixed' ? e + (s.quantity || 0) : e),
    0,
  )
  if (H > 0)
    c.forEach((e) => {
      if (e.fluids > 0 && (e.fuelType === 'drink' || e.fuelType === 'mixed')) {
        const s = e.quantity || 0
        if (s > 0) {
          const a = Math.round((s / H) * 100)
          const u = [`~${s}ml`, `${s}ml`]
          let replaced = false
          for (const dd of u)
            if (e.fuelSuggestion.includes(dd)) {
              e.fuelSuggestion = e.fuelSuggestion.replace(dd, `${dd} (~${a}%)`)
              replaced = true
              break
            }
          if (!replaced && !e.fuelSuggestion.includes('%')) e.fuelSuggestion += ` (~${a}% of total)`
        }
      }
    })

  // Add sodium to homemade gels when needed
  if (!r.useBicarb && r.useHomemadeGel && l.carbs.total > 0 && l.sodium.target > 0) {
    const e = l.sodium.target * (t / 60)
    const s = c.filter((d) => d.productId === 'homemade-gel').reduce((d, i) => d + i.carbs, 0)
    const a = s / Math.max(1, l.carbs.total)
    const u = e * a
    if (s > 0) {
      const d = u / s
      c.forEach((i) => {
        if (i.productId === 'homemade-gel') i.sodium += Math.round(i.carbs * d)
      })
    }
  }

  c.sort((e, s) => {
    const a = J(e.time)
    const u = J(s.time)
    if (a === u) {
      if (a === 0 && !e.time.includes('-')) return 1
      if (u === 0 && !s.time.includes('-')) return -1
    }
    return a - u
  })

  return { plan: c, segmentIntervalMinutes: M }
}

export const applyPlanTotals = (t: PlanSegment[], r: Calculated): Calculated => {
  let l = 0
  let g = 0
  let c = 0
  t.forEach((f) => {
    // Pre-race bicarb loading happens before the start and must not count
    // toward the in-race per-hour carb / fluid / sodium rates.
    if (f.fuelType === 'bicarb') return
    l += f.carbs
    g += f.fluids
    c += f.sodium
  })
  const n = r.durationMinutes / 60
  const b = l * 4
  return {
    ...r,
    calories: { totalFromPlan: b, perHourFromPlan: n > 0 ? Math.round(b / n) : 0 },
    carbs: { ...r.carbs, totalFromPlan: l, perHourFromPlan: n > 0 ? Math.round(l / n) : 0 },
    fluids: { ...r.fluids, totalFromPlan: g, perHourFromPlan: n > 0 ? Math.round(g / n) : 0 },
    sodium: {
      ...r.sodium,
      totalFromPlan: c,
      perHourFromPlan: n > 0 ? Math.round(c / n) : 0,
      totalLoss: r.sodium.estimatedLoss * n,
    },
  }
}

const emptyCalc = (durationMinutes: number): Calculated => ({
  durationMinutes,
  estimatedSweatRateLiters: 0,
  calories: { totalFromPlan: 0, perHourFromPlan: 0 },
  carbs: { target: 0, range: [0, 0], total: 0, perHourFromPlan: 0, totalFromPlan: 0 },
  fluids: { target: 0, range: [0, 0], total: 0, perHourFromPlan: 0, totalFromPlan: 0 },
  sodium: { estimatedLoss: 0, target: 0, range: [0, 0], totalLoss: 0, perHourFromPlan: 0, totalFromPlan: 0 },
})

export const calculateFuelingPlan = (
  t: FuelingInputs,
  r: Product[] = [],
): FuelingResult => {
  const { durationMinutes: l, warnings: g } = normalizeDuration(t)
  if (isNaN(l) || l <= 0)
    return { calculated: emptyCalc(0), plan: [], warnings: g, planInfoCard: null }

  const c = t.heartRateZone === '80-90%' || t.heartRateZone === '90-100%'
  const n = t.forceFuelingPlan || t.useCaffeine || t.useBicarb

  if (l < 60 && !n)
    return {
      calculated: emptyCalc(l),
      plan: [],
      warnings: g,
      planInfoCard: c ? INFO['0-60-high'] : INFO['0-60-low'],
    }

  const b = t.units === 'Imperial' ? lbsToKg(t.bodyWeight) : t.bodyWeight
  let f = computeCarbTarget(l, t)
  const m =
    t.sweatRate > 0
      ? t.sweatRate
      : estimateSweatRate(t.temperature, t.tempUnit, b, t.heartRateZone, t.relativeHumidity, t.sweatRateCategory)
  let { fluidTarget: x, warnings: M } = computeFluidTarget(l, m, b, t.temperature, t.tempUnit)
  let y = computeSodium(t, m)

  if (l < 60 && !t.forceFuelingPlan) {
    f = { target: 0, range: [0, 0], total: 0, perHourFromPlan: 0, totalFromPlan: 0 }
    x = { target: 0, range: [0, 0], total: 0, perHourFromPlan: 0, totalFromPlan: 0 }
    y = { estimatedLoss: 0, target: 0, range: [0, 0], totalLoss: 0, perHourFromPlan: 0, totalFromPlan: 0 }
  }

  const H: Calculated = {
    durationMinutes: l,
    segmentIntervalMinutes: 0,
    estimatedSweatRateLiters: m,
    calories: { totalFromPlan: 0, perHourFromPlan: 0 },
    carbs: f,
    fluids: x,
    sodium: y,
  }

  const G = [...GELS, ...DRINKS, ...CHEWS, ...SODIUM_PRODUCTS, ...BICARBS, ...r]
  const { plan: e, segmentIntervalMinutes: s } = buildPlan(l, t, H, G)
  H.segmentIntervalMinutes = s
  const a = applyPlanTotals(e, H)
  const u = [...g, ...M]

  const i =
    a.carbs.target - a.carbs.perHourFromPlan >= 12 ||
    (a.carbs.perHourFromPlan < a.carbs.target * 0.88 && a.carbs.target > 40)

  let o = G.find((C) => C.id === t.drinkProductId) || DRINKS.find((C) => C.id === 'drink-generic')!
  if (t.useHomemadeDrink)
    o = {
      id: 'homemade-drink',
      name: 'Homemade Sports Drink',
      carbs: H.carbs.target,
      sodium: t.useBicarb ? 0 : H.sodium.target,
      servingSizeMl: H.fluids.target > 0 ? H.fluids.target : 500,
      price: 0.1,
      productType: 'drink',
    }
  const T = o.carbs / (o.servingSizeMl || 500) < 0.1
  const I = a.fluids.perHourFromPlan >= 900
  let P = false
  let S = ''
  if (t.fuelFormat === 'Drink') {
    if (
      t.drinkMixMode !== 'flexible' &&
      i &&
      (I || (a.carbs.target * (o.servingSizeMl || 500)) / o.carbs > 950)
    ) {
      P = true
      S = `CONC_ALERT: Your carbohydrate target (${a.carbs.target}g/hr) cannot be safely met without over hydrating with your chosen sports drink, and manufacturer recommended mix ratio (${o.name}) alone.

We highly recommend of the following actions:
• Click here to toggle on flexible mix (allowing more concentrated scoops in your water).
• Switch your strategy to "Mixed" mode to supplement your drink with rapid-acting energy gels or chew bars.
• Choose a higher-carbohydrate sports drink product.`
    }
  } else if (t.fuelFormat === 'Mixed' && i && (I || T)) {
    P = true
    S = `CONC_ALERT: Even in Mixed fuel mode, your chosen sports drink (${o.name}) is too dilute to safely reach your high carbohydrate target (${a.carbs.target}g/hr) without over-hydrating or overloading your stomach.

To resolve this and stay safe, we recommend to:
• Mix your sports drink more concentrated (increase scoops per bottle).
• Consume less volume of the sports drink, replacing it with pure water for hydration while taking MORE energy gels or chew bars to meet the carb target.
• Select a more concentrated sports drink option to optimize your carb-to-fluid ratio.`
  }
  if (P && S) u.push(S)

  let k: FuelingResult['drinkMixRecipe'] = null
  if (t.fuelFormat === 'Drink' && !t.useHomemadeDrink && !t.useHomemadeGel) {
    const C = e.reduce((v, N) => (N.productId === o.id && N.fuelType === 'drink' ? v + N.carbs : v), 0)
    const $ = e.reduce((v, N) => (N.productId === o.id && N.fuelType === 'drink' ? v + N.quantity : v), 0)
    const p = C / (o.carbs || 1)
    const z = Math.round(p * 10) / 10
    let D = 0
    if ($ > 0) D = Math.round((C / $) * 1e3) / 10
    k = {
      numServings: z,
      totalWaterMl: Math.round($),
      concentrationPct: D,
      isFlexible: t.drinkMixMode === 'flexible',
      productName: o.name,
    }
  }

  return {
    calculated: a,
    plan: e,
    warnings: u,
    planInfoCard: l < 60 ? (c ? INFO['0-60-high'] : INFO['0-60-low']) : l < 90 ? INFO['60-90'] : null,
    drinkMixRecipe: k,
  }
}
