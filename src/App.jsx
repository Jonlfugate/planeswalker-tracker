import { useState, useRef, useEffect, useCallback } from 'react';
import StatsDropdown from './components/StatsDropdown';
import TopBar from './components/TopBar';
import TurnBar from './components/TurnBar';
import Board from './components/Board';
import ModifiersSidebar from './components/ModifiersSidebar';
import HistoryLog from './components/HistoryLog';
import DeckDock from './components/DeckDock';
import Attribution from './components/Attribution';
import { detectEffect, applyModifiers, applyEntryModifiers, parseGrantedAbilities, detectTargetType } from './utils/modifierLogic';
import './App.css';

const STORAGE_KEY = 'pw-tracker-state';

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch {}
  return null;
}

function getMaxUses(modifiers) {
  const hasDouble = modifiers.some(m => m.effects && m.effects.includes('double_activate'));
  return hasDouble ? 2 : 1;
}

export default function App() {
  const saved = useRef(loadState());
  const [planeswalkers, setPlaneswalkers] = useState(saved.current?.planeswalkers || []);
  const [modifiers, setModifiers] = useState(saved.current?.modifiers || []);
  const [actionLog, setActionLog] = useState(saved.current?.actionLog || []);
  const statsRef = useRef(saved.current?.stats || {});
  const undoStack = useRef([]);

  // Save to localStorage on changes
  useEffect(() => {
    const state = { planeswalkers, modifiers, actionLog, stats: statsRef.current };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }, [planeswalkers, modifiers, actionLog]);

  function saveUndo() {
    undoStack.current.push({
      planeswalkers: JSON.parse(JSON.stringify(planeswalkers)),
      modifiers: JSON.parse(JSON.stringify(modifiers))
    });
    if (undoStack.current.length > 20) undoStack.current.shift();
  }

  function undo() {
    const prev = undoStack.current.pop();
    if (!prev) return;
    logAction('Undo');
    setPlaneswalkers(prev.planeswalkers);
    setModifiers(prev.modifiers);
  }

  function logAction(message) {
    setActionLog(prev => [...prev.slice(-99), { time: Date.now(), message }]);
  }

  function trackStat(name, field, amount) {
    if (!statsRef.current[name]) {
      statsRef.current[name] = { abilityUses: 0, loyaltyGained: 0, loyaltyLost: 0, deaths: 0, timesPlayed: 0 };
    }
    statsRef.current[name][field] += amount;
  }

  function addPlaneswalker(card) {
    saveUndo();
    trackStat(card.name, 'timesPlayed', 1);
    const entry = applyEntryModifiers(card.loyalty !== null ? card.loyalty : 0, modifiers);
    logAction(`${card.name} entered the battlefield (loyalty ${entry})`);
    setPlaneswalkers(prev => [...prev, {
      id: Date.now(),
      name: card.name,
      loyalty: entry,
      abilities: card.abilities || [],
      art: card.art || null,
      usesThisTurn: 0
    }]);
  }

  function addModifier(card) {
    saveUndo();
    const grantedAbilities = parseGrantedAbilities(card.oracleText);
    const targetType = detectTargetType(card.oracleText);
    logAction(`${card.name} added as modifier`);
    setModifiers(prev => [...prev, {
      id: Date.now(),
      name: card.name,
      oracleText: card.oracleText,
      art: card.art,
      effects: detectEffect(card.oracleText),
      grantedAbilities,
      targetType,
      targetId: null
    }]);
  }

  function setModifierTarget(modId, targetId) {
    setModifiers(prev => prev.map(m =>
      m.id === modId ? { ...m, targetId } : m
    ));
  }

  function proliferate() {
    saveUndo();
    const bonus = applyEntryModifiers(1, modifiers);
    for (const pw of planeswalkers) {
      if (pw.loyalty > 0) trackStat(pw.name, 'loyaltyGained', bonus);
    }
    logAction(`Proliferate (+${bonus} to all planeswalkers)`);
    setPlaneswalkers(prev => prev.map(pw =>
      pw.loyalty > 0 ? { ...pw, loyalty: pw.loyalty + bonus } : pw
    ));
  }

  function useAbility(id, amount, abilityText) {
    saveUndo();
    const isProliferate = abilityText && abilityText.toLowerCase().includes('proliferate');
    const bonus = isProliferate ? applyEntryModifiers(1, modifiers) : 0;

    for (const pw of planeswalkers) {
      if (pw.id === id) {
        const modified = applyModifiers(amount, modifiers);
        const newLoyalty = Math.max(0, pw.loyalty + modified);
        const finalLoyalty = newLoyalty > 0 && isProliferate ? newLoyalty + bonus : newLoyalty;
        trackStat(pw.name, 'abilityUses', 1);
        const diff = finalLoyalty - pw.loyalty;
        if (diff > 0) trackStat(pw.name, 'loyaltyGained', diff);
        if (diff < 0) trackStat(pw.name, 'loyaltyLost', Math.abs(diff));
        if (finalLoyalty === 0 && pw.loyalty > 0) trackStat(pw.name, 'deaths', 1);
        logAction(`${pw.name} used ability (${amount >= 0 ? '+' : ''}${amount} → loyalty ${finalLoyalty})${isProliferate ? ' + Proliferate' : ''}`);
      } else if (pw.loyalty > 0 && isProliferate) {
        trackStat(pw.name, 'loyaltyGained', bonus);
      }
    }

    setPlaneswalkers(prev => prev.map(pw => {
      if (pw.id === id) {
        const modified = applyModifiers(amount, modifiers);
        const newLoyalty = Math.max(0, pw.loyalty + modified);
        const finalLoyalty = newLoyalty > 0 && isProliferate ? newLoyalty + bonus : newLoyalty;
        return { ...pw, loyalty: finalLoyalty, usesThisTurn: pw.usesThisTurn + 1 };
      }
      if (pw.loyalty > 0 && isProliferate) {
        return { ...pw, loyalty: pw.loyalty + bonus };
      }
      return pw;
    }));
  }

  function changeLoyalty(id, amount) {
    saveUndo();
    const pw = planeswalkers.find(p => p.id === id);
    if (pw) {
      const newLoyalty = Math.max(0, pw.loyalty + amount);
      const diff = newLoyalty - pw.loyalty;
      if (diff > 0) trackStat(pw.name, 'loyaltyGained', diff);
      if (diff < 0) trackStat(pw.name, 'loyaltyLost', Math.abs(diff));
      if (newLoyalty === 0 && pw.loyalty > 0) trackStat(pw.name, 'deaths', 1);
      logAction(`${pw.name} ${amount > 0 ? '+' : ''}${amount} loyalty (→ ${newLoyalty})`);
    }
    setPlaneswalkers(prev => prev.map(p =>
      p.id === id ? { ...p, loyalty: Math.max(0, p.loyalty + amount) } : p
    ));
  }

  function removePlaneswalker(id) {
    saveUndo();
    const pw = planeswalkers.find(p => p.id === id);
    if (pw) logAction(`${pw.name} removed from battlefield`);
    setPlaneswalkers(prev => prev.filter(p => p.id !== id));
  }

  function removeModifier(id) {
    saveUndo();
    const mod = modifiers.find(m => m.id === id);
    if (mod) logAction(`${mod.name} removed from modifiers`);
    setModifiers(prev => prev.filter(m => m.id !== id));
  }

  function newTurn() {
    saveUndo();
    logAction('New turn started');
    setPlaneswalkers(prev => prev.map(pw => ({ ...pw, usesThisTurn: 0 })));
  }

  function newGame() {
    saveUndo();
    logAction('New game started');
    setPlaneswalkers([]);
    setModifiers([]);
    statsRef.current = {};
    setActionLog([]);
    undoStack.current = [];
    localStorage.removeItem(STORAGE_KEY);
  }

  const reorderPlaneswalkers = useCallback((fromIndex, toIndex) => {
    setPlaneswalkers(prev => {
      const updated = [...prev];
      const [moved] = updated.splice(fromIndex, 1);
      updated.splice(toIndex, 0, moved);
      return updated;
    });
  }, []);

  const maxUses = getMaxUses(modifiers);
  const canUndo = undoStack.current.length > 0;

  return (
    <>
      <StatsDropdown stats={statsRef.current} />
      <h1>Planeswalker Loyalty Tracker</h1>
      <TopBar onAddPlaneswalker={addPlaneswalker} onAddModifier={addModifier} />
      <TurnBar onNewTurn={newTurn} onProliferate={proliferate} onUndo={undo} canUndo={canUndo} onNewGame={newGame} />
      <div className="main-area">
        <Board
          planeswalkers={planeswalkers}
          modifiers={modifiers}
          maxUses={maxUses}
          onUseAbility={useAbility}
          onChangeLoyalty={changeLoyalty}
          onRemove={removePlaneswalker}
          onReorder={reorderPlaneswalkers}
        />
        <ModifiersSidebar
          modifiers={modifiers}
          planeswalkers={planeswalkers}
          onRemove={removeModifier}
          onSetTarget={setModifierTarget}
        />
      </div>
      <HistoryLog log={actionLog} />
      <Attribution />
      <DeckDock onAddPlaneswalker={addPlaneswalker} onAddModifier={addModifier} />
    </>
  );
}
