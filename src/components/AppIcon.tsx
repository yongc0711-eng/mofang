import type { ReactNode } from 'react';
import './icons.css';

// All interface symbols use the same 24px grid. Sticker and model geometry have their own renderers.
const symbols = {
  library: <><path d="M4.5 15.5V6.2A2.7 2.7 0 0 1 7.2 3.5H17" /><rect x="7.5" y="6.5" width="13" height="14" rx="2.5" /><path d="M11 11h6m-6 3.5h4" /></>,
  cube: <><path d="m12 2.8 8.4 4.8v8.8L12 21.2l-8.4-4.8V7.6Z" /><path d="m3.9 7.8 8.1 4.6 8.1-4.6M12 12.4v8.4M8 5.1l8.3 4.8" /></>,
  timer: <><circle cx="12" cy="14" r="7.3" /><path d="M10 2.7h4m-2 0v3.4m5.8 2.4 1.6-1.6M12 14l2.8-3.1" /></>,
  user: <><circle cx="12" cy="8" r="3.6" /><path d="M4.8 20v-1.1c0-3 3.2-5.1 7.2-5.1s7.2 2.1 7.2 5.1V20Z" /></>,
  palette: <><path d="M12.1 3a8.9 8.9 0 1 0 .1 17.8h1.3a1.8 1.8 0 0 0 1.4-2.9 2 2 0 0 1 1.6-3.2h1.1c2.1 0 3.4-1.5 3.4-3.6 0-4.5-4.2-8.1-8.9-8.1Z" /><g fill="currentColor" stroke="none"><circle cx="7.1" cy="11" r="1.2" /><circle cx="10.5" cy="7.5" r="1.2" /><circle cx="15.3" cy="8.5" r="1.2" /></g></>,
  search: <><circle cx="10.5" cy="10.5" r="6.6" /><path d="m15.4 15.4 4.8 4.8" /></>,
  filter: <><path d="M4 7.5h7m4 0h5M4 16.5h2m4 0h10" /><circle cx="13" cy="7.5" r="2" /><circle cx="8" cy="16.5" r="2" /></>,
  bookmark: <path d="M6 20.2V5.3A1.8 1.8 0 0 1 7.8 3.5h8.4A1.8 1.8 0 0 1 18 5.3v14.9l-6-3.8Z" />,
  copy: <><path d="M7 15.7H5.9a2 2 0 0 1-2-2V5.9a2 2 0 0 1 2-2h7.8a2 2 0 0 1 2 2V7" /><rect x="8.5" y="8.5" width="11.6" height="11.6" rx="2" /></>,
  check: <path d="m4.7 12.1 4.8 4.6 9.8-10" />,
  expand: <path d="M8.5 4.5h-4v4m11-4h4v4m0 7v4h-4m-7 0h-4v-4" />,
  close: <path d="m6.3 6.3 11.4 11.4m0-11.4L6.3 17.7" />,
  'external-link': <><path d="M13.5 4.3h6.2v6.2m-.5-5.7-8.4 8.4" /><path d="M9.5 5H6.2c-1.3 0-2 .8-2 2.1v10.5c0 1.3.8 2.1 2.1 2.1h10.5c1.3 0 2.1-.7 2.1-2v-3.2" /></>,
  'chevron-left': <path d="m14.6 5.4-6.4 6.6 6.4 6.6" />,
  'chevron-right': <path d="m9.4 5.4 6.4 6.6-6.4 6.6" />,
  'chevron-down': <path d="m5.4 9.4 6.6 6.4 6.6-6.4" />,
  'chevron-up': <path d="m5.4 14.6 6.6-6.4 6.6 6.4" />,
  play: <path d="M8.5 5.1a.65.65 0 0 1 1-.55l10 6.9a.65.65 0 0 1 0 1.1l-10 6.9a.65.65 0 0 1-1-.55Z" fill="currentColor" stroke="none" />,
  pause: <g fill="currentColor" stroke="none"><rect x="6.5" y="4.5" width="4" height="15" rx="1.3" /><rect x="13.5" y="4.5" width="4" height="15" rx="1.3" /></g>,
  first: <path d="M5 5v14m13.5-13.5L10.2 12l8.3 6.5Z" />,
  last: <path d="M19 5v14M5.5 5.5l8.3 6.5-8.3 6.5Z" />,
  undo: <><path d="m9.2 4.9-5 5.1 5 5.1" /><path d="M5 10h7.8a6.4 6.4 0 0 1 6.4 6.4v2.2" /></>,
  reset: <><path d="M4.3 9.4a8.1 8.1 0 1 1 .2 5.7M4.2 4.6v5h5" /></>,
} satisfies Record<string, ReactNode>;

export type AppIconName = keyof typeof symbols;

export function AppIcon({ name, size = 20, className = '' }: { name: AppIconName; size?: number; className?: string }) {
  return <svg className={`app-icon ${className}`.trimEnd()} width={size} height={size} viewBox="0 0 24 24"
    fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
    {symbols[name]}
  </svg>;
}
