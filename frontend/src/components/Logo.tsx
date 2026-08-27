interface LogoProps {
  size?: number;
  className?: string;
}

export function Logo({ size = 32, className }: LogoProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="iq-grad" x1="0" y1="0" x2="40" y2="40" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#19B8B5" />
          <stop offset="1" stopColor="#67E8F9" />
        </linearGradient>
        <filter id="iq-glow" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="1.2" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {/* Speech bubble outline */}
      <path
        d="M8 6h24a4 4 0 0 1 4 4v14a4 4 0 0 1-4 4H18l-7 5v-5H8a4 4 0 0 1-4-4V10a4 4 0 0 1 4-4Z"
        fill="url(#iq-grad)"
        fillOpacity="0.12"
        stroke="url(#iq-grad)"
        strokeWidth="1.5"
        filter="url(#iq-glow)"
      />

      {/* IQ letters — formed as geometric blocks */}
      {/* I */}
      <rect x="14" y="12" width="2.5" height="11" rx="1.25" fill="url(#iq-grad)" />
      <rect x="12" y="12" width="6.5" height="2" rx="1" fill="url(#iq-grad)" />
      <rect x="12" y="21" width="6.5" height="2" rx="1" fill="url(#iq-grad)" />

      {/* Q — ring + tail */}
      <circle cx="26" cy="17.5" r="5.5" stroke="url(#iq-grad)" strokeWidth="2" fill="none" />
      <circle cx="26" cy="17.5" r="1.5" fill="url(#iq-grad)" />
      <path d="M29.5 21l3 3" stroke="url(#iq-grad)" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}
