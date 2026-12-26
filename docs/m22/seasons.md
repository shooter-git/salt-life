# M22, stream SEASONS: the island's year, and people to ask

Request 8 of [M22.md](../M22.md), in two parts: a year that changes the fishing and what may be kept, and four villagers who tell you truly what's biting, when to go and what to bring.

## The year

`src/game/Season.js`, from the island's time alone, so everyone in a room has the same season and nothing's sent. 28 days, four seasons of seven, day 1 the first of winter. A month is 2⅓ days, and what's sourced by the month goes on in that proportion. The moon and tide keep their own periods: `IslandClock.js`, `Moon.js` and `Turtles.js` only had comments put right, but for the bonefish's spawning (below).

### What the law closes

| Kind | The Bahamas' season | Here | Source |
|---|---|---|---|
| Crawfish (spiny lobster) | 1 April to 31 July | Days 8 to 16 | [m19/sources-boats-bait.md](../m19/sources-boats-bait.md), section 10; the [Perry Institute's guide](https://perryinstitute.org/wp-content/uploads/2025/04/PIMS-Sustainable-Seafood-Guide-One-Pager.pdf) |
| Nassau grouper | 1 December to 28 February | Let go all year already, so nothing to add | [Department of Marine Resources' notice](https://www.bahamas.gov.bs/wps/wcm/connect/mof_content/internet/all+notices/nassau+grouper+season+closure+2021) |
| Stone crab | 1 June to 15 October | Not in the game | The same guide |

No other closed season was found for a kind in the table. In the crawfish's:

- Traps are set, hauled and baited as ever, but every lobster goes back, from a trap or by hand, whatever its size. It's said on the trap's prompts (setting, gaffing, gauging), in the sights over a lobster's den, on the catch card, on Joe's slate and by his trap bait, and on the clock's panel from three days before.
- **What's in the cooler already may still be sold.** Judgement: the real law has a short time to sell up, and this way a save made in open season loses nothing. The season isn't kept in a save at all, so there's nothing in one to go wrong.
- One rule for a diver's net and a trap alike: `Season.lobsterBack`.

### When each kind runs

`Season.RUNS`: each kind's best months, the shoulders either side, and how scarce it is the rest of the year. What it gets at its best follows, so that the year's mean is 1. The size of the swing is judgement: 0.35 to 0.5 of usual out of season where the sources are firm, 0.7 where they're thin or differ, and 0.1 for the bluefin, which is a true run.

| Kind | Best | Its weight, least to most | From |
|---|---|---|---|
| Wahoo | November to February | 0.35 to 1.9 | Frommer's, November to February; [FishingBooker's Bimini guide](https://fishingbooker.com/blog/?p=21880), November to March |
| Blue marlin | May to July | 0.4 to 2.2 | Frommer's, June and July; [FishingBooker's Bahamas guide](https://fishingbooker.com/blog/?p=355), June and July; a Marlin piece on Abaco, May and early June |
| White marlin | April, May | 0.5 to 2.5 | The Bahamas guide |
| Sailfish | December to March | 0.4 to 1.8 | [Sport Fishing](https://www.sportfishingmag.com/?p=46607), November to January; other Keys guides, December to April. The Bahamas guide says June and July: the Straits' winter fishery won |
| Mahi | May to July | 0.4 to 2 | The Keys' guides, May to October, June the best |
| Yellowfin | May to July | 0.4 to 2 | The Bimini guide, March to July |
| Blackfin | May to August | 0.45 to 1.8 | Frommer's, May to August. Sport Fishing says August to mid-November |
| Bluefin | May, June | 0.1 to 3.7 | [bluefin.md](bluefin.md) |
| Swordfish | May to September | 0.7 to 1.25 | A Keys calendar, best May to September; all year, says Sport Fishing |
| Tarpon | April to July | 0.4 to 1.8 | Sport Fishing, April to June; the [Keys Outfitters' calendar](https://www.floridakeysoutfitters.com/guided-fishing/florida-keys-fishing-calendar/), May to August |
| Permit | March to June | 0.7 to 1.4 | They differ: the calendar, May to October; Sport Fishing, the biggest in February and March; the Bahamas guide, October to May |
| Bonefish | October to May | 0.7 to 1.15 | The Bahamas guide |
| Mutton snapper | May, June | 0.6 to 2.2 | Spawning, [May to July](https://geo.gcoos.org/restore/species_profiles/Mutton%20Snapper/) |
| Mangrove snapper | June to August | 0.6 to 1.8 | Spawning in summer ([Binder et al. 2021](https://www.frontiersin.org/articles/10.3389/fmars.2021.671477/full)) |
| Cubera | June, July | 0.5 to 2.5 | Spawning, [June and July](https://blogs.ifas.ufl.edu/collierco/2022/02/11/fish-of-florida-atlantic-cubera-snapper-lutjanus-cyanopterus-species-profile/) |
| Red snapper | June to August | 0.7 to 1.6 | Spawning in the Gulf, [June to August](https://geo.gcoos.org/restore/species_profiles/Red%20Snapper/) |
| Yellowtail | April to September | 0.7 to 1.3 | The Bimini guide, for the snappers; the Keys' guides split between April to June and June to September |
| Black grouper | January to March | 0.6 to 1.8 | Spawning, [January to March](https://geo.gcoos.org/restore/species_profiles/Black%20Grouper/) |
| Nassau grouper | December to February | 0.7 to 1.9 | Spawning: its closed season |
| Goliath grouper | August, September | 0.6 to 2.2 | Spawning ([2023](https://mdpi.com/2410-3888/8/8/398)) |
| Hogfish | December to April | 0.7 to 1.3 | Spawning, [December to April](https://geo.gcoos.org/restore/species_profiles/Hogfish/) |
| Striped mullet | September to November | 0.5 to 2.2 | The autumn run ([IFAS](https://nwdistrict.ifas.ufl.edu/nat/tag/mullet)) |
| White mullet | March to May | 0.7 to 1.9 | Spawning in spring (the same) |
| Pompano | March, April, October, November | 0.5 to 1.7 | The Atlantic beaches' spring and autumn runs ([Game & Fish](https://www.gameandfishmag.com/editorial/october-pompano/538853)) |
| Snook | September to December | 0.6 to 1.8 | The Keys Outfitters' calendar |
| Spotted seatrout | April to July | 0.7 to 1.6 | The same |

Most of these are charter guides and outfitters, not studies, and the Keys and the Straits stand in for the Bahamas where nothing nearer was found. Frommer's page and one other wouldn't open to be read whole, so theirs are from the search's own extracts.

**The same all year:** the redfish (its sources contradict each other: June to August, and December to February), the barracuda, the crevalle jack, the silk snapper, the grunt, the sergeant major, the houndfish, the lionfish, the silversides and the reef's small fish. Nothing by the month was found for these.

### How it changes the bites

- **`Bites.pickSpecies` weighs each kind by the day** (`habitat.season`, 1 to 28, which `Game.habitatOf` puts in). With none given it's as it was.
- **A kind's share over the year is what it was.** The weights alone wouldn't do that: the wahoo runs when little else does, so it'd have come out 46% commoner over the year, and the mahi scarcer. `Season.bySeason` finds each kind a factor, the same all year, that puts its share back. Checked by the weights at nine spots and four hours: to within 0.5%. It takes 0.02 ms a bite.
- **Never nothing.** The least any kind has, the bluefin aside, is a third of its usual weight.
- The flats' schools follow it (tarpon, bonefish, permit), and the bonefish now gather to spawn from October to May, not in summer (Danylchuk et al. 2011, in [m17's sources](../m17/sources-tide-fish.md)).
- **Joe's list, his place asks and Marta's tags** are drawn by what's about, one draw as before: never a closed kind, and 24% of asks for something out of its season. Pearl's rod challenge the same, 26%.
- **Not changed:** the fish that swim on the reef, the wreck and round the pier, which are what a speargun or a net takes: they live there. Pearl's spear and net challenges, for the same reason. The birds, weed and debris. The week's order, which goes by real weeks: one lasts through many island seasons, and nothing on its menu ever closes.

**An hour's fishing by season** (`tools/earnings.mjs --seasons`, 1,500 hours each):

| | The year | Winter | Spring | Summer | Autumn |
|---|---|---|---|---|---|
| Kayak, bare | $679 | $676 | $719 | $688 | $655 |
| Kayak, line and crate | $947 | $963 | $982 | $959 | $889 |
| Console, inshore | $1,298 | $1,329 | $1,345 | $1,270 | $1,250 |
| Console, near offshore | $2,462 | $2,597 | $2,493 | $2,443 | $2,300 |
| Lobster boat, upgraded | $3,772 | $3,911 | $3,790 | $3,702 | $3,645 |
| Sportfisher, edge and blue | $6,887 | $6,962 | $7,032 | $6,918 | $6,800 |
| Sportfisher, trolling | $9,621 | $8,988 | $11,405 | $9,537 | $8,831 |
| For bluefin, a mullet on the kite | $9,778 | $7,643 | $13,326 | $9,964 | $8,031 |

All but the last are within a fifth of the year's. The last is the bluefin's run, on purpose.

### Shown

- **The clock's panel:** "Winter, day 3 of 7 · as February", what's running, and the crawfish's closing or opening.
- **Joe's slate:** the season beside "Weather", and the crawfish's line at the foot when there's nothing more pressing.
- **A note** as each season comes in, and, to anyone with lobster gear or traps, the day before theirs shuts and the day it opens.
- **The life list:** when each kind's best, and how many days off that is.

### Hurricanes: left alone

One still comes about every forty days whatever the season. Moving them into June to November would change which storms an island has already had: what `lastHurricane` says is what the damage, the traps' settling and what happened while you were away are all reckoned from, for a save at any day. I couldn't show that no old save is harmed without a record of when a save began, which there isn't, so it's not done.

## The villagers

| | Who | Where, by the clock | What they know |
|---|---|---|---|
| **Ezra** | A fisherman, forty years on the reef. Slow and dry | Mending the net by the boats at dawn, on the plaza's bench, in for the noon heat, on the pier's end at dusk | The reef and the windward reef, and the crawfish |
| **Inez** | Keeps the market stall. Warm and quick | The market stall, along the tide line for shells at noon, the stall again | The village shallows, the north beach's surf, the flats, the creek |
| **Cleve** | A boatman. As few words as he can | Cutting bait on the pier head, Marta's yard, lunch by the stall, the pier, across from Joe's of an evening | The bay, the shelf, the drop-off, the blue and the north ledge |
| **Toby** | Inez's nephew, with a hand line. All at once | The pier, morning and afternoon; by the stall and on the sand between | The pier |

They leave their own doors in the morning and are in by about nine at night, and stay in for a storm as the traders do.

### Bodies

Each has a Rocketbox avatar of their own (`tools/characters/villagers.sh`; `Male_Adult_05`, `Female_Adult_03`, `Male_Adult_12`, `Male_Child_02`), fetched from the library's public repository. The islanders' models would have cost nothing, but then a villager's a player's twin, and none of the four is a child or an older man. One file each for every tier: 512² textures compressed for the graphics card, the clothes' normals at 256² and the face's colour at 1024². **7.6 MB on disk, 5.7 MB once packed for the download** (measured with the same meshopt pass the builder uses). `convert.py` learned the children's skeleton (another name for the same bones) and to bring a grown-up's clip down to a child's height.

They load after Joe and Marta, one at a time, the first time you're within 70 m. No program is new: they use the ones the players' looks do.

### Where they are

- `Villagers.js` has their day: a place, an hour and what they do there. Where each is follows from the clock alone, as Pearl's boat's does, so two players see them in the same place with nothing sent.
- They walk from one to the next by a way worked out beforehand and kept in `VillagerWays.js` (21 of them). `tools/villagers/ways.mjs` makes it from the running game's own colliders: the shortest way that's clear of things by a body's width, keeping to the boards where there are some. **Run it again if the pier head or the village changes** (the HARBOUR stream's berth, the crab boat's).
- They walk at 0.95 to 1.2 m/s in real seconds, each day's hours a few minutes off the last's. Two who meet each step to their right.
- One you stop to talk to on the way stays with you, and steps out a little afterwards to make it up. That's on your screen alone: another player sees them walk on.

### What they tell you

`Advice.js`. For each place they know that you can reach, each way of fishing it, each bait that's yours, sold or netted, and each hour of the next twenty, it works out how often every kind would bite, from the game's own sums: `Bites.biteWeights` (what `pickSpecies` draws from, split out of it), `rigWeight` and `waitOnRig`, with that hour's weather, tide, moon and season. The best few are what they talk about.

- **By what you've got.** In a kayak Cleve sends you to the bay and no further, and in a stiff wind nobody in a small boat's sent anywhere. In a gale they all say stay in. A bait's only named if you have it, it's sold, or a cast net brings it up.
- **Nothing silly.** Every bait that's bitten sooner makes everything bite sooner, so by the sums a live grunt's good for pompano. They only name a bait the fish is known to like, or one anything takes.
- **How it's put** (`Talk.js`) goes by the day: ask again and it's the same.
- **Is it true?** `test/villagers.mjs`, over eight weeks and three sorts of player, the real island and the forecast weather: at the middle of the tips, the kind they name bites 1.4 times as often as at a random hour, 3.1 times as at a random place and 1.6 times as on a random bait. 1.8% come out a little worse than chance, all by a few hundredths but for a pair where the weather left only a poor hour.

### Room for LEGENDS

`game.folk.addAsk( who, { id, ask, say( game, who ), act: { label, run( game, who ) } } )`: one more thing to ask one of them, a line, and a button under it once it's said. `say` returning null leaves it out that day. Ezra's "And the crawfish?" is one (`Folk._own`), so it's in use already.

## Checked

- **`test/season.mjs`**: the year, the crawfish's days, a save across the change, each kind's run, the year's shares at nine spots, the lists, the flats, the slate. **`test/villagers.mjs`**: their day a frame at a time, their ways, and what they tell you, as above.
- **A day at 1x**, dawn (4:54 to 7:00), noon (11:12 to 13:36) and dusk (17:00 to 21:00), mid, on the graphics card, every frame's place set against the game's own ground and colliders. All four walk with the walking clip whenever they're moving, on the ground (0.35 m off it at most, for a moment, going up steps). Two places were wrong and are put right: Ezra got up through the pier's bench, and Inez's and Toby's step was half off its edge.
- **Each asked every question on two days in two seasons**, by the keys. Toby on day 12 (May): tarpon, off the pier, from 8 PM, when the lamps bring them in, on a live mullet. Fished there and then with the rod, the game's own water gave one tarpon every 10 s; at 1 PM on plain shrimp, one every 284 s.
- **A closed-season haul**, by the keys: a trap set on day 7 and hauled on day 11. The prompt says it's closed and how long for at the gaff and at the gauge, the lobster goes over the side, and the trap's stacked to set again.
- **Two games** (`tools/two-players/villagers.mjs`): both saw everyone in the same place while one walked, and both talked to Inez at once.
- **Low, in the plaza at 12:36 with two of them in front of you**, before and after: 54 to 58 draw calls, 346k to 361k triangles, 100 to 101.4 MB of textures, 189 to 192 MB of script memory (the dev build's, unpacked). No new program. The village by itself is past 300k as counted here, all passes in, and was before.
- **An iPhone's edges** (59 px of notch, 34 of home indicator, upright and on its side, and a tablet): the villagers' panel and the clock's menu keep clear of them, and every button's 44 px.

## Found on the way

**A bait cast on the flats wasn't seen by the fish there, on `main` since M19.** `Game.onBobberLanded` passed `null` for the fly's landing when it wasn't a fly, and `FlatsFishing.landed` threw on it: on every cast but a fly's, anywhere. The bite itself was already set by then, so nothing showed but an error in the console; on the flats, though, the fish you'd cast to never looked at the bait. It's one word in `Game.js`.

## Not done, or not verified

- **Hurricanes stay as they were** (above), so one can still come in winter.
- **All the Spaces' own checks haven't been run** with the villagers in. They count a compressed texture at four bytes a pixel, so on low they'll read each villager as about 3 MB where it's 0.8.
- **A real phone, and a gamepad.** The pad's arrows and A go through the same keys as were pressed here, but no pad was.
- **Where they're from a graphics card with no compressed textures**, they aren't there: there's no second copy.
- They have no footsteps, and don't mind rain short of a gale.
