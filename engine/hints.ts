import { GameAction, GameState, Hint } from './types';

/** The flag that records a hint's nudge has been given, so the next HINT answers it. */
export function hintGivenFlag(id: string): string {
  return `hint-given:${id}`;
}

/**
 * The hint to offer right now. Something to do in the room the player is
 * standing in comes first, because that is what they are looking at. Failing
 * that, the next step on the way to winning, wherever it is.
 */
export function selectHint(state: GameState, hints: Hint[]): Hint | undefined {
  return (
    hints.find(h => h.room === state.currentRoom && h.when(state)) ??
    hints.find(h => h.path && h.when(state))
  );
}

export function handleHint(state: GameState, hints: Hint[]): GameAction[] {
  const hint = selectHint(state, hints);
  if (!hint) {
    return [{
      type: 'ADD_TEXT',
      entry: { text: 'The house has nothing more to whisper. Explore, and examine everything.', type: 'system' },
    }];
  }

  const flag = hintGivenFlag(hint.id);
  if (state.flags[flag]) {
    return [{ type: 'ADD_TEXT', entry: { text: `HINT: ${hint.answer}`, type: 'system' } }];
  }

  return [
    { type: 'ADD_TEXT', entry: { text: `A whisper in your ear: "${hint.nudge}"`, type: 'spooky' } },
    { type: 'ADD_TEXT', entry: { text: '(Type HINT again for a straight answer.)', type: 'system' } },
    { type: 'SET_FLAG', flag },
  ];
}
