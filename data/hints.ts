import type { GameState, Hint } from '../engine/types';

// What HINT says, and when. The route steps (`path: true`) are the shortest
// way to the banishment ending, in the order a player has to do them; each one
// only holds once the steps before it are done, so whichever holds first is
// the next thing to do. The room hints after them cover the optional puzzles,
// and are only offered to a player standing in that room.
//
// __tests__/hints.test.ts plays the real route and checks every step is
// pointed at, so a change to the world that moves an item or a puzzle has to
// change its hint too.

const has = (state: GameState, itemId: string) => state.inventory.includes(itemId);
const flag = (state: GameState, name: string) => Boolean(state.flags[name]);
const assembled = (s: GameState) => flag(s, 'diary-assembled');

export const hints: Hint[] = [
  // --- The route to the banishment ---------------------------------------
  {
    id: 'diary-page-1',
    room: 'grand-foyer',
    path: true,
    when: s => !assembled(s) && !has(s, 'torn-diary-page-1'),
    nudge: 'The missing man left a trail of torn pages. The first lies just inside the front door.',
    answer: 'Go north from the porch into the Grand Foyer and TAKE TORN DIARY PAGE.',
  },
  {
    id: 'diary-page-2',
    room: 'master-bathroom',
    path: true,
    when: s => !assembled(s) && !has(s, 'torn-diary-page-2'),
    nudge: 'Edmund kept writing somewhere private, upstairs, past the room where he slept.',
    answer: 'Go up from the Grand Foyer, east into the Master Bedroom, north into the Master Bathroom, and TAKE TORN DIARY PAGE.',
  },
  {
    id: 'talk-to-child',
    room: 'childrens-room',
    path: true,
    when: s => !assembled(s) && !has(s, 'torn-diary-page-3') && !flag(s, 'child-talked'),
    nudge: 'A child laughs somewhere upstairs. Lonely ghosts want company before they share secrets.',
    answer: "Go to the Children's Room, east of the Upper Hallway, and TALK TO CHILD.",
  },
  {
    id: 'diary-page-3',
    room: 'childrens-room',
    path: true,
    when: s => !assembled(s) && !has(s, 'torn-diary-page-3') && flag(s, 'child-talked'),
    nudge: "Now the child trusts you, the Children's Room has something it didn't show you before.",
    answer: "In the Children's Room, TAKE TORN DIARY PAGE.",
  },
  {
    id: 'assemble-diary',
    path: true,
    when: s =>
      !assembled(s) &&
      has(s, 'torn-diary-page-1') && has(s, 'torn-diary-page-2') && has(s, 'torn-diary-page-3'),
    nudge: 'You carry three pieces of one story. Read them as one.',
    answer: 'Type USE DIARY to put the three pages together.',
  },
  {
    id: 'ritual-book',
    room: 'library',
    path: true,
    when: s => assembled(s) && !has(s, 'ritual-book'),
    nudge: 'The diary speaks of a book. Now you know what to look for, the library will show it to you.',
    answer: 'Go to the Library, west of the Staircase Landing, and TAKE RITUAL BOOK.',
  },
  {
    id: 'ritual-candle',
    room: 'pantry',
    path: true,
    when: s => assembled(s) && !flag(s, 'ritual-complete') && !has(s, 'ritual-candle'),
    nudge: 'A ritual needs a flame. Kitchens keep candles in their stores.',
    answer: 'Go to the Pantry, east of the Kitchen, and TAKE BLACK CANDLE.',
  },
  {
    id: 'ritual-bell',
    room: 'upper-hallway',
    path: true,
    when: s => assembled(s) && !flag(s, 'ritual-complete') && !has(s, 'ritual-bell'),
    nudge: 'A ritual needs a bell, and one hangs in plain sight at the top of the stairs.',
    answer: 'In the Upper Hallway, north of the Staircase Landing, TAKE SILVER BELL.',
  },
  {
    id: 'perform-ritual',
    room: 'crypt',
    path: true,
    when: s =>
      !flag(s, 'ritual-complete') &&
      has(s, 'ritual-book') && has(s, 'ritual-candle') && has(s, 'ritual-bell'),
    nudge: 'Flame, bell and words. The ritual belongs where the dead are buried, deep below the house.',
    answer:
      'Go to the Crypt (Ground Floor Hallway, north, down, then north three times). There, LIGHT CANDLE, RING BELL, then PRAY.',
  },
  {
    id: 'crypt-key',
    room: 'crypt',
    path: true,
    when: s => flag(s, 'ritual-complete') && !flag(s, 'has-crypt-key'),
    nudge: 'The spirit you freed has more to tell you.',
    answer: 'In the Crypt, TALK TO GHOST. It gives you the key to the stone door.',
  },
  {
    id: 'banish',
    room: 'final-chamber',
    path: true,
    when: s => flag(s, 'has-crypt-key') && has(s, 'ritual-book'),
    nudge: 'The Entity waits beyond the stone door. You already hold the words that send it back.',
    answer: 'Go north from the Crypt into the Final Chamber and USE RITUAL BOOK ON ENTITY.',
  },

  // --- Optional puzzles, offered in their own rooms -----------------------
  {
    id: 'silver-key',
    room: 'dining-room',
    when: s => !has(s, 'silver-key') && !flag(s, 'jewelry-box-opened'),
    nudge: 'The table was set for a feast nobody ate. Look closer at the place settings.',
    answer: 'LOOK AT PLATES, then TAKE SILVER KEY.',
  },
  {
    id: 'jewelry-box',
    room: 'parlor',
    when: s => has(s, 'silver-key') && !flag(s, 'jewelry-box-opened'),
    nudge: 'That little silver key looks the right size for something in this room.',
    answer: 'USE SILVER KEY ON JEWELRY BOX.',
  },
  {
    id: 'brass-key',
    room: 'master-bedroom',
    when: s => !has(s, 'music-box-key') && !has(s, 'music-box-wound'),
    nudge: 'People hide small things where they sleep.',
    answer: 'LOOK AT BED, then TAKE TINY BRASS KEY. It winds a music box.',
  },
  {
    id: 'grandfather-clock',
    room: 'ground-hallway',
    when: s => !flag(s, 'clock-opened'),
    nudge: 'The grandfather clock has stopped. What hour do the dead keep?',
    answer: 'SET CLOCK TO MIDNIGHT. A passage opens to the northeast.',
  },
  {
    id: 'scrawled-note',
    room: 'clock-passage',
    when: s => !flag(s, 'safe-opened'),
    nudge: 'Someone scratched numbers into these walls. Read them, and remember them.',
    answer: 'READ SCRAWLED NOTE. The date is the combination of the safe in the Study.',
  },
  {
    id: 'safe-with-code',
    room: 'study',
    when: s => !flag(s, 'safe-opened') && flag(s, 'clock-opened'),
    nudge: 'The safe wants the date it all began. You have seen it scratched into brick.',
    answer: 'SET SAFE TO 10-31-89.',
  },
  {
    id: 'safe-without-code',
    room: 'study',
    when: s => !flag(s, 'safe-opened') && !flag(s, 'clock-opened'),
    nudge: 'The safe needs a combination, and someone hid it where time stands still.',
    answer:
      'Set the grandfather clock in the Ground Floor Hallway to midnight, read the note in the passage behind it, then come back and SET SAFE TO 10-31-89.',
  },
  {
    id: 'portraits',
    room: 'upper-hallway',
    when: s => !flag(s, 'portrait-order'),
    nudge: 'The three portraits keep glancing at one another. Follow their eyes, starting with the woman in white.',
    answer: 'LOOK AT WOMAN, then LOOK AT CHILDREN, then LOOK AT MAN. A mirror portal opens to the northwest.',
  },
  {
    id: 'weeping-angel',
    room: 'garden',
    when: s => !flag(s, 'angel-appeased'),
    nudge: 'The weeping angel wants an offering. Flowers still grow in the Conservatory.',
    answer: 'Take the black rose from the Conservatory, just north, and USE BLACK ROSE ON ANGEL.',
  },
  {
    id: 'music-box',
    room: 'childrens-room',
    when: s => has(s, 'music-box-wound') && !flag(s, 'chapel-revealed'),
    nudge: "The child's song is in that music box.",
    answer: 'PLAY MUSIC BOX here.',
  },
  {
    id: 'bookshelf',
    room: 'library',
    when: s => !flag(s, 'bookshelf-moved'),
    nudge: "One of these bookshelves doesn't sit flush with the wall.",
    answer: 'PULL BOOKSHELF.',
  },
];
