import { Card } from './Card'
import { COST } from '../data/constants'
import { FlaskIcon } from './icons'
import type { FuelingInputs, FuelingResult, HomemadeSystem } from '../types'

// Maps a ratio tab to the underlying sugar system used in the recipe maths.
const RATIO_TABS: { ratio: string; system: HomemadeSystem }[] = [
  { ratio: '1:1', system: 'table_sugar' },
  { ratio: '2:1', system: 'sugar_malto' },
  { ratio: '1:0.8', system: 'sugar_malto' },
]

const RATIO_EXPLANATIONS: Record<string, { title: string; body: string }> = {
  '1:1': {
    title: 'Why 1:1? (Easy to Make, Super Cheap & Highly Efficient)',
    body: "Table sugar (sucrose) naturally provides a 1:1 mix of glucose and fructose, perfectly matching the two intestinal transporters (SGLT1 and GLUT5). This allows very high absorption and oxidation rates with minimal complexity. It's cheap, simple, and research-backed for intakes up to around 90 g/h, and even higher for athletes with well-trained guts. Downside: some athletes may experience mild GI issues at very high doses if not gut-adapted.",
  },
  '2:1': {
    title: 'Why 2:1? (The Classic Endurance Ratio)',
    body: 'A 2:1 glucose-to-fructose ratio (table sugar plus added maltodextrin) is the long-standing standard for endurance fueling. It maximises glucose delivery via SGLT1 while still recruiting the fructose pathway, supporting absorption up to ~90 g/h with lower osmolality than sugar alone.',
  },
  '1:0.8': {
    title: 'Why 1:0.8? (Modern High-Carb Ratio)',
    body: 'The 1:0.8 ratio is used by many modern high-carb sports drinks. The slightly higher fructose share (vs 2:1) has been shown to support very high oxidation rates (up to ~120 g/h) for well-adapted athletes, while keeping gut comfort manageable.',
  },
}

function computeRecipe(system: HomemadeSystem, ratio: string, carbs: number) {
  let sugar = 0
  let malto = 0
  let fructose = 0
  if (system === 'table_sugar') {
    sugar = carbs
  } else if (system === 'sugar_malto') {
    if (ratio === '2:1') {
      sugar = (2 / 3) * carbs
      malto = (1 / 3) * carbs
    } else if (ratio === '1:0.8') {
      sugar = (8 / 9) * carbs
      malto = (1 / 9) * carbs
    }
  } else if (system === 'malto_fructose') {
    if (ratio === '2:1') {
      malto = (2 / 3) * carbs
      fructose = (1 / 3) * carbs
    } else if (ratio === '1:0.8') {
      malto = (1 / 1.8) * carbs
      fructose = (0.8 / 1.8) * carbs
    }
  }
  return { sugar, malto, fructose }
}

export function HomemadeDrink({
  result,
  inputs,
  onChange,
}: {
  result: FuelingResult
  inputs: FuelingInputs
  onChange: (key: keyof FuelingInputs, value: unknown) => void
}) {
  const { calculated } = result
  const drinkCarbs = result.plan
    .filter((p) => p.fuelType === 'drink' || p.fuelType === 'mixed')
    .reduce((a, p) => a + (p.carbs || 0), 0)

  if (!inputs.useHomemadeDrink || drinkCarbs <= 0 || calculated.durationMinutes <= 0) {
    return (
      <Card>
        <h3 className="text-lg font-bold text-slate-800 dark:text-slate-200 mb-2">
          Homemade Sports Drink
        </h3>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Your custom mixing instructions will appear here once a plan is generated based on your
          inputs, if it includes a drink mix.
        </p>
      </Card>
    )
  }

  const activeRatio = inputs.homemadeDrinkRatio
  const totalCarbs = calculated.carbs.totalFromPlan
  const totalSodium = calculated.sodium.totalFromPlan
  const waterL = calculated.fluids.totalFromPlan / 1000

  const system =
    RATIO_TABS.find((t) => t.ratio === activeRatio)?.system ?? inputs.homemadeDrinkSystem
  const { sugar, malto, fructose } = computeRecipe(system, activeRatio, totalCarbs)

  // Sodium source: table salt 388 mg Na per gram
  const saltGrams = totalSodium / 388
  const cost =
    (sugar / 1000) * COST.SUGAR_PER_KG +
    (malto / 1000) * COST.MALTO_PER_KG +
    (fructose / 1000) * COST.FRUCTOSE_PER_KG
  const savings = totalCarbs * COST.COMMERCIAL_PER_G_CARB - cost
  const hours = calculated.durationMinutes / 60
  const explanation = RATIO_EXPLANATIONS[activeRatio]

  const setRatio = (tab: { ratio: string; system: HomemadeSystem }) => {
    onChange('homemadeDrinkRatio', tab.ratio)
    onChange('homemadeDrinkSystem', tab.system)
  }

  return (
    <Card className="border-t-4 border-t-accent">
      <div className="flex items-center gap-2 mb-1">
        <div className="p-1.5 bg-accent/10 text-accent rounded-lg">
          <FlaskIcon className="w-5 h-5" />
        </div>
        <h3 className="text-lg font-bold text-slate-800 dark:text-slate-100">
          Homemade Sports Drink
        </h3>
      </div>
      <p className="text-sm text-slate-500 dark:text-slate-400 mb-4">
        Choose your preferred Glucose:Fructose ratio. Mixing table sugar (sucrose) and maltodextrin
        allows you to create scientifically proven, budget-friendly fuel.
      </p>

      <div className="flex bg-slate-100 dark:bg-slate-900 p-1 rounded-xl mb-4">
        {RATIO_TABS.map((tab) => (
          <button
            key={tab.ratio}
            onClick={() => setRatio(tab)}
            className={`flex-1 py-2 rounded-lg text-sm font-semibold transition-colors ${
              activeRatio === tab.ratio
                ? 'bg-white dark:bg-slate-800 text-accent shadow-xs'
                : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            {tab.ratio}
          </button>
        ))}
      </div>

      {explanation && (
        <div className="bg-slate-50 dark:bg-slate-900/40 rounded-lg p-3 mb-4">
          <p className="font-bold text-sm text-slate-800 dark:text-slate-100">{explanation.title}</p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
            {explanation.body}
          </p>
        </div>
      )}

      <h4 className="font-bold text-slate-800 dark:text-slate-100">Your Custom Mix ({activeRatio})</h4>
      <p className="text-xs text-slate-500 dark:text-slate-400 mb-3">
        For your {hours.toFixed(1)} hours session, prepare the following:
      </p>

      <div className="space-y-3">
        <IngredientBox value={`${waterL.toFixed(1)} Liters`} label="Water" />
        {sugar > 0 && (
          <IngredientBox value={`${Math.round(sugar)}g`} label="Table Sugar (Sucrose)" />
        )}
        {malto > 0 && <IngredientBox value={`${Math.round(malto)}g`} label="Maltodextrin" />}
        {fructose > 0 && <IngredientBox value={`${Math.round(fructose)}g`} label="Fructose" />}
        <IngredientBox
          value={`${saltGrams < 5 ? saltGrams.toFixed(1) : Math.round(saltGrams)}g`}
          label={`Table Salt (~${(saltGrams / 6).toFixed(1)} tsp)`}
        />
      </div>

      <p className="text-center text-xs text-slate-400 mt-3">
        Mix all ingredients thoroughly until dissolved.
      </p>

      <div className="border-t border-slate-100 dark:border-slate-800 mt-4 pt-3 text-center">
        <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
          Estimated Cost: <span className="text-accent">${cost.toFixed(2)}</span>
        </p>
        {savings > 0 && (
          <p className="text-xs text-slate-500 dark:text-slate-400">
            You save ~<span className="font-bold">${savings.toFixed(2)}</span> compared to using
            average commercial products for the same amount of carbs.
          </p>
        )}
      </div>
    </Card>
  )
}

function IngredientBox({ value, label }: { value: string; label: string }) {
  return (
    <div className="bg-slate-50 dark:bg-slate-900/40 rounded-lg py-3 text-center border border-slate-100/60 dark:border-slate-800/60">
      <div className="text-2xl font-bold text-accent">{value}</div>
      <div className="text-xs text-slate-500 dark:text-slate-400">{label}</div>
    </div>
  )
}
