import { useState } from 'react'
import { Card } from './Card'
import { Field, NumberInput, Select, Toggle, Segmented, ProductSelect } from './Controls'
import { GELS, DRINKS, CHEWS, SODIUM_PRODUCTS, BICARBS } from '../data/products'
import { carbsHighIntensity, estimateSweatRate } from '../engine/fueling'
import type {
  FuelingInputs,
  FuelFormat,
  GiTraining,
  HeartRateZone,
  SaltCategory,
  SweatRateCategory,
  TempUnit,
  Units,
} from '../types'

const HR_ZONES: { value: HeartRateZone; label: string }[] = [
  { value: '50-60%', label: '50-60%' },
  { value: '60-70%', label: '60-70%' },
  { value: '70-80%', label: '70-80%' },
  { value: '80-90%', label: '80-90%' },
  { value: '90-100%', label: '90-100%' },
]

const GI_TRAINING: { value: GiTraining; label: string }[] = [
  { value: 'Not', label: 'Not GI Trained' },
  { value: 'Moderate', label: 'Moderately GI Trained' },
  { value: 'Well', label: 'Well GI Trained' },
  { value: 'High Carb Machine', label: 'High Carb Machine' },
]

const FUEL_FORMATS: { value: FuelFormat; label: string }[] = [
  { value: 'Gels', label: 'Gels' },
  { value: 'Drink', label: 'Drink' },
  { value: 'Chews/Bars', label: 'Chews/Bars' },
  { value: 'Mixed', label: 'Mixed' },
]

const SWEAT_CATS: { value: SweatRateCategory; label: string }[] = [
  { value: 'low', label: 'Low' },
  { value: 'low-medium', label: 'Low-Medium' },
  { value: 'medium', label: 'Medium' },
  { value: 'medium-high', label: 'Medium-High' },
  { value: 'high', label: 'High' },
]

const SALT_CATS: { value: SaltCategory; label: string }[] = [
  { value: 'low', label: 'Low (light sweat)' },
  { value: 'low-medium', label: 'Low-Medium' },
  { value: 'medium', label: 'Medium' },
  { value: 'medium-high', label: 'Medium-High' },
  { value: 'high', label: 'High (salty sweat)' },
]

// Replicates the carb suggestion shown under GI training.
function suggestedCarbs(durationMin: number, zone: HeartRateZone, gi: GiTraining): number {
  if (durationMin < 90) {
    switch (gi) {
      case 'Not':
        return 30
      case 'Moderate':
        return 45
      case 'Well':
        return 60
      case 'High Carb Machine':
        return 90
      default:
        return 45
    }
  }
  return carbsHighIntensity(zone, gi)
}

export function InputsPanel({
  inputs,
  onChange,
}: {
  inputs: FuelingInputs
  onChange: (key: keyof FuelingInputs, value: unknown) => void
}) {
  const set = onChange
  const durationMin = (inputs.durationHours || 0) * 60 + (inputs.durationMinutes || 0)
  const suggested = suggestedCarbs(durationMin, inputs.heartRateZone, inputs.giTraining)

  // "Custom" entries in the GI / sweat selects reveal the matching override input.
  const [carbCustom, setCarbCustom] = useState(inputs.customCarbTarget > 0)
  const [sweatCustom, setSweatCustom] = useState(inputs.sweatRate > 0)
  const bodyKg = inputs.units === 'Imperial' ? inputs.bodyWeight / 2.20462 : inputs.bodyWeight
  const estSweat =
    Math.round(
      estimateSweatRate(
        inputs.temperature,
        inputs.tempUnit,
        bodyKg,
        inputs.heartRateZone,
        inputs.relativeHumidity,
        inputs.sweatRateCategory,
      ) * 10,
    ) / 10
  const giOptions: { value: GiTraining | 'Custom'; label: string }[] = [
    ...GI_TRAINING,
    { value: 'Custom', label: 'Custom Carb Target' },
  ]
  const sweatOptions: { value: SweatRateCategory | 'Custom'; label: string }[] = [
    ...SWEAT_CATS,
    { value: 'Custom', label: 'Custom (enter L/hr)' },
  ]
  const tempLabel =
    inputs.tempUnit === 'C' ? `${inputs.temperature}°C` : `${inputs.temperature}°F`
  const sliderMin = inputs.tempUnit === 'C' ? -10 : 14
  const sliderMax = inputs.tempUnit === 'C' ? 45 : 113

  return (
    <Card>
      <h2 className="text-lg md:text-xl font-bold text-slate-900 dark:text-slate-100 mb-4">
        Your Plan Inputs
      </h2>

      <div className="grid grid-cols-2 gap-4 mb-4">
        <Field label="Duration (Hours)">
          <NumberInput value={inputs.durationHours} min={0} onChange={(v) => set('durationHours', v)} />
        </Field>
        <Field label="(Minutes)">
          <NumberInput
            value={inputs.durationMinutes}
            min={0}
            max={59}
            onChange={(v) => set('durationMinutes', v)}
          />
        </Field>
      </div>

      <div className="mb-4">
        <Field label="Average HR Zone (% of Max)">
          <Select
            value={inputs.heartRateZone}
            onChange={(v) => set('heartRateZone', v)}
            options={HR_ZONES}
          />
        </Field>
      </div>

      <div className="grid grid-cols-2 gap-4 mb-4">
        <div>
          <div className="flex items-center justify-between mb-1">
            <label className="text-sm font-medium text-slate-600 dark:text-slate-300">
              Body Weight ({inputs.units === 'Metric' ? 'kg' : 'lbs'})
            </label>
            <Segmented<Units>
              value={inputs.units}
              onChange={(v) => set('units', v)}
              options={[
                { value: 'Metric', label: 'kg' },
                { value: 'Imperial', label: 'lbs' },
              ]}
            />
          </div>
          <NumberInput value={inputs.bodyWeight} min={0} onChange={(v) => set('bodyWeight', v)} />
        </div>
        <div className="flex flex-col">
          <div className="flex items-center justify-between mb-1">
            <label className="text-sm font-medium text-slate-600 dark:text-slate-300">
              Temperature
            </label>
            <Segmented<TempUnit>
              value={inputs.tempUnit}
              onChange={(v) => set('tempUnit', v)}
              options={[
                { value: 'C', label: '°C' },
                { value: 'F', label: '°F' },
              ]}
            />
          </div>
          <div className="flex-grow flex items-center gap-2">
            <input
              type="range"
              className="flex-grow"
              min={sliderMin}
              max={sliderMax}
              value={inputs.temperature}
              onChange={(e) => set('temperature', Number(e.target.value))}
            />
            <span className="text-sm font-bold text-accent w-14 text-right">{tempLabel}</span>
          </div>
        </div>
      </div>

      <div className="mb-4">
        <div className="flex items-center justify-between mb-1">
          <label className="text-sm font-medium text-slate-600 dark:text-slate-300">
            Relative Humidity
          </label>
          <span className="text-sm font-bold text-accent w-14 text-right">
            {inputs.relativeHumidity}%
          </span>
        </div>
        <input
          type="range"
          className="w-full"
          min={0}
          max={100}
          value={inputs.relativeHumidity}
          onChange={(e) => set('relativeHumidity', Number(e.target.value))}
        />
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
          Higher humidity increases sweat losses in the heat.
        </p>
      </div>

      <div className="mb-6">
        <Field label="GI Training">
          <Select
            value={carbCustom ? 'Custom' : inputs.giTraining}
            onChange={(v) => {
              if (v === 'Custom') {
                setCarbCustom(true)
                if (inputs.customCarbTarget <= 0) set('customCarbTarget', suggested)
              } else {
                setCarbCustom(false)
                set('customCarbTarget', 0)
                set('giTraining', v)
              }
            }}
            options={giOptions}
          />
        </Field>
        {carbCustom ? (
          <div className="mt-2">
            <Field label="Custom Carb Target (g/hr)">
              <NumberInput
                value={inputs.customCarbTarget === 0 ? '' : inputs.customCarbTarget}
                min={0}
                placeholder="Enter carbs in g/hr"
                onChange={(v) => set('customCarbTarget', v)}
              />
            </Field>
          </div>
        ) : (
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Suggested carbs: <span className="font-bold">{suggested} g/hr</span>
          </p>
        )}
      </div>

      <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 mb-1">Strategy Options</h3>
      <Toggle
        label="Include Caffeine Strategy"
        checked={inputs.useCaffeine}
        onChange={(v) => set('useCaffeine', v)}
      />
      <Toggle
        label="Use homemade budget-friendly sports drink"
        checked={inputs.useHomemadeDrink}
        onChange={(v) => set('useHomemadeDrink', v)}
      />
      {durationMin < 60 && (
        <Toggle
          label="Create Fueling & Carb Plan anyway"
          checked={inputs.forceFuelingPlan}
          onChange={(v) => set('forceFuelingPlan', v)}
        />
      )}

      <hr className="my-4 border-slate-200 dark:border-slate-700" />

      <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 mb-3">Fueling Products</h3>

      {!inputs.useHomemadeDrink && (
        <div className="mb-4">
          <Field label="Preferred Fuel in Plan">
            <Select
              value={inputs.fuelFormat}
              onChange={(v) => set('fuelFormat', v)}
              options={FUEL_FORMATS}
            />
          </Field>
        </div>
      )}

      {!inputs.useHomemadeDrink && (inputs.fuelFormat === 'Gels' || (inputs.fuelFormat === 'Mixed' && inputs.mixedFuelType === 'Gel')) && (
        <div className="mb-4">
          <ProductSelect
            label="Gel Product"
            products={GELS}
            value={inputs.gelProductId}
            onChange={(id) => set('gelProductId', id)}
            placeholder="Search Gel Product..."
          />
        </div>
      )}

      {!inputs.useHomemadeDrink && (inputs.fuelFormat === 'Chews/Bars' || (inputs.fuelFormat === 'Mixed' && inputs.mixedFuelType === 'Chew/Bar')) && (
        <div className="mb-4">
          <ProductSelect
            label="Chew / Bar Product"
            products={CHEWS}
            value={inputs.chewProductId}
            onChange={(id) => set('chewProductId', id)}
            placeholder="Search Chew/Bar Product..."
          />
        </div>
      )}

      {!inputs.useHomemadeDrink && (inputs.fuelFormat === 'Drink' || inputs.fuelFormat === 'Mixed') && (
        <div className="mb-4">
          <ProductSelect
            label="Drink Product"
            products={DRINKS}
            value={inputs.drinkProductId}
            onChange={(id) => set('drinkProductId', id)}
            placeholder="Search Drink Product..."
          />
        </div>
      )}

      {inputs.fuelFormat === 'Mixed' && !inputs.useHomemadeDrink && (
        <div className="mb-4">
          <Field label="Mixed Solid Fuel Type">
            <Select
              value={inputs.mixedFuelType}
              onChange={(v) => set('mixedFuelType', v)}
              options={[
                { value: 'Gel', label: 'Gel' },
                { value: 'Chew/Bar', label: 'Chew / Bar' },
              ]}
            />
          </Field>
        </div>
      )}

      <hr className="my-4 border-slate-200 dark:border-slate-700" />

      <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 mb-3">
        Sweat &amp; Sodium
      </h3>

      <div className="grid grid-cols-1 gap-4 mb-4">
        <div>
          <Field label="Sweat Rate Profile">
            <Select
              value={sweatCustom ? 'Custom' : inputs.sweatRateCategory}
              onChange={(v) => {
                if (v === 'Custom') {
                  setSweatCustom(true)
                  if (inputs.sweatRate <= 0) set('sweatRate', estSweat)
                } else {
                  setSweatCustom(false)
                  set('sweatRate', 0)
                  set('sweatRateCategory', v)
                }
              }}
              options={sweatOptions}
            />
          </Field>
          {sweatCustom && (
            <div className="mt-2">
              <Field label="Sweat Rate (L/hr)">
                <NumberInput
                  value={inputs.sweatRate === 0 ? '' : inputs.sweatRate}
                  min={0}
                  step={0.1}
                  placeholder="Enter L/hr"
                  onChange={(v) => set('sweatRate', v)}
                />
              </Field>
            </div>
          )}
        </div>
        <Field label="Sweat Saltiness">
          <Select
            value={inputs.saltCategory}
            onChange={(v) => set('saltCategory', v)}
            options={SALT_CATS}
          />
        </Field>
      </div>

      <Toggle
        label="Include Sodium Supplement"
        checked={inputs.useSodiumSupplement}
        onChange={(v) => set('useSodiumSupplement', v)}
      />
      {inputs.useSodiumSupplement && (
        <div className="mb-4">
          <ProductSelect
            label="Sodium Product"
            products={SODIUM_PRODUCTS}
            value={inputs.sodiumProductId}
            onChange={(id) => set('sodiumProductId', id)}
            placeholder="Search Sodium Product..."
          />
        </div>
      )}

      <Toggle
        label="Include Bicarb (Pre-Race) Protocol"
        checked={inputs.useBicarb}
        onChange={(v) => set('useBicarb', v)}
      />
      {inputs.useBicarb && (
        <div className="mb-2">
          <ProductSelect
            label="Bicarb Product"
            products={BICARBS}
            value={inputs.bicarbProductId}
            onChange={(id) => set('bicarbProductId', id)}
            placeholder="Search Bicarb Product..."
          />
        </div>
      )}
    </Card>
  )
}
