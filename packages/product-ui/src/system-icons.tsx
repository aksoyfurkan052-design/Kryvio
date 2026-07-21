import type { ReactNode } from "react"

export const kryvioSystemIconNames = [
  "cookbook", "nutrition", "training", "coach", "devices", "mobility", "supplements", "membership", "profile",
  "feedback", "community", "reminders", "analytics", "goals", "streaks",
  "achievements", "ultra", "healthInsights", "cloudBackup", "privacy",
  "language", "export", "dataSharing", "support", "about", "logout", "weight",
] as const

export type KryvioSystemIconName = (typeof kryvioSystemIconNames)[number]

const iconArtwork: Record<KryvioSystemIconName, ReactNode> = {
  cookbook: <>
    <g className="ksi-base"><path d="M7 15.5c5.7-1.8 11.1-.8 17 3.1v21c-5.9-3.9-11.3-4.9-17-3.1z" /><path d="M41 15.5c-5.7-1.8-11.1-.8-17 3.1v21c5.9-3.9 11.3-4.9 17-3.1z" /><path d="M12 21.5c3-.5 5.5.1 8 1.7M36 21.5c-3-.5-5.5.1-8 1.7" /></g>
    <g className="ksi-accent"><path d="M17 12.5c0-2 1.6-3.6 3.6-3.6.8-2.1 2.8-3.4 5-3 1.1.2 2.1.8 2.7 1.7 2.4-.3 4.5 1.5 4.5 3.9 0 1.1-.4 2.1-1.2 2.8H18.7a3 3 0 0 1-1.7-1.8Z" /><path d="M21 14.3v3.1M28.6 14.3v3.1" /></g>
  </>,
  nutrition: <>
    <g className="ksi-base"><circle cx="25" cy="27" r="14" /><path d="M11 27H5M45 27h-6M8 11v10M12 11v10M10 21v21M40 11v31M37 11c0 6.5 1.2 9.7 3 9.7s3-3.2 3-9.7" /></g>
    <g className="ksi-accent"><path d="M20 29.5c4.6-7.9 10.7-9.8 16.2-8.4-1.2 6.2-5.3 11.3-12.2 11.3M20 29.5c3.6-.9 6.7-2.8 9.2-5.7" /></g>
  </>,
  training: <>
    <g className="ksi-base"><path d="M8 20v14M13 16v22M35 16v22M40 20v14M13 27h22M4 23v8M44 23v8" /></g>
    <g className="ksi-accent"><path d="m23 12-5 15h6l-2 13 9-17h-6l4-11Z" /></g>
  </>,
  coach: <>
    <g className="ksi-base"><path d="M9 10h30v23H23l-9 7v-7H9z" /><path d="M17 18h14M17 25h9" /></g>
    <g className="ksi-accent"><circle cx="34" cy="11" r="4" /><path d="m34 4 .7 2.2M41 7l-2 1.2M41 15l-2-1.2M27 7l2 1.2" /></g>
  </>,
  devices: <>
    <g className="ksi-base"><rect x="14.5" y="9.5" width="19" height="29" rx="6" /><path d="M19 9.5 20.2 5h7.6L29 9.5M19 38.5l1.2 4.5h7.6l1.2-4.5" /><path d="M18.5 24h3.2l2.1-5.2 3.2 10 2.1-4.8h3.4" /></g>
    <g className="ksi-accent"><path d="M37 17.5c2.2 1.5 3.5 3.6 3.5 6.5s-1.3 5-3.5 6.5M40 13c3.8 2.4 6 6 6 11s-2.2 8.6-6 11" /></g>
  </>,
  mobility: <>
    <g className="ksi-base"><circle cx="27" cy="8" r="3" /><path d="m24.8 14.2-4.4 9.6-7.7 4.2M25.2 14.3l6.7 7.1 7.4 1.4M20.4 23.8l7.3 5.6-2.4 10.3M27.7 29.4l9.7 7.6M25.3 39.7h-7.1M37.4 37h5" /></g>
    <g className="ksi-accent"><path d="M10 38c2.3 2.2 5.2 3.3 8.7 3.3M9 34.5c-2.4-3.4-2.1-7.1.8-10.9" /></g>
  </>,
  supplements: <>
    <g className="ksi-base"><path d="M11.6 31.7 27.8 15.5a8.2 8.2 0 0 1 11.6 11.6L23.2 43.3a8.2 8.2 0 0 1-11.6-11.6Z" /><path d="m19.7 23.6 11.6 11.6" /></g>
    <g className="ksi-accent"><circle cx="36" cy="10" r="1.4" fill="currentColor" stroke="none" /><circle cx="42" cy="14" r="1.4" fill="currentColor" stroke="none" /><circle cx="43" cy="21" r="1.4" fill="currentColor" stroke="none" /><circle cx="38.5" cy="26" r="1.4" fill="currentColor" stroke="none" /></g>
  </>,
  membership: <>
    <g className="ksi-base"><path d="m6 15 10 8 8-14 8 14 10-8-4 20H10z" /><path d="M11 35h26" /></g>
    <g className="ksi-accent"><path d="M15 40h18" /></g>
  </>,
  profile: <>
    <g className="ksi-base"><circle cx="20" cy="18" r="7" /><path d="M7.5 38c1.8-7.1 6-10.7 12.5-10.7 4.1 0 7.4 1.4 9.5 4.2" /><circle cx="20" cy="22" r="17" /></g>
    <g className="ksi-accent"><circle cx="36.5" cy="35.5" r="6" /><path d="M36.5 32.5v6M33.5 35.5h6M36.5 27.5v2M36.5 41.5v2M28.5 35.5h2M42.5 35.5h2" /></g>
  </>,
  feedback: <>
    <g className="ksi-base"><path d="M8 8h32v25H22l-9 7v-7H8z" /></g>
    <g className="ksi-accent"><path d="m24 14 2.2 4.4 4.8.7-3.5 3.4.8 4.8-4.3-2.2-4.3 2.2.8-4.8-3.5-3.4 4.8-.7z" /></g>
  </>,
  community: <>
    <g className="ksi-base"><circle cx="24" cy="15" r="5" /><circle cx="9.5" cy="22" r="4" /><circle cx="38.5" cy="22" r="4" /><path d="M14 39c1.5-7.2 4.8-10.8 10-10.8S32.5 31.8 34 39M3 37c.8-4.5 2.9-6.8 6.5-6.8 1.4 0 2.6.4 3.6 1.1M45 37c-.8-4.5-2.9-6.8-6.5-6.8-1.4 0-2.6.4-3.6 1.1" /></g>
    <g className="ksi-accent"><path d="M15 8c2.6-2 5.6-3 9-3s6.4 1 9 3" /></g>
  </>,
  reminders: <>
    <g className="ksi-base"><path d="M13 31h22l-3-4.8V19a8 8 0 0 0-16 0v7.2z" /><path d="M20 35a4 4 0 0 0 8 0" /></g>
    <g className="ksi-accent"><path d="M8 16c.4-4 2.3-7.1 5.6-9.2M40 16c-.4-4-2.3-7.1-5.6-9.2" /></g>
  </>,
  analytics: <>
    <g className="ksi-base"><path d="M7 40h34M11 35V24h7v11M21 35V12h7v23M31 35V19h7v16" /></g>
    <g className="ksi-accent"><path d="m7 29 8-5 8 4 10-10 8 3" /></g>
  </>,
  goals: <>
    <g className="ksi-base"><circle cx="22" cy="26" r="15" /><circle cx="22" cy="26" r="9" /><circle cx="22" cy="26" r="3" /></g>
    <g className="ksi-accent"><path d="m24 24 13-13M33 10h5v5" /></g>
  </>,
  streaks: <>
    <g className="ksi-base"><path d="M25 5c2 8-5 10-3 17 2-3 5-5 8-6 5 5 8 10 7 16-1 7-6 11-13 11-8 0-14-5-14-13 0-7 4-13 10-18 0 5 2 8 5 9" /></g>
    <g className="ksi-accent"><path d="M24 26c4 3 6 6 5 10-.6 3.2-2.4 5.2-5.5 6-3.4-1.1-5.1-3.3-5.1-6.5 0-3.1 1.9-6.2 5.6-9.5Z" /></g>
  </>,
  achievements: <>
    <g className="ksi-base"><path d="M15 8h18v9c0 7-3 11-9 13-6-2-9-6-9-13zM15 12H8v4c0 5 3 8 8 9M33 12h7v4c0 5-3 8-8 9M24 30v7M16 41h16M20 37h8" /></g>
    <g className="ksi-accent"><path d="m24 12 1.7 3.4 3.8.6-2.8 2.7.7 3.8-3.4-1.8-3.4 1.8.7-3.8-2.8-2.7 3.8-.6z" /></g>
  </>,
  ultra: <>
    <g className="ksi-base"><path d="M10 17h28l5 7-19 19L5 24zM10 17l14 26 14-26M5 24h38M17 17l7-11 7 11" /></g>
    <g className="ksi-accent"><path d="M38 5v7M34.5 8.5h7M9 8v5M6.5 10.5h5" /></g>
  </>,
  healthInsights: <>
    <g className="ksi-base"><path d="M24 41C13 34.5 7 27 7 18.5 7 12.7 10.9 9 16 9c3.6 0 6.3 1.8 8 5 1.7-3.2 4.4-5 8-5 5.1 0 9 3.7 9 9.5 0 8.5-6 16-17 22.5Z" /></g>
    <g className="ksi-accent"><path d="M11 25h7l3-7 5 14 4-8h7" /></g>
  </>,
  cloudBackup: <>
    <g className="ksi-base"><path d="M14 37h22a8 8 0 0 0 .8-16c-1-7-5-11-11-11-5.6 0-9.5 3.1-10.8 8-5 .2-8 3.7-8 9 0 5.8 2.4 10 7 10Z" /></g>
    <g className="ksi-accent"><path d="M24 34V21M19 26l5-5 5 5" /></g>
  </>,
  privacy: <>
    <g className="ksi-base"><path d="M24 5 40 11v11c0 10-5.3 17-16 21C13.3 39 8 32 8 22V11z" /><rect x="18" y="22" width="12" height="10" rx="2" /><path d="M20.5 22v-3a3.5 3.5 0 0 1 7 0v3" /></g>
    <g className="ksi-accent"><path d="M24 26v3" /></g>
  </>,
  language: <>
    <g className="ksi-base"><circle cx="24" cy="21" r="15" /><path d="M9 21h30M24 6c4 4.1 6 9.1 6 15s-2 10.9-6 15c-4-4.1-6-9.1-6-15s2-10.9 6-15M24 36v6M16 42h16" /></g>
    <g className="ksi-accent"><path d="M11.5 13h25M11.5 29h25" /></g>
  </>,
  export: <>
    <g className="ksi-base"><path d="M10 5h19l9 9v14M29 5v9h9M10 5v38h20" /></g>
    <g className="ksi-accent"><path d="M36 24v17M29.5 34.5 36 41l6.5-6.5" /></g>
  </>,
  dataSharing: <>
    <g className="ksi-base"><path d="M7 27h34l-3 14H10zM14 27V12h20v15" /></g>
    <g className="ksi-accent"><path d="M24 7v14M18.5 12.5 24 7l5.5 5.5" /></g>
  </>,
  support: <>
    <g className="ksi-base"><path d="M9 27v-5a15 15 0 0 1 30 0v5M9 24h5v11H9zM34 24h5v11h-5zM34 35c-1 5-4.3 7.5-10 7.5" /></g>
    <g className="ksi-accent"><path d="M24 42.5h5" /></g>
  </>,
  about: <>
    <g className="ksi-base"><circle cx="24" cy="24" r="18" /><path d="M24 21v12" /></g>
    <g className="ksi-accent"><circle cx="24" cy="14.5" r="1.5" fill="currentColor" stroke="none" /></g>
  </>,
  logout: <>
    <g className="ksi-base"><path d="M25 8H9v32h16M31 16l8 8-8 8" /></g>
    <g className="ksi-accent"><path d="M16 24h23" /></g>
  </>,
  weight: <>
    <g className="ksi-base"><rect x="7" y="7" width="34" height="34" rx="7" /><path d="M14 31h20M14 35h20" /></g>
    <g className="ksi-accent"><path d="M15 20c2.1-4.5 5.1-6.7 9-6.7s6.9 2.2 9 6.7M24 18l5-3" /></g>
  </>,
}

export function KryvioSystemIcon({ name, size = 32, className = "", label }: { name: KryvioSystemIconName; size?: number; className?: string; label?: string }) {
  return <span className={`kryvio-system-icon ${className}`.trim()} style={{ width: size, height: size }} role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : "true"}>
    <svg viewBox="0 0 48 48" width={size} height={size} fill="none" strokeLinecap="round" strokeLinejoin="round" focusable="false">
      {iconArtwork[name]}
    </svg>
  </span>
}
