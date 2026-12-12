export function FocusLiteMark({ size = 36 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect width="64" height="64" rx="16" fill="#131922" />
      <rect
        x="1"
        y="1"
        width="62"
        height="62"
        rx="15"
        stroke="white"
        strokeOpacity="0.08"
      />
      <path
        d="M32 13L47 18.8V30.8C47 40.8 40.6 48.2 32 51.5C23.4 48.2 17 40.8 17 30.8V18.8L32 13Z"
        fill="#34D399"
        fillOpacity="0.14"
        stroke="#34D399"
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      <circle cx="32" cy="31" r="6" stroke="#ECFDF5" strokeWidth="2.3" />
      <circle cx="32" cy="31" r="2" fill="#34D399" />
    </svg>
  );
}

export function InstagramMark({ size = 42 }: { size?: number }) {
  return (
    <div
      style={{ width: size, height: size }}
      className="flex shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#F58529]/20 via-[#DD2A7B]/20 to-[#8134AF]/25 ring-1 ring-inset ring-white/10"
      aria-hidden="true"
    >
      <svg width={size * 0.5} height={size * 0.5} viewBox="0 0 24 24" fill="none">
        <rect
          x="3"
          y="3"
          width="18"
          height="18"
          rx="5.5"
          stroke="#F472B6"
          strokeWidth="1.9"
        />
        <circle cx="12" cy="12" r="4" stroke="#F9A8D4" strokeWidth="1.9" />
        <circle cx="17.2" cy="6.8" r="1.2" fill="#FDBA74" />
      </svg>
    </div>
  );
}

export function YouTubeMark({ size = 42 }: { size?: number }) {
  return (
    <div
      style={{ width: size, height: size }}
      className="flex shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-rose-500/20 to-red-600/20 ring-1 ring-inset ring-white/10"
      aria-hidden="true"
    >
      <svg width={size * 0.52} height={size * 0.52} viewBox="0 0 24 24" fill="none">
        <rect
          x="2.5"
          y="5.5"
          width="19"
          height="13"
          rx="4"
          stroke="#FB7185"
          strokeWidth="1.9"
        />
        <path d="M10.2 9.4L15 12L10.2 14.6V9.4Z" fill="#FDA4AF" />
      </svg>
    </div>
  );
}
