# M22, stream ORDERS: telling a paid hand what to do

Request 3 of [M22.md](../M22.md#what-was-there-already-and-whats-to-do): a command menu for the sportfisher's mate, and a deckhand for the lobster boat, for trap work. Four orders: retrieve a buoy (the lobster boat), return to dock, head offshore so many nautical miles, go to one of your chart's marks.

## What a player gets

- **The hire.** Marta's Boat tab has a deckhand for the lobster boat beside the sportfisher's mate: nothing down, $160 for each day out, on your money or her tab. He's aboard while she's out, as the mate is.
- **O, aboard her,** opens Orders (a gamepad and a phone: the actions wheel's Orders). Each order with what it does, or greyed with why not. The arrows pick, change the miles or the mark, Enter does it; a gamepad's D-pad, A and B; a phone's buttons.
- **A line on the HUD,** top left: "Your deckhand · Heading offshore 0.8 NM", or what he's waiting on. On a phone it has "Call it off" under it.
- **Take the helm and it's off,** at once. Called off from the menu, he takes the way off her first.

### The four

| Order | What he does | Ends |
|---|---|---|
| Retrieve buoy | With one of your buoys within 14 m (45 ft) of the hauler, to starboard, and her way off her: swings a grapnel out past it, draws the buoy in alongside hand over hand, gaffs it aboard and runs the hauler | The trap's on her rail. What's in it is yours to gauge and keep; emptied, he stacks it if you're not standing there |
| Return to dock | By the way in HARBOUR's `approachOf` gives her berth, bow in, slowly, until her lines reach (`lieAt`); `Game.makeFast` works her in | Made fast. Past the wind he can manage her in, she's stopped off the pier, and he says so |
| Head offshore | The shortest way to deep open water (25 m, 260 m off anything shoal), then straight on out from the island's middle, until the miles are run | She stops, and anchors or drifts as when you leave her helm |
| Go to marker | To the mark, or as near as she can lie within 60 m. To a trap's mark, so its buoy lies 6 m off her starboard side, by the hauler | The same |

**Trap marks are on the list** with your own, named "Trap 3": going back to a trap is the likeliest order there is.

**A fish on comes first.** The mate backs her down on it as he did; the lobster boat's deckhand takes her out of gear. The line says "a fish on: waiting". Four seconds after it's off (and its card's put away) he works out the way again from there and carries on, and says so. It resumes because the alternative is a boat that silently forgot where she was going; calling it off is one key.

**If you go over her side** he stops her: astern, or with her engine left alone if you're within 14 m of her propeller. Then her anchor goes down as it does when you leave her helm.

**What makes him stop, and say why:** out of fuel, water in the bilge past 60% of what reaches her engine, an engine that won't start in 14 s, 10 s of more sea than she can stand (half as much again when he's running for home), making no way after three goes, or not being able to hold her to it.

**Why the miles are capped.** The least of: a third of her fuel (out, home, and a third kept: the mariner's rule `Chart.fuelFor` already uses); the far grounds' end (`Weather.EDGE.from`, 14 km from the island), past which it's the open ocean and yours to take her into; 2 NM in a sea half way to too much for her, none past that; and 12 NM. The menu says which. On the lobster boat's first tank that's 2 NM; on her biggest it's the far grounds' end, about 7.

**Two players.** Her owner gives the orders. A guest aboard sees the line, the hand at her helm or her rail, the throw and the buoy coming in, and rides along; O tells them it's her owner's. A guest may still take her helm when it's free, as before, and that ends the order.

## How it's built

`src/game/crew/`, so a boat with more hands is another row of data:

- **`CrewOrders.js`** (pure): `ORDERS`, `HANDS` (each boat's: which stat hires them, their day rate, what they're called, which orders they take, their looks), `whyNot( id, now )`, `mostOut( now )`, and `CrewOrder`, one order from given to done. It's told what's so (`now`) each frame and answers with its state and what's to be said.
- **`SeaRoute.js`** (pure): a way through the water. See below.
- **`Pilot.js`** (pure but for the boat it's handed): steers any engine boat along it with `setInput`. `SKIPPER` has each boat's figures.
- **`Hands.js`**: the glue. `now()` reads the game, `give`, `off`, `update`; it has the helm by `BoatController.helmsman = 'hand'` (the mate backing down on a fish is still `'mate'`).
- **`OrderPanel.js`**: the menu and the HUD's line.
- **`BuoyHook.js`**: the throw and the draw, two steps of `TrapWork`'s haul before `gaff`, so they go in the owner's pose with the rest of the rail's work.
- **The figure** is `rigs/Mate.js`' `Deckhand`, as M21 made it: one of the islanders, loaded late, no new program. It has a third place now, `rail`, and his hands go to what he's at.

For the crab boat: a row in `HANDS` (and its `orders`), a row in `SKIPPER`, `mateSpot` on her model. What isn't there yet is more than one figure (`Mate.hand` is one) and more than one order at a time.

### The way there

Three grids. The island's 2 km square at 8 m, each cell its highest ground (the terrain's own tiles, so nothing narrow slips through). The bank's 8 km at 64 m, the only other shoal water: the 32 km seabed was scanned, and nothing else comes within 25 m of the surface. And close to a berth or anything tight, a 152 m window at 2 m with her own outline in it.

- **Deep enough** is her draught (`Seaworthy.ABLE`), 0.35 m under her keel, 1.5 m more over the reefs (coral stands up off the ground the map has), something for the sea, all at the lowest the tide will be in the next 13 island hours.
- **Clear of** the land, the pier, the wreck and anything else in the world's colliders, boats at their berths, and other players' boats lying about. 12 m at the least; within 70 m costs more.
- **Off a berth and into one** she goes straight, ahead or astern, to where there's room to turn.
- **What it costs:** 110 to 170 ms in all on this machine, two floods of 65,000 cells and the windows, in slices of 1.5 to 2.5 ms a frame: 50 to 100 frames. "Working out the way" shows meanwhile. No worker: the slices do it.

### Steering her

Out in the open he heads for a point some way along the way, further on the faster she's going. Close to, he follows it by its own bends, correcting for where she'll be in a second. He learns the wind's set on the straights. Slower near anything, in a bend, in a sea; in a wind he works her harder.

A lobster boat's keel won't turn her inside 21 m however slowly she goes (measured). So close to he **backs and fills**, as you do with one screw: a burst ahead, wheel hard over, then astern to take the way off, and again. The real hull comes round in 10 m that way, in about 20 s.

Cruise under orders: 6.2 m/s for the lobster boat, 10 for the sportfisher, 9.5 for the console, against 7.1, 13.1 and 12.1 of their own. Judgement: no faster than a careful skipper in someone else's boat.

**He won't lay her alongside** past 21 m/s of wind on the lobster boat, 13 on the sportfisher (high, and light on her keel), 12 on the console; or take her off a berth past 15, 13 and 12. Those are from the runs below. Then "Return to dock" brings her to off the pier, and he says why.

**The console has no hand to hire,** so no orders. The pilot drives her too, and she's in the test, so a hire is a row of data. She's the least sure at her berth.

## Checked

`test/pilot.mjs` drives the real boats, on the real island, by lever and wheel alone, from behind the island, by the windward reef, the west flats' edge, the east, 4 km out and all about the bay. Nothing touched means no pile and no ground, at all.

| Of 28 each | Fair, 14 kt | Breezy, 21 kt | Gale, 39 kt |
|---|---|---|---|
| Lobster boat | 28 | 28 | 27, home to her berth (one given up on, nothing hit) |
| Sportfisher | 28 | 27 (one a 1.2 m/s nudge) | 28, to off the pier |
| Console | 26 | 27 | 28, to off the pier |

`pnpm test` runs 16 of each for the first two boats, all clean, plus four each in the CPU's sea and a swimmer lying right in her way (gone round, 10 m off): 90 s. `PILOT_ALL=1` is the table.

`test/crew-orders.mjs`: every reason an order's refused, the caps, and an order through every way it can end.

**Played,** in the real game on a graphics card, by its keys: the lobster boat from her berth out 1.5 NM (8 min 10 s), to a mark in 51 ft, a baited trap set there, off, back to its mark (8 m off her rail, to starboard), the buoy hooked in and the trap hauled (three lobsters kept, a short put back), and home to her lines; off her berth again lying bow in; the helm taken; over her side (stopped, and her anchor down, 19 m off). The sportfisher to a mark with a fish on part way, staged as `tools/deckhand` stages one: the mate backs down on it, then carries on.

**Two players** (`tools/two-players/crew.mjs orders`): none failed. **The menu and the line** at ten sizes, with an iPhone's edges (`EDGES=1 tools/ui-fit.mjs`).

**Low's budgets,** by the pier with four traps: 49 draws and 177k triangles at the most with him aboard and throwing (150 and 300k allowed); about 15 of the draws are his. No program built for him or the hook. Nothing added to the download.

**Not checked:** script memory in a complete check, a real phone, and a real gamepad (its buttons go through the same `Input.trap` as the wheel's).

## Worth knowing

- He's paid once for each of the island's days she's out, however often she's home and away again in it, and one more for each 24 hours she stays out. The mate the same: until now a second trip the same day was a second day's pay.
- The crawfish's closed season holds for what he hauls: you take it out of the trap, by the same gauge. The order says it's closed.
- Shut the game with her under way and she's kept as at anchor, where her rode reaches, not left adrift.

## The rate

$160 a day: what a Marathon, Florida Keys lobster and stone crab boat offered a deckhand, "$160.00 per day" on average, in its H-2B job order (US Department of Labor, [H-400-21126-292875](https://seasonaljobs.dol.gov/jobs/H-400-21126-292875), since closed). Deckhands on lobster boats are as often paid a share, and nobody publishes the Bahamas'. The mate's $200 is M19's.
