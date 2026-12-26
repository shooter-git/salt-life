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
- **Triangles:** 32,500; 14,400 and 10 draws on low (the sportfisher's low is 21,200 and 13). Moored, 4,700.
- 148 KB more to download: her moored look and her picture.

## Owning her

$14,000, $195 a month, along the finger's far side (`Berths`), her cradle past the sportfisher's in the yard. She's sold with a plotter, a VHF, a sounder to 3,000 ft, an anchor (350 ft of rode), floodlights and a 1,300 lb chilled tank. Her tracks (`Gear`): pots by the five to twenty ($700 each five), a faster hauler ($1,400), a second tank ($1,800), one or two hands ($160 a day out each). The chilled hold wants no ice; it runs on shore power at her berth and 1.4 L an hour of her fuel out (judgement), and with the tank dry the catch warms and goes off as any does.

## Working her

`game/CrabWork.js` (`game.crab`), beside `TrapWork` and drawn by its meshes with other shapes (`TrapMeshes`' `kind`). It isn't a copy of it: a line of pots is a different job from a trap. What both use is in `Traps.js` (the storms since, the buoys' record and their size far off, the soak's clock).

- **Baiting:** at the chest by the house, a pot a press.
- **Setting:** at her stern, E puts the first over; the next is ready each 24 m. With nobody at her helm she's left in gear, slow ahead on her course (`BoatController.helmsman` `'gear'`). The fifth, or B, and it's buoyed off and on your chart.
- **Hauling:** at the hauler, E at the buoy, or over the line at its mark with the buoy gone. Each pot's sorted at the table: the keepers go in the hold as one lot, `GameState.addPot`, each of them in your log.
- **With hands** all of that's done for you, given the word by B at her helm.
- **The sounder's bottom mode** (U) names mud, mud and rubble, bare rock and rock wall under her stern, from the same `Crab.groundAt` a pot's judged by. In shoaler water it names what a trap would be on.
- **A pot's catch is made in one place**, `Crab.potOf`.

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

## Two players

A guest aboard with her owner can bait, set, hook and sort: the press is asked of her owner's game (`'crab'`), which does it, and the catch is hers. Her pots, the work at her rail and her strings' buoys are seen from both (`CrabWork.wire`; the buoys as `c` in the group's `buoys`). A game from before her takes her for a lobster boat and ignores the rest.
