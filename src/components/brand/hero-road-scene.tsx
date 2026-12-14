/**
 * Decorative hero scene: perspective road with moving lane dashes and a car
 * that drives in, then idles. Pure CSS/SVG — no JS, respects reduced motion.
 */
export function HeroRoadScene() {
  return (
    <div aria-hidden="true" className="pointer-events-none relative h-36 w-full overflow-hidden sm:h-40">
      {/* Road */}
      <div className="road-surface absolute inset-x-[-20%] bottom-0 h-40 bg-gradient-to-b from-slate-800/0 via-slate-900/80 to-slate-950">
        <div className="absolute inset-x-0 top-[38%] h-[3px] bg-white/10" />
        <div className="road-dashes absolute inset-x-0 top-[58%] h-[5px] opacity-80" />
        <div className="absolute inset-x-0 bottom-[8%] h-[3px] bg-white/15" />
      </div>

      {/* Speed lines */}
      <div className="absolute bottom-16 left-[9%] sm:left-[13%]">
        {[0, 1, 2].map((i) => (
          <span
            key={i}
            className="speed-line absolute h-[2px] w-24 rounded-full bg-gradient-to-l from-emerald-300/70 to-transparent"
            style={{ top: i * 10, animationDelay: `${i * 0.35}s` }}
          />
        ))}
      </div>

      {/* Car */}
      <div className="car-enter absolute bottom-8 left-[6%] w-44 sm:left-[10%] sm:w-56">
        <div className="car-idle">
          <svg viewBox="0 0 240 90" className="w-full drop-shadow-[0_18px_18px_rgba(0,0,0,0.55)]">
            <defs>
              <linearGradient id="carBody" x1="0" x2="0" y1="0" y2="1">
                <stop offset="0%" stopColor="#34d399" />
                <stop offset="55%" stopColor="#059669" />
                <stop offset="100%" stopColor="#064e3b" />
              </linearGradient>
              <linearGradient id="carGlass" x1="0" x2="1" y1="0" y2="1">
                <stop offset="0%" stopColor="#e0f2fe" stopOpacity="0.95" />
                <stop offset="100%" stopColor="#64748b" stopOpacity="0.85" />
              </linearGradient>
              <radialGradient id="beam" cx="0" cy="0.5" r="1">
                <stop offset="0%" stopColor="#fde68a" stopOpacity="0.85" />
                <stop offset="100%" stopColor="#fde68a" stopOpacity="0" />
              </radialGradient>
            </defs>
            {/* headlight beam */}
            <path className="headlight-glow" d="M226 48 L300 30 L300 78 Z" fill="url(#beam)" />
            {/* shadow */}
            <ellipse cx="120" cy="82" rx="104" ry="6" fill="#000" opacity="0.45" />
            {/* body */}
            <path
              d="M14 60 C12 48 22 42 40 40 L70 38 L98 18 C104 14 112 12 120 12 L160 12 C170 12 178 16 186 22 L206 38 L222 42 C232 45 234 52 232 60 L230 66 L14 66 Z"
              fill="url(#carBody)"
            />
            {/* windows */}
            <path d="M80 38 L104 20 C108 17 112 16 118 16 L140 16 L140 38 Z" fill="url(#carGlass)" />
            <path d="M146 16 L160 16 C168 16 174 19 180 24 L196 38 L146 38 Z" fill="url(#carGlass)" />
            {/* trim */}
            <path d="M20 52 L226 52" stroke="#a7f3d0" strokeOpacity="0.45" strokeWidth="1.5" />
            <rect x="222" y="44" width="10" height="6" rx="2" fill="#fef3c7" />
            <rect x="12" y="46" width="8" height="6" rx="2" fill="#f87171" />
            {/* wheels */}
            {[62, 184].map((cx) => (
              <g key={cx}>
                <circle cx={cx} cy="66" r="15" fill="#0f172a" />
                <g className="wheel-spin">
                  <circle cx={cx} cy="66" r="8.5" fill="#cbd5e1" />
                  <path
                    d={`M${cx - 8} 66 H${cx + 8} M${cx} 58 V74 M${cx - 5.6} 60.4 L${cx + 5.6} 71.6 M${cx + 5.6} 60.4 L${cx - 5.6} 71.6`}
                    stroke="#475569"
                    strokeWidth="1.6"
                  />
                </g>
                <circle cx={cx} cy="66" r="2.4" fill="#0f172a" />
              </g>
            ))}
          </svg>
        </div>
      </div>
    </div>
  );
}
