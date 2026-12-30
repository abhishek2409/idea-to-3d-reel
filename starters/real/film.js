/* THE FILM: a plain box becomes the real thing, one effect at a time, in a single camera move. Change the subject, the places, the words and the times; keep the order. */
import { cameraPath, ladder, voiceClock } from 'engine'; import voiceData from 'voice'; import { balloon } from './subject.js'; import { meadow, lake } from './world.js';
const LAND = 5.6; // the moment the shadow arrives and the thing gets its weight
export default {
  kind: 'real', length: 20, fps: 30, unit: 1, font: 'poster', reach: 260, shadow: { size: 26, under: 12 },
  actors: [{ ...balloon, turns: 1.8, takes: 1.6 }],
  /* the ladder: each effect arrives alone, so it can be seen. from and to are seconds */
  levels: ladder({ steel: [3.6, 5.0], shadow: [LAND - .1, LAND + .2], street: [6.4, 8.6], glow: [8.6, 10.0], mirror: [9.6, 10.2], air: [10.0, 11.2], weather: [10.6, 11.6], blur: [11.4, 12.0], grade: [12.0, 13.0] }),
  places: { meadow, lake }, path: [{ place: 'meadow', from: 0 }, { place: 'lake', from: 13.6, take: 1.6, crest: [1, .7, .4], span: 60 }],
  camera: cameraPath([
    { t: 0, aim: [0, 15.5, 0], turn: .55, lift: -.06, far: 50, fov: 50 }, { t: 2.4, turn: .42, lift: -.04, far: 48 }, { t: 5, aim: [0, 14.5, 0], turn: .2, lift: -.10, far: 44 }, { t: 7.6, aim: [0, 15.5, 0], turn: -.1, lift: .05, far: 54 },
    { t: 10.4, aim: [0, 14.5, 0], turn: -.35, lift: -.16, far: 42 }, { t: 13, aim: [0, 18, 0], turn: -.2, lift: .02, far: 48 }, { t: 16, aim: [0, 20, 0], turn: .15, lift: .05, far: 58 }, { t: 20.1, aim: [0, 23, 0], turn: .35, lift: -.02, far: 62 }], { floor: .5, knocks: [{ t: LAND, power: .7 }] }),
  words: [{ text: 'This is a balloon.', from: 0, to: 2.0 }, { text: 'Give it a shape,', from: 2.2, to: 4.4 }, { text: 'some weight,', style: 'drop', from: LAND - .3, lands: LAND, to: 7.4 }, { text: 'a little fire,', style: 'lamps', from: 8.8, to: 11 }, { text: 'and an open sky.', style: 'blow', from: 11.4, to: 13.6 }, { text: 'Everything that flies\nstarts on the ground.', from: 16, size: 120 }],
  cover: 17.5, caption: 'It started as a plain red box. Drawn entirely with code. #3d #threejs #creativecoding',
};
