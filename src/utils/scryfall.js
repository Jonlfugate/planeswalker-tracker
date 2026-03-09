function scryfallFetch(url, options = {}) {
  return fetch(url, {
    ...options,
    headers: {
      'Accept': 'application/json',
      ...(options.headers || {})
    }
  });
}

export async function searchPlaneswalkers(query) {
  const url = `https://api.scryfall.com/cards/search?q=${encodeURIComponent(`type:planeswalker name:${query}`)}&order=name&unique=cards`;
  const response = await scryfallFetch(url);
  if (!response.ok) return [];
  const data = await response.json();
  return data.data.slice(0, 10);
}

export async function searchModifiers(query) {
  const scryfallQuery = `name:${query} otag:synergy-planeswalker -t:planeswalker`;
  const url = `https://api.scryfall.com/cards/search?q=${encodeURIComponent(scryfallQuery)}&order=name&unique=cards`;
  const response = await scryfallFetch(url);
  if (!response.ok) return [];
  const data = await response.json();
  return data.data.slice(0, 10);
}

export async function fetchCollection(cardNames) {
  const batches = [];
  for (let i = 0; i < cardNames.length; i += 75) {
    batches.push(cardNames.slice(i, i + 75));
  }

  const allCards = [];
  for (const batch of batches) {
    const identifiers = batch.map(name => ({ name }));
    const response = await scryfallFetch('https://api.scryfall.com/cards/collection', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ identifiers })
    });
    if (!response.ok) continue;
    const data = await response.json();
    allCards.push(...data.data);
    if (batches.length > 1) await new Promise(r => setTimeout(r, 100));
  }
  return allCards;
}
