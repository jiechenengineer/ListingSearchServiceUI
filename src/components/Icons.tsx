import type { ReactNode } from 'react';

/** Wrap SVG paths in the shared icon sizing and accessibility defaults. */
function Icon({ children, className = '' }: { children: ReactNode; className?: string }): ReactNode {
  return <svg className={`icon ${className}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{children}</svg>;
}

export const HouseIcon = () => <Icon><path d="m3 10 9-7 9 7" /><path d="M5 9.5V21h14V9.5M9 21v-7h6v7" /></Icon>;
export const SparkleIcon = () => <Icon><path d="m12 3 1.9 5.8L20 11l-6.1 2.2L12 19l-2-5.8L4 11l6-2.2L12 3Z" /><path d="m19 14 1 2.5 2.5 1-2.5 1L19 21l-1-2.5-2.5-1 2.5-1L19 14Z" /></Icon>;
export const BedIcon = () => <Icon><path d="M3 18v-7m0 3h18v4M7 14V9h5a4 4 0 0 1 4 4v1M3 18v2m18-2v2" /><path d="M3 11V8m18 10v-7a2 2 0 0 0-2-2h-3" /></Icon>;
export const PinIcon = () => <Icon><path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z" /><circle cx="12" cy="10" r="2.5" /></Icon>;
export const SearchIcon = () => <Icon><circle cx="10.8" cy="10.8" r="6.8" /><path d="m16 16 4.5 4.5" /></Icon>;
export const RowsIcon = () => <Icon><path d="M8 6h13M8 12h13M8 18h13" /><path d="M3 6h.01M3 12h.01M3 18h.01" /></Icon>;
export const LockIcon = () => <Icon><rect x="4" y="10" width="16" height="11" rx="2" /><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 4v3" /></Icon>;
export const ArrowRightIcon = () => <Icon><path d="M5 12h14m-6-6 6 6-6 6" /></Icon>;
export const RefreshIcon = () => <Icon><path d="M20 7v5h-5M4 17v-5h5" /><path d="M5.5 9a7 7 0 0 1 11.6-2L20 12M4 12l2.9 5a7 7 0 0 0 11.6-2" /></Icon>;
export const RankingIcon = () => <Icon><path d="M4 19V5m0 14h17" /><path d="m7 15 4-4 3 2 6-7" /><path d="M16 6h4v4" /></Icon>;
export const AlertIcon = () => <Icon><path d="m10.3 3.9-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.7-3.1l-8-14a2 2 0 0 0-3.4 0Z" /><path d="M12 9v4m0 4h.01" /></Icon>;
export const HouseSearchIcon = () => <Icon><path d="m3 10 9-7 6 4.7M5 9.5V20h7" /><path d="M9 20v-6h4" /><circle cx="17" cy="16" r="3.5" /><path d="m19.5 18.5 2 2" /></Icon>;
export const ChevronLeftIcon = () => <Icon><path d="m15 18-6-6 6-6" /></Icon>;
export const ChevronRightIcon = () => <Icon><path d="m9 18 6-6-6-6" /></Icon>;
export const BathIcon = () => <Icon><path d="M3 12h18v4a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4v-4Zm2 0V6a3 3 0 0 1 6 0v1" /><path d="M7 20v2m10-2v2M7 16h.01M11 16h.01M15 16h.01" /></Icon>;
export const AreaIcon = () => <Icon><rect x="3" y="3" width="18" height="18" rx="1" /><path d="M8 3v5h5m3-5v3m-8 7H3m18 0h-4M8 21v-3m8 3v-5h5" /></Icon>;
export const CalendarIcon = () => <Icon><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M16 3v4M8 3v4M3 10h18" /></Icon>;
