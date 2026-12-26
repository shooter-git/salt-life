# M22: the crab boat and the deep pots

Request 7 of [M22.md](../M22.md): a larger workboat for deep-water crabbing, room for more pots and bait and for paid hands, pots with their own depth and ground, a berth, and a way to sell the catch. The crab is the golden crab, *Chaceon fenneri*.

## What the real fishery does

Nearly all of it from the South Atlantic council's own account (SAFMC): its [plan of 1995](https://faolex.fao.org/docs/pdf/usa162622.pdf), written after a day aboard the Nielsens' *Lady Mary* out of Fort Lauderdale, and [Amendment 6 of 2012](https://safmc.net/documents/attach3_gcamend6catchshares-august-28-2012-pdf). Wenner et al. 1987's trapping off South Carolina and Georgia is quoted in both. Where the crab lives: [Reed et al.](https://repository.library.noaa.gov/view/noaa/26925), 351 crabs seen from submersibles off Florida.

| | Found | Here |
|---|---|---|
| Depth | 200 to 900 m; most in Wenner's traps at 458 to 549 m, 22 crabs and 18 kg a trap at best; the fleet at about 1,600 ft (490 m) | 200 to 900 m, best at 440 to 570 |
| Ground | Lines go down on soft mud beside the hard bottom and the coral. 0.34 crabs per 1,000 m² on soft bottom, 0.19 on hard | Mud 1, mud and rubble 0.55, bare rock 0.18 |
| Catch | 70 to 100 lb a trap in a good season, 20 to 30 what's hoped for now; 100 lb a week where one boat had a patch to itself, 50 to 60 once another came | 65 lb on the far ground after five days, 25 to 35 near the harbour |
| Size | Males 927 g on average, females 443 g; the biggest 193 mm across and 2.09 kg | The same relation, fitted through those two |
| Put back | All females (it's the law) and any under a pound and a quarter; 20 to 25 crabs from about 100 traps, since the escape gaps let the small ones out on the bottom | The same rule; two or three a pot, more where it's shallow |
| Sexes | A quarter females in the Gulf, one in twenty off South Carolina, more of them up the slope | 26% above 320 m, 5% below 450 |
| Bait | Fish heads and frames in a bait well: seven days before it's bones. Unbaited, nothing | $20 a tub for five pots, a week |
| Soak | A week for most lines; one down ten days had fewer crabs in it, and bigger | Half in a day, 84% in three, falling from the eighth |
| Lines | 20 to 50 traps, 500 ft apart, on up to 5 miles of line; about two hours to work one | Five pots 24 m apart |
| Buoys | None: the Gulf Stream takes them under. The line's grappled for at its position | A buoy, and the grapnel where a hurricane's had it |
| Traps | 4 x 2 1/2 x 1 1/2 ft of coated wire on 3/8 in rebar, a funnel top and bottom, 25 to 50 lb; $143 each in 2010 | The same, $140 |
| Boats | 57 ft on average in 2008; crews of two to seven, four the middle | 52 ft, you and two hands |
| Kept | On ice in the plan's day; by 2012 five boats had chilled seawater tanks and lost fewer crabs | Chilled seawater |
| Price | $1.76 a pound in 2006 to 2010, well over $2 by 2012 | $5.40: about $3 now, and 1.8 times that, as Joe's fish run |
| Else in them | Two giant isopods in about 100 traps; isopods the most of it in the Gulf | Something in one pot in eight, let go |

Not found: what hands are paid by the day (their share runs from 12.5% to 60% of the gross), and a price since 2012. The $3 is 2012's brought up to date. The hands' $160 a day is the lobster boat's deckhand's ([orders.md](orders.md)).

## The ground

The island's drop-off is a volcano's, 22 to 31 degrees where the crab is, steeper than the slope off Florida. On one like that the mud slides off the spurs and gathers in the gullies, the canyon and at the foot, so `Crab.groundAt` reads what a place is made of from how steep it is and whether it lies in a hollow, over 160 m. That's judgement. The seabed itself is as it was.

Between 200 and 900 m, out to 9 km: 28% soft mud, 22% mud and rubble, 32% bare rock, 18% too steep for a pot to stay on.

- **Good ground from 2.4 km off the harbour**: the canyon's head, due south of the bay (about 300, 2420), and its branch. It's fished by the island's others, so it's 62% of what it would be (a boat that had 100 lb a trap in the plan had 50 to 60 once another set near it). 360 m of mud on one line there, where a string's 100 m long.
- **The best from 5.4 km**: the hump's flanks to the east-north-east (about 4,700, -4,100 at 510 m), and the bank's to the south-west past 7 km. In patches among rock walls: it has to be looked for.
- The north ledge, 200 to 215 m, is the top of the crab's range and poor.

## The string, and the wait

A pot's three minutes up from 500 m on a real hauler (3 m/s), and it would be that for each. Three things make it play:

- **A string.** Five pots on one line, a buoy at its end. One long haul for the first and a few seconds for each behind it.
- **The hauler's 7.5 m/s**, 67 s from 500 m and 40 from 300; the bigger one 11.5, 43 s. The island's day is half an hour, 48 times the world's pace, and the two hours a real line takes come to two and a half minutes of it.
- **Something to do in it:** baiting the pots on deck, and holding her near the buoy (70 m off it and the line's off the hauler; the hauler draws her along to it, against a bit of wind). With the first pot up the rest hang under her, and she can drift.

## A hurricane

Its waves don't reach 200 m down. Nothing's lost, moved or opened; it may take the float (11 to 21% by its category, judgement). Nobody can dive for that line, so she drags a grapnel across it at its mark, as the real boats do for every line they have.

## The boat

`world/boat/crabber/`: a 52 ft (15.9 m) Florida trap boat, 4.9 m of beam, 1.52 m of draught, 21 t. Wheelhouse forward, the windows raked forward, a long low deck aft with an opening in her stern that the pots go out by, the hauler and its davit at the starboard rail under the roof's overhang, a rack the pot lands on, a sorting table, the crab hold's hatch, a chiller and a bait chest, room for twenty pots, two bunks in the fo'c'sle. Shaped after a photograph of a Florida trap boat at her dock (Flickr, "fish0933"), the council's account and the boats' sizes in it; no photograph of a golden crab boat was found that could be used.

- **Worn as one that works:** in her own hull, deck and steel shaders (`CrabberMaterials`): rust down from each scupper and her hawse, the paint rubbed to primer where the pots come up, a scum line, a chalked house, the deck worn pale down the middle. They take the place of the ones another boat would have; nothing new by ready.
- **How she goes:** 10 knots at a cruising lever, 12 flat out, one screw (`CRABBER_HANDLING`; `tools/boat-figures.mjs`, `test/turns.mjs`). 10 knots is 8 minutes to the nearest ground.
- **Triangles:** 32,500; on low 14,400 and 10 draws (the sportfisher's low is 21,200 and 13), and 5,700 of that gone past 38 m; twenty pots 2,400 more. Moored, 4,700.

  Low, frames counted from fixed spots with every boat owned and all their gear (844 x 390, triangles in thousands, and draws):

  | | without her, in the kayak | with her, in the kayak | without her, in the sportfisher | in her, twenty pots |
  |---|---|---|---|---|
  | Pier head, to the village | 372, 77 | 377, 77 | 366, 75 | 383, 87 |
  | Off the head, the dock and the village | 326, 68 | 327, 69 | 337, 79 | 329, 72 |
  | Marta's yard | 292, 48 | 291, 48 | 292, 47 | 290, 47 |
  | Offshore, both hands aboard, looking home | | | 220, 64 | 223, 70 |

  The first two of those spots are past 300,000 without her: they're worse looks than the checks take.
- 148 KB more to download: her moored look and her picture.

## Owning her

$14,000, $195 a month, along the finger's far side (`Berths`), her cradle past the sportfisher's in the yard. She's sold with a plotter, a VHF, a sounder to 3,000 ft, an anchor (350 ft of rode), floodlights and a 1,300 lb chilled tank. Her tracks (`Gear`): pots by the five to twenty ($700 each five), a faster hauler ($1,400), a second tank ($1,800), one or two hands ($160 a day out each). The chilled hold wants no ice; it runs on shore power at her berth and 1.4 L an hour of her fuel out (judgement), and with the tank dry the catch warms and goes off as any does.

## Working her

`game/CrabWork.js` (`game.crab`), beside `TrapWork` and drawn by its meshes with other shapes (`TrapMeshes`' `kind`). It isn't a copy of it: a line of pots is a different job from a trap. What both use is in `Traps.js` (the storms since, the buoys' record and their size far off, the soak's clock).

- **Baiting:** at the chest by the house, a pot a press.
- **Setting:** at her stern, E puts the first over; the next is ready each 24 m. With nobody at her helm she's left in gear, slow ahead on her course (`BoatController.helmsman` `'gear'`). The fifth, or B, and it's buoyed off and on your chart.
- **Hauling:** at the hauler, E at the buoy, or over the line at its mark with the buoy gone. Each pot's sorted at the table: the keepers go in the hold as one lot, `GameState.addPot`, each of them in your log.
- **With hands** all of that's done for you (below).
- **The sounder's bottom mode** (U) names mud, mud and rubble, bare rock and rock wall under her stern, from the same `Crab.groundAt` a pot's judged by. In shoaler water it names what a trap would be on.
- **A pot's catch is made in one place**, `Crab.potOf`.

## Her hands

One deckhand or two, $160 a day out each, paid as one (`Mate._pay`). They're ORDERS' ([orders.md](orders.md)), with a job each: one works the hauler, sorts and sets; the other baits, stacks, and sorts across the table from him. `CrabWork.crewOf` says where each is and what at, `rigs/Mate.js`' `Deckhand` draws him there, walking from one job to the next. On a phone both wear one look, to save the other's textures.

- **By B at her helm:** a string set (they put the next over each 24 m as you steer), its end buoyed, a buoy hooked and the whole string brought in.
- **By O, the orders:** `Retrieve buoy` is a string; home, offshore and a marker as on the other boats, and a string's mark is one you can send her to.
- **On watch while you sleep:** out there it's ten times too deep to anchor, and a boat left to it drifts miles in a night. With a hand aboard one of them jogs her where she is, at 1.5 L of diesel an hour (judgement), and you wake over your string (`DaysOut.watched`).
- **With one** it takes him half as long again to sort and twice as long to bait. **With none** it's a press for each pot, at her stern, the hauler and the table.
- **Home by order** she comes in along a long straight in line with the finger ([test/pilot.mjs](../../test/pilot.mjs)): 15 of 16 starts in fair weather without touching anything, the other a nudge. She's 16 m on one screw with the trades across her: past 19 knots of wind he won't take her off her berth or lay her alongside, and brings her to off the pier. Going out by order her hands push her off the finger first (`Berths.approachOf`'s `fend`).

## What it pays

`tools/earnings.mjs`, a steady hand's hour, after fuel, bait and hands:

| | an hour | a trip |
|---|---|---|
| Lobster boat, upgraded, rod and line | $3,790 | |
| Crab boat, one string, alone | $1,140 | 22 min, $420 |
| 10 pots, one hand, near | $1,890 | 25 min, $780 |
| 20 pots, two hands, near | $3,020 | 31 min, $1,570 |
| 20 pots, two hands, at the hump, both tanks | $4,730 | 56 min, $4,400 |
| Sportfisher, trolling | $9,380 | |

So she passes the lobster boat with all her pots and the long run out, and there's a good $20,000 in her by then.

## Checked

- `test/crab.mjs`: the ground over the real seabed, the rules, the catch, hurricanes, the save. `fleet`, `turns`, `moored-looks`, `wakes`, `together-aboard`, `pilot`, `bottom-scan` and `life-list` know her or the crab.
- **One whole trip, played in the browser on the graphics card**, 27 minutes of it: bought from Marta's list with $16,500, five pots, two hands and a tub of bait; aboard from the finger; sent to a mark down the canyon by order (she pushed off clean); a string set from the helm in 1,500 ft, "soft mud, good crab ground" on the sounder; four sleeps in her bunk, "your hands kept her where she was"; the string brought in by order under her floodlights, 64 crabs, 149 lb; home by order and made fast; Joe paid $829. The player was carried to the two counters and the finger, a mark was put on the chart, and the orders and the walk to the bunk were given by script; the shop, the helm, the setting, the sleeping and the selling were her own keys and buttons. Before it: strings set and hauled alone and with hands on high, and her decks walked, through the door and down to the bunks and back.
- **What playing found:** a night over the string took her 9 miles off and Marta's tow took every dollar aboard. Her hands stand a watch now (above).
- `tools/two-players/crab.mjs`: 15 checks on two real games.

Judgement: the ground's reading, the soak's and the hauler's speeds, the price, the chiller's fuel, what a hurricane takes. Not checked: a real phone or gamepad; how a string feels in a gale; her cradle in the yard after a real hurricane, looked at only by its test.

## Two players

A guest aboard with her owner can bait, set, hook and sort: the press is asked of her owner's game (`'crab'`), which does it, and the catch is hers. Her pots, the work at her rail and her strings' buoys are seen from both (`CrabWork.wire`; the buoys as `c` in the group's `buoys`). A game from before her takes her for a lobster boat and ignores the rest.
