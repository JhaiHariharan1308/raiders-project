/** Animated success tick used for booking & request confirmations. */
export function SuccessCheck({ size = 80 }: { size?: number }) {
  return (
    <div className="relative mx-auto" style={{ width: size, height: size }} aria-hidden="true">
      <span className="ring-burst absolute inset-0 rounded-full bg-emerald-400/40" />
      <span className="ring-burst absolute inset-0 rounded-full bg-emerald-300/30" style={{ animationDelay: "0.35s" }} />
      <span className="animate-pop-in absolute inset-0 flex items-center justify-center rounded-full bg-gradient-to-br from-emerald-500 to-teal-600 shadow-lg shadow-emerald-600/40">
        <svg viewBox="0 0 52 52" width={size * 0.55} height={size * 0.55}>
          <path
            className="check-draw"
            d="M14 27 l8 8 l16 -18"
            fill="none"
            stroke="#fff"
            strokeWidth="5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </span>
    </div>
  );
}
