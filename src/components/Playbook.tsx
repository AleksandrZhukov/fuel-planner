import type { ReactNode } from 'react'
import { Card } from './Card'
import { COST } from '../data/constants'
import { BoltIcon, ClockIcon, DropletIcon } from './icons'
import type { FuelingInputs, FuelingResult } from '../types'

const lbsToKg = (t: number) => (isNaN(t) ? 0 : t / 2.20462)

type Item = { id: string; icon: ReactNode; node: ReactNode }

// Builds the "Science Based Fueling Playbook" bullet list.
function buildItems(result: FuelingResult, inputs: FuelingInputs): Item[] {
  const { calculated } = result
  const items: Item[] = []
  const interval = calculated.segmentIntervalMinutes || inputs.preferredInterval || 15

  // Homemade drink prep
  if (inputs.useHomemadeDrink) {
    const totalCarbs = calculated.carbs.totalFromPlan
    const waterL = calculated.fluids.totalFromPlan / 1000
    const cost = (totalCarbs / 1000) * COST.SUGAR_PER_KG // table-sugar baseline estimate
    items.push({
      id: 'prepare-drink',
      icon: <BoltIcon className="w-5 h-5 text-accent" />,
      node: (
        <span>
          Prepare {waterL.toFixed(1)}L of your homemade sports drink, as per the mixing
          instructions.{' '}
          <span className="text-slate-400">(Est. Cost: ${cost.toFixed(2)})</span>
        </span>
      ),
    })
  }

  // Timing
  if (inputs.fuelFormat === 'Gels' || inputs.fuelFormat === 'Chews/Bars') {
    const label = inputs.fuelFormat === 'Gels' ? 'gel' : 'chew/bar'
    items.push({
      id: 'timing',
      icon: <ClockIcon className="w-5 h-5 text-sky-500" />,
      node: <span>Aim to take a {label} every {interval} minutes as per the schedule.</span>,
    })
  } else if (inputs.fuelFormat === 'Drink' || inputs.useHomemadeDrink) {
    items.push({
      id: 'timing',
      icon: <ClockIcon className="w-5 h-5 text-sky-500" />,
      node: <span>Aim to drink every {interval} minutes as per the schedule.</span>,
    })
  } else if (inputs.fuelFormat === 'Mixed') {
    const label = inputs.mixedFuelType === 'Chew/Bar' ? 'chew/bar' : 'gel'
    items.push({
      id: 'timing',
      icon: <ClockIcon className="w-5 h-5 text-sky-500" />,
      node: (
        <span>
          Your plan uses a combined strategy. Drink every {interval} minutes, adding a {label} at
          specific intervals as shown.
        </span>
      ),
    })
  }

  // Hydration deficit / surplus
  const bodyKg = inputs.units === 'Imperial' ? lbsToKg(inputs.bodyWeight) : inputs.bodyWeight
  const hours = calculated.durationMinutes / 60
  const sweatLoss = calculated.estimatedSweatRateLiters * hours
  const fluidIn = calculated.fluids.totalFromPlan / 1000
  const deficit = sweatLoss - fluidIn

  if (bodyKg > 0 && deficit > 0.1) {
    const pct = (deficit / bodyKg) * 100
    let cls = 'text-slate-700 dark:text-slate-200'
    let extra: string
    if (pct <= 4) {
      extra = 'This level of water loss is safe and scientifically shown not to decrease performance.'
    } else if (pct <= 6) {
      cls = 'text-amber-600 dark:text-amber-400 font-medium'
      extra = `This level of dehydration (${pct.toFixed(1)}%) is significant. While common in long ultras, monitor for symptoms like dizziness or severe cramping.`
    } else {
      cls = 'text-red-600 dark:text-red-400 font-bold'
      extra = `Warning: An expected ${pct.toFixed(1)}% weight loss is very high and potentially dangerous. This suggests your sweat rate is higher than your gut's ability to absorb fluid (~1L/hr). Consider a slower pace to reduce sweat rate or plan for more frequent cooling.`
    }
    items.push({
      id: 'hydration',
      icon: <DropletIcon className="w-5 h-5 text-sky-500" />,
      node: (
        <span className={cls}>
          This plan results in an expected fluid deficit of ~{deficit.toFixed(1)}L (~{pct.toFixed(1)}%
          body weight). {extra} Remember to rehydrate fully after your session.
        </span>
      ),
    })
  } else if (bodyKg > 0 && deficit < -0.25) {
    let fix = 'To fix this, reduce the amount of water you drink with each serving.'
    if (inputs.fuelFormat === 'Drink')
      fix =
        'To fix this, consider replacing a drink serving with a gel to meet your carb goal with less fluid, or mix your drink to be more concentrated.'
    else if (inputs.fuelFormat === 'Mixed')
      fix = 'To fix this, increase your solid fuel intake and reduce the drink volume.'
    items.push({
      id: 'hydration-surplus',
      icon: <DropletIcon className="w-5 h-5 text-sky-500" />,
      node: (
        <span>
          <strong>You are planning to drink more than you sweat (~{Math.abs(deficit).toFixed(1)}L surplus).</strong>{' '}
          Over-hydration can be dangerous (hyponatremia). {fix}
        </span>
      ),
    })
  }

  return items
}

export function Playbook({ result, inputs }: { result: FuelingResult; inputs: FuelingInputs }) {
  if (result.calculated.durationMinutes <= 0 || result.plan.length === 0) return null
  const items = buildItems(result, inputs)
  if (items.length === 0) return null

  return (
    <Card>
      <h2 className="text-lg md:text-xl font-bold text-slate-900 dark:text-slate-100 mb-4">
        Your Science Based Fueling Playbook
      </h2>
      <ul className="space-y-3">
        {items.map((item) => (
          <li key={item.id} className="flex gap-3 items-start">
            <span className="mt-0.5 shrink-0">{item.icon}</span>
            <span className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
              {item.node}
            </span>
          </li>
        ))}
      </ul>
    </Card>
  )
}
