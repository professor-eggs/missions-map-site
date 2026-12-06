/**
 * Whether the visitor asked for reduced motion. Read at the moment of each animation, so a
 * change in system settings applies straight away. Where matchMedia is missing (tests), there
 * is no motion either.
 * @returns True when motion should be skipped.
 */
function prefersReducedMotion(): boolean {
  return (
    typeof globalThis.matchMedia !== "function" ||
    globalThis.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

export { prefersReducedMotion };
