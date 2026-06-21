import { Card } from './Card'
import { Gauge } from './Gauge'
import type { FuelingResult } from '../types'

function fmtDuration(min: number) {
  const h = Math.floor(min / 60)
    .toString()
    .padStart(2, '0')
  const m = Math.round(min % 60)
    .toString()
    .padStart(2, '0')
  return `${h}:${m}`
}

export function Summary({ result }: { result: FuelingResult }) {
  const { calculated } = result
  const { carbs, fluids, sodium, calories, durationMinutes } = calculated
  const hours = durationMinutes / 60

  return (
    <Card>
      <div className="flex items-start justify-between mb-4">
        <h2 className="text-lg md:text-xl font-bold text-slate-900 dark:text-slate-100">Summary</h2>
        <div className="text-right">
          <div className="text-[11px] tracking-wide font-semibold text-slate-400 uppercase">
            Total Energy
          </div>
          <div className="text-xl font-bold text-accent leading-none">
            {Math.round(calories.totalFromPlan)}{' '}
            <span className="text-sm font-medium text-slate-400">kcal</span>
          </div>
          <div className="text-[11px] text-slate-400">
            ~{calories.perHourFromPlan} kcal/hr
          </div>
        </div>
      </div>

      <div className="text-center mb-6">
        <div className="text-sm text-slate-400">Duration</div>
        <div className="text-5xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
          {fmtDuration(durationMinutes)}
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2 md:gap-4">
        <GaugeCell
          label="Carbs /hr"
          value={carbs.perHourFromPlan}
          target={carbs.target}
          unit="g"
          footerTop={`Target: ${carbs.target}g`}
          footerBottom={`(${Math.round(carbs.target * hours)}g total over ${hours.toFixed(1)}h)`}
        />
        <GaugeCell
          label="Fluids /hr"
          value={fluids.perHourFromPlan}
          target={fluids.target}
          unit="ml"
          footerTop={`Target: ${fluids.target}ml`}
          footerBottom={`(${Math.round(fluids.target * hours)}ml total over ${hours.toFixed(1)}h)`}
          footerExtra={`Est. loss: ~${Math.round(calculated.estimatedSweatRateLiters * 1000)}ml/hr`}
        />
        <GaugeCell
          label="Sodium /hr"
          value={sodium.perHourFromPlan}
          target={sodium.target}
          unit="mg"
          footerTop={`Target: ${sodium.target}mg`}
          footerBottom={`(${Math.round(sodium.target * hours)}mg total over ${hours.toFixed(1)}h)`}
          footerExtra={`Est. loss: ~${Math.round(sodium.estimatedLoss)}mg/hr`}
        />
      </div>
    </Card>
  )
}

function GaugeCell(props: {
  label: string
  value: number
  target: number
  unit: string
  footerTop: string
  footerBottom: string
  footerExtra?: string
}) {
  return (
    <div className="flex flex-col items-center text-center">
      <div className="text-sm text-slate-500 dark:text-slate-300 mb-1">{props.label}</div>
      <Gauge value={props.value} target={props.target} unit={props.unit} />
      <div className="mt-2 text-[11px] leading-tight text-slate-400">
        <div>{props.footerTop}</div>
        <div>{props.footerBottom}</div>
        {props.footerExtra && <div className="mt-0.5">{props.footerExtra}</div>}
      </div>
    </div>
  )
}
