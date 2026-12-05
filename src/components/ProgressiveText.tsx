import { useEffect, useState } from 'react';
import { useReducedMotion } from 'framer-motion';

interface ProgressiveTextProps {
  text: string;
  animate?: boolean;
}

export function ProgressiveText({
  text,
  animate = true,
}: ProgressiveTextProps) {
  const prefersReducedMotion = useReducedMotion();
  const shouldSkip = prefersReducedMotion || !animate;
  const [visibleCount, setVisibleCount] = useState(
    shouldSkip ? text.length : 0
  );

  useEffect(() => {
    if (shouldSkip) {
      setVisibleCount(text.length);
      return;
    }
    if (visibleCount >= text.length) return;
    const timer = setTimeout(() => {
      setVisibleCount((prev) => Math.min(prev + 6, text.length));
    }, 16);
    return () => clearTimeout(timer);
  }, [visibleCount, text, shouldSkip]);

  return (
    <span className="whitespace-pre-wrap">
      {text.slice(0, visibleCount)}
    </span>
  );
}
