// Screen layout and the depth camera. The surface, boat and sky always stay in frame; below the
// first 30 m the water folds (a marked break) and the lower window follows the hook, so a fish at
// 640 m is drawn big and close while the boat it is tied to is still on screen.
import { clamp } from '../rng.js';

export const W = 1280;
export const H = 800;
export const SURFACE_Y = 252;
export const SEA_BOTTOM_Y = 716;
export const PANEL_X = 1002;
export const NEAR_DEPTH = 30;
const NEAR_BOTTOM = SURFACE_Y + 70;
const BREAK_BOTTOM = NEAR_BOTTOM + 26;
const WINDOW_ABOVE = 100;
const WINDOW_BELOW = 90;

/** The camera for a hook at `focus` m in a spot whose floor is `floor` m (shallow spots fill the screen). */
export function makeView(focus, floor = 1000) {
  const shallowRange = clamp(floor + 14, 44, 200);
  const k = shallowRange < 200 ? 0 : clamp((focus - 110) / 70, 0, 1);
  const shallowScale = (SEA_BOTTOM_Y - SURFACE_Y) / shallowRange;
  const deepScale = (SEA_BOTTOM_Y - BREAK_BOTTOM) / (WINDOW_ABOVE + WINDOW_BELOW);
  const windowTop = focus - WINDOW_ABOVE;
  function deepY(d) {
    if (d <= NEAR_DEPTH) return SURFACE_Y + (d / NEAR_DEPTH) * (NEAR_BOTTOM - SURFACE_Y);
    if (d < windowTop) return NEAR_BOTTOM + ((d - NEAR_DEPTH) / Math.max(1, windowTop - NEAR_DEPTH)) * (BREAK_BOTTOM - NEAR_BOTTOM);
    return BREAK_BOTTOM + (d - windowTop) * deepScale;
  }
  return {
    focus,
    folded: k > 0.5,
    fold: k,
    breakTop: NEAR_BOTTOM,
    breakBottom: BREAK_BOTTOM,
    windowTop,
    windowBottom: focus + WINDOW_BELOW,
    scale: k > 0.5 ? deepScale : shallowScale,
    y(d) {
      const shallow = SURFACE_Y + d * shallowScale;
      return k <= 0 ? shallow : k >= 1 ? deepY(d) : shallow * (1 - k) + deepY(d) * k;
    },
    /** Whether a depth is drawn in the open (not inside the fold). */
    visible(d) {
      return k < 0.5 ? d <= shallowRange : d <= NEAR_DEPTH || (d >= windowTop - 5 && d <= focus + WINDOW_BELOW + 10);
    },
  };
}
