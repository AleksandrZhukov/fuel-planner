export type ProductType = 'gel' | 'drink' | 'chew' | 'sodium' | 'bicarb'

export interface Product {
  id: string
  name: string
  carbs: number
  sodium: number
  caffeine?: number
  servingSizeMl?: number
  price: number
  productType: string
  ratio?: string
  isCustom?: boolean
}

export type Units = 'Metric' | 'Imperial'
export type TempUnit = 'C' | 'F'
export type HeartRateZone =
  | '50-60%'
  | '60-70%'
  | '70-80%'
  | '80-90%'
  | '90-100%'
export type GiTraining = 'Not' | 'Moderate' | 'Well' | 'High Carb Machine'
export type FuelFormat = 'Gels' | 'Drink' | 'Chews/Bars' | 'Mixed'
export type MixedFuelType = 'Gel' | 'Chew/Bar'
export type SweatRateCategory = 'low' | 'low-medium' | 'medium' | 'medium-high' | 'high'
export type SaltCategory = 'low' | 'low-medium' | 'medium' | 'medium-high' | 'high'
export type DrinkMixMode = 'recommended' | 'flexible'
export type HomemadeSystem = 'table_sugar' | 'sugar_malto' | 'malto_fructose'

export interface FuelingInputs {
  durationHours: number
  durationMinutes: number
  heartRateZone: HeartRateZone
  bodyWeight: number
  units: Units
  temperature: number
  tempUnit: TempUnit
  relativeHumidity: number
  weatherSourceText: string
  weatherSourceDetails: string
  giTraining: GiTraining
  sweatRateCategory: SweatRateCategory
  saltCategory: SaltCategory
  customCarbTarget: number
  fuelFormat: FuelFormat
  mixedFuelType: MixedFuelType
  sweatRate: number
  sodiumLossPerLiter: number
  useSodiumSupplement: boolean
  gelProductId: string
  drinkProductId: string
  chewProductId: string
  sodiumProductId: string
  bicarbProductId: string
  useCaffeine: boolean
  useBicarb: boolean
  useHomemadeBicarb: boolean
  useHomemadeDrink: boolean
  homemadeDrinkRatio: string
  homemadeDrinkSystem: HomemadeSystem
  homemadeDrinkSodiumSource: string
  homemadeDrinkFlavor: string
  useHomemadeGel: boolean
  homemadeGelSystem: HomemadeSystem
  homemadeGelRatio: string
  homemadeGelServingSize: number
  homemadeGelTexture: string
  homemadeGelFlavor: string
  homemadeGelSodiumSource: string
  drinkMixMode: DrinkMixMode
  preferredInterval: number
  useCommercialProducts: boolean
  forceFuelingPlan: boolean
  useAidStations: boolean
  aidStations: unknown[]
}

export interface PlanSegment {
  id: string
  time: string
  carbs: number
  fluids: number
  sodium: number
  fuelSuggestion: string
  fuelType: string
  quantity: number
  productId: string
  caffeineSuggestion?: string
  bicarbSuggestion?: string
}

export interface TargetMetric {
  target: number
  perHourFromPlan: number
  totalFromPlan: number
  range: [number, number]
  total: number
}

export interface SodiumMetric {
  estimatedLoss: number
  target: number
  range: [number, number]
  totalLoss: number
  perHourFromPlan: number
  totalFromPlan: number
}

export interface Calculated {
  durationMinutes: number
  segmentIntervalMinutes?: number
  estimatedSweatRateLiters: number
  calories: { totalFromPlan: number; perHourFromPlan: number }
  carbs: TargetMetric
  fluids: TargetMetric
  sodium: SodiumMetric
}

export interface PlanInfoCard {
  title: string
  paragraphs: string[]
}

export interface DrinkMixRecipe {
  numServings: number
  totalWaterMl: number
  concentrationPct: number
  isFlexible: boolean
  productName: string
}

export interface FuelingResult {
  calculated: Calculated
  plan: PlanSegment[]
  warnings: string[]
  planInfoCard: PlanInfoCard | null
  drinkMixRecipe?: DrinkMixRecipe | null
}
