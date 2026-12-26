<!-- Copie de content/skills/free-media/SKILL.md, faite par scripts/sync_media.py -->
# Media for a video, free first

Checked on 26 December 2026. Free limits move: trust what the site shows on the day, and tell the user if it differs.

## Choose once, in this order

1. **What the user already has**: their footage, photos, screenshots, sound pack, and the generator they use, whatever it is (Midjourney, Krea, Freepik, Leonardo, Runway, ComfyUI on their computer, an API, another connector). If they name one, use it and stop looking.
2. **Free generators**: Google Flow, then ChatGPT.
3. **Free banks**: stock images and clips, public domain sounds.
4. **Paid tools**: Higgsfield or another, only if it is connected or the user asks. Give the total cost in credits before the first generation and wait for a yes.

Ask at most one question, and only when images are really needed: *"Do you have an image generator you like? If not, I use Google Flow, it is free."* With Infoprodia connected, save the answer with `remember` (type `brand`, field `generator`) so nobody asks again.

Without any generator the video still gets made: text, shapes and icons drawn in code, the image bank of the skill, or stock.

## Images

### The prompt list (same for every tool)

Write all prompts first, in English, numbered, each with a short file name:

```
01_cable | a thick steel cable snapping under tension, sparks, subject on the right, empty dark space on the left
02_train | ...
```

Add one common style line at the top, the ratio (9:16 for Reels, TikTok and Shorts, 16:9 for YouTube) and: *no text, no logo, no watermark*. One subject per image, readable in half a second, with empty space where the text will sit. No real person's face, no brand, no film or game character.

How many: 8 to 14 for a short, 15 to 30 for a 10-minute video.

### Google Flow (free)

- `https://labs.google/fx/tools/flow`, with any Google account, 18 or over.
- Images cost 0 credits. Without a paid plan: 20 Nano Banana 3 images a day in 1K, plus 400 a day with Nano Banana 2.1 and 2 Lite, and 200 upscales to 2K. The counter resets 24 hours after the first image ([Google's page](https://support.google.com/flow/answer/16729550)).
- Video is separate: about 50 free credits a day, clips of 10 s at most in 720p, sometimes paused at busy hours.

**If you can drive the user's browser:**

1. Open Flow. The address changes to `flow.google.com`: read the tab again before going on.
2. "New project". The agent chat is on the right.
3. Gear at the top of the chat, default image settings: Nano Banana 3, the right ratio, x1. 1K without a paid plan, 2K with one. Back to the chat with the arrow.
4. Send one message with the whole list: *"Generate 12 separate images now, one image per prompt, Nano Banana 3, 9:16 vertical, 1 result each, images only, no video. Common style for all: [style]. Prompts: (1) … (2) … (12) …"*. Twelve images take about a minute.
5. Look at them. Redo only the bad ones (hands, stray text, faces).
6. Download them with the script at the end of this page, or image by image.
7. Read them from the Downloads folder if you have access to the computer; otherwise ask the user to drop them in the chat.

**If you cannot:** give the user that single message to paste in Flow, the two settings (model, ratio), and ask for the images back in a zip. Match each file to its prompt by looking at it.

### ChatGPT (free with a limit)

- Free accounts get a limited number of images a day; OpenAI publishes no figure. Paid plans get more.
- One image per message, about 45 seconds each: *"Create one image, 9:16 vertical, …"*. Good to top up, long for a full set.
- You are ChatGPT? Generate them yourself, one after the other.

### The user's own generator

- **A connector in this chat**: use it. Read its cost first.
- **A website**: give the numbered list and the settings to paste, get the files back.
- **On their computer** (ComfyUI, Draw Things, Fooocus…): same list as a text file, one prompt per line. Free and unlimited with a good graphics card; check that the model's licence allows commercial use.
- **An API**: the key stays in an environment variable. Never ask for it in the chat, never write it in a file you deliver.

What you need back: jpg, png or webp, 1080 px wide at least in 9:16, 1920 px in 16:9, named like the list.

### Higgsfield (paid, credits)

Connector: `https://mcp.higgsfield.ai/mcp`. Account: https://pim.ms/higgsfliedAI (affiliate link). Check the balance, estimate the whole batch, announce the total, then generate. Best use: realistic video shots that Flow's free allowance does not cover.

## Video clips

1. **A still image moved in code**: slow zoom, drift, parallax between a cut-out subject and its background, light flicker. Free, and enough for most cuts of 1 to 3 seconds.
2. **Free stock**: [Pexels](https://www.pexels.com/videos/), [Pixabay](https://pixabay.com/videos/), [Mixkit](https://mixkit.co/free-stock-video/). Commercial use is allowed inside a video, not resale of the file alone. Mixkit marks some clips as restricted: read the label.
3. **Flow's free daily credits** for the one or two shots that need real movement.
4. **A paid generator** for a film where every shot is generated.

Archive and science: [NASA](https://images.nasa.gov/) (mostly free of rights, not its logos) and [Wikimedia Commons](https://commons.wikimedia.org/) (licence written on each file, credit when it asks for it).

## Sounds

1. The sounds shipped with the editing skill.
2. The `sound-bank` skill: 508 sounds, 320 of them public domain, with a search script.
3. Straight from GitHub, no account: `git clone --depth 1 https://github.com/wyzowl/sfx-kit` (320 sounds for video, CC0). For apps and interfaces: https://github.com/romainsimon/uisfx (sounds in CC0).
4. [Kenney](https://kenney.nl/assets/interface-sounds) (CC0) and [Pixabay](https://pixabay.com/sound-effects/).
5. Simple sounds made in code.

Avoid sounds from films, games, memes and paid libraries (Artlist, Epidemic): the user could get a claim.

## Voice and music

- **Voice**: the user's own is the best one. Free synthetic voices: Kokoro (open model, Apache 2.0, runs on a normal computer), or a voice tool already in the session.
- **Music**: none by default in these edits. If the user wants some: their track, [Pixabay Music](https://pixabay.com/music/) or the YouTube Audio Library.

## Before you deliver

- Tell the user what was used and where it comes from: tool, bank, credits spent (0 when it is 0).
- Say if an image or a voice is made with AI when the platform asks for it (TikTok, Instagram and YouTube have a label for realistic content).
- Never open several accounts to get around a free limit, never pass a "prove you are human" check for the user without their yes, never type their password. If a site asks for one of these, stop and tell them.
- Images left in their Downloads folder: say how many, delete nothing.

## Download script for Flow

For an AI that can run JavaScript in the page. It clicks "Download" once per image while scrolling. Set `TEST=true` to count without downloading. If the answer says `done:false`, run it again. Chrome may ask the user once to allow several downloads.

```js
const TEST=false, wait=ms=>new Promise(r=>setTimeout(r,ms)), txt=e=>(e.innerText||'').replace(/\s+/g,' ').trim();
const box=[...document.querySelectorAll('*')].filter(e=>e.scrollHeight>e.clientHeight+300&&e.clientHeight>300&&/auto|scroll/.test(getComputedStyle(e).overflowY)&&e.getBoundingClientRect().left<400).sort((a,b)=>b.scrollHeight-a.scrollHeight)[0];
const seen=window.__seen=window.__seen||new Set(), got=[], t0=performance.now(); let done=false;
if(box){box.scrollTop=0;await wait(600)}
for(let g=0;g<40&&performance.now()-t0<38000;g++){
  for(const b of [...document.querySelectorAll('button')].filter(x=>/^(download)?\s*(Download|Télécharger|Descargar|Herunterladen|Scarica|Baixar)/i.test((x.getAttribute('aria-label')||x.textContent).trim()))){
    const r=b.getBoundingClientRect(); if(!r.width||r.left<400||r.left>innerWidth*.83||r.top<60||r.top>innerHeight-20)continue;
    let p=b,t=''; for(let k=0;k<10&&p;k++){p=p.parentElement;const s=p?txt(p):'';if(s.length>60){t=s;break}}
    const key=t.replace(/\b(delete|undo|redo|reply|download|favorite|more_vert|edit|share|Télécharger|Descargar)\b/gi,' ').replace(/\s+/g,' ').trim().toLowerCase().slice(0,60);
    if(!key||seen.has(key))continue; seen.add(key); if(!TEST){b.click();await wait(1300)} got.push(key.slice(0,40));
  }
  if(!box||box.scrollTop+box.clientHeight>=box.scrollHeight-5){done=true;break}
  box.scrollTop+=450;await wait(700);
}
JSON.stringify({n:got.length,done,got})
```
