export function extractCardData(card) {
  const oracleText = card.oracle_text || (card.card_faces ? card.card_faces.map(f => f.oracle_text).join('\n') : '');
  const art = card.image_uris
    ? card.image_uris.art_crop
    : (card.card_faces && card.card_faces[0].image_uris
      ? card.card_faces[0].image_uris.art_crop
      : null);
  return { oracleText, art };
}

export function parseAbilities(oracleText) {
  if (!oracleText) return [];
  const abilities = [];
  const regex = /^([+\-\u2212]?)(\d+|X):\s*(.+)/gm;
  let match;
  while ((match = regex.exec(oracleText)) !== null) {
    const rawSign = match[1];
    const value = match[2];
    const isPositive = rawSign === '+' || (rawSign === '' && value === '0');
    const isNeutral = rawSign === '' && value === '0';
    const sign = isPositive ? '+' : '\u2212';
    const cost = isNeutral ? '0' : (value === 'X' ? `${sign}X` : (isPositive ? `+${value}` : `\u2212${value}`));
    const numericCost = value === 'X' ? null : (isPositive ? parseInt(value) : -parseInt(value));
    abilities.push({ cost, numericCost, text: match[3].trim() });
  }
  return abilities;
}

export function parseDeckList(input) {
  const lines = input.split('\n');
  const cardNames = [];
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('//') || trimmed.startsWith('#')) continue;
    let name = trimmed.replace(/^\d+x?\s+/, '');
    name = name.replace(/\s*\([A-Z0-9]+\)\s*\S*/, '');
    name = name.replace(/\s*\*.*\*\s*$/, '');
    if (name.includes(' / ')) {
      name = name.split(' / ')[0];
    }
    name = name.trim();
    if (name) cardNames.push(name);
  }
  return cardNames;
}
