import { useState, useEffect, useRef } from 'react';
import AbilityButton from './AbilityButton';
import { applyModifiers } from '../utils/modifierLogic';
import styles from './PlaneswalkerCard.module.css';

export default function PlaneswalkerCard({ pw, modifiers, maxUses, onUseAbility, onChangeLoyalty, onRemove, index, onDragStart, onDragOver, onDrop }) {
  const isDead = pw.loyalty === 0;
  const used = pw.usesThisTurn >= maxUses && !isDead;
  const [loyaltyDelta, setLoyaltyDelta] = useState(null);
  const [deltaKey, setDeltaKey] = useState(0);
  const [showTooltip, setShowTooltip] = useState(false);
  const prevLoyalty = useRef(pw.loyalty);
  const accumulatedDelta = useRef(0);
  const deltaTimer = useRef(null);

  useEffect(() => {
    if (prevLoyalty.current !== pw.loyalty) {
      const diff = pw.loyalty - prevLoyalty.current;
      prevLoyalty.current = pw.loyalty;
      accumulatedDelta.current += diff;
      setLoyaltyDelta(accumulatedDelta.current);
      setDeltaKey(k => k + 1);
      clearTimeout(deltaTimer.current);
      deltaTimer.current = setTimeout(() => {
        setLoyaltyDelta(null);
        accumulatedDelta.current = 0;
      }, 800);
    }
  }, [pw.loyalty]);

  // Collect granted abilities from modifiers
  const grantedAbilities = [];
  for (const mod of modifiers) {
    if (!mod.grantedAbilities || mod.grantedAbilities.length === 0) continue;
    if (mod.targetType === 'global') {
      grantedAbilities.push(...mod.grantedAbilities);
    } else if (mod.targetType === 'targeted' && mod.targetId === pw.id) {
      grantedAbilities.push(...mod.grantedAbilities);
    }
  }

  const allAbilities = [...(pw.abilities || []), ...grantedAbilities];

  // Build oracle text for tooltip
  const oracleLines = allAbilities.map(ab => `${ab.cost}: ${ab.text}`);

  return (
    <div
      className={`${styles.pwCard} ${isDead ? styles.dead : ''} ${styles.enter}`}
      draggable
      onDragStart={e => { e.dataTransfer.effectAllowed = 'move'; onDragStart(index); }}
      onDragOver={e => { e.preventDefault(); onDragOver(index); }}
      onDrop={() => onDrop(index)}
    >
      <button className={styles.removeBtn} onClick={() => onRemove(pw.id)} title="Remove">&times;</button>
      {used && <div className={styles.usedBadge}>Used</div>}
      {!isDead && pw.usesThisTurn > 0 && pw.usesThisTurn < maxUses && (
        <div className={styles.usesBadge}>{maxUses - pw.usesThisTurn} use left</div>
      )}
      <div
        className={styles.name}
        onMouseEnter={() => setShowTooltip(true)}
        onMouseLeave={() => setShowTooltip(false)}
      >
        {pw.name}
        {showTooltip && oracleLines.length > 0 && (
          <div className={styles.tooltip}>
            {oracleLines.map((line, i) => <div key={i}>{line}</div>)}
          </div>
        )}
      </div>
      <div className={`${styles.artSection} ${pw.art ? '' : styles.noArt}`}>
        {pw.art && <img className={styles.artImg} src={pw.art} alt="" />}
        <div className={`${styles.loyalty} ${isDead ? styles.zero : ''}`}>
          {pw.loyalty}
          {loyaltyDelta !== null && (
            <span key={deltaKey} className={`${styles.loyaltyDelta} ${loyaltyDelta > 0 ? styles.deltaUp : styles.deltaDown}`}>
              {loyaltyDelta > 0 ? '+' : ''}{loyaltyDelta}
            </span>
          )}
        </div>
      </div>
      {isDead ? (
        <div className={styles.graveyard}>
          <span className={styles.skull}>&#9760;</span>
          Sent to Graveyard
        </div>
      ) : (
        <>
          <div className={styles.controls}>
            <button className={styles.minus} onClick={() => onChangeLoyalty(pw.id, -1)}>&minus;</button>
            <button onClick={() => onChangeLoyalty(pw.id, +1)}>+</button>
          </div>
          {allAbilities.length > 0 && (
            <div className={styles.abilities}>
              {allAbilities.map((ab, i) => {
                const costVal = ab.numericCost !== null ? ab.numericCost : 0;
                const modifiedVal = applyModifiers(costVal, modifiers);
                const canAfford = modifiedVal >= 0 || pw.loyalty >= Math.abs(modifiedVal);
                return (
                  <AbilityButton
                    key={i}
                    ability={ab}
                    modifiedVal={modifiedVal}
                    canAfford={canAfford}
                    disabled={used}
                    onUse={(amount) => onUseAbility(pw.id, amount, ab.text)}
                    granted={ab.granted}
                  />
                );
              })}
            </div>
          )}
        </>
      )}
    </div>
  );
}
