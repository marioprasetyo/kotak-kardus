// Dice that throw the same numbers every time, so a test that fails today fails again tomorrow.
export const diceFrom = (n) => () => (n = (n * 1103515245 + 12345) % 2147483648) / 2147483648
