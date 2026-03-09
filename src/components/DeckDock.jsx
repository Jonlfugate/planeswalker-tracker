import { useState } from 'react';
import { fetchCollection } from '../utils/scryfall';
import { extractCardData, parseAbilities, parseDeckList } from '../utils/cardParser';
import { detectEffect } from '../utils/modifierLogic';
import styles from './DeckDock.module.css';

export default function DeckDock({ onAddPlaneswalker, onAddModifier }) {
  const [collapsed, setCollapsed] = useState(true);
  const [input, setInput] = useState('');
  const [status, setStatus] = useState('');
  const [deckCards, setDeckCards] = useState([]);

  async function handleImport() {
    const trimmed = input.trim();
    if (!trimmed) return;

    const cardNames = parseDeckList(trimmed);
    if (cardNames.length === 0) {
      setStatus('No cards found');
      return;
    }

    setStatus(`Looking up ${cardNames.length} cards...`);

    try {
      const allCards = await fetchCollection(cardNames);
      const found = [];

      for (const card of allCards) {
        const { oracleText, art } = extractCardData(card);
        const typeLine = (card.type_line || '').toLowerCase();
        const isPlaneswalker = typeLine.includes('planeswalker');
        const textLower = oracleText.toLowerCase();
        const isModifier = !isPlaneswalker && (
          (textLower.includes('counters') && (textLower.includes('permanent') || textLower.includes('planeswalker'))) ||
          textLower.includes('loyalty')
        );

        if (isPlaneswalker) {
          found.push({
            type: 'planeswalker',
            name: card.name,
            loyalty: card.loyalty ? parseInt(card.loyalty) : null,
            abilities: parseAbilities(oracleText),
            oracleText,
            art
          });
        } else if (isModifier) {
          found.push({
            type: 'modifier',
            name: card.name,
            oracleText,
            art,
            effects: detectEffect(oracleText)
          });
        }
      }

      const pwCount = found.filter(c => c.type === 'planeswalker').length;
      const modCount = found.filter(c => c.type === 'modifier').length;
      setStatus(`Found ${pwCount} planeswalker${pwCount !== 1 ? 's' : ''}, ${modCount} modifier${modCount !== 1 ? 's' : ''}`);
      setDeckCards(found);
    } catch {
      setStatus('Error importing deck');
    }
  }

  function addFromDock(index) {
    const card = deckCards[index];
    if (!card) return;
    if (card.type === 'planeswalker') {
      onAddPlaneswalker({
        name: card.name,
        loyalty: card.loyalty,
        abilities: card.abilities || [],
        art: card.art || null
      });
    } else if (card.type === 'modifier') {
      onAddModifier({
        name: card.name,
        oracleText: card.oracleText,
        art: card.art
      });
    }
  }

  const pws = deckCards.map((c, i) => ({ ...c, idx: i })).filter(c => c.type === 'planeswalker');
  const mods = deckCards.map((c, i) => ({ ...c, idx: i })).filter(c => c.type === 'modifier');

  return (
    <div className={`${styles.deckDock} ${collapsed ? styles.collapsed : ''}`}>
      <div className={styles.dockToggle} onClick={() => setCollapsed(c => !c)}>
        <span className={styles.dockTitle}>Deck Import</span>
        <span className={styles.dockArrow}>&#9660;</span>
      </div>
      <div className={styles.dockBody}>
        <div className={styles.dockImport}>
          <textarea
            placeholder={'Paste your decklist here (e.g. from Moxfield export)...\n1 Jace, the Mind Sculptor\n1 Doubling Season'}
            value={input}
            onChange={e => setInput(e.target.value)}
          />
          <button onClick={handleImport}>Import</button>
          <span className={styles.importStatus}>{status}</span>
        </div>
        <div className={styles.dockCards}>
          {pws.length > 0 && (
            <>
              <div className={styles.dockSectionLabel}>Planeswalkers</div>
              {pws.map(c => (
                <div key={c.idx} className={`${styles.dockCard} ${styles.pwType}`} onClick={() => addFromDock(c.idx)} title="Add to battlefield">
                  {c.art && <img className={styles.dockCardArt} src={c.art} alt="" />}
                  <div className={styles.dockCardInfo}>
                    <span className={styles.dockCardName}>{c.name}</span>
                    <span className={styles.dockCardType}>Planeswalker{c.loyalty !== null ? ` · Loyalty ${c.loyalty}` : ''}</span>
                  </div>
                </div>
              ))}
            </>
          )}
          {mods.length > 0 && (
            <>
              <div className={styles.dockSectionLabel}>Modifiers</div>
              {mods.map(c => (
                <div key={c.idx} className={`${styles.dockCard} ${styles.modType}`} onClick={() => addFromDock(c.idx)} title="Add to active effects">
                  {c.art && <img className={styles.dockCardArt} src={c.art} alt="" />}
                  <div className={styles.dockCardInfo}>
                    <span className={styles.dockCardName}>{c.name}</span>
                    <span className={styles.dockCardType}>Modifier</span>
                  </div>
                </div>
              ))}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
