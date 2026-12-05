// @vitest-environment jsdom
import { describe, it, expect } from 'vitest';
import { act, renderHook } from '@testing-library/react';
import { useGame } from '../hooks/useGame';

// Dropping something must never lose it. The ritual book is the case that
// matters: it is the only way to banish the Entity, so a book that could not be
// picked back up would leave the game unwinnable.
function game() {
  const { result } = renderHook(() => useGame());
  const play = (...commands: string[]) => {
    for (const command of commands) act(() => result.current.processCommand(command));
  };
  const lastText = () => {
    const log = result.current.state.textLog.map(e => e.text);
    return log[log.length - 1];
  };
  const seen = () =>
    [...result.current.state.textLog].reverse().find(e => e.text.startsWith('You can see:'))?.text;
  return { result, play, lastText, seen };
}

// The real route up to the Library, with the diary assembled and the book taken.
function toTheRitualBook(play: (...commands: string[]) => void) {
  play('north', 'take torn diary page');
  play('up', 'east', 'north', 'take torn diary page', 'south', 'west');
  play('north', 'east', 'talk to child', 'take torn diary page');
  play('use diary');
  play('south', 'south', 'west', 'take ritual book');
}

describe('dropped items', () => {
  it('can be picked back up where they were dropped', () => {
    const { result, play, lastText, seen } = game();
    play('drop notebook');
    expect(result.current.state.inventory).not.toContain('notebook');

    play('look');
    expect(seen()).toContain("Investigator's Notebook");

    play('take notebook');
    expect(lastText()).toBe("Taken: Investigator's Notebook");
    expect(result.current.state.inventory).toContain('notebook');

    const before = result.current.state.textLog.length;
    play('look');
    const after = result.current.state.textLog.slice(before).map(e => e.text).join('\n');
    expect(after).not.toContain('Notebook');
  });

  it('stay in the room they were dropped in', () => {
    const { result, play } = game();
    play('drop notebook', 'north', 'take notebook');
    expect(result.current.state.inventory).not.toContain('notebook');
    play('south', 'take notebook');
    expect(result.current.state.inventory).toContain('notebook');
  });

  it('can be dropped and taken again any number of times', () => {
    const { result, play } = game();
    play('drop flashlight', 'take flashlight', 'drop flashlight', 'take flashlight');
    expect(result.current.state.inventory.filter(id => id === 'flashlight')).toHaveLength(1);
  });

  it('keeps the game winnable after the ritual book is dropped in its own room', () => {
    const { result, play, lastText } = game();
    toTheRitualBook(play);
    play('drop ritual book', 'take ritual book');
    expect(lastText()).toBe('Taken: Ritual Book');
    expect(result.current.state.inventory).toContain('ritual-book');
  });

  it('keeps the game winnable after the ritual book is dropped elsewhere', () => {
    const { result, play, seen } = game();
    toTheRitualBook(play);

    // Drop it on the landing, wander off, and come back for it.
    play('east', 'drop ritual book', 'west', 'east');
    expect(seen()).toContain('Ritual Book');
    play('take ritual book');
    expect(result.current.state.inventory).toContain('ritual-book');

    // The rest of the real route still ends in a win.
    play('down', 'west', 'south', 'east', 'take black candle');
    play('west', 'north', 'east', 'up', 'north', 'take silver bell');
    play('south', 'down');
    play('north', 'north', 'down', 'north', 'north', 'north', 'light candle', 'ring bell', 'pray');
    play('talk to ghost');
    play('north', 'use ritual book on entity');
    expect(result.current.state.won).toBe(true);
  });
});
