# The wait, and the laptop's frame rate (M22)

A player's Windows laptop (16 threads, integrated Radeon through Direct3D 11, Chrome, 2560 x 1319, mid) took 38 to 45 s to open and then ran at 16 to 20 frames a second. Measured on v2.13.1. What follows was found and measured on this desktop (GTX 1080, OpenGL); the laptop's own figures are still to be taken ([below](#to-measure-on-the-laptop)).

Nothing a player sees should differ but the wait and the smoothness.

## What was wrong

1. **The programs were made one at a time.** The load ended with `frame( 0 )`, "to place the camera, the LOD grids and the sky for the compile", and with a graphics card that frame was drawn. A first draw asks for each program and waits for it before the next. So 45 of the island's biggest were made on one core, one after another; `compileAsync`, which lets the driver make several at once, came after, for what was left.
2. **Many were made twice.** On mid, ten of them (the birds, the crabs, the village's wood, the debris, the reef, the fish...) were asked for before the sky's reflections existed. A lit material's text is written for the reflections there are, so they were made again at the first draw. On high, nearly all of them were: `compile` made them for the canvas, and high is drawn into the post chain's half-float buffer. Everything compiled ahead on high was thrown away, and what came later (the whale, the motes, the traders) was made again as it first came into view: a hitch.
3. **Everything else waited in line** behind the plants (4.5 s there), the rocks, the shore's field.
4. **The resolution's governor stopped itself.** See [The frame rate](#the-frame-rate).

## What's done

Each is a commit of its own.

- **Shaders**: asked for as soon as each part's made, none waited for until the end, none twice; the village's and the plants' texture bakes' programs first of all, right after the stage; the shadows' and the post chain's with the rest. The rod, the guns, the net and (when it's dry) the rain's are asked for last and not waited for. After the start, `useNewPrograms` no longer asks about programs someone else is still waiting for, which froze the page for one to three seconds.
- **The plants** are placed in a worker from the moment the village stands (`vegetation/ScatterJob.js`), with the grass's map.
- **The shore's field**, **the overhangs' and the sea caves' shapes** (near ones too, after the start): workers of their own.
- **The island** is inflated by the browser's own code (`core/Inflate.js`), not fflate's.
- **The order**: the sea and the boat before the rocks, the reef and its fish alongside the plants, so that what's in a worker is waited for with something to do.

A device that draws on its CPU (All the Spaces' checks) keeps the order it had, on one thread, but for one program less: ready at 4.0 to 7.0 s for main's 4.1 to 7.6 in four runs each by turns, and its script memory's high point over the 100 s after 122 to 132 MB for main's 123 to 127.

A bake of the plants was considered: 65,000 plants of eleven numbers and a 4 MB map come to several MB before the start, of the 10 allowed, and it'd be one more thing to bake at every change to the ground. The worker has no file, and costs only what's waited for at its end.

## Before and after, here

Ms to ready, the middle of three runs (and all three), 1280 x 720, `?gpupath`:

| | first visit (cold), before | after | a second (warm), before | after |
|---|---|---|---|---|
| low | 24,200 (22.8, 24.2, 24.7) | 13,000 (10.8, 13.0, 13.8) | 6,500 (6.3, 6.5, 7.4) | 4,100 (4.1, 4.1, 4.9) |
| mid | 31,300 (27.3, 31.3, 34.7) | 15,000 (13.0, 15.0, 15.6) | 8,200 (8.1, 8.2, 8.3) | 5,000 (4.8, 5.0, 5.1) |
| high | 41,900 (36.0, 41.9, 42.9) | 19,000 (18.5, 19.0, 19.5) | 11,000 (9.9, 11.0, 11.3) | 5,800 (5.3, 5.8, 6.5) |

Cold: the driver's shader cache off (`__GL_SHADER_DISK_CACHE=0`), as a first visit; warm: as a second. ANGLE's own cache is empty in both (a fresh profile). The machine had other work on it (a load of 5 to 16 on its 16 threads): the two builds ran in turn.

| | mid, before | after | high, before | after |
|---|---|---|---|---|
| programs asked for by ready | 106 | 98, 17 of them not waited for | 156 | 116, 18 not waited for |
| ...made for nothing, and made again | 10 | 0 | 37, and 32 more when they were first seen | 0 |
| longest freeze in the first 30 s, cold, two runs | 1.2, 0.9 s | 0.8, 0.7 s | 1.2, 0.9 s | 0.7, 0.4 s |
| time in frames over 60 ms in those 30 s | 2.4, 2.6 s | 2.5, 2.2 s | 3.8, 3.0 s | 2.2, 2.7 s |

(With the machine at a load of 37 the freeze was 3.1 s on mid and 2.2 on high before, and 0.8 and 0.5 after.)

### That nothing's changed

- Every plant's record and the grass's map, hashed: the same to the bit on low, mid and high.
- The rocks, the overhangs (far and near, their fields, the caves' light), the debris, the reef, every collider, the fish's schools, the shore's field and the ground's heights: the same.
- The programs in use 25 s after the start on mid: the same texts as before, but for the ten made for nothing, which are gone, and one small shadow program that isn't drawn with. (This caught one: the village's wood, hard parts and nets are lit in the cheaper way with a graphics card, only because the debris, which share them, used to be lit first. They still are.)
- Stills on each tier from the start of the boardwalk, both ways, and from over the beach.

### On the laptop

There, 10 to 16 s of the wait were the programs, made in turn; Direct3D's compiler takes far longer over one than OpenGL's, and Chrome gives it several threads. Now they have from about 7 s to the end of the rest to be made in. The plants' 5 s, the overhangs' 2, the shore's field's and most of the island's inflating are off the page's thread or gone. What's left on it comes to about 14 s of the 28 it was. If the longest program (the sea) is made by then: **ready at 15 to 20 s**, for 38 to 45. If it isn't, `part: shaders made` will say so, by coming well after `part: shaders asked for`.

## The first visit

Timed on the laptop, v2.18.0 (1920 x 1080, mid): a reload from the cache took 24.7 s, as expected. A first visit took 50 to 58, 27 to 29 of it waiting for Direct3D's compiler, and two or three seconds after the game opened nothing was drawn for 16.

### A compiler as slow as that one, here

`tools/slow-compiler.mjs`, loaded ahead of a tool as `on-gpu.mjs` is, makes a browser here wait as that one did. Each program takes a time by its length, fitted to 21 of the laptop's readings: they share six processors, none is held in a queue, and seven are far longer than their length (the sea 29 s on its own, each of the clouds' marches 17, each fish's 18 to 20). With the page's own thread seven times slower (`SLOW_CPU=7`), v2.18.0 gives the laptop's marks:

| s | the laptop | here, pretending |
|---|---|---|
| everything asked for | 23.6 | 19 to 20 |
| all made | 52.4 | 55 |
| ready | 57.1 (50.6 to 58.5) | 58 to 60 |
| the cover map in | 79.2 | 85 to 101 |

**What froze it is inferred, not proved.** The page's thread was idle through it, and a question that only asks (is this one made?) wasn't answered for 17.5 s, so the graphics process's one thread was held. By what:

- **The clouds' first draw** fits best, and the pretence does this as it comes. They were first drawn about twenty frames after the start, which is when it froze. One of their two marches takes 17 s to make, and it draws into two textures at once, for which Direct3D has a program made over again by the draw. The load itself, with a dozen long programs on their way for twenty seconds, wasn't held at all, though it asked the driver things all through.
- **Any long program being made** once frames are being drawn: the harsher, `SLOW_HOLD=1`. Everything here is built for this one too: nothing that takes more than 3 s is asked for after ready.

The fish's second variant and the avatar, made then as well, were waited for properly, but for one mistake: three's `compileAsync` looks at the program a material's drawn with *now*, and a fish's material in the world's light too was taken for made.

### What's changed

- **Shorter programs, the same picture.** A compiler told a loop's length may write its body out that many times. Told only that it depends on something, it can't:

  | | what was written out | operations, before | after | is it the same? |
  |---|---|---|---|---|
  | the clouds | the density, 13 times inside the march; and the march twice, for the view and the panorama | 5,500, twice | 2,000, once | to 1 in 10 million, four weathers, mid and high |
  | the sea | four swells, twelve boils, twelve whitecaps | 25,900 | 8,500 | to 1 in 255, as two frames of the old are |
  | the plants' leaves | a palm's bark, three times over for its bumps | 8,600 | 5,700 | the stills |
  | their picture, drawn once | thirty-two rosettes | 5,300 | 200 | but 0.2% of its bytes, along the leaves' edges |
  | the racks' and the stall's fish | every species' markings, forty-six | 8,800 | 4,100 | every species drawn both ways: at most two pixels |
  | everything lit | the lamps, eight times | | a tenth to a half less | the stills by night |

  (Operations: once everything's inlined and written out, counted from the source. This card's compiler, uncached, agrees where it can: the clouds 580 to 370 ms, the leaves 1,050 to 790, their picture 1,010 to 50, the fish 1,180 to 560. It doesn't write loops out, so it says nothing of the sea or the lamps.) The sea and the clouds draw no slower.
- **The longest asked for first**, before there's any ground, by stand-ins with the same text (`core/EarlyShaders.js`): the sea, the swimming fish, the leaves. The clouds with the sky, and drawn once, a few pixels, as soon as they're made, while the load has other things to do.
- **A landed fish has a skin of its own**, with its species' markings alone, asked for as it's hooked (`FishMaterial`'s `only`). The four programs with every species in them are gone; two are left, the racks' and the swimming fish's.
- **After ready, one at a time**, none long, and each used only a while after it says it's made (`core/Programs.js`, `test/programs.mjs`): the reef, the speargun, the diver's gear, the net, the rain, the wreck and the turtles (if you start far from them), the people. The rod comes with the load.

What opens is what there was: no plain sea or empty sky first. They were tried, and the long programs then went on being made after the start, which is what may freeze it.

### How long

A first visit, pretending, with the page at the laptop's pace, `tools/first-visit.mjs`: the first view's wait, and the longest hold in the 90 s after. It fails if anything holds the page over 0.1 s, or anything over 3 s is asked for after ready.

| ready, s; longest gap between frames after, s | the clouds' first draw holds it | anything long being made holds it |
|---|---|---|
| v2.18.0, mid by day | 60.3; **35.2** | 59.9; **35.1**, and one of 20.2 |
| now, low by day, by night | 26.8; under 0.25 | 26.4, 26.3; under 0.25 |
| mid by day, by night | 30.8; 0.30 | 30.6, 28.8; 0.33, 0.32 |
| high by day, by night | 29.0; 0.34 | 29.1, 29.1; 0.39, 0.33 |

(35 s and not the laptop's 16: the pretence has both the clouds' marches made over again, one after the other.)

A warm load is as it was or a little quicker (three runs in turn, middle): low 3.4 s to 3.3, mid 4.5 to 4.4, high 5.0 to 4.8. So is a device that draws on its CPU: 3.7 s to 3.4 (the shorter sea), its script memory's high point 119 to 127 MB for 120 to 134 (three runs each, over 100 s).

(Released as v2.18.1 on 2026-12-27. Not timed on the laptop yet: it was running some twenty times slower than usual that day, as it does now and then, and a first visit is only a first visit once.)

**On the laptop: ready at about 30 s for a first visit, and no freeze.** Its own thread has 23.6 s of the load to do before anything's drawn, so it can't be much under 25. The 30 s is as good a guess as the operations are a measure of Direct3D's time. If they're none at all, and only a program's length counts (`SLOW_LENGTH=1`), it's 56.8 s, much as it was, but still without a freeze.

### To measure there

One untouched first visit, in a new incognito window: ready, and the longest gap between frames in the minute after. Open the game and paste this into its console at once, while it loads; a minute after ready it prints both, and the marks:

```js
(()=>{let l=0,g=[];const f=()=>{const n=performance.now();if(l)g.push([l,n-l]);l=n;requestAnimationFrame(f)};f();const t=setInterval(()=>{const r=performance.getEntriesByName('load: ready')[0];if(!r||performance.now()<r.startTime+6e4)return;clearInterval(t);const w=g.filter(x=>x[0]>r.startTime-50).sort((a,b)=>b[1]-a[1]).slice(0,4).map(x=>`${(x[1]/1e3).toFixed(2)} s at +${((x[0]-r.startTime)/1e3).toFixed(1)}`);console.log(performance.getEntriesByType('mark').filter(m=>/^(load|part|world)/.test(m.name)).map(m=>Math.round(m.startTime)+' '+m.name).join('\n')+'\nready '+(r.startTime/1e3).toFixed(1)+' s; longest gaps: '+w.join(', '))},500)})()
```

- `part: shaders made` well after `part: shaders asked for`: a program's still too long. `__app.renderer.info.programs.filter(p=>!p.isReady()).map(p=>p.name)`, typed while it waits, says which.
- A gap of seconds two or three after ready: the clouds' first draw still costs what making them does.

## The frame rate

Drawing the world there at 2560 x 1319 on this card: 4 ms, and 1.2 ms more a megapixel (the canvas's four samples a pixel are a quarter of that; the sea 1.7 ms of the 8.4, everything else less). The processor's part is 6 to 12 ms here. An integrated card is 8 to 10 times slower: 50 to 60 ms, two thirds of it by the pixel. So pixels are what to give up, and the governor should have.

It did, and took them back. A screen shows a frame at its own beat, so frames of 44 ms and of 36 are both shown after 33 and 50 ms by turns. The SDK's `ResolutionGovernor` judged a step down by the slowest tenth of the frames: 50 before, 50 after. "It's not the pixels": back up, and not again for 10 s, then 20, then 40. In a simulation of a 60 Hz screen it stays at 100% or 85%, at 17 to 23 frames a second, which is what the laptop had.

`post/Pixels.js` judges by the mean, once enough pixels have gone to tell; steps as far as the frames are slow; and its least is a number of pixels (what 70% of a 1080-line screen has), so a 2560-wide screen can go to 55%. It starts at the same slowness as before, so a machine that kept up draws every pixel still.

| a slow card, frames a second (and the scale) | before | after |
|---|---|---|
| simulated, 55 ms a frame at 100% | 23 (0.85) | 30 (0.64) |
| simulated, 51 ms | 20 (1.00) | 30 (0.74) |
| the game here, a heavy pass over every pixel, 59 ms | 15 to 17 for 35 s, then 28 (0.70) | 25 in 10 s, then 30 to 33 (0.60 to 0.66) |
| the same, 90 ms | 14 (0.85) | 20 (0.55) |

On the laptop: about 30 frames a second at 60 to 70% of the way across.

## Low's triangles

Three streams found views over low's 300,000 that the checks never look at. From 13 places about the pier, the beach and the village, every 30 degrees, at noon:

| | before | after |
|---|---|---|
| views over 300,000 | 58 of 156 | none |
| the worst | 392,000 | 290,000 |
| the worst, every boat owned | 399,000 | 290,000 |

What they were: the sea caves on the far coast (55,000) and the wreck (23,000), behind the mountain; the village's wood and hard parts, 115,000 wherever you stood in it; and a third of the village and the debris in things under half a metre, drawn as far off as the houses. Now (`App.farSight`, `world/SmallThings.js`, `Village.js`' `chunkRanges`; ARCHITECTURE.md, What the mountain hides) the first two aren't drawn while the ground hides them, the village is in pieces each culled by itself, and what would be under 3 pixels across is left out. Up to 20 calls more, 118 at most of the 150. The palms, the trees and the rocks are as they were.

## To measure on the laptop

In the page's console, 15 s after it's opened, and standing where you start (it takes ten seconds, then copies what to send back):

```js
await(async()=>{const a=__app,m=performance.getEntriesByType('mark').filter(x=>/^(load|part|world)/.test(x.name)).map(x=>Math.round(x.startTime)+' '+x.name).join('\n');let n=0,t=performance.now(),s=[],l=t;await new Promise(r=>{const f=()=>{const w=performance.now();s.push(w-l);l=w;n++;w-t<10000?requestAnimationFrame(f):r()};requestAnimationFrame(f)});s.sort((x,y)=>x-y);const g=a.renderer.getContext(),e=g.getExtension('WEBGL_debug_renderer_info'),o=m+`\n${(n/10).toFixed(1)} fps, slowest tenth ${s[s.length*.9|0].toFixed(0)} ms, scale ${a.resolution.scale} of ${innerWidth}x${innerHeight}x${devicePixelRatio}, ${a.tier}, ${a.renderer.info.programs.length} programs, ${e?g.getParameter(e.UNMASKED_RENDERER_WEBGL):''}`;console.log(o);copy(o)})()
```

For a first visit's figures, open it once in a new incognito window; for a second's, load it again in the same one.

## Not done

- The ground's maps (1.9 s there), what's cut into the ground (1.5 s) and the village's building (1.4 s) are still on the page's thread. While the plants are being placed they cost nothing; past that they're next.
- The canvas's four samples a pixel can't be given up on mid once it's made: a quarter of the pixels' cost.
- Nothing's been timed on a phone.
- The code is 106 KB more to download (zipped), the workers' copies of what they run.
