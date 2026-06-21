import { useState, type ReactNode } from 'react'
import type { Product } from '../types'

const inputCls =
  'w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded-md px-3 py-2 text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-accent focus:border-accent outline-none transition-colors'

export function Field({ label, children }: { label: ReactNode; children: ReactNode }) {
  return (
    <div>
      <label className="block text-sm font-medium text-slate-600 dark:text-slate-300 mb-1">
        {label}
      </label>
      {children}
    </div>
  )
}

export function NumberInput({
  value,
  onChange,
  min,
  max,
  step,
  placeholder,
}: {
  value: number | ''
  onChange: (v: number) => void
  min?: number
  max?: number
  step?: number
  placeholder?: string
}) {
  return (
    <input
      type="number"
      className={inputCls}
      value={value}
      min={min}
      max={max}
      step={step}
      placeholder={placeholder}
      onFocus={(e) => e.target.select()}
      onChange={(e) => onChange(e.target.value === '' ? 0 : Number(e.target.value))}
    />
  )
}

export function Select<T extends string>({
  value,
  onChange,
  options,
}: {
  value: T
  onChange: (v: T) => void
  options: { value: T; label: string }[]
}) {
  return (
    <select
      className={`${inputCls} appearance-none pr-8`}
      value={value}
      onChange={(e) => onChange(e.target.value as T)}
      style={{
        backgroundImage:
          "url(\"data:image/svg+xml,%3csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 20 20'%3e%3cpath stroke='%2364748b' stroke-linecap='round' stroke-linejoin='round' stroke-width='1.5' d='M6 8l4 4 4-4'/%3e%3c/svg%3e\")",
        backgroundRepeat: 'no-repeat',
        backgroundPosition: 'right 0.5rem center',
        backgroundSize: '1.5em 1.5em',
      }}
    >
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  )
}

export function Toggle({
  checked,
  onChange,
  label,
}: {
  checked: boolean
  onChange: (v: boolean) => void
  label: string
}) {
  return (
    <div className="flex items-center justify-between py-2">
      <span className="text-sm text-slate-700 dark:text-slate-200">{label}</span>
      <button
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative w-12 h-6 rounded-full transition-colors ${
          checked ? 'bg-accent' : 'bg-slate-300 dark:bg-slate-600'
        }`}
      >
        <span
          className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow-sm transition-transform ${
            checked ? 'translate-x-6' : ''
          }`}
        />
      </button>
    </div>
  )
}

export function Segmented<T extends string>({
  value,
  onChange,
  options,
}: {
  value: T
  onChange: (v: T) => void
  options: { value: T; label: string }[]
}) {
  return (
    <div className="flex items-center p-0.5 bg-slate-200 dark:bg-slate-700 rounded-full text-xs">
      {options.map((o) => (
        <button
          key={o.value}
          onClick={() => onChange(o.value)}
          className={`px-2 py-0.5 rounded-full transition-colors ${
            value === o.value
              ? 'bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 shadow-xs'
              : 'text-slate-500'
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

function describe(p: Product): string {
  const parts: string[] = [`${p.carbs}g C`]
  parts.push(`${p.sodium}mg Na`)
  if (p.caffeine) parts.push(`${p.caffeine}mg caf`)
  if (p.ratio) parts.push(p.ratio)
  return parts.join(' / ')
}

export function ProductSelect({
  label,
  products,
  value,
  onChange,
  placeholder,
}: {
  label: string
  products: Product[]
  value: string
  onChange: (id: string) => void
  placeholder: string
}) {
  const [query, setQuery] = useState('')
  const filtered = query
    ? products.filter((p) => p.name.toLowerCase().includes(query.toLowerCase()))
    : products
  return (
    <Field label={label}>
      <input
        className={`${inputCls} mb-2`}
        placeholder={placeholder}
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      <Select
        value={value}
        onChange={onChange}
        options={filtered.map((p) => ({ value: p.id, label: `${p.name} (${describe(p)})` }))}
      />
    </Field>
  )
}
