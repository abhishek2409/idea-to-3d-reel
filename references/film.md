# film.js

```js
import { cameraPath, stroll, ladder, voiceClock, travel, smooth } from 'engine'; import voiceData from 'voice';
export default { ... };
```

| Field | Meaning |
|---|---|
| `length`, `fps` | seconds (from the voice: `v.length`), 30 |
| `actors: [...]` | the subjects; `{ ...balloon, at, turn, turns, takes }` |
| `places: { name: place }`, `path` | where; `path: [{ place: 'meadow', from: 0 }, { place: 'lake', from: 13.6, take: 1.6, crest: [1, .7, .4], span: 60 }]` sweeps from one to the next while the subject stays |
| `camera` | `cameraPath([...])` or `stroll(v, [...])` |
| `levels` | the ladder of effects; left out = all on |
| `words`, `captions`, `font`, `accent`, `shade` | see below |
| `shadow: { size, under, at: t => [x, y, z] }` | half the width that has sharp shadows; keep it just bigger than the subject |
| `shift` | lifts the picture without tilting it; .085 leaves room for captions |
| `reach`, `shutter`, `floor`, `keepDry`, `move`, `mirrorY` | how far haze is worked out; shutter time (1/60, 1/90 calmer); height of the mirror; box that rain does not fall into; travel |
| `cover: { at, words }`, `caption` | the moment and words of the cover; the text for the post |

## Camera

One unbroken move is worth more than ten cuts. `cameraPath([{ t, aim: [x, y, z], turn, lift, far, fov, open, focus }])`: `turn` 0 is in front, + goes round to the subject's left; `lift` the height angle; `far` the distance; `open` how strongly things blur away from the focus (0 for landscapes, .5 for table-tops). Values carry over from the key before. Keys 2 to 4 s apart; closer ones make it nervous. Push in while something is explained, pull out when the world appears.

Fit: the picture shows `2 x far x tan(fov / 2)` meters from top to bottom and 9/16 of that across. The subject should fill 55 to 75 % of the width in a `real` film.

`stroll(v, [{ line: 'pick', x: 7.4, high: 3.5, wide: 1.8, turn: [.2, -.1] }, ...])` works all that out for an explainer: it is at each stop when its line begins and keeps the thing between title and captions.

## Time

- `real`, 20 to 30 s: box and first words 0 to 2, it turns real 2 to 4, then one effect every 1 to 1.5 s, all of it together with a change of place at about 60 %, last line and slow drift for 3 to 4 s.
- `explain`: `const v = voiceClock(voiceData)`, then `v.at('id')`, `v.end('id')`, `v.cue('id', 2)` (when the third caption of that line begins; the exact one, use it to make a thing happen on a word), `v.word('id', .4)` (40 % into the line, roughly), `v.length`. Never type a time by hand that belongs to a spoken word.
- Make the last picture resemble the first, and the film loops.

## Words

Instagram covers the top 250 and the bottom 670 of 1920 with its own buttons; words stay between y 280 and 1240. `words: [{ text, style, from, to, y, size }]`, `*word*` in the accent color, `\n` for a forced line break.

Styles: `rise` word by word · `drop` falls and lands (`lands: seconds`) · `lamps` flickers on · `blow` blows through · `step` a pill (`label`) and a title · `note` small print. Match them to what happens in the picture. Fonts: `poster` (tall capitals, Latin letters only), `friendly`, `round`; the last two hold Latin and Devanagari letters. For other scripts give the name of a font that is installed on the computer (the Noto family is free), and check in a picture that it is used and joined properly.

A title has at most five or six words. Captions: `captions: { list: v.captions, y: 1165, size: 78 }`; two to five words at a time, broken where one breathes. If the first title says the same as the voice, leave the captions out there.

## The cover and the caption

The cover is seen at thumb size: one object, three to five big words, strong contrast. Caption: the promise in the first line, two or three lines of use, "voice made with AI" if there is one, sources if facts need them, three to five fitting hashtags.
