/** Stick displacement is measured from the centre of the pad in CSS pixels. */
export function stickVector(dx: number, dy: number, radius: number) {
  const magnitude = Math.hypot(dx, dy) / radius;
  if (magnitude <= .14) return { x: 0, y: 0 };
  // Slight thumb drift must not make a straight walk veer into the door jamb.
  if (Math.abs(dx) < Math.abs(dy) * .115) dx = 0;
  if (Math.abs(dy) < Math.abs(dx) * .115) dy = 0;
  const t = Math.min(1, (magnitude - .14) / .86);
  const speed = (.76 + .24 * t) * t;
  const factor = speed / Math.hypot(dx, dy);
  return { x: dx * factor, y: dy * factor };
}

/** A swipe across the short edge turns roughly 180°. Independent of event rate and DPR. */
export function swipeGain(width: number, height: number) {
  return Math.PI / Math.min(510, Math.max(310, Math.min(width, height)));
}
