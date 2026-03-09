import styles from './AbilityButton.module.css';

export default function AbilityButton({ ability, modifiedVal, canAfford, disabled, onUse, granted }) {
  const costClass = ability.cost.startsWith('+') ? styles.positive : (ability.cost.startsWith('\u2212') ? styles.negative : styles.zeroCost);
  const costVal = ability.numericCost !== null ? ability.numericCost : 0;
  const showModified = modifiedVal !== costVal;

  return (
    <button
      className={`${styles.abilityBtn} ${granted ? styles.granted : ''}`}
      onClick={() => onUse(costVal)}
      title={ability.text}
      disabled={disabled || !canAfford}
    >
      <span className={`${styles.abilityCost} ${costClass}`}>
        {ability.cost}
        {showModified && (
          <span className={styles.abilityModified}>
            ({modifiedVal >= 0 ? '+' : ''}{modifiedVal})
          </span>
        )}
      </span>
      <span className={styles.abilityText}>{ability.text}</span>
    </button>
  );
}
