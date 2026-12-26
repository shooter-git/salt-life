# M22: the windward wreck's dive

Request 10 of [M22.md](../M22.md): her hull, the light on her, her fish, and what the speargun tells you. All of it is code; nothing was added to the download.

## What was found

Dived on a graphics card at high, mid and low, at 10:00, 17:30 and 22:00.

- **On high, every view with the wreck in it was black, all of it.** Her slivers' normals and her bump's collapsed footprints gave NaN, which the bloom spread over the frame. Released on its own as v2.10.1.
- **You couldn't tell which end you were at.** Her stern was a flat slab with no propeller or rudder, her break a dark tangle, and from 20 m off she was a box.
- **A spear and the drawn steel disagreed on 69% of rays** about her: 51% stopped in open water, 18% went through visible plate (`tools/wreck/rays.mjs`, 47,868 rays). Some of those start inside her boxes, where a diver couldn't be then, so for a diver outside it was less than that. Three causes: her colliders were five-metre boxes; her decks were stamped into the reef's height field, which is solid all the way down; and her holes were cut by a noise hash whose answer depends on how each card rounds.
- **At night there was a light (L), and nothing said so.** Its red was gone within a few metres.
- **Drawing back a band threw an error** and lost the frame, silently: it asked a looping sound for a slice. Fixed here (`SoundScape._shot`).

## What changed

**The hull stops what meets it exactly where it's drawn.** `WreckHoles.js` is one hole test, in the shader and on the CPU, hashed on whole numbers so every card agrees; a hole no longer opens and shuts with the tide. `WreckSteel.js` is her real triangles in a box tree. The reef's worker packs it with the layout, so it's held only near the reef. The shaft, the sights and the diver all use it. Her decks are out of the height field, so she can be swum into. Boats still meet the boxes.

**Her landmarks.** The bow: a raked stem, hawse pipes, her anchor housed to starboard, her name (Mary Joseph, as the chart has it). The break: ribs standing out past the torn plating. The stern: a counter, propeller, rudder, name, and most of a funnel just under the sea. Openings in both sides, a hatch aft, and a bulkhead with a doorway. Between them a debris field, laid on the reef's real ground by its worker, and her port anchor's chain: from her bow down to the anchor off her stern, so following it takes you to one end or the other.

**Growth and light.** Growth goes by which way she faces: silt and turf on top, crusts and sponges on her sides, dark with cup corals underneath, thicker the deeper. The reef's own sponges and fans settle on her steel (about 420, from 123). Her light goes down through the sea as the reef's does, and a side the sun isn't on is lit by the water about it. Your own light isn't dimmed by depth, so it brings her colours out.

**At night.** The flashlight comes on by itself when you dive after dark, whiter and wider, turned down close to a wall, and goes off once you're out. L still works, and one you've turned off stays off (`DiveLight.js`). Glow sticks on her: one at her bow, two at the break, three at her stern, told of once.

**Her fish** (`WreckLife.js`) each have a loop round her and through her. They hold alongside with their heads to the tide, go round now and then, and go to cover inside her when a diver's too fast or too near, the way that isn't past the diver. They come out once it's quiet. A slow stalker gets within about 2.1 m of a black grouper, 2.3 m of a mangrove snapper and 3.2 m of a mutton; one kicking hard, 6.2, 7.2 and 8.5 m. The rest of the reef's fish go round her.

**The speargun.** The sights are a shape for each state, with words under it: close, in reach, a long shot, too far, something in the way, not to be taken (`SpearSights.js`). A miss says why when you couldn't tell: what stopped it, how far short it fell, or that the fish moved. Steel, rock and sand each have their own sound and puff (`fx/Puffs.js`). A glance and a fish that tears off are told apart from a hit.

## Figures

| | Before | After |
|---|---|---|
| Rays that disagree with what's drawn | 69.1% of 47,868 | 0.01% of 56,175 |
| Her triangles | 20,378 | 33,216 (9,888 of them the debris) |
| Her draws | 3 | 3 |
| Low, the most of four views: draws, triangles | 79, 169k | 82, 170k |
| Mid | 132, 455k | 135, 453k |
| High | 192, 847k | 194, 811k |
| Held in script memory near the reef | none | 1.7 MB (her steel) |
| Shader programs | | one more, the puff's, built after the start |

60 frames a second on the GTX 1080 on every tier, before and after. The wreck's fish take about 30 µs a frame in Node here.

Judgement, not sourced: every figure of the fish's paths and timings, the light's, the glow sticks', and the growth's. The current setting in over the reef on the flood and out on the ebb is the usual way over a reef crest, not a measurement here.

## How it was checked

- **Under Node:** `test/wreck.mjs` (the tree against every triangle tried in turn; a diver kicked at her 400 times), `test/wreck-fish.mjs` (every way clear of her steel, no fish in a plate, cover and coming out), and `test/spearfishing.mjs`: every protected kind, every kind that isn't for the spear and every undersized one, in the open and through a hole, from 0.9 to 6 m. The gun holds fire at each, and a shaft let go anyway never takes one.
- **On a graphics card:** `tools/wreck/rays.mjs`, against her drawn surface.
- **Played** (`tools/wreck/dive.mjs`) by the game's own keys and clicks, only the look steered for it: from the boat to her stern, a shot into her side, a fish stalked and taken, in at the break and out by an opening, and back. By day on high, at night on low.
- **Two players** (`tools/two-players/wreck.mjs`): one sees the other's gun, shaft and fish, and is told of the catch.

## What isn't

- **The sounds haven't been heard.** They're the recordings there were, sped up or slowed by reasoning. An ear should judge the steel's ring above all.
- **Not tried on a phone.** The hole test costs fewer noise look-ups than before, in whole numbers, which older phones are slower at.
- **Her shadow has no holes in it,** as before.
- **Sponges and fans on her don't stop a spear.**
- **Where a fish is at a moment isn't the same on two games,** as anywhere: only who they are and their ways.
