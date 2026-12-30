---
name: idea-to-3d-reel
description: Turns one sentence ("make a reel about a lighthouse", "a 40 second tutorial on brewing coffee, Hindi, female voice") into a finished vertical 3D video with a spoken voice, captions, a cover and a post caption, drawn entirely with code and free tools. Use this skill whenever someone wants a reel, short, story, TikTok-style clip, explainer, how-to or tutorial video, a "watch a plain box become the real thing" clip, a 3D animation or a voice-over video and has no footage, even if they never say 3D, three.js or skill. It covers the script, the voice in 31 languages, modeling without model files, light, effects, camera, words on screen and the final MP4. Not for editing footage someone already has.
---

# Idea to 3D reel

You take an idea from someone who may never have made a video and hand back a finished one: `name.mp4` (1080 x 1920), a cover picture and a caption. Everything is drawn by code: shapes are functions, materials are formulas, the voice is spoken by a free model on this computer. Nothing is downloaded from a stock library, so nothing in the picture belongs to somebody else.

What makes these films good is not the code. It is doing one thing at a time, in the right order, and **looking at a picture after every change**. You can open pictures; use that. A film drawn without looking always has a camera inside a wall, words over a face, or an object that floats.

## The path

| Stage | You make | You look at |
|---|---|---|
| 1. Set up | a work folder, `check.mjs` says what works here | its list |
| 2. Plan | kind of film, script, list of things to build | read the script aloud in your head |
| 3. Voice | `voice.wav` and the time of every line | lengths, speech check |
| 4. Subject | the shape, from a plain box to the real thing | turntable, close-ups |
| 5. Place and effects | surroundings, then light, shadow, reflections, air... one at a time | the same view after each one |
| 6. Film | camera, timing, words; a small draft | one picture for every second |
| 7. Finish | full size, voice, cover, caption | the finished file itself |

Do not skip from 2 to 6. A mistake in the subject costs a minute to fix in stage 4 and an hour in stage 7.

## 1. Set up

```bash
node <this skill>/scripts/setup.mjs reel-studio     # once per computer (or once per chat in the Claude apps)
cd reel-studio
```

It copies the tools into a work folder, installs five npm packages there and runs `scripts/check.mjs`, which says in plain words what works, what is missing and what to do. Pass that on in one or two sentences; never let someone find out at the end that their computer could not do it. If something is missing, read `references/setup.md`: there is nearly always a way, down to a web page that draws the film in their own browser.

Drawing without a graphics chip takes a while (roughly 1 second for each full-size picture on 4 processors, 900 pictures for 30 seconds). Say so early. `film.mjs` works in pieces and goes on where it stopped, so run it in the background, or with `minutes=4` again and again where commands may not run long.

## 2. Plan from one sentence

Start working from a single sentence. Ask only if the answer changes the whole film and you cannot guess it; otherwise choose, and say what you chose in one short list they can correct.

- **Kind.** `real`: one thing goes from a plain box to a living scene, one effect after another ("a lighthouse", "our new sneaker"). `explain`: a voice teaches steps, each step a box that turns into a real object ("how to...", "5 reasons...", "what is..."). Let the idea decide. Mixes are fine: a `real` film may have a voice, an `explain` film may have one hero object.
- **Voice.** Language, female or male, and a mood, in their words ("Hindi, a woman, charming"). Left out: explainers get a voice in the language they write in, friendly; `real` films get none unless asked. They can also record it themselves. See `references/voice.md` before writing any script, above all for languages that do not use Latin letters.
- **Length.** 15 to 30 s for `real`, 30 to 60 s for `explain`. The first 2 seconds must already show the promise.
- **Words on screen.** Always, because many people watch without sound: a title, a few short lines or step titles, and captions when there is a voice.
- **Music.** Leave it out of the file. A song is added in the app when posting, where it is licensed for that; say so once.

Write the script first when there is a voice: every line sets the length of its shot. One thought per line, spoken words, 8 to 16 words. A hook that is a question or a surprise, the steps, an honest close.

**Honesty.** The film will be seen by strangers. Look up facts that could be wrong or have changed, keep the sources, and give them to the person. Promise no income, cure or result; invent no numbers, testimonials, screenshots or customers; where results differ from person to person, let the film say so. A catchy title may ask ("Can you get rich with...?") as long as the film answers it truthfully.

**Other people's work.** Do not model known characters, brands, logos, film designs or a recognisable real person, and do not imitate anyone's voice. Offer something original in the same spirit.

## 3. Start from a finished film

```bash
node scripts/new.mjs films/my-idea kind=explain      # or kind=real
```

Both starters are complete little films: a hot-air balloon that grows out of a box, and a three-step lesson on a desk. Read the starter's files first, then replace one part at a time, so there is always a film that draws.

- `script.json` the spoken lines and the captions (explain)
- `subject.js` or `props.js` the things, each a list of shapes and materials
- `world.js` or `desk.js` what is around them
- `film.js` times, camera, effects, words, cover and caption

Then the voice, because everything else takes its times from it:

```bash
node scripts/voice.mjs films/my-idea              # samples=1 speaks the first line in every matching voice
node scripts/voice.mjs films/my-idea listen=1     # a speech recognizer writes down what it hears (540 MB, once)
```

## 4. Build the subject

Read `references/modeling.md` before the first shape. The short version:

1. Look the real thing up. Write down its proportions in meters, its 5 to 10 parts, and the two or three details that make people recognise it.
2. Block it out with boxes and rods. Look at it from eight sides: `node scripts/shot.mjs films/my-idea view=turntable t=<a time when it is finished>`.
3. Replace each block by its true shape. Round every edge a little; nothing real is perfectly sharp.
4. Add the third level of detail: seams, screws, handles, wear. 50,000 to 300,000 triangles is normal here.
5. Once it is right, **freeze it**. From now on only light and surroundings change. That is the point of the film: the thing was right all along.

For `explain`, use the prop shelf in `props.js` (bulb, typewriter, film camera, phone, clapperboard, bag, book, coin jar, piggy bank, mug, plant) where it fits the idea, and build the props it lacks. A film whose props could belong to any topic is forgettable: at least two should be made for this one.

## 5. Place and effects, one at a time

Read `references/effects.md`. Each effect owns a number from 0 to 1 and a job:

`steel` materials get their true surface · `shadow` weight · `street` the surroundings appear (thousands of copies in one draw) · `glow` lamps wake up · `mirror` floor or water reflects · `air` light becomes visible · `weather` · `blur` speed and lens · `grade` it becomes a film

Turn them on in this order and look at the same view after each. When something looks wrong, take one away: `shot.mjs ... without=air,blur`. The picture is only as real as what stands around the subject, so give the ground and the background the same care: a road where rails belong, or ball-shaped trees, spoil the best model.

## 6. The film

Read `references/film.md` for the camera, words and timing. Then:

```bash
node scripts/shot.mjs films/my-idea at=0,1.5,3,6,9,12     # single moments with the words on them
node scripts/film.mjs films/my-idea                        # small draft of everything
node scripts/finish.mjs films/my-idea                      # words, voice, MP4, cover; then it checks the file
```

Open `look/film.jpg` (a picture for every second or so) and go through this list honestly. Fix, redraw only what changed (`from=12 to=16 fresh=1` if needed), look again.

- Would someone stop scrolling at the very first picture? Is the promise readable there?
- Is the subject whole, in the middle, clear of title and captions, in every picture? Does the camera pass through anything?
- Does everything stand on the ground, with a shadow? Does anything pop, flicker or stay black?
- Can every word be read at phone size (look at a picture 360 wide), in time, and is it spelled right? In scripts such as Devanagari or Arabic, are the letters joined properly?
- Does each picture show what the voice says at that moment?
- Is there one unbroken camera move, and does something change at least every 3 seconds?

## 7. Finish and hand over

```bash
node scripts/film.mjs films/my-idea size=full      # run it again if it stops; it goes on
node scripts/finish.mjs films/my-idea size=full
```

Look at the final `look/film.jpg` and two or three full-size pictures from the finished file. `finish.mjs` checks format, frame count, frozen or black moments, loudness and clipping. Where files over 30 MB cannot be handed over, as in the Claude apps, add `mb=28`.

Give the person the MP4, the cover, the caption, and in plain words:
- what you chose for them (kind, voice, length) and that each can be changed in a sentence
- **that nobody has listened to the voice yet**, so they should, before posting (you cannot hear)
- the sources, if the film states facts
- that the words "voice made with AI" are in the film or the caption, and should stay (the voice's license asks for it), and that the app may add its own AI label
- that a song, if they want one, is added in the app

Changes in words only need `finish.mjs`. Changes in the voice change the times: run `voice.mjs`, then draw again.

## Files

- `references/setup.md` where this runs, what is needed, what to do when something is blocked
- `references/voice.md` languages, voices, writing for a made voice, own recordings, licenses
- `references/modeling.md` how to build a shape without a model file, with the whole tool list
- `references/effects.md` materials, light, moods, places, weather, reflections
- `references/film.md` film.js field by field, camera, words, covers, captions
- `THIRD-PARTY.md` what is included or downloaded, and under which license
