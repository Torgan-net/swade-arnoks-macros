/** Règles pures de la déviation (reprises de macro-deviation 2.2.0, brunocalado / SalieriC). */
const MULTIPLIERS = { short: 1, medium: 2, long: 3, extreme: 4 };

export const rangeMultiplier = (range) => MULTIPLIERS[range];
export const deviationDie = (weapontype) => (weapontype === "thrown" ? "1d6" : "2d6");
