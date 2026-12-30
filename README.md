# Classic Cribbage 29

A 3D cribbage game that runs in any phone browser. Open `index.html` through a web server.

| File | What it does |
|---|---|
| `rules.js` | The rules, scoring and computer player. Draws nothing. |
| `materials.js` | Grows the woods, metals, stones and opals. |
| `finishes.js` | The finish shop: saw marks, stains, paints, clear coats and how shiny they are. |
| `board.js` | Board shapes, holes, inlays, pegs and tables. |
| `cards.js` | The decks: draws every card, and lets you swap suits, numbers, corners, layouts and backs. |
| `suits.js` `courts.js` `courts2.js` `backs.js` `numbers.js` | The suit shapes, the royals, the backs and the lettering. |
| `felt.js` | The card engine: hold, drag, flick, spin, bend, put down. Knows nothing about cribbage, so any card game can use it. |
| `shuffle.js` | The riffle and the bridge: 52 bending cards and two thumbs. Also usable for any card game. |
| `cut.js` | Cutting the deck: take hold of it anywhere, lift part of it off, take the next card, put it back. Also usable for any card game. |
| `names.js` | Who the computer is today: first names from all over that people in America know. |
| `pwa.js` `sw.js` | Makes it an app: on the home screen, and playable without internet. |
| `table.js` | The camera, the moving cards and pegs. |
| `talk.js` | Says points the way players say them: 15-2, 15-4, double run of 8 is 12. |
| `hands.js` | What your fingers do: shuffle, deal, cut, throw, brush the crib together, move your pegs. |
| `app.js` | A match from start to finish, menus and touch. |
| `learn.js` `looks.js` `friend.js` `net.js` `sound.js` | Lessons, looks menu, live play, connection, sound. |

## Later

- A workshop where you build your own cribbage board.
- A lathe to turn your own pegs.
- Names that fit the country you're in (add a list in `names.js`).

## Notes

The sounds in `recordings.js` are cut from real recordings by Kenney (kenney.nl), public domain (CC0).

Play it here: https://henrydnola.github.io/classic-cribbage/
