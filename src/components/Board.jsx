import { useRef } from 'react';
import PlaneswalkerCard from './PlaneswalkerCard';
import styles from './Board.module.css';

export default function Board({ planeswalkers, modifiers, maxUses, onUseAbility, onChangeLoyalty, onRemove, onReorder }) {
  const dragIndex = useRef(null);
  const dragOverIndex = useRef(null);

  function handleDragStart(index) {
    dragIndex.current = index;
  }

  function handleDragOver(index) {
    dragOverIndex.current = index;
  }

  function handleDrop() {
    if (dragIndex.current !== null && dragOverIndex.current !== null && dragIndex.current !== dragOverIndex.current) {
      onReorder(dragIndex.current, dragOverIndex.current);
    }
    dragIndex.current = null;
    dragOverIndex.current = null;
  }

  if (planeswalkers.length === 0) {
    return (
      <div className={styles.board}>
        <div className={styles.emptyState}>
          No planeswalkers on the battlefield.<br />
          Add one above to get started.
        </div>
      </div>
    );
  }

  return (
    <div className={styles.board}>
      {planeswalkers.map((pw, i) => (
        <PlaneswalkerCard
          key={pw.id}
          pw={pw}
          modifiers={modifiers}
          maxUses={maxUses}
          onUseAbility={onUseAbility}
          onChangeLoyalty={onChangeLoyalty}
          onRemove={onRemove}
          index={i}
          onDragStart={handleDragStart}
          onDragOver={handleDragOver}
          onDrop={handleDrop}
        />
      ))}
    </div>
  );
}
