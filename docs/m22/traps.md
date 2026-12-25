# M22: the traps

Requests 1, 2, 4 and 5 of [M22.md](../M22.md): buoys you can see, bait you can find and check, a bottom mode to find where to set a trap, and traps that a hurricane doesn't take.

## Traps through a hurricane (5)

- **A trap stays where it was set** (`Traps.settle`): none lost, none moved, its mark and its bottom kept. M16's 'lost', 'ashore', 'deep' and 'moved' are gone, and so are what they were taken from: Irma's lost traps, and the drag.
- **What a storm still does.** It reaches a share of them by category and depth, `touchedBy`, as before. One it reaches is knocked open: what was in it got out, and its soak starts again from the eye. Half of those (`STORM.buoy`, judgement) have the warp chafed through and the buoy gone. That's 38% of buoys at 5 m in a Category 3, 23% in a Category 1, and 19% at 30 m in a 3. You dive on it at its mark and tie on another, as before.
- **Its bait.** One with bait left when it was reached goes on with it. One whose bait was used up isn't baited again by its soak starting over.
- **Every hurricane was a Category 4 to the traps.** `lastHurricane` gave no category and no speed, so `categoryOf` read NaN and fell through to 4. It gives `cat` now. The island has 1s, 2s and 3s.
- **What an older save counts as lost** is back on her deck (`cleanTraps`: `lost` is read into `back`, only for the telling), told of once by Marta. Her $70 replacement had nothing left to sell and is gone (`TRAP_PRICE`, `buyNew`, the shop's row). A trap an older storm dragged gets its mark where it lies, the first look after loading.
- **Marks.** A trap's mark has room of its own, besides your 40, and can't be taken off while the trap's there: with its buoy gone it's the only way to it. Over one whose buoy's gone you're told so.
- **Marta's note** waits for any other note or panel to close: two seconds after coming back, the traps' note used to replace the one about your boat before it could be read.
- Reach: with no fins, 50 s of breath and 1.5 m/s get to 36.6 m (the warp's most) and back with nothing over. With the $80 fins there's room.

## Buoys seen from the helm (1)

Measured at the lobster boat's helm (her eye 1.8 to 2.1 m up) on a GTX 1080, her hull hidden, a buoy at each distance: a frame with it and one without, twelve moments 0.6 s apart. "Seen" is 3 pixels or more changed by over 60 of 441 (RGB distance). 1280 x 720 at full resolution, 70° of view.

| | 60 m | 100 m | 150 m | 200 m | 300 m | 400 m | 500 m |
|---|---|---|---|---|---|---|---|
| Its height on the screen, before | 3.1 px | 1.9 | 1.3 | 0.9 | 0.6 | 0.5 | |
| High, fair, before | 12/12 | 9/12 | 0 | 0 | 0 | 0 | not drawn |
| High, blustery, before | 9/12 | 4/12 | 0 | 0 | 0 | 0 | not drawn |
| High, grey at 5 pm, before | 12/12 | 10/12 | 1/12 | 0 | 0 | 0 | not drawn |
| Mid, blustery, before | 10/12 | 7/12 | 2/12 | 0 | 0 | not drawn | not drawn |
| Low, fair, before | 12/12 | 11/12 | 6/12 | 0 | not drawn | not drawn | not drawn |
| Low, blustery, before | 12/12 | 7/12 | 5/12 | 0 | not drawn | not drawn | not drawn |
| Phone (844 x 390 at 2x, low), fair, before | 12/12 | 12/12 | 10/12 | 1/12 | not drawn | not drawn | not drawn |
| **After: all of these** | 10 to 12 | 12/12 | 12/12 | 12/12 | 12/12 | 12/12 | 11 or 12, but low |

So one was made out to about 100 m on a fair day, 60 to 80 m in a blow, and it was the screen that lost it: a real 43 cm float is 5 minutes of arc at 300 m, five times what an eye needs, and under a pixel here.

- **Never drawn under 5 CSS pixels across** (yours; 4 anyone else's), and never over 7 times its size (`Traps.buoyGrown`, judgement after looking), as the flares are held to a least size. True to 2% inside 20 m, so its band's as it was up close.
- **Drawn further:** low 450 m (240), mid 550 (360), high 650 (460). The same draw call and geometry: up to 16 at 126 triangles.
- With more than 16 about, all of yours are drawn and the others' furthest aren't.

## Trap bait (2)

Walked as a new owner, by its own keys, at 1280 x 720 and on a phone's screen.

| Where | Before | Now |
|---|---|---|
| Buying traps at Marta's | nothing of bait | "Joe sells the bait for them" on the row |
| With traps and none | nothing until one was set | a tip, once; the toast as they come aboard |
| Joe's stand | the last row under the frozen bait and ice | first, under "For your lobster traps", with "You've bait for 12 traps: all 8 once, and 4 over" |
| His night box | ice only | trap bait too, on trust: traps are worked before he opens |
| The hauler's prompt | "Set a trap ... none baited ... B bait a trap" | "Set a baited trap" or "Set a trap unbaited", and "B bait a trap (3 left)", or "no bait: Joe sells it" |
| Set | said only if unbaited, and the buoy's own word came over it at once | "Trap 5 set, baited" or "no bait in it", kept up |
| Going down | nothing | "Going down, baited" |
| Its buoy, and gaffing it | nights down | nights down, and baited, no bait in it, or its bait's used up |
| Your chart | "Trap 5" and the day | the same as its buoy, and if that's gone |

A buoy's word was kept by where the buoy lay, which shifts with the tide, so it was said again and again while you were near one, over everything else. It's kept by the trap now.

## The bottom mode (4)

- **U** aboard the lobster boat, or the actions wheel ("Bottom mode"): the wheel is a gamepad's way and a phone's, as for the plotter's range. She comes with it. Off to start with; a tip, once, when you're out with traps.
- **On her dash** in place of the depth, and on **a screen of its own** over the view, bottom left (a phone's, up in the left corner, where the deep finder's goes: that one gives way). At her wheel, looking at her dash, only the dash, except on low and on a phone, where it's too small to read.
- **It can't disagree with the prompt.** Both read `TrapWork.under()`: the ground under where a trap goes over her rail, looked up once a frame through `Traps.bottomAt`. Riding aboard with her owner it's hers, the same. With the mode on, the prompt names the ground past 12 m with no fish finder.
- **The picture** (`world/boat/BottomScan.js`): a column each 1.5 m she runs, 160 of them (790 ft), not one a ping: it's to scale along her track, and an edge she's crossed stays on it while she lies there. Hard ground is a bright thick return with its tail, sand thin and smooth, grass a fuzz, coral jagged (how each looks: judgement, after down-imaging screens). A ribbon along the foot, a line and a name where it changed.
- **Ridges.** It shows the relief there is, never less than 3 m of it, not from the surface down: a 2 ft ledge at 66 ft is 11% of the picture, where the sounder's is 2%.
- It's the ground the game fishes by, not the scanned rocks on it.
- **Cost:** 2 to 4 µs a look, once a frame while it's on and once each 1.5 m while it isn't; 0.5 to 0.6 ms to draw the screen again, each 1.5 m she runs. No new material, texture or program.

## Checked

- `test/traps.mjs`: 1,200 hurricanes over categories 1 to 3 (4's share alone: none comes here), five depths and 60 seeds, each through the save: as many traps, places, marks and bottoms after as before. Set, storm, note, dive, tie on, haul, in one go. Old saves.
- `test/bottom-scan.mjs`: at 640 places, the reef's edge crossed among them, the screen's words, its newest column and the prompt are all `bottomAt`'s. The sea floor there is made up round the real reef; in the real game it was looked at on one run from the pier over sand, grass and hard bottom to the reef's edge.
- Seen on the graphics card: high, mid and low, and a phone's size.

- In the real game, on the graphics card: an old save's two told of; five traps set, a hurricane let by (the clock put on four days), two buoys gone, Marta's note, every place and mark as it was, and one dived on and another buoy tied on by E.
- Two players: `tools/two-players/buoys.mjs` and `crew.mjs traps`, both passing.

Not checked: a real phone or gamepad (a phone's screen and taps, in a browser), and the bottom mode aboard someone else's boat in two real games (it reads the same place the deckhand's prompt does, which `crew.mjs` has).
