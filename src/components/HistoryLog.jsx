import { useState, useRef, useEffect } from 'react';
import styles from './HistoryLog.module.css';

export default function HistoryLog({ log }) {
  const [open, setOpen] = useState(false);
  const bottomRef = useRef(null);

  useEffect(() => {
    if (open && bottomRef.current) {
      bottomRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [log, open]);

  return (
    <div className={styles.container}>
      <button className={styles.toggle} onClick={() => setOpen(o => !o)}>
        History {log.length > 0 && `(${log.length})`} {open ? '\u25B2' : '\u25BC'}
      </button>
      {open && (
        <div className={styles.panel}>
          {log.length === 0 ? (
            <div className={styles.empty}>No actions yet.</div>
          ) : (
            <div className={styles.entries}>
              {log.map((entry, i) => {
                const time = new Date(entry.time);
                const stamp = time.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
                return (
                  <div key={i} className={styles.entry}>
                    <span className={styles.time}>{stamp}</span>
                    <span className={styles.message}>{entry.message}</span>
                  </div>
                );
              })}
              <div ref={bottomRef} />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
