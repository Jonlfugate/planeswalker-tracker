// Parse abilities that a modifier grants to planeswalkers
// e.g. Ichormoon: "[0]: Proliferate" and "[−12]: Take an extra turn"
// e.g. Elspeth's Talent: "[+1]: Create three 1/1 white Soldier creature tokens."
export function parseGrantedAbilities(oracleText) {
  if (!oracleText) return [];
  const abilities = [];
  // Match "[cost]: text" patterns within quoted strings
  const regex = /\[([+\-\u2212]?)(\d+|X)\]:\s*(.+?)(?:\.|")/gm;
  let match;
  while ((match = regex.exec(oracleText)) !== null) {
    const rawSign = match[1];
    const value = match[2];
    const isPositive = rawSign === '+' || (rawSign === '' && value === '0');
    const isNeutral = rawSign === '' && value === '0';
    const sign = isPositive ? '+' : '\u2212';
    const cost = isNeutral ? '0' : (value === 'X' ? `${sign}X` : (isPositive ? `+${value}` : `\u2212${value}`));
    const numericCost = value === 'X' ? null : (isPositive ? parseInt(value) : -parseInt(value));
    const text = match[3].trim().replace(/[""]$/, '');
    if (text) {
      abilities.push({ cost, numericCost, text, granted: true });
    }
  }
  return abilities;
}

// Detect if a modifier targets all planeswalkers or enchants one
export function detectTargetType(oracleText) {
  const text = oracleText.toLowerCase();
  if (text.includes('enchant planeswalker')) return 'targeted';
  return 'global';
}

export function detectEffect(oracleText) {
  const text = oracleText.toLowerCase();
  const effects = [];

  // Vorinclex-style: "if you would put" + "twice that many"
  // Doubles counters added as costs and effects, but not removal
  if (text.includes('if you would put') && text.includes('twice that many')) {
    effects.push('vorinclex_double');
  }
  // Doubling Season-style: "if an effect would put" + "twice that many"
  // Only doubles counters from effects, NOT loyalty ability costs
  else if (text.includes('twice that many') || text.includes('double the number') || text.includes('twice as many')) {
    effects.push('double_effect_only');
  }

  // Pir / Lae'zel style: "that many plus one" counters placed
  if (text.includes('that many plus one')) {
    effects.push('extra_one');
  }

  // Carth the Lion: "additional [+1]" to loyalty ability costs
  if (text.includes('loyalty') && (text.includes('additional +1') || text.includes('additional [+1]') || text.includes('1 less'))) {
    effects.push('loyalty_plus_one');
  }

  // Brokers Ascendancy: "a loyalty counter on each planeswalker you control" per turn
  if (text.includes('a loyalty counter on each planeswalker')) {
    effects.push('loyalty_each_turn');
  }

  // Forge of Heroes / Gatewatch Beacon: loyalty counter on a planeswalker entering
  if ((text.includes('loyalty counter on it') || text.includes('loyalty counter') && text.includes('enter')) &&
      !text.includes('each planeswalker') && !text.includes('that many')) {
    effects.push('loyalty_on_entry');
  }

  // Ichormoon Gauntlet: gives planeswalkers proliferate ([0]: Proliferate)
  if (text.includes('proliferate') && text.includes('planeswalker')) {
    effects.push('proliferate');
  }

  // Oath of Teferi: activate loyalty abilities twice each turn
  if (text.includes('twice each turn') && text.includes('loyalty')) {
    effects.push('double_activate');
  }

  return effects.length > 0 ? effects : ['reference'];
}

export function getEffectLabel(effect) {
  switch (effect) {
    case 'vorinclex_double': return 'Doubles all loyalty';
    case 'double_effect_only': return 'Doubles entry loyalty';
    case 'extra_one': return '+1 extra counter';
    case 'loyalty_plus_one': return '+1 to all loyalty';
    case 'loyalty_each_turn': return '+1 loyalty per turn';
    case 'loyalty_on_entry': return '+1 loyalty on entry';
    case 'proliferate': return 'Proliferate available';
    case 'double_activate': return 'Use abilities twice';
    case 'reference': return 'Effect active';
    default: return effect;
  }
}

export function applyEntryModifiers(loyalty, modifiers) {
  let modified = loyalty;
  for (const mod of modifiers) {
    if (!mod.effects) continue;
    for (const effect of mod.effects) {
      if (effect === 'double_effect_only') {
        modified = modified * 2;
      } else if (effect === 'vorinclex_double') {
        modified = modified * 2;
      } else if (effect === 'extra_one') {
        modified = modified + 1;
      } else if (effect === 'loyalty_on_entry') {
        modified = modified + 1;
      }
      // Carth does NOT affect entry loyalty
    }
  }
  return modified;
}

export function applyModifiers(amount, modifiers) {
  let modified = amount;
  for (const mod of modifiers) {
    if (!mod.effects) continue;
    for (const effect of mod.effects) {
      if (effect === 'vorinclex_double') {
        // "Put counters" = adding only
        if (modified > 0) {
          modified = modified * 2;
        }
      } else if (effect === 'double_effect_only') {
        // Does NOT affect loyalty ability costs
      } else if (effect === 'extra_one' && modified > 0) {
        modified = modified + 1;
      } else if (effect === 'loyalty_plus_one') {
        modified = modified + 1;
      }
      // loyalty_each_turn, loyalty_on_entry, proliferate don't modify ability costs
    }
  }
  return modified;
}
