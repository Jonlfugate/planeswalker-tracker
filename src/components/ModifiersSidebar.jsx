import { getEffectLabel } from '../utils/modifierLogic';
import styles from './ModifiersSidebar.module.css';

export default function ModifiersSidebar({ modifiers, planeswalkers, onRemove, onSetTarget }) {
  if (modifiers.length === 0) return <div className={styles.activeModifiers} />;

  return (
    <div className={styles.activeModifiers}>
      <div className={styles.sidebarLabel}>Active Effects</div>
      {modifiers.map(mod => (
        <div className={styles.modCard} key={mod.id}>
          <button className={styles.modRemove} onClick={() => onRemove(mod.id)} title="Remove">&times;</button>
          {mod.art && <img className={styles.modArt} src={mod.art} alt="" />}
          <div className={styles.modName}>{mod.name}</div>
          <div className={styles.modEffect}>{mod.effects.map(e => getEffectLabel(e)).join(', ')}</div>
          {mod.grantedAbilities && mod.grantedAbilities.length > 0 && (
            <div className={styles.modGranted}>
              Grants: {mod.grantedAbilities.map(a => a.cost).join(', ')}
            </div>
          )}
          {mod.targetType === 'targeted' && (
            <div className={styles.modTarget}>
              <select
                value={mod.targetId || ''}
                onChange={e => onSetTarget(mod.id, e.target.value ? Number(e.target.value) : null)}
              >
                <option value="">Select planeswalker...</option>
                {planeswalkers.filter(pw => pw.loyalty > 0).map(pw => (
                  <option key={pw.id} value={pw.id}>{pw.name}</option>
                ))}
              </select>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
