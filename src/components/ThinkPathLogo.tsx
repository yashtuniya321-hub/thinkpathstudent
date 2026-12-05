import { motion, useReducedMotion } from 'framer-motion';

interface ThinkPathLogoProps {
  size?: number;
  showWordmark?: boolean;
}

export function ThinkPathLogo({
  size = 34,
  showWordmark = true,
}: ThinkPathLogoProps) {
  const prefersReducedMotion = useReducedMotion();

  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <svg
        width={size}
        height={size}
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect
          x="1"
          y="1"
          width="34"
          height="34"
          rx="9"
          fill="#102B36"
          stroke="#9FEAD5"
          strokeOpacity="0.35"
          strokeWidth="1.2"
        />
        {/* Left mint chevron moving toward the center dot */}
        <motion.path
          d="M8.5 12L14 18L8.5 24"
          stroke="#9FEAD5"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={prefersReducedMotion ? false : { x: -3.5, opacity: 0.4 }}
          animate={{ x: 0, opacity: 1 }}
          transition={{ duration: 0.6, ease: 'easeOut' }}
        />
        {/* Right mint chevron moving toward the center dot */}
        <motion.path
          d="M27.5 12L22 18L27.5 24"
          stroke="#9FEAD5"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={prefersReducedMotion ? false : { x: 3.5, opacity: 0.4 }}
          animate={{ x: 0, opacity: 1 }}
          transition={{ duration: 0.6, ease: 'easeOut' }}
        />
        {/* Center discovery dot */}
        <motion.circle
          cx="18"
          cy="18"
          r="2.8"
          fill="#F3CB9F"
          initial={prefersReducedMotion ? false : { scale: 0.6, opacity: 0.5 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.5, delay: 0.15, ease: 'easeOut' }}
        />
      </svg>

      {showWordmark && (
        <div className="flex flex-col leading-none">
          <span className="font-display text-[17px] font-semibold tracking-tight text-[#F2F8F8]">
            ThinkPath
          </span>
          <span className="text-[11px] font-medium tracking-wide text-[#9FEAD5]">
            Teach, don&apos;t tell
          </span>
        </div>
      )}
    </div>
  );
}
