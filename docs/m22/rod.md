# The rod: its line, its cast, and what you do with the fish (M22, stream ROD)

Three things asked for: with a fish on, the line "continues straight up past the bend to where the straight pole would have been"; how
a pole looks as it's cast, "does it bend oddly, does it whip oddly"; and a few more animations for when a fish is caught.

## 1. The line past the bend

**Found.** On another player's copy of you, or yours of them. Their blank was bent in the shader, but their line was drawn from the
tip of a *straight* rod: up to 1.02 m off in the air with a big fish on, every rod and reel, any tier. Your own rod's line, the ones in
the holders, and the strand through the guides were right (looked at on low, mid and high; the strand's in the blank's own mesh).

**Fixed.** `FishingRod.bowRod` bends a rod's mesh and says where its line leaves it, at its last guide. Yours, theirs and the holders'
all use it, so there's nowhere else to draw a line from. Another player's rod moved out of `Together._place` into
`together/TheirRod.js`, where it can be tested. Their fly line, black against the sky, has the glow yours has.

`test/rod-line.mjs`: 19 rod and reel pairs, four bends, four directions: the strand's within a tenth of a millimetre of every guide, the line in
the air within a tenth of a millimetre of the last one, in your hands, in theirs, in a holder.

## 2. The cast

**How it was looked at.** The game's clock stepped by hand, every kind of rod, low, half and full power, from the side, in first person
and as another player's copy, and under Node at 20, 60 and 144 frames a second.

**What was odd, before:**

| | |
|---|---|
| Nothing for 0.06 s, then the rod thrown forward at its fastest in one frame | its tip at 52 to 125 m/s at 60 frames a second, 93 to 171 at 144 |
| The line left (0.1 s) while the blank was still bending: deepest 0.02 to 0.03 s *after* | a loop thrown in the line behind the tip as the float left |
| With a reel on top (conventional, stand-up, chair) the blank bent *forward*, into the stroke | `bendDir` was eased between two opposite ways and could never get past the middle |
| Every rod swung the same: 25% of its length, 2.5 swings a second, back and forth four or five times over 0.9 s | |
| As it passed upright the reel jumped to the other side of the rod | the frame was rebuilt from "up" each time |
| Another player's rod went from over their shoulder to level in one frame, unbent, its line already out | |
| A bent blank grew longer, and its guides leaned out of square with it | a guess at the drop |
| No lure on the end of it, so nothing for it to be bending against | the float appeared as it left |

**What was fine:** how deep it bent and that it came to rest; the retrieve; the shape with a fish on; how far casts go.

**What a real cast does.** Løvoll and Borger's, filmed at 500 frames a second and tracked at 200: the butt speeds up to a peak, then
"a sequence of slowdowns while the bent rod unbends", the stop beginning 0.10 to 0.15 s before the rod's straight and lasting to about
0.05 s after; the rod's most bent just after the peak; the tip's fastest 0.01 to 0.02 s before it's straight; it goes past straight, most
about 0.05 s on; the line leaves at some 24 m/s. A fly rod's first swing is 2.65 a second (2 to 6 for the kind); rods 2.4 to 3.9 m long,
1.5 to 2.2 down to 0.9 to 1.4. No measured surf, boat or spinning cast was found, nor a measured damping: those are judgement, from these.

**Now** (`game/rigs/RodMotion.js`, no three.js, for your rod and everyone's):

- the stroke's one motion: speeding up evenly to 0.7 of the way, stopping, following through; started from wherever the rod is, as fast as it's
  going, so a quick tap is a flick of the wrist;
- the blank's a spring in two directions, thrown back by the stroke and pulled by its line and its own weight, stepped exactly, so it's the same at
  any frame rate;
- each rod its own (`ACTIONS`):

| | deepest, of its length | the line leaves | straight again after | past it by | still by |
|---|---|---|---|---|---|
| hand-me-down | 25% at 0.11 s | 0.125 s | 0.10 s | 36% of that | 0.50 s |
| 7 ft graphite | 21% at 0.10 | 0.115 | 0.08 | 34% | 0.40 |
| 9 ft surf | 20% at 0.125 | 0.135 | 0.11 | 30% | 0.56 |
| stand-up | 10% at 0.11 | 0.13 | 0.10 | 25% | 0.37 |
| chair | 8% at 0.125 | 0.14 | 0.13 | 21% | 0.43 |

- the tip peaks at 21 to 33 m/s; the curve keeps its length (within 0.03%) and its guides square to it (`rigs/RodBend.js`, the shader's and
  the CPU's side by side);
- the float hangs on 38 cm of line from the tip as you draw back, trails it through the stroke, and leaves from there;
- the fly rod speeds up to its stop and is most bent there; it eased off from half way and was straightening before it had stopped;
- another player's rod plays the whole stroke from when their pose says they've let go.

**What didn't change.** Where a cast lands: within 0.2 m of before with a reel underneath; 0.8 m further at most with one on top (those bent the wrong
way, so they left low). It's reckoned from where the old tip was (`CAST_FROM`), and the float's drawn from the real one into it over 0.35 s.
The line leaves 0.115 to 0.14 s after you let go (0.09 before, 0.1 in practice at 60 frames a second).

`test/rod-motion.mjs`. The old spring's test in `test/game-logic.mjs` went with the spring.

## 3. Catching a fish

Six more of the Rocketbox library's own clips (MIT), men's and women's, cut to 2 to 5 seconds: `tools/characters/gestures.sh` bakes and packs them in one
file, `gestures.glb`, that all four islanders play (their skeletons differ only in size): **530 KB, 252 KB on the wire**.

| the catch (`game/CatchCheer.js`) | what they do |
|---|---|
| ordinary | a fist shaken, or a longer pump (a woman's: a whistle, and an arm up) |
| a trophy, or an island record | both arms up, or the cheer there was |
| tiny (under 18 cm, or as small as its kind comes and under 45) | a laugh |
| protected | a wave, as it comes off the line |
| got away after 3 s or more | a shrug |
| someone else's trophy within 14 m | they clap; with a rod in their hands, shake a fist |

Never the same twice running where there are two. Nothing new's sent: it's worked out from the catch message and the pose (a fish on, then none and no
catch, got away), so it's the same on every screen, and an older game's player does it here too (`together/Cheers.js`).

**Did you ever see it yourself?** No. `V` only works at the helm, no figure of you is drawn but in the kayak, and the catch card covers the
view: alone, never. So now, as the card closes on a catch worth it (a first of its kind, a new best once you've had six of them, a trophy, an island or place record, a
slam), you're shown from in front for 3.4 s (`game/CatchMoment.js`): a small one held up in one hand by the jaw, a bigger one across both, one over 16 kg or
1.25 m not held at all but cheered, one let go waved off. Any key, button or tap ends it, and does what it always does. Ashore and on deck; not in the kayak's
seat, the fighting chair or the water.

It costs, while it's on, about ten draws and 40,000 triangles on low (your figure and the fish). Its shaders are any other player's, readied
while the card's up, after the start.

## Checked

In the game on the GPU, low, mid and high for the rods; the moment on low (ashore) and mid (ashore and on the lobster boat's deck); two
real games (`tools/two-players/cheers.mjs`, low): the cast, a fish on, and each of the gestures but the clap, which wants a third player (`test/catch-cheer.mjs`
has it).

**Not checked:** a jump with the new spring by eye (the load and the surges were); SwiftShader's own frame rate and script memory with the moment; a phone; three real players.

## Sources

- G. Løvoll and J. Borger, "The Rod & The Cast": <https://www.sexyloops.com/articles/rodcast.shtml> (read; its tables are pictures)
- US 6,092,324 and 6,360,475, "Damped fishing rod" (a fly rod's first swings): <https://image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/6092324>
- EP 1595448 (resonance against length): <https://data.epo.org/gpi/EP1595448A1>, from the search's extract, not read whole
- Microsoft Rocketbox: <https://github.com/microsoft/Microsoft-Rocketbox> (MIT)
