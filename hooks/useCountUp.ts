import { useState, useEffect, useRef } from 'react';

/**
 * useCountUp - 숫자 카운터 애니메이션 훅
 * requestAnimationFrame 기반 easeOutQuad
 * prefers-reduced-motion 시 즉시 표시
 */
export function useCountUp(end: number, duration: number = 800): number {
  const [current, setCurrent] = useState(0);
  const prevEnd = useRef(0);
  const frameRef = useRef<number>(0);

  useEffect(() => {
    // prefers-reduced-motion 체크
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) {
      setCurrent(end);
      return;
    }

    const start = prevEnd.current;
    const diff = end - start;
    if (diff === 0) return;

    const startTime = performance.now();

    const easeOutQuad = (t: number): number => t * (2 - t);

    const animate = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const easedProgress = easeOutQuad(progress);

      setCurrent(Math.round(start + diff * easedProgress));

      if (progress < 1) {
        frameRef.current = requestAnimationFrame(animate);
      } else {
        prevEnd.current = end;
      }
    };

    frameRef.current = requestAnimationFrame(animate);

    return () => {
      if (frameRef.current) {
        cancelAnimationFrame(frameRef.current);
      }
    };
  }, [end, duration]);

  return current;
}
