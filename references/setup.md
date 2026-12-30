# Where it runs, and what to do when something is missing

`setup.mjs` makes the work folder, `check.mjs` tells what works. Neither changes anything outside the work folder. Tested means: a film was made there from start to end by the people who wrote this. Untested means it should work by its documentation, and you are the first to try; say so to the person.

| Place | State | Notes |
|---|---|---|
| Linux (Ubuntu 24, no graphics chip), Node 22 | tested | about 1 s per full-size picture on 4 processors with Mesa installed, about 5 s without |
| Claude Code on a Mac or Windows computer | untested | drawing goes through the graphics chip (Metal, Direct3D), so it should be many times faster. Needs Node 22+ and ffmpeg |
| Claude Code in the cloud | untested as such | same system as the tested one; run the apt line below once |
| Claude apps (web, desktop, phone) with code execution on | untested | downloads may be limited, see below; commands may not run long, so use `minutes=4` and repeat |
| The web page made by `page.mjs`, in Chrome, Edge or Safari on a computer | untested in a browser | the file format it writes was tested, the drawing code is the same |

## What is needed

- Node 22 or newer, and the npm registry (registry.npmjs.org) for five packages, about 200 MB
- one program part of the drawing layer `gl`, which npm fetches from GitHub releases while installing
- ffmpeg with libx264. If there is none: `python3 -m pip install imageio-ffmpeg` brings one along, and the scripts find it by themselves
- for the made voice, once: a model of about 110 MB from GitHub releases; for the speech check, once: about 540 MB
- 2 to 4 GB of free space for a full-size film

On Linux without a graphics chip, this makes drawing about five times faster (as administrator):

```bash
apt-get update && apt-get install -y libegl1 libgles2 libegl-mesa0 libgl1 libopengl0 libx11-6 libxi6 libxext6
```

## When a download is blocked

GitHub releases are served from `release-assets.githubusercontent.com` (older ones from `objects.githubusercontent.com`), and a network that allows github.com may still block those. In the Claude apps the person can change this: Settings > Capabilities, the network access setting under code execution: add `github.com` and `release-assets.githubusercontent.com` to the allowed domains, or allow all, then start a new chat. In a team or company account an administrator may have to do it. Do not look for another place to download from; tell them which site is needed and why.

Until then:

- **No drawing layer:** build the film anyway and hand over the web page: `node scripts/page.mjs films/my-idea`. The person opens it in Chrome, Edge or Safari on their computer, watches, and presses "Save as MP4". It needs only npm. You cannot look at pictures yourself then, so say that, keep to the starters' cameras and places more closely, and ask for a screenshot of anything that looks wrong.
- **No voice model:** use their own recording (`references/voice.md`), or make the film with words on screen only.
- **npm is blocked too:** nothing here can work. Say so at once.

## The quickest way to the full size without a graphics chip

Make and check the small draft here (a fifth of the time), then offer both: draw the full size here, or `node scripts/page.mjs films/my-idea`, one web page of a few megabytes that draws and saves the full-size film on the person's own computer, usually in minutes. The film is the same. Tell them that the page needs Chrome, Edge or Safari on a computer, not a phone.

## When commands may not run long

`film.mjs ... minutes=4` stops in time and leaves exit code 3 while pictures are missing. Run the same line again until it says that everything is drawn. In a shell that allows it, run it in the background with its output in a file and read the file now and then. Pieces are kept in `films/<name>/draw/`.

## Troubles

- *"A material was refused by the graphics layer"*: a mistake in GLSL you wrote in a hook; the message shows the line. Browsers would refuse it too.
- *Everything is black*: the lamps come on with `glow`; is it still 0? Is the camera inside something? Try `without=grade,air,blur`.
- *Out of memory*: `size=small`, fewer copies in the crowd, or `shadow` 1024.
- *Colors look flat*: `grade` and `steel` are still 0 at that moment.
