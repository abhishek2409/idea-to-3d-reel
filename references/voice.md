# The voice

## Which voices there are

31 languages, ten voices each (five female, five male), all made by the free model Supertonic 3, on this computer, with no account:

Arabic, Bulgarian, Croatian, Czech, Danish, Dutch, English, Estonian, Finnish, French, German, Greek, Hindi, Hungarian, Indonesian, Italian, Japanese, Korean, Latvian, Lithuanian, Polish, Portuguese, Romanian, Russian, Slovak, Slovenian, Spanish, Swedish, Turkish, Ukrainian, Vietnamese.

Checked for this skill: Hindi (all female voices, one male; a speech recognizer read long scripts back almost word for word) and English (one voice). The other 29 are the model maker's claim; run `listen=1` and tell the person it is unchecked.

| | sounds | asked for as |
|---|---|---|
| F1 | calm, steady, slightly low | calm, serious, elegant |
| F2 | bright, playful | charming, cheerful, friendly, lively |
| F3 | clear, like an announcer | professional, news |
| F4 | crisp, confident | confident, bold |
| F5 | kind, soft | gentle, warm, soothing |
| M1 | upbeat | energetic, fun |
| M2 | deep, serious | documentary, trailer |
| M3 | polished, commanding | professional |
| M4 | soft, youthful | friendly, casual |
| M5 | warm, quiet | storyteller |

`script.json` takes the wish in their words: `"voice": { "lang": "Hindi", "who": "female", "mood": "charming" }`, or a fixed `"id": "F5"`, and `"speed"` from 0.75 to 1.35. If they are unsure, `voice.mjs ... samples=1` speaks the first line in all five voices of that kind; give them the files and let them choose by ear, because you cannot hear.

**A language that is not on the list** (Bengali, Tamil, Urdu, Chinese, Thai, Swahili...): say so in one line and offer three ways: their own recording in that language, another language from the list, or a film with words on screen only. The captions can be in any language either way.

**Never** imitate a real person, famous or not, and do not promise a voice "like" somebody.

## Writing for a made voice

Each line has an `id`, a `say` (what is spoken) and a `show` (the caption; leave it out if it is the same, `""` for none). `|` marks where a caption ends; put the same number of them in both. `*word*` gets the accent color.

```json
{ "id": "price", "say": "It costs twenty five dollars, | and it lasts ten years.", "show": "It costs *$25,* | and it lasts *10 years.*", "pause": 0.4 }
```

- **Numbers, money, percent, units and years as words** in `say`. Made voices stumble over figures, in most languages badly. `show` keeps the figures.
- **In languages with their own letters, foreign words spelled the way they sound:** `एआई वीडियो` and not `AI वीडियो` in a Hindi `say`; the caption may show `AI वीडियो`. Names too.
- Write the way people talk there, with the English words they really use, not a word-for-word translation of an English script. Read it once as someone who grew up with the language: polite form, natural order, no bookish words.
- Short lines, one thought each. Commas and full stops are the only breath marks. Line `pause` (default 0.32 s) is the silence after it, `wait` the silence before; `lead` and `tail` for the whole film.
- 45 to 60 seconds of film are about 110 to 150 English words, or 100 to 130 Hindi ones.

## Checks, because you cannot hear

`voice.mjs` prints when every line and caption is spoken, the loudness (aim about -15 LUFS) and the highest peak, and warns of long silences, very fast lines, figures and Latin letters. With `listen=1` a speech recognizer (Whisper) writes down what it hears next to the script. It spells some words its own way (a missing dot, a figure for a number word), so compare by meaning. If a word comes back as another word, change the wording or the spelling and run it again. Then say plainly that nobody has listened yet.

## Their own voice

Put a recording into the film's folder and name it: `"voice": { "lang": "Hindi", "recording": "me.m4a" }`. Either one file with about a second of silence after each line, in the order of the script, or a folder with one file per line, each named like the line's `id`. A quiet room and a phone held a hand away are enough. Loudness is set by the script. It must be their own voice, or that of someone who agreed.

## Licenses

- Engine `sherpa-onnx`: Apache 2.0.
- Model Supertonic 3 (Supertone Inc.): OpenRAIL-M. Free, commercial videos included, and the makers claim no rights in what it speaks. It forbids harmful uses and passing for a real person without consent, and asks that people are told the voice is machine-made. So keep "voice made with AI" (in their language) in the film's last seconds or in the caption. The full text is at https://huggingface.co/Supertone/supertonic-3/blob/main/LICENSE; the person who posts the film is bound by it.
- Whisper (speech check only, never in the film): MIT.
