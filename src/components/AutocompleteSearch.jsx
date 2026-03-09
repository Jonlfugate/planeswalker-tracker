import { useState, useRef, useEffect, useCallback } from 'react';
import styles from './AutocompleteSearch.module.css';

export default function AutocompleteSearch({ label, placeholder, onSearch, renderItem, onSelect }) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [open, setOpen] = useState(false);
  const timeoutRef = useRef(null);
  const inputRef = useRef(null);
  const wrapperRef = useRef(null);

  const close = useCallback(() => {
    setOpen(false);
    setResults([]);
    setActiveIndex(-1);
  }, []);

  useEffect(() => {
    function handleClick(e) {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target)) {
        close();
      }
    }
    document.addEventListener('click', handleClick);
    return () => document.removeEventListener('click', handleClick);
  }, [close]);

  function handleInput(e) {
    const val = e.target.value;
    setQuery(val);
    setActiveIndex(-1);
    const trimmed = val.trim();
    if (trimmed.length < 2) {
      close();
      return;
    }
    clearTimeout(timeoutRef.current);
    timeoutRef.current = setTimeout(async () => {
      setOpen(true);
      setResults([]);
      const data = await onSearch(trimmed);
      if (data && data.length > 0) {
        setResults(data);
        setOpen(true);
      } else {
        close();
      }
    }, 300);
  }

  function handleSelect(index) {
    const item = results[index];
    if (!item) return;
    onSelect(item);
    setQuery('');
    close();
    inputRef.current?.focus();
  }

  function handleKeyDown(e) {
    if (!open || results.length === 0) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex(i => Math.min(i + 1, results.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex(i => Math.max(i - 1, 0));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (activeIndex >= 0) handleSelect(activeIndex);
    } else if (e.key === 'Escape') {
      close();
    }
  }

  return (
    <div className={styles.searchGroup}>
      <div className={styles.searchLabel}>{label}</div>
      <div className={styles.nameWrapper} ref={wrapperRef}>
        <input
          ref={inputRef}
          type="text"
          placeholder={placeholder}
          autoComplete="off"
          value={query}
          onChange={handleInput}
          onKeyDown={handleKeyDown}
        />
        {open && (
          <div className={styles.autocompleteList}>
            {results.length === 0 ? (
              <div className={styles.acLoading}>Searching...</div>
            ) : (
              results.map((item, i) => (
                <div
                  key={i}
                  className={`${styles.acItem} ${i === activeIndex ? styles.active : ''}`}
                  onMouseDown={() => handleSelect(i)}
                >
                  {renderItem(item, styles)}
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
}
