import { Card } from './Card'
import type { FuelingResult } from '../types'

export function ScheduleTable({ result }: { result: FuelingResult }) {
  const { plan, calculated } = result
  if (isNaN(calculated.durationMinutes) || calculated.durationMinutes <= 0 || plan.length === 0)
    return null

  return (
    <Card>
      <div className="mb-4">
        <h2 className="text-lg md:text-xl font-bold text-slate-900 dark:text-slate-100">
          Fueling Schedule
        </h2>
      </div>

      <div className="overflow-x-auto -mx-2 md:mx-0">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-[11px] uppercase tracking-wide text-slate-400 border-b border-slate-200 dark:border-slate-700">
              <th className="text-left font-semibold py-2 px-2">Time</th>
              <th className="text-left font-semibold py-2 px-2">Fuel Suggestion</th>
              <th className="text-right font-semibold py-2 px-2">Carbs (g)</th>
              <th className="text-right font-semibold py-2 px-2">Fluids (ml)</th>
              <th className="text-right font-semibold py-2 px-2">Sodium (mg)</th>
            </tr>
          </thead>
          <tbody>
            {plan.map((seg) => {
              const isPre = seg.time.startsWith('Pre-Start') || seg.time.startsWith('-')
              return (
                <tr
                  key={seg.id}
                  className="border-b border-slate-100 dark:border-slate-800 last:border-0 align-top"
                >
                  <td className="py-3 px-2 font-mono text-slate-500 dark:text-slate-400 whitespace-nowrap">
                    {isPre ? 'Pre-Start' : seg.time}
                  </td>
                  <td className="py-3 px-2 text-slate-700 dark:text-slate-200">
                    {seg.fuelSuggestion}
                    {seg.caffeineSuggestion && (
                      <div className="text-xs text-yellow-600 dark:text-yellow-400 mt-0.5">
                        {seg.caffeineSuggestion}
                      </div>
                    )}
                  </td>
                  <td className="py-3 px-2 text-right font-bold text-accent">{seg.carbs}</td>
                  <td className="py-3 px-2 text-right text-slate-500 dark:text-slate-300">
                    {seg.fluids}
                  </td>
                  <td className="py-3 px-2 text-right text-slate-500 dark:text-slate-300">
                    {seg.sodium}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </Card>
  )
}
