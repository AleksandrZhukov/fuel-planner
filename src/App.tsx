import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import { DEFAULT_INPUTS } from './data/constants'
import { calculateFuelingPlan } from './engine/fueling'
import { InputsPanel } from './components/InputsPanel'
import { Summary } from './components/Summary'
import { VisualTimeline } from './components/VisualTimeline'
import { ScheduleTable } from './components/ScheduleTable'
import { HomemadeDrink } from './components/HomemadeDrink'
import { Playbook } from './components/Playbook'
import { Card } from './components/Card'
import { SunIcon, MoonIcon, InfoIcon, BoltIcon } from './components/icons'
import type { FuelingInputs } from './types'

export default function App() {
  const [inputs, setInputs] = useState<FuelingInputs>(DEFAULT_INPUTS)
  const [dark, setDark] = useState(true)

  const onChange = (key: keyof FuelingInputs, value: unknown) => {
    setInputs((prev) => ({ ...prev, [key]: value }))
  }

  const toggleTheme = () => {
    setDark((d) => {
      const next = !d
      document.documentElement.classList.toggle('dark', next)
      return next
    })
  }

  // Expose the header's measured height as a CSS var so the scroll columns can
  // reserve matching top space (content then slides under the frosted header).
  const headerRef = useRef<HTMLElement>(null)
  useLayoutEffect(() => {
    const el = headerRef.current
    if (!el) return
    const update = () =>
      document.documentElement.style.setProperty('--header-h', `${el.offsetHeight}px`)
    update()
    const ro = new ResizeObserver(update)
    ro.observe(el)
    window.addEventListener('resize', update)
    return () => {
      ro.disconnect()
      window.removeEventListener('resize', update)
    }
  }, [])

  const result = useMemo(() => calculateFuelingPlan(inputs), [inputs])
  const { planInfoCard, warnings, calculated } = result
  const hasPlan = calculated.durationMinutes > 0 && result.plan.length > 0

  return (
    <div className="min-h-screen lg:h-screen lg:overflow-hidden relative">
      <header
        ref={headerRef}
        className="no-print lg:absolute lg:top-0 lg:inset-x-0 lg:z-30 bg-white/70 dark:bg-slate-950/70 lg:backdrop-blur-lg lg:border-b lg:border-slate-200/60 lg:dark:border-slate-800/60"
      >
        <div className="max-w-7xl mx-auto px-4 md:px-6 py-2.5 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="grid place-items-center w-8 h-8 rounded-lg bg-gradient-to-br from-blue-500 to-indigo-600 shadow-md shadow-blue-500/30">
              <BoltIcon className="w-4 h-4 text-white" />
            </div>
            <h1 className="text-lg md:text-xl font-extrabold tracking-tight leading-none">
              <span className="bg-gradient-to-r from-blue-500 to-indigo-500 bg-clip-text text-transparent">
                Fuel
              </span>
              <span className="text-slate-900 dark:text-white"> Planner</span>
            </h1>
          </div>
          <button
            onClick={toggleTheme}
            className="flex items-center gap-1 bg-slate-200/80 dark:bg-slate-800/80 rounded-full p-1"
            aria-label="Toggle theme"
          >
            <span className={`p-1.5 rounded-full ${!dark ? 'bg-white text-amber-500 shadow-sm' : 'text-slate-400'}`}>
              <SunIcon className="w-4 h-4" />
            </span>
            <span className={`p-1.5 rounded-full ${dark ? 'bg-accent text-white shadow-sm' : 'text-slate-400'}`}>
              <MoonIcon className="w-4 h-4" />
            </span>
          </button>
        </div>
      </header>

      <main className="max-w-7xl w-full mx-auto px-3 md:px-6 pt-4 pb-16 lg:pb-0 flex flex-col lg:flex-row gap-4 md:gap-6 lg:h-full lg:overflow-hidden">
        <div className="space-y-4 md:space-y-6 lg:flex-1 lg:min-w-0 lg:h-full lg:overflow-y-auto lg:overflow-x-hidden fp-scroll pt-header lg:px-1.5 lg:pb-8">
          <InputsPanel inputs={inputs} onChange={onChange} />
          {inputs.useHomemadeDrink && (
            <HomemadeDrink result={result} inputs={inputs} onChange={onChange} />
          )}
        </div>

        <div className="space-y-4 md:space-y-6 lg:flex-1 lg:min-w-0 lg:h-full lg:overflow-y-auto lg:overflow-x-hidden fp-scroll pt-header lg:px-1.5 lg:pb-8">
          <Summary result={result} />

          {warnings.length > 0 && (
            <Card className="border-l-4 border-l-amber-500">
              <div className="flex items-center gap-2 mb-2 text-amber-600 dark:text-amber-400">
                <InfoIcon className="w-5 h-5" />
                <h3 className="font-bold">Notes &amp; Warnings</h3>
              </div>
              <ul className="space-y-2 text-sm text-slate-600 dark:text-slate-300">
                {warnings.map((w, i) => (
                  <li key={i} className="whitespace-pre-line">
                    {w.replace(/^CONC_ALERT:\s*/, '')}
                  </li>
                ))}
              </ul>
            </Card>
          )}

          {planInfoCard && (
            <Card className="border-l-4 border-l-sky-500">
              <h3 className="font-bold text-slate-900 dark:text-slate-100 mb-2">
                {planInfoCard.title}
              </h3>
              <div className="space-y-2 text-sm text-slate-600 dark:text-slate-300">
                {planInfoCard.paragraphs.map((p, i) => (
                  <p key={i}>{p}</p>
                ))}
              </div>
            </Card>
          )}

          {hasPlan && (
            <>
              <VisualTimeline result={result} />
              <ScheduleTable result={result} />
              <Playbook result={result} inputs={inputs} />
            </>
          )}
        </div>
      </main>
    </div>
  )
}
