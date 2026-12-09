/* Motion presets shared by the auth screens. Kept in a non-component
   module so React Fast Refresh can update the auth controls cleanly. */

export const EASE = [0.22, 1, 0.36, 1];

export const panelVariants = {
  enter: (direction) => ({
    opacity: 0,
    x: direction === "forward" ? 18 : direction === "back" ? -18 : 0,
  }),
  center: { opacity: 1, x: 0 },
  exit: (direction) => ({
    opacity: 0,
    x: direction === "forward" ? -14 : direction === "back" ? 14 : 0,
  }),
};

export function reveal(delay = 0, reduced = false) {
  return {
    initial: reduced ? false : { opacity: 0, y: 12 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.4, delay, ease: EASE },
  };
}
