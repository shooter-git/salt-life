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
