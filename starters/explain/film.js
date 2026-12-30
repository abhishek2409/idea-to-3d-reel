/* THE FILM: an explainer. One camera strolls along a desk; every step of the lesson is a plain box that turns real when the voice reaches it.
   All times come from the voice (script.json, then voice.mjs), so words, pictures and voice always meet. Change the script first, then the stops, then the props. */
import { voiceClock, stroll, smooth, clamp } from 'engine'; import voiceData from 'voice'; import { place, bulb, typewriter, phone, book } from './props.js'; import { desk } from './desk.js';
const v = voiceClock(voiceData), GAP = 7.4, X = { hook: 0, pick: GAP, write: GAP * 2, tell: GAP * 3 }, RED = 0xc8472e;
const camera = stroll(v, [
  { line: 'hook', x: X.hook, high: 2.3, wide: 2.2, turn: [.42, .1], y: [2.0, 1.7] },     // the first title is big, so the picture starts lower (a higher y looks further up and moves the subject down)
  { line: 'pick', x: X.pick, high: 3.5, wide: 1.8 }, { line: 'write', x: X.write, high: 3.1, wide: 3.5, turn: [.30, -.08], lift: [.26, .24] }, { line: 'tell', x: X.tell, high: 3.7, wide: 3.6, turn: [.2, -.14] }]), see = t => camera(t).aim[0], begins = id => v.at(id) - .02;
export default {
  kind: 'explain', length: v.length, fps: 30, font: 'round', accent: '#ffc247', shade: '16,12,20', reach: 60, shutter: 1 / 90, shift: .085,
  camera, shadow: { size: 12, under: 6, at: t => [see(t), 1, 0] },
  actors: [
    place(book(), { at: [X.hook, 0, 0], turn: .5, turns: .5, boxColor: RED }),
    place(bulb({ on: t => smooth(v.cue('pick', 1, .7), v.cue('pick', 1, .9), t) * (.9 + .1 * Math.sin(t * 31)) }), { at: [X.pick, 0, 0], turn: .35, turns: begins('pick'), boxColor: RED }),
    place(typewriter({ typed: t => clamp((t - v.cue('write', 1)) / (v.end('write') + .2 - v.cue('write', 1))) }), { at: [X.write, 0, 0], turn: .3, turns: begins('write'), boxColor: RED }),
    place(phone({ bubbles: [{ t: v.cue('tell', 1, .3), at: [-1.2, 2.7, .3], mark: 'talk', size: 1.1 }, { t: v.cue('tell', 2), at: [1.2, 3.1, .2], mark: 'talk' }, { t: v.cue('tell', 3, .4), at: [1.2, 1.9, .4], mark: 'up' }] }), { at: [X.tell, 0, 0], turn: .2, turns: begins('tell'), boxColor: RED }) ],
  places: { desk: desk({ length: X.tell, follow: see }) },
  words: [
    { text: 'Learn *anything*\nin 3 steps', from: 0, to: v.end('hook') + .2, size: 128, y: 400 },
    ...[['pick', 'Step 1', 'Pick one thing'], ['write', 'Step 2', 'Write it down'], ['tell', 'Step 3', 'Explain it']].map(([id, label, text]) => ({ style: 'step', label, text, from: v.at(id), to: id === 'tell' ? v.length + 1 : v.end(id) + .15, y: 336, size: 100 })),
    { style: 'note', text: 'Voice made with AI', from: v.end('tell') + .1, y: 1215, size: 42 } ],
  captions: { list: v.captions.filter(c => c.from > v.end('hook') - .1), y: 1165, size: 78 },
  cover: { at: v.word('hook', .8), words: [{ text: 'Learn *anything*\nin 3 steps', size: 132, y: 420 }] },
  caption: 'Three steps that work for almost anything you want to learn. Which one do you skip?\n\nMade with code, voice made with AI.\n#learning #studytips #3danimation',
};
