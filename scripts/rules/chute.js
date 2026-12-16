/** Règles pures des dégâts de chute (reprises de macro-falling_damage 2.2.1, SalieriC). */

/** La hauteur est en « (cases de 2 yards) ; dégâts par tranche de 2 », plafonnés à 10. */
export function fallFormula(depth) {
  const halved = Math.ceil(depth / 2);
  return halved >= 10 ? "(1d6x+1)*10" : `(1d6x+1)*${halved}`;
}

/** Neige : −1 par pied. Eau : réussite = moitié (arrondie au-dessus), prouesse = plongeon sans dégât. */
export function adjustFall(damage, { snow, water }) {
  if (snow > 0) return { damage: Math.max(0, damage - snow), diveRaise: false };
  if (water === "success") return { damage: Math.ceil(damage / 2), diveRaise: false };
  if (water === "raise") return { damage: 0, diveRaise: true };
  return { damage, diveRaise: false };
}

/**
 * Effet des dégâts : Secoué à partir de la Résistance, une blessure par prouesse (4 points).
 * Déjà Secoué, le nouveau Secoué devient une blessure, sauf pour un personnage Coriace.
 */
export function woundsFor({ damage, toughness, isShaken, isHardy }) {
  if (damage < toughness) return { shaken: false, wounds: 0 };
  const raises = Math.floor((damage - toughness) / 4);
  if (!isShaken) return { shaken: true, wounds: raises };
  return { shaken: false, wounds: raises + (isHardy ? 0 : 1) };
}
