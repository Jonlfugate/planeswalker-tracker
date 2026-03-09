import AutocompleteSearch from './AutocompleteSearch';
import { searchPlaneswalkers, searchModifiers } from '../utils/scryfall';
import { extractCardData, parseAbilities } from '../utils/cardParser';
import styles from './TopBar.module.css';

export default function TopBar({ onAddPlaneswalker, onAddModifier }) {
  async function handlePWSearch(query) {
    const cards = await searchPlaneswalkers(query);
    return cards.map(card => {
      const { oracleText, art } = extractCardData(card);
      return {
        name: card.name,
        loyalty: card.loyalty ? parseInt(card.loyalty) : null,
        abilities: parseAbilities(oracleText),
        art
      };
    });
  }

  async function handleModSearch(query) {
    const cards = await searchModifiers(query);
    return cards.map(card => {
      const { oracleText, art } = extractCardData(card);
      return { name: card.name, oracleText, art };
    });
  }

  function renderPWItem(card, acStyles) {
    return (
      <>
        {card.art && <img className={acStyles.acThumb} src={card.art} alt="" />}
        <div className={acStyles.acInfo}>
          <span className={acStyles.acName}>{card.name}</span>
          {card.loyalty !== null && <span className={acStyles.acLoyalty}>Loyalty: {card.loyalty}</span>}
        </div>
      </>
    );
  }

  function renderModItem(card, acStyles) {
    return (
      <>
        {card.art && <img className={acStyles.acThumb} src={card.art} alt="" />}
        <div className={acStyles.acInfo}>
          <span className={acStyles.acName}>{card.name}</span>
        </div>
      </>
    );
  }

  return (
    <div className={styles.topBar}>
      <AutocompleteSearch
        label="Add Planeswalker"
        placeholder="Search planeswalker..."
        onSearch={handlePWSearch}
        renderItem={renderPWItem}
        onSelect={onAddPlaneswalker}
      />
      <AutocompleteSearch
        label="Modifier Cards"
        placeholder="Search modifier card..."
        onSearch={handleModSearch}
        renderItem={renderModItem}
        onSelect={onAddModifier}
      />
    </div>
  );
}
