import { useState } from 'react';
import styles from './StatsDropdown.module.css';

function getTopStat(stats, field) {
  const entries = Object.entries(stats)
    .map(([name, s]) => ({ name, value: s[field] }))
    .filter(e => e.value > 0)
    .sort((a, b) => b.value - a.value);
  return entries.slice(0, 3);
}

export default function StatsDropdown({ stats }) {
  const [open, setOpen] = useState(false);

  const hasStats = Object.keys(stats).length > 0;

  const mostUsed = getTopStat(stats, 'abilityUses');
  const mostPlayed = getTopStat(stats, 'timesPlayed');
  const mostGained = getTopStat(stats, 'loyaltyGained');
  const mostLost = getTopStat(stats, 'loyaltyLost');
  const mostDeaths = getTopStat(stats, 'deaths');

  return (
    <div className={styles.statsContainer}>
      <button className={styles.statsToggle} onClick={() => setOpen(o => !o)}>
        Stats {open ? '\u25B2' : '\u25BC'}
      </button>
      {open && (
        <div className={styles.statsPanel}>
          {!hasStats ? (
            <div className={styles.emptyStats}>No stats yet. Start playing!</div>
          ) : (
            <>
              <StatSection title="Most Played" entries={mostPlayed} unit="times" />
              <StatSection title="Most Abilities Used" entries={mostUsed} unit="uses" />
              <StatSection title="Most Loyalty Gained" entries={mostGained} unit="loyalty" color="#2ecc71" />
              <StatSection title="Most Loyalty Lost" entries={mostLost} unit="loyalty" color="#e74c3c" />
              <StatSection title="Most Deaths" entries={mostDeaths} unit="deaths" color="#e74c3c" />
            </>
          )}
        </div>
      )}
    </div>
  );
}

function StatSection({ title, entries, unit, color }) {
  if (entries.length === 0) return null;
  return (
    <div className={styles.statSection}>
      <div className={styles.statTitle}>{title}</div>
      {entries.map((e, i) => (
        <div key={e.name} className={styles.statRow}>
          <span className={styles.statRank}>{i + 1}.</span>
          <span className={styles.statName}>{e.name}</span>
          <span className={styles.statValue} style={color ? { color } : undefined}>
            {e.value} {unit}
          </span>
        </div>
      ))}
    </div>
  );
}
