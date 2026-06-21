import type { SVGProps } from 'react'

type P = SVGProps<SVGSVGElement>

const base = (props: P) => ({
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  viewBox: '0 0 24 24',
  ...props,
})

export const BoltIcon = (p: P) => (
  <svg {...base(p)}>
    <path d="M13 2 3 14h9l-1 8 10-12h-9l1-8z" fill="currentColor" stroke="none" />
  </svg>
)

export const DropletIcon = (p: P) => (
  <svg {...base(p)}>
    <path d="M12 2.7 5.3 10a7 7 0 1 0 13.4 0L12 2.7z" fill="currentColor" stroke="none" />
  </svg>
)

export const SaltIcon = (p: P) => (
  <svg {...base(p)}>
    <circle cx="12" cy="12" r="9" fill="currentColor" stroke="none" />
  </svg>
)

export const FlaskIcon = (p: P) => (
  <svg {...base(p)}>
    <path d="M9 3h6M10 3v6L4.5 19a1.5 1.5 0 0 0 1.3 2.3h12.4A1.5 1.5 0 0 0 19.5 19L14 9V3" />
    <path d="M6.5 15h11" />
  </svg>
)

export const CoffeeIcon = (p: P) => (
  <svg {...base(p)}>
    <path d="M4 8h13v5a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4V8z" />
    <path d="M17 9h2a2 2 0 0 1 0 4h-2" />
    <path d="M7 3v2M11 3v2" />
  </svg>
)

export const PlayIcon = (p: P) => (
  <svg {...base(p)}>
    <path d="M7 4v16l13-8z" fill="currentColor" stroke="none" />
  </svg>
)

export const StopIcon = (p: P) => (
  <svg {...base(p)}>
    <rect x="5" y="5" width="14" height="14" rx="2" fill="currentColor" stroke="none" />
  </svg>
)

export const ClockIcon = (p: P) => (
  <svg {...base(p)}>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 7v5l3 2" />
  </svg>
)

export const SunIcon = (p: P) => (
  <svg {...base(p)}>
    <circle cx="12" cy="12" r="4" />
    <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
  </svg>
)

export const MoonIcon = (p: P) => (
  <svg {...base(p)}>
    <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" fill="currentColor" stroke="none" />
  </svg>
)

export const DownloadIcon = (p: P) => (
  <svg {...base(p)}>
    <path d="M12 3v12M7 11l5 5 5-5M4 21h16" />
  </svg>
)

export const InfoIcon = (p: P) => (
  <svg {...base(p)}>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 11v5M12 7.5v.01" />
  </svg>
)
