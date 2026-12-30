# Idea to 3D reel

Type one sentence. Get a finished vertical video, drawn in 3D by code, with a spoken voice, captions, a cover picture and a text for the post.

> Make a 40 second reel that explains how to brew better coffee. Hindi, a woman, charming.

> Make a reel where a plain box turns into a lighthouse in a storm.

You need no footage, no 3D program and no account besides Claude. Leave things out and Claude chooses, tells you what it chose, and changes it when you say so.

## Add it to Claude

**In the Claude app or on claude.ai** (any plan, with code execution turned on)
1. Download [idea-to-3d-reel.skill](https://github.com/abhishek2409/idea-to-3d-reel/raw/main/download/idea-to-3d-reel.skill). It is in the folder `download` of this repository.
2. Open the place where you manage skills: Customize, then Skills, then **+**, then **Upload a skill**. Choose the file. If the app only takes a `.zip`, change the ending of the name from `.skill` to `.zip`; it is the same file.
3. The skill fetches its drawing part and its voice from GitHub. If network access for code is limited, add `github.com` and `release-assets.githubusercontent.com` under Settings, Capabilities. In a company account your administrator may have to do that.
4. Start a new chat and type your idea.

**In Claude Code**
1. Put it where Claude Code looks for skills:
   ```
   git clone https://github.com/abhishek2409/idea-to-3d-reel ~/.claude/skills/idea-to-3d-reel
   ```
2. Have Node 22 or newer (nodejs.org) and ffmpeg.
3. Type your idea.

## What you can say

| | For example | If you leave it out |
|---|---|---|
| Idea | "how to repair a bike tire" | this one is needed |
| Language | English, Hindi, Spanish, Arabic, Japanese... 31 in all | the language you write in |
| Voice | a woman, charming; a man, deep and calm; my own recording; none | friendly, or none when nothing is explained |
| Length | 20 seconds, one minute | 15 to 60 seconds, by the idea |
| Look | rainy night street, bright studio, wooden desk | what suits the idea |

Hindi and English voices were tried out. The other 29 languages come from the voice's makers and were not checked yet. For a language that is not among the 31, such as Bengali, Tamil, Urdu or Chinese, Claude says so and offers your own recording, another language or words on the screen.

## Good to know

- **It takes a while.** Without a graphics chip, as in the Claude apps, a 30 second film can need 15 minutes to an hour of drawing. Claude shows you a small draft first. It can also hand you a web page that draws the full-size film on your own computer, which is usually much quicker.
- **Listen before you post.** Claude cannot hear. It checks the voice with a speech recognizer, but your ears decide.
- **Say that the voice is made with AI.** The film does it for you in its last seconds or in the caption. The license of the voice asks for it, and some apps want you to switch on their AI label as well.
- **Music** is not in the file. Add a song in Instagram, TikTok or YouTube when you post, where it is licensed.
- It will not copy known characters, brands or real people, and it will not promise your viewers money or miracles.
- **Where it was tried:** on a Linux computer in the cloud, from the first sentence to the finished file. Macs, Windows, the Claude apps and the "draw it in my browser" page should work and still wait for their first try.

## What is inside

`SKILL.md` is what Claude reads. `references/` explains modeling, light, film and voice. `engine/` draws, `scripts/` do the work, `starters/` holds two finished little films to begin from, `assets/fonts/` the fonts. Who made the parts, and under which licenses, is in `THIRD-PARTY.md`.

## License

MIT, see `LICENSE`: use it, change it and share it, and keep the license text with it. The fonts, the voice and the other parts made by others keep their own licenses, listed in `THIRD-PARTY.md`. This license asks nothing of the films you make; the voice's license does ask you to say that the voice is made with AI.
