import confetti from 'canvas-confetti';

/**
 * Trigger school celebratory confetti with SMKN 46 colors (Emerald, Cyan, Indigo, Gold)
 */
export const triggerCelebrationConfetti = (originY = 0.65) => {
  try {
    // School palette: Emerald, Cyan, Gold, Indigo, Rose
    const colors = ['#10b981', '#06b6d4', '#6366f1', '#f59e0b', '#ec4899'];

    // Left cannon
    confetti({
      particleCount: 50,
      angle: 60,
      spread: 55,
      origin: { x: 0.1, y: originY },
      colors,
    });

    // Right cannon
    confetti({
      particleCount: 50,
      angle: 120,
      spread: 55,
      origin: { x: 0.9, y: originY },
      colors,
    });

    // Center burst
    confetti({
      particleCount: 40,
      spread: 80,
      origin: { x: 0.5, y: originY },
      colors,
    });
  } catch (err) {
    console.debug('Confetti animation suppressed or unsupported', err);
  }
};

/**
 * Compact burst for smaller micro-interactions
 */
export const triggerQuickConfetti = (originX = 0.5, originY = 0.5) => {
  try {
    confetti({
      particleCount: 40,
      spread: 60,
      origin: { x: originX, y: originY },
      colors: ['#10b981', '#06b6d4', '#f59e0b', '#6366f1'],
    });
  } catch (err) {
    console.debug('Confetti micro-burst error', err);
  }
};
