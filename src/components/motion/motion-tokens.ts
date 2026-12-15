export const EASE_OUT_SOFT = [0.22, 1, 0.36, 1] as const;

export const TACTILE_SPRING = {
  type: "spring" as const,
  stiffness: 420,
  damping: 32,
  mass: 0.8,
};

export const ENTER_TRANSITION = {
  duration: 0.24,
  ease: EASE_OUT_SOFT,
};

export const REVEAL_TRANSITION = {
  duration: 0.36,
  ease: EASE_OUT_SOFT,
};

export const REVEAL_VIEWPORT = {
  once: true,
  amount: "some" as const,
};
