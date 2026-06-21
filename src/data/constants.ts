import type { FuelingInputs, HeartRateZone, PlanInfoCard } from '../types'
import { GELS, DRINKS, CHEWS, SODIUM_PRODUCTS } from './products'

// Core tuning constants for carb / sweat / duration limits.
export const CONSTANTS = {
  CARB_G_PER_HR: {
    '50-60%': [30, 50],
    '60-70%': [40, 70],
    '70-80%': [60, 90],
    '80-90%': [70, 110],
    '90-100%': [80, 120],
  } as Record<HeartRateZone, [number, number]>,
  SWEAT_RATE_BOUNDS: [0.3, 2.5] as [number, number],
  DURATION_BOUNDS_MIN: [0, 4320] as [number, number],
  DEFAULT_GEL_CARBS: 25,
  DEFAULT_CHEW_CARBS: 40,
}

// Sweat-rate lookup table [tempC, litersPerHour].
export const SWEAT_RATE_TABLE: [number, number][] = [
  [0, 0.25],
  [5, 0.35],
  [10, 0.5],
  [15, 0.7],
  [20, 0.95],
  [25, 1.2],
  [30, 1.6],
  [35, 2],
]

// Homemade ingredient cost constants ($/kg) and commercial reference ($/g carb).
export const COST = {
  SUGAR_PER_KG: 2.5, // We / Lb
  MALTO_PER_KG: 8, // He / qb
  FRUCTOSE_PER_KG: 10, // ft / Vb
  COMMERCIAL_PER_G_CARB: 0.08, // Jt / Yb
}

// Plan info cards shown for short / low-intensity sessions.
export const PLAN_INFO_CARDS: Record<string, PlanInfoCard> = {
  '0-60-low': {
    title: 'Fueling Not Required for Low/Moderate Efforts Under 60 Mins',
    paragraphs: [
      "For recovery or low-to-moderate intensity workouts (under 80% HR max) under 60 minutes, your body's stored glycogen is more than sufficient. Extraneous fueling offers no additional performance benefit and adds unnecessary digestive load.",
      'Ensuring you arrive hydrated and well-nourished from routine meals is the best approach here.',
      "However, if you want to practice fueling for longer races or build GI tolerance (gut training), you can toggle on 'Create Fueling & Carb Plan' below to build a customized target-based carbohydrate schedule anyway.",
    ],
  },
  '0-60-high': {
    title: 'High-Intensity Performance Strategy (Under 60 Mins)',
    paragraphs: [
      'For high-intensity efforts (above 80% HR max) under 60 minutes, your baseline glycogen stores are normally sufficient. However, performing at high intensities can still benefit from carbohydrate exposure to boost pacing, perceived effort, and neuromuscular drive.',
      'Studies show that a carbohydrate mouth rinse (swishing a sports drink or using a dissolvable carb strip) is a powerful, marginal-gain tool for short, hard efforts. Receptors in your mouth signal the brain that fuel is available, improving pacing and motivation without requiring digestive processing during the workout.',
      "If you would like to practice gut training, maximize recovery, or run a key session, taking in a small carbohydrate dose (e.g. 20-30g via gel or drink) before starting can be highly beneficial. Toggle on 'Create Fueling & Carb Plan' below to schedule a precise carbohydrate and fluid plan.",
    ],
  },
  '60-90': {
    title: 'Fueling Strategy for Workouts of 60-90 Minutes',
    paragraphs: [
      "Once you exceed 60 minutes, taking in carbohydrates can provide a performance benefit, especially in cooler conditions where dehydration isn't the primary limiter, or at higher intensities (e.g., tempo or race pace). This is particularly true if you haven't had an ideal pre-activity meal.",
      "A target of 30-60g of carbs per hour is the standard recommendation. The plan below is tailored to your GI training level. This is also a perfect opportunity to 'train your gut' by practicing with fuel, which prepares your stomach for longer efforts where fueling is critical.",
    ],
  },
}

// Homemade sugar-system descriptions.
export const SUGAR_SYSTEMS = {
  table_sugar: {
    title: 'Table Sugar Only',
    advantages: [
      'Extremely cheap',
      'Available in almost every grocery store worldwide',
      'No need to order specialty ingredients',
      'Very simple to mix',
      'Sucrose provides roughly a 1:1 glucose-to-fructose ratio, using both main carbohydrate absorption pathways',
    ],
    disadvantages: [
      'Higher fructose content may be harder on the gut for some athletes at very high carb intakes',
      'Higher osmolality than maltodextrin-heavy mixes, which may increase GI risk at high concentrations',
      'Frequent sipping of sugar-based drinks can increase dental risk, especially if used often without good oral hygiene',
    ],
    bestFor: 'Athletes looking for the cheapest, most convenient way to fuel standard rides/runs',
    ratios: ['1:1'],
  },
  sugar_malto: {
    title: 'Table Sugar + Maltodextrin',
    advantages: [
      'Still very cheap',
      'Allows more control over the glucose-to-fructose ratio',
      'More maltodextrin lowers osmolality compared to sugar-only mixes, which may improve gut comfort for some athletes',
    ],
    disadvantages: [
      'Maltodextrin usually needs to be ordered online or from specialty stores',
      'Slightly more complicated than using only table sugar',
    ],
    bestFor: 'Athletes wanting to optimize gut comfort and customize ratios while keeping costs extremely low',
    ratios: ['1:0.8', '2:1'],
  },
  malto_fructose: {
    title: 'Maltodextrin + Fructose',
    advantages: [
      'Closest to what many modern commercial sports drinks use',
      'Still extremely cheap when bought in bulk',
      'Allows precise control of common fueling ratios',
      'Good option for athletes who want maximum precision and fewer non-essential ingredients',
    ],
    disadvantages: [
      'Both ingredients usually need to be ordered online or from specialty stores',
      'More measuring and mixing required',
      'Some athletes are sensitive to fructose, so tolerance still needs to be tested in training',
    ],
    bestFor: "Athletes aiming for premium-level precision and optimal osmolality who don't mind weighing powders",
    ratios: ['1:0.8', '2:1'],
  },
} as const

const findId = (list: { id: string; name: string }[], name: string, fallbackIdx = 0) =>
  list.find((p) => p.name === name)?.id ?? list[fallbackIdx].id

// Default form state.
export const DEFAULT_INPUTS: FuelingInputs = {
  durationHours: 2,
  durationMinutes: 59,
  heartRateZone: '80-90%',
  bodyWeight: 80,
  units: 'Metric',
  temperature: 15,
  tempUnit: 'C',
  relativeHumidity: 40,
  weatherSourceText: '',
  weatherSourceDetails: '',
  giTraining: 'Moderate',
  sweatRateCategory: 'medium',
  saltCategory: 'medium',
  customCarbTarget: 0,
  fuelFormat: 'Gels',
  mixedFuelType: 'Gel',
  sweatRate: 0,
  sodiumLossPerLiter: 0,
  useSodiumSupplement: false,
  gelProductId: findId(GELS, 'Maurten Gel 100'),
  drinkProductId: findId(DRINKS, 'Maurten Drink Mix 160'),
  chewProductId: findId(CHEWS, 'Clif Bloks Energy Chews'),
  sodiumProductId: SODIUM_PRODUCTS.find((p) => p.id === 'sodium-saltstick-caps')?.id ?? SODIUM_PRODUCTS[0].id,
  bicarbProductId: 'bicarb-maurten-15',
  useCaffeine: false,
  useBicarb: false,
  useHomemadeBicarb: false,
  useHomemadeDrink: false,
  homemadeDrinkRatio: '1:1',
  homemadeDrinkSystem: 'table_sugar',
  homemadeDrinkSodiumSource: 'salt',
  homemadeDrinkFlavor: 'neutral',
  useHomemadeGel: false,
  homemadeGelSystem: 'table_sugar',
  homemadeGelRatio: '1:1',
  homemadeGelServingSize: 40,
  homemadeGelTexture: 'thick',
  homemadeGelFlavor: 'neutral',
  homemadeGelSodiumSource: 'salt',
  drinkMixMode: 'recommended',
  preferredInterval: 15,
  useCommercialProducts: false,
  forceFuelingPlan: false,
  useAidStations: false,
  aidStations: [],
}
