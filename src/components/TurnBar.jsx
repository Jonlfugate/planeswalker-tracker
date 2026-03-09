import { useState } from 'react';
import styles from './TurnBar.module.css';

export default function TurnBar({ onNewTurn, onProliferate, onUndo, canUndo, onNewGame }) {
  const [confirmReset, setConfirmReset] = useState(false);

  function handleNewGame() {
    if (!confirmReset) {
      setConfirmReset(true);
      setTimeout(() => setConfirmReset(false), 3000);
      return;
    }
    setConfirmReset(false);
    onNewGame();
  }

  return (
    <div className={styles.turnBar}>
      <button onClick={onNewTurn}>New Turn</button>
      <button className={styles.proliferate} onClick={onProliferate}>Proliferate</button>
      <button className={styles.undo} onClick={onUndo} disabled={!canUndo} title="Undo last action">Undo</button>
      <button className={`${styles.newGame} ${confirmReset ? styles.confirm : ''}`} onClick={handleNewGame}>
        {confirmReset ? 'Are you sure?' : 'New Game'}
      </button>
    </div>
  );
}
