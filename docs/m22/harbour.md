# M22, stream HARBOUR: the anchored sportfisher found upside down at dawn, and a clear way out for her

## 11. Found beached at dawn

**The report** (v2.7.0): spearfishing at night, the sportfisher anchored in clear water off the windward wreck; when night turned to morning she was beached, upside down, and wanted a tow. v2.7.1 (#84) stopped a grounded hull being flung over. Nobody had found why an anchored boat was aground.

### What it was: she wasn't at anchor

A boat's anchor goes down by itself as you leave her helm, so a player who's left her helm takes her to be anchored. The sportfisher had no anchor. Her windlass switch was there from M19, but her own stats said `anchorM: 0`, the Danforth in `Gear.js` is the lobster boat's alone, and only the $480 deep-water anchor gave her one. With none aboard, `Game.updateAnchor` did nothing, and said nothing: not as you left the helm, not as you went over her side, not at any time after.

The trades blow from the north-north-west straight onto that reef. She goes down them at 7% of the wind (0.5 m/s in a fair day's 14 kt), so 100 to 150 m off the wreck is four to six minutes: the length of a night.

**In the real game, on v2.7.0's code** (a browser on the graphics card, her helm left and her rail jumped by the keys, the clock left alone): left at 19:30 on day 1, 120 m north of the reef's middle, in 17 m. Nothing was said. At 4:11 she was on the reef in 1.4 m; at 9:00 she lay on the beach at 42 degrees in 0.4 m of water, the player still swimming where she'd been left.

**In Node, the same hull, sea, weather, tide and clock** (dusk to 7:30, the island's own days):

| | nights | aground | gone over |
|---|---|---|---|
| No anchor, v2.7.0's code, 70 to 150 m to windward, 15 of days 1 to 36 | 75 | 71 (the other 4 fetched up on the wreck) | 24, 20 of them between 1:00 and 7:30 |
| At anchor, 8 spots about the wreck, days 1 to 42 | 336 | 9 touched, for 1 to 25 s | none |

- Every one of those that touched at anchor was in 4 to 7 m by the reef's flat, all but three in a gale or a hurricane. Seven more, in gales and hurricanes, swung onto the wreck and knocked against it.
- At anchor she never moved more than 17 m from it (25 m with the wreck pushing her), in winds to 42 m/s. The rode is 4 m slack whatever the depth, so there's no long scope to swing on, and it wasn't the wind veering, the falling tide in clear water, or the sea at dawn.
- Nor frames: at 8, 4 and 2 fps, and with the clock and the tide jumping 3 or 6 hours at a time as a hidden page's do, she held, heeling no more than she does at 24 fps (5 degrees on a fair night, 19 in a gale).
- Nor a rest: one at anchor leaves her where she is (`DaysOut.passed`, `Away.awayOf`). Nothing on the day's boundary moves a boat.

I can't see the player's own save, so which way she came to have no anchor down is judged, not proved. The sportfisher as she's sold is the plain one. Two others end the same way, and were as silent:

- **The mate:** a fish on, he gets the anchor up to back her down, and handed her back adrift.
- **Her lines out:** with a spread out as you leave the helm no anchor goes down, and it never did after, the lines in or not.

And one was said once, for three seconds: water deeper than the anchor holds in.

### What changed

- **The sportfisher has an anchor** (`Boats.js`: `anchorM` 30.5, 300 ft of rode, which at the three to one the others are reckoned at holds in 100 ft). The deep-water one is still to be had. Judgement: a 48 ft boat with a windlass has an anchor on it. An old save has it too.
- **Over her side, or ashore off her, with nothing holding her,** her anchor goes down as it does when you leave her helm, unless her lines are out or you got it up yourself (`Game.watchAnchor`).
- **The mate** puts it back down if she was at anchor when he took her (`Mate.handBack`).
- **You're told** (`game/AnchorWatch.js`, pure), in the water too, each thing once until it's put right:
  - leaving her with nothing to hold her, why, and what she'll do: "No anchor aboard her · she'll drift onto the shallows in about 4 minutes";
  - adrift, five minutes from shoal water, again under two, and as she touches;
  - in the water, at 60 m off you and at 200;
  - as the anchor goes down where she could touch at the lowest of the next day's tides, or swing onto the wreck.
- How soon she'll touch goes by the wind at first and by her own way through the water after 18 s: a hull lying across the wind works along it too, the lobster boat 50 degrees off it.

A boat that's holding does what she did. #84's rescue is untouched. The rode is as it was: suiting its length to the depth would have changed every boat that holds well, and wasn't the cause.

The console and the lobster boat still come with no anchor, as they always have (the lobster boat's is one of the sportfisher's unlocks). They're told now.

### Checked

- `test/anchored.mjs`: the rules, and the real controller with the game's own `updateAnchor`, `watchAnchor`, `dropAnchor` and `Mate.handBack`. The sportfisher is told 110 s before she touches, "in about 2 minutes".
- 42 nights at anchor in random spots in 2.6 to 9 m about the reef: every one that touched was warned of as the anchor went down, and 4 were warned of that didn't touch.
- The browser run above again, on the fix, left at the same place and hour: "Anchor down in 51 ft of water", and from then until after sunrise (6:40) she lay 12.4 to 12.6 m from it, upright, in 16 m. Never more than a few degrees over.
- In the water in the browser, off the lobster boat with no anchor aboard: each word seen, the first of them 4 m down in the dark (it reads clearly there), and she was going into the shallows as it said.

## 6. A clear way out and back

**Before:** the sportfisher lay along the pier head's seaward face, heading east, her bow at the lobster boat's. A simple helmsman driving the real controller out of there, at the lowest tide, with every other berth full, hit the lobster boat on a calm day going out and coming back, passed 1.7 m from her in the trades, and in a 23 kt southerly never got clear. The console left 0.24 m past the sportfisher's bow, the lobster boat 0.5 to 0.8 m. She lay across the whole face people fish off.

**Tried, drawn to scale from above and driven** (four winds: 4, 14 and 23 kt of the trades, and 23 kt from the south):

| | the sportfisher's closest to a boat, going out | coming back |
|---|---|---|
| As it was | hit; 1.7; 2.9; hit | hit; 0.1; 3.7; hit |
| Along a finger off the stem, its north side, bow west | 2.5; hit; hit; 3.3 | 1.1; 2.7; hit; 3.3 |
| The same, its south side | 2.8; 1.7; hit; hit | 1.1; hit; hit; hit |
| **The head's west side, bow to the sea** | **5.4; 5.6; 6.1; 4.7** | **7.5; 7.1; 7.4; 7.4** |

### The layout

The pier's stem is at x = 55 and its head x 48 to 62, z 33 to 40; the sea is +z. Depths are at the lowest tide the island has (0.62 m under mean).

| Boat | Berth (her middle) | Bow | Depth there | Way out (`approachOf`) |
|---|---|---|---|---|
| Sportfisher, 14.6 x 4.8 m, draws 1.4 | (44.5, 39.2), the head's west side | the sea | 3.2 to 3.9 m | straight ahead |
| Lobster boat | (64.5, 36.5), the head's east side, as ever | the sea | 3.1 m | straight ahead |
| Console, 7 x 2.6 m | (49, 25.35), the finger's seaward side | west | 2.8 m | west 11 m, then round to the sea |
| Kayak | (44, -38), on the sand, as ever | the sea | | out past the finger's end |
| **The crab boat to come, 16 x 5.2 m, draws 2.0** | **(44.6, 18.65), heading west (-pi/2): the finger's other side**, x 36.6 to 52.6, z 16.05 to 21.25 | west | 2.35 m at its shoalest, 0.35 under her | (30, 18.65), (22, 30), (20, 60), (20, 110) |

- **The finger** (`world/PierPlan.js`, built in `Pier.js`): 10.5 m by 1.6 m, off the stem's west side where one bay of its rail's open, six piles, two cleats and two tyres a side, a lamp at its end. 2,470 triangles in the harbour's own meshes, no draw call more. It runs on numbers of its own, so nothing else in the village moves. It's fish habitat as the rest of the pier is, and on the minimap, the chart and the radar.
- It lies clear of the pieces a hurricane takes (the bay before it can go, which cuts off the head too).
- **The head's seaward face is clear**, for 30 m out.
- **For the crab boat's stream:** nothing uses her berth. She's boarded over her port side from the finger (x 43.2 to 53.7, z 21.85), which covers 9.4 m of her from the stern. She needs a line in `BERTHS`, `WAYS` and `MooredModels.SHAPES`; `test/fleet.mjs` has her rectangle as `kept`, and the visitors' spares start past it.

### What else had to follow

- **The visitors' spares** (`together/Berths.js`): the west side of the stem starts at z 14.5, past the finger's berths. That leaves no stretch there for a second big visitor, so she rafts up outside the one on the east side: four sportfishers still fit, as before. `leaving` goes out past what lies at the head's sides and the finger, and round the sportfisher's bow, where it used to pass through your own boats' berths.
- **Her lines** (`Game.makeFast`, `lieAt`): off her helm within 7 m of her berth and roughly along it, she's worked into it at 0.45 m/s, bow out or bow in. Until now a boat was made fast only as you stepped off, where she'd got to, and with no pier beside her cockpit you couldn't step off but into the water. Bow in, the sportfisher lies 4.5 m further in, so her cockpit's by the pier either way; the rail's gone from the whole of the head's west edge for it, its floats hung on the seaward rail. Not in the plan: judgement, from docking her in the browser.
- **Saves:** one made with the sportfisher or the console moored at her old berth has her at her new one (`atOldBerth`, `App.pickUp`).
- **Stepping ashore** (`Player.ashoreTarget`): a spot with a post, a rail or a barrel in it isn't offered. Stepping off by the head's lamp put you in the water.
- The tow, `Away`, the haul-out, the moored drawings and the fleet's prompts ask `berthOf`, and followed.

### Checked

- **In Node, the final layout** (`approachOf`'s waypoints, the lowest tide, the crab boat's rectangle, two visitors rafted on the east and one on the west): the sportfisher as in the table, 1.6 m or more under her keel, never a knock but a pile brushed by 0.2 m coming in on 23 kt. The console 2.7 m from the nearest boat going out in 4 kt and 2.8 in 14 (0.24 and 0.29 before). The lobster boat 0.9 m from the raft behind her stern as she starts, then nothing (0.5 to 0.8 before, off the sportfisher). A sportfisher's hull stood in for the crab boat's: 1.6 m clear of the boats in 4 and 14 kt, brushing the finger in 14, 0.7 m under her. The same helmsman can't handle the console or the crab boat in 23 kt, nor bring a single screw alongside, before or after: those figures are his.
- **In the browser, by the keys:** boarded from the pier, out to z 105 in 17 s with nothing within 5 m, round, back in bow first, off the helm, her lines work her in, and ashore on foot, the sportfisher and the console both. No hull wear. (Her deck is crossed by the script: the way to her helm and to her rail is as it was.) Looked at from the pier, the finger, the helm, the sea and above.
- **Saves** made at both old berths, loaded: each at her new one, you on her deck.
- **Two games:** `together.mjs berths` 0 failed (its console is steered out of her new berth now), `resume.mjs berth` for both boats 22 ok, `boats.mjs` 2 failed, both a crew's word from her tower and its mark on the map, and the same 2 fail without this change.
- `test/fleet.mjs`: the berths clear of each other, the finger, the kept berth and the spares; each way out clear and deep enough; bow in and bow out. `test/boarding.mjs`: each boarded from where you can walk to.

**Not checked:** the crab boat herself; the finger in a hurricane; a phone.
