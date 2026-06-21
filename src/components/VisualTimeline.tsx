import { Card } from './Card'
import { parseTimeToMinutes } from '../engine/formatters'
import { BoltIcon, DropletIcon, SaltIcon, CoffeeIcon, PlayIcon, StopIcon } from './icons'
import type { FuelingResult, PlanSegment } from '../types'

function segStyle(seg: PlanSegment): { Icon: typeof BoltIcon; bg: string } {
  switch (seg.fuelType) {
    case 'gel':
    case 'chew':
    case 'mixed':
      return { Icon: BoltIcon, bg: seg.caffeineSuggestion ? 'bg-yellow-600' : 'bg-amber-500' }
    case 'drink':
      return { Icon: DropletIcon, bg: seg.caffeineSuggestion ? 'bg-yellow-600' : 'bg-sky-500' }
    case 'water':
      return { Icon: DropletIcon, bg: 'bg-sky-500' }
    case 'sodium':
      return { Icon: SaltIcon, bg: 'bg-rose-500' }
    case 'bicarb':
      return { Icon: BoltIcon, bg: 'bg-fuchsia-500' }
    case 'caffeine':
      return { Icon: CoffeeIcon, bg: 'bg-yellow-500' }
    default:
      return { Icon: BoltIcon, bg: 'bg-slate-500' }
  }
}

function Dot({ seg }: { seg: PlanSegment }) {
  const { Icon, bg } = segStyle(seg)
  const showWater =
    (seg.fuelType === 'gel' || seg.fuelType === 'chew' || seg.fuelType === 'mixed') && seg.fluids > 0
  return (
    <div className="group relative">
      <div
        className={`w-5 h-5 md:w-6 md:h-6 rounded-full flex items-center justify-center ${bg} shadow-md border-2 border-white dark:border-slate-800`}
      >
        <Icon className="w-2.5 h-2.5 md:w-3 md:h-3 text-white" />
        {showWater && (
          <div className="absolute -bottom-1 -right-1 w-2.5 h-2.5 md:w-3.5 md:h-3.5 rounded-full bg-sky-500 flex items-center justify-center border border-white dark:border-slate-800">
            <DropletIcon className="w-1.5 h-1.5 md:w-2 md:h-2 text-white" />
          </div>
        )}
      </div>
      <div className="pointer-events-none absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-max max-w-xs p-2 bg-slate-800 dark:bg-slate-900 text-white text-xs rounded-lg shadow-lg opacity-0 group-hover:opacity-100 transition-opacity z-20 text-left">
        <p className="font-bold">{seg.time}</p>
        <p>{seg.fuelSuggestion}</p>
        {seg.caffeineSuggestion && <p className="text-yellow-300">{seg.caffeineSuggestion}</p>}
      </div>
    </div>
  )
}

export function VisualTimeline({ result }: { result: FuelingResult }) {
  const { calculated, plan } = result
  const { durationMinutes } = calculated
  if (isNaN(durationMinutes) || durationMinutes <= 0 || plan.length === 0) return null

  const during = plan.filter((t) => !t.time.startsWith('Pre-Start') && !t.time.startsWith('-'))
  const pre = plan.filter((t) => t.time.startsWith('Pre-Start') || t.time.startsWith('-'))
  const hours = durationMinutes / 60

  const hourMarkers: { hour: number; position: number }[] = []
  for (let h = 1; h < hours; h++) {
    const pos = ((h * 60) / durationMinutes) * 100
    if (pos < 98) hourMarkers.push({ hour: h, position: pos })
  }

  return (
    <Card>
      <h2 className="text-lg md:text-xl font-bold text-slate-900 dark:text-slate-100 mb-2">
        Visual Timeline
      </h2>
      <div className="w-full pt-6 pb-2">
        <div className="flex items-center w-full">
          {pre.length > 0 && (
            <div className="flex items-center gap-2 pr-4">
              {pre.map((seg) => (
                <Dot key={seg.id} seg={seg} />
              ))}
            </div>
          )}
          <div className="flex-grow flex items-center">
            <div className="z-10">
              <PlayIcon className="w-5 h-5 md:w-6 md:h-6 text-green-500" />
            </div>
            <div className="relative flex-grow h-1 bg-slate-200 dark:bg-slate-600 rounded-full mx-[-6px]">
              {during.map((seg) => {
                const left = (parseTimeToMinutes(seg.time) / durationMinutes) * 100
                return (
                  <div
                    key={seg.id}
                    className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2"
                    style={{ left: `${left}%` }}
                  >
                    <Dot seg={seg} />
                  </div>
                )
              })}
            </div>
            <div className="z-10">
              <StopIcon className="w-5 h-5 md:w-6 md:h-6 text-red-500" />
            </div>
          </div>
        </div>

        <div className="flex items-center mt-2 w-full">
          {pre.length > 0 && (
            <div className="flex items-center gap-2 pr-4 invisible">
              {pre.map((s) => (
                <div key={s.id} className="w-5 h-5 md:w-6 md:h-6" />
              ))}
            </div>
          )}
          <div className="flex-grow relative h-4">
            <span className="absolute left-0 -translate-x-1/2 text-[10px] md:text-xs text-slate-500 dark:text-slate-400">
              0h
            </span>
            {hourMarkers.map(({ hour, position }) => (
              <div
                key={hour}
                className="absolute text-center"
                style={{ left: `${position}%`, transform: 'translateX(-50%)' }}
              >
                <span className="text-[10px] md:text-xs text-slate-500 dark:text-slate-400">
                  {hour}h
                </span>
              </div>
            ))}
            <span className="absolute right-0 translate-x-1/2 text-[10px] md:text-xs text-slate-500 dark:text-slate-400">
              {hours.toFixed(1)}h
            </span>
          </div>
        </div>
      </div>
    </Card>
  )
}
