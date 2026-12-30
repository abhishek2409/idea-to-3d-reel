/* The made voices, and how someone's words ("Hindi, a woman, charming") lead to one of them.
   Voice model: Supertonic 3 (Supertone Inc.), license OpenRAIL-M: free, also for commercial videos, with rules on use. Two of them matter here: say that the voice is
   machine-made wherever the video is shown, and do not use it to pass for a real person. It runs through sherpa-onnx (Apache 2.0), on this computer, with no account. */
export const LANGS = { ar: 'Arabic', bg: 'Bulgarian', hr: 'Croatian', cs: 'Czech', da: 'Danish', nl: 'Dutch', en: 'English', et: 'Estonian', fi: 'Finnish', fr: 'French', de: 'German', el: 'Greek', hi: 'Hindi', hu: 'Hungarian', id: 'Indonesian', it: 'Italian', ja: 'Japanese', ko: 'Korean', lv: 'Latvian', lt: 'Lithuanian', pl: 'Polish', pt: 'Portuguese', ro: 'Romanian', ru: 'Russian', sk: 'Slovak', sl: 'Slovenian', es: 'Spanish', sv: 'Swedish', tr: 'Turkish', uk: 'Ukrainian', vi: 'Vietnamese' };
/* the makers' own words for each voice, and the wishes that fit it */
export const VOICES = [
  { id: 'F1', who: 'female', like: 'calm and steady, slightly low', moods: ['calm', 'composed', 'steady', 'serious', 'mature', 'documentary', 'elegant'] },
  { id: 'F2', who: 'female', like: 'bright, playful, cheerful', moods: ['charming', 'bright', 'playful', 'cheerful', 'happy', 'lively', 'young', 'energetic', 'fun', 'friendly', 'sweet', 'excited'] },
  { id: 'F3', who: 'female', like: 'clear, professional, like an announcer', moods: ['professional', 'announcer', 'news', 'clear', 'formal', 'business'] },
  { id: 'F4', who: 'female', like: 'crisp, confident, expressive', moods: ['confident', 'crisp', 'bold', 'strong', 'expressive', 'assertive'] },
  { id: 'F5', who: 'female', like: 'kind, gentle, soft-spoken', moods: ['gentle', 'kind', 'soft', 'soothing', 'warm', 'tender', 'bedtime', 'quiet', 'relaxing'] },
  { id: 'M1', who: 'male', like: 'upbeat, self-assured', moods: ['energetic', 'upbeat', 'lively', 'happy', 'fun', 'young', 'charming', 'excited', 'cheerful'] },
  { id: 'M2', who: 'male', like: 'deep, calm, serious', moods: ['deep', 'serious', 'calm', 'documentary', 'trailer', 'epic', 'dramatic', 'mature'] },
  { id: 'M3', who: 'male', like: 'polished, commanding', moods: ['professional', 'commanding', 'confident', 'news', 'announcer', 'business', 'formal', 'bold'] },
  { id: 'M4', who: 'male', like: 'soft, friendly, youthful', moods: ['friendly', 'soft', 'gentle', 'kind', 'sweet', 'casual'] },
  { id: 'M5', who: 'male', like: 'warm, quiet storyteller', moods: ['warm', 'story', 'storyteller', 'soothing', 'bedtime', 'quiet', 'relaxing', 'documentary'] },
];
export function pickVoice({ lang = 'en', who, mood = '', id } = {}) {
  const l = String(lang).toLowerCase(), code = LANGS[l] ? l : Object.keys(LANGS).find(k => LANGS[k].toLowerCase() === l) || Object.keys(LANGS).find(k => l.startsWith(k + '-')); if (!code) return { error: `There is no made voice for "${lang}" here. The languages are: ${Object.values(LANGS).join(', ')}. For any other language, record the lines yourself (see references/voice.md) or make the film without a voice.` };
  if (id) { const v = VOICES.find(v => v.id === id.toUpperCase()); return v ? { ...v, lang: code, n: VOICES.indexOf(v) } : { error: `No voice called ${id}. There are ${VOICES.map(v => v.id).join(', ')}.` }; }
  const w = /^(m|male|man|boy|masculine)/i.test(who || '') ? 'male' : 'female', words = String(mood).toLowerCase().split(/[^a-z]+/).filter(Boolean), score = v => words.reduce((s, m) => s + (v.moods.some(x => x.startsWith(m) || m.startsWith(x)) ? 1 : 0), 0);
  const list = VOICES.filter(v => v.who === w), best = list.slice().sort((a, b) => score(b) - score(a))[0], v = score(best) ? best : list[w === 'male' ? 4 : 1]; return { ...v, lang: code, n: VOICES.indexOf(v), guessed: !score(best) };
}
export const MODEL = { name: 'sherpa-onnx-supertonic-3-tts-int8-2026-05-11', url: 'https://github.com/k2-fsa/sherpa-onnx/releases/download/tts-models/sherpa-onnx-supertonic-3-tts-int8-2026-05-11.tar.bz2', mb: 110 };
export const EAR = { name: 'sherpa-onnx-whisper-turbo', url: 'https://github.com/k2-fsa/sherpa-onnx/releases/download/asr-models/sherpa-onnx-whisper-turbo.tar.bz2', mb: 540 };
