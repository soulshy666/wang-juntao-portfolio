const PULLBACK_START = 0.08;

export function studioCameraFraming(progress, reducedMotion) {
  if (reducedMotion) return progress >= 0.5 ? 1 : 0;
  const t = Math.max(0, Math.min(1, (progress - PULLBACK_START) / (1 - PULLBACK_START)));
  return t * t * (3 - 2 * t);
}
