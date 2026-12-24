// Visitors can ask their device for less motion. Animations that scripts start have to check this first.
export const prefersLessMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
