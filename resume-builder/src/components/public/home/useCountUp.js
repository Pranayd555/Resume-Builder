import { useEffect, useRef, useState } from 'react';

// Eases a number toward `target` over ~450ms. Jumps straight there when
// `instant` is true (reduced motion).
export default function useCountUp(target, instant = false, ms = 450) {
  const [value, setValue] = useState(target);
  const current = useRef(target);

  useEffect(() => {
    if (instant) {
      current.current = target;
      setValue(target);
      return undefined;
    }
    const from = current.current;
    const start = performance.now();
    let raf;
    const tick = (now) => {
      const p = Math.min(1, (now - start) / ms);
      const v = Math.round(from + (target - from) * (1 - (1 - p) ** 3));
      current.current = v;
      setValue(v);
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, instant, ms]);

  return value;
}
