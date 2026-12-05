// @vitest-environment jsdom
import { describe, it, expect } from 'vitest';
import { act, renderHook } from '@testing-library/react';
import { handleHint, hintGivenFlag, selectHint } from '../engine/hints';
import { executeCommand } from '../engine/commands';
import { parseCommand } from '../engine/parser';
import { getInitialState } from '../engine/gameState';
import { useGame } from '../hooks/useGame';
import { hints } from '../data/hints';
import { rooms } from '../data/rooms';
import type { GameAction, GameState, Hint } from '../engine/types';

function texts(actions: GameAction[]): string {
  return actions.flatMap(a => (a.type === 'ADD_TEXT' ? [a.entry.text] : [])).join('\n');
}

describe('hint selection', () => {
  const fixture: Hint[] = [
    { id: 'route-a', path: true, when: s => !s.flags.a, nudge: 'nudge a', answer: 'answer a' },
    { id: 'route-b', path: true, when: s => !!s.flags.a, nudge: 'nudge b', answer: 'answer b' },
    { id: 'hall-puzzle', room: 'hall', when: s => !s.flags.solved, nudge: 'nudge hall', answer: 'answer hall' },
  ];
  const state = (overrides: Partial<GameState> = {}): GameState =>
    ({ ...getInitialState(), currentRoom: 'porch', ...overrides });

  it('offers the first route step that holds', () => {
    expect(selectHint(state(), fixture)?.id).toBe('route-a');
    expect(selectHint(state({ flags: { a: true } }), fixture)?.id).toBe('route-b');
  });

  it('puts a puzzle in the current room ahead of the route', () => {
    expect(selectHint(state({ currentRoom: 'hall' }), fixture)?.id).toBe('hall-puzzle');
  });

  it('falls back to the route once the room puzzle is solved', () => {
    expect(selectHint(state({ currentRoom: 'hall', flags: { solved: true } }), fixture)?.id).toBe('route-a');
  });

  it('never offers a room hint from another room', () => {
    const roomOnly = fixture.filter(h => h.room);
    expect(selectHint(state(), roomOnly)).toBeUndefined();
  });

  it('nudges first and remembers it did', () => {
    const actions = handleHint(state(), fixture);
    expect(texts(actions)).toContain('nudge a');
    expect(texts(actions)).not.toContain('answer a');
    expect(actions).toContainEqual({ type: 'SET_FLAG', flag: hintGivenFlag('route-a') });
  });

  it('answers once the nudge has been given', () => {
    const actions = handleHint(state({ flags: { [hintGivenFlag('route-a')]: true } }), fixture);
    expect(texts(actions)).toContain('answer a');
    expect(actions.some(a => a.type === 'SET_FLAG')).toBe(false);
  });

  it('says so when there is nothing left to hint at', () => {
    expect(texts(handleHint(state(), []))).toMatch(/nothing more to whisper/);
  });

  it('costs no moves', () => {
    expect(handleHint(state(), fixture).some(a => a.type === 'INCREMENT_MOVES')).toBe(false);
  });

  it('is reachable as a command under its aliases', () => {
    for (const word of ['hint', 'hints', 'clue', 'stuck']) {
      const actions = executeCommand(parseCommand(word), state({ currentRoom: 'front-porch' }), rooms, {}, fixture);
      expect(texts(actions), word).toContain('nudge a');
    }
  });
});

describe('hint data', () => {
  it('gives every hint its own id', () => {
    const ids = hints.map(h => h.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('only names rooms that exist', () => {
    for (const hint of hints) {
      if (hint.room) expect(rooms[hint.room], `hint "${hint.id}"`).toBeDefined();
    }
  });

  it('gives every hint a nudge and an answer', () => {
    for (const hint of hints) {
      expect(hint.nudge, hint.id).toBeTruthy();
      expect(hint.answer, hint.id).toBeTruthy();
      expect(hint.room || hint.path, `hint "${hint.id}" can never be offered`).toBeTruthy();
    }
  });

  it('has a route step for a brand new game', () => {
    expect(selectHint(getInitialState(), hints)?.id).toBe('diary-page-1');
  });
});

// The real route, START to the banishment, the same one e2e/playthrough.spec.ts
// types. Before each leg, HINT twice from wherever the player stands must
// point at that leg, so the hints cannot drift away from the world data.
describe('hints along the real route', () => {
  function game() {
    const { result } = renderHook(() => useGame());
    const play = (...commands: string[]) => {
      for (const command of commands) act(() => result.current.processCommand(command));
    };
    const answer = () => {
      play('hint', 'hint');
      const log = result.current.state.textLog.map(e => e.text);
      return log[log.length - 1];
    };
    return { result, play, answer };
  }

  it('points at every step to the banishment', () => {
    const { result, play, answer } = game();

    expect(answer()).toMatch(/Grand Foyer and TAKE TORN DIARY PAGE/);
    play('north', 'take torn diary page');

    expect(answer()).toMatch(/Master Bathroom/);
    play('up', 'east', 'north', 'take torn diary page', 'south', 'west');

    expect(answer()).toMatch(/TALK TO CHILD/);
    play('north', 'east', 'talk to child');

    expect(answer()).toMatch(/TAKE TORN DIARY PAGE/);
    play('take torn diary page');

    expect(answer()).toMatch(/USE DIARY/);
    play('use diary');

    expect(answer()).toMatch(/TAKE RITUAL BOOK/);
    play('south', 'south', 'west', 'take ritual book');

    // In the Library the unmoved bookshelf comes before the route.
    expect(answer()).toMatch(/PULL BOOKSHELF/);
    play('east');

    expect(answer()).toMatch(/TAKE BLACK CANDLE/);
    play('down', 'west', 'south', 'east', 'take black candle');

    expect(answer()).toMatch(/TAKE SILVER BELL/);
    play('west', 'north', 'east', 'up', 'north', 'take silver bell');

    // In the Upper Hallway the unsolved portraits come before the route.
    expect(answer()).toMatch(/LOOK AT WOMAN/);
    play('south', 'down');

    expect(answer()).toMatch(/LIGHT CANDLE, RING BELL, then PRAY/);
    play('north', 'north', 'down', 'north', 'north', 'north', 'light candle', 'ring bell', 'pray');

    expect(answer()).toMatch(/TALK TO GHOST/);
    play('talk to ghost');

    expect(answer()).toMatch(/USE RITUAL BOOK ON ENTITY/);
    play('north', 'use ritual book on entity');

    expect(result.current.state.won).toBe(true);
  });

  it('walks a stuck player through the safe', () => {
    const { play, answer } = game();
    play('north', 'up', 'north', 'west');
    expect(answer()).toMatch(/grandfather clock .* SET SAFE TO 10-31-89/);
    play('east', 'south', 'down', 'north');
    expect(answer()).toMatch(/SET CLOCK TO MIDNIGHT/);
    play('set clock to midnight', 'northeast');
    expect(answer()).toMatch(/READ SCRAWLED NOTE/);
    play('southwest', 'south', 'up', 'north', 'west');
    expect(answer()).toBe('HINT: SET SAFE TO 10-31-89.');
    play('set safe to 10-31-89');
    expect(answer()).not.toMatch(/SAFE/);
  });

  it('walks a stuck player through the portraits', () => {
    const { result, play, answer } = game();
    play('north', 'up', 'north', 'take silver bell');
    expect(answer()).toMatch(/LOOK AT WOMAN, then LOOK AT CHILDREN, then LOOK AT MAN/);
    play('look at woman', 'look at children', 'look at man');
    expect(result.current.state.flags['portrait-order']).toBe(true);
    expect(answer()).not.toMatch(/WOMAN/);
  });

  it('answers the same hint for the second and later asks', () => {
    const { result, play } = game();
    play('hint', 'hint', 'hint');
    const log = result.current.state.textLog.map(e => e.text);
    expect(log.filter(t => t.startsWith('HINT:'))).toHaveLength(2);
    expect(log.filter(t => t.startsWith('A whisper'))).toHaveLength(1);
  });

  it('does not count as a move', () => {
    const { result, play } = game();
    play('hint', 'hint');
    expect(result.current.state.moveCount).toBe(0);
  });
});
