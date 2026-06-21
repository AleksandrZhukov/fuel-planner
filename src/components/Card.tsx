import type { ReactNode } from 'react'

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={`bg-white/90 dark:bg-slate-900/70 backdrop-blur-sm rounded-2xl p-4 md:p-6 shadow-xl shadow-slate-300/30 dark:shadow-black/30 ring-1 ring-slate-200/80 dark:ring-slate-800 ${className}`}
    >
      {children}
    </div>
  )
}
