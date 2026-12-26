# M22, stream LEGENDS: one of every kind that's known by name

Request 12 of [M22.md](../M22.md). Every kind in the fish table has one specimen the island has a name for: bigger than its kind comes, marked so you'd know it again, in one stretch of water, and about only when it wants to be. Somebody tells you of it, somebody else or the place itself tells you the rest, you catch it as any of its kind is caught, and whoever told you pays, once.

The user's reference was Red Dead Redemption 2's fisherman's list and its legendary animals, for the flow alone: a map, the right gear, sightings that narrow a search. The names, the stories, the clues and the looks are all Salt Life's own.

## One table and one set of rules

| File | What it has |
|---|---|
| `src/game/Legends.js` | The table, a row a kind, and the rules: when it's about, how it's told, who can be told, meeting it, losing it, having it, paying for it, and the save's cleaner. Pure |
| `src/world/fish/LegendLooks.js` | How each looks, by its kind. Pure |
| `src/game/LegendHunt.js` | The game's side: what's put in the water and on the hook, the talk, the chart's rings, the log's pages |
| `test/legends.mjs` | Every row against the game it's in, and the hunt through for all of them |
| `tools/fish-look/legends.mjs` | Each beside an ordinary one of its kind, on one sheet |

A row says what it is, where, when, how it's taken, on what, from what boat with what gear, how it fights, who tells it and what it pays. **What's said is made from the same row**: the tales and clues have `{at}`, `{hours}`, `{bait}` and the rest in them, filled in from what the rule checks, and the test refuses a season or an hour written in by hand. Another kind is another row and another look.

## How it goes

**Heard of.** Ezra, Inez, Cleve and Toby each have one more thing to ask them; Joe, Marta and Pearl have "The talk" at the top of their stalls. The button under what they say puts a ring on your chart (the minimap, on its rim while it's off the map, and the whole chart, with how far and which way) and a page in the log.

- No more than four on the go at once.
- Never one you couldn't have: it's told only when you've a boat that gets there and the least gear that lands it, and gear that's fitted to a boat (traps, pots, the chair) counts only with that boat in your fleet. With the kayak and the first rod there are six; the last want the sportfisher, the 130-class reel, the chair and the mate.
- The cheapest first, and one whose season's most of a year off after the rest.

**Narrowed down.** The rest of it (season, hours, tide, moon, weather, what it takes and how) comes from somebody else, or for eleven of them from what's found in the ring: a cut line, half a yellowtail, broken shell. Until then the page says who'd know. In its water with it about, one that's taken near the top swirls every half minute or so.

**Met.**
- *On a line.* The time your line's in with everything right is counted from bite to bite. Each bite's it by one in 200 seconds of that, and once there have been seven minutes of it, kept in the save from day to day, the next one is. Over 4,000 in Node: 3.1 minutes on average, never more than 7.7. A second of trolling, a kite or a deep drop counts for two and a half; half of those met in 2.8 minutes with the other fish fought between, and none past nine. Someone who's heard nothing can stumble on one, a quarter as often.
- *Swimming there.* For one whose kind swims by the reef, the pier, the wreck, the beach or the flats, one of those already there is it while it's about: its size and its look are changed out of sight of you, and changed back the same way. So there's never one fish more in the water, and never two of it. Its school takes fright further off for it. The wreck's goes into her hold when you come at it fast, which is what the wreck's fish do (`WreckLife.js`), sooner.
- *In a net* it's in the throw or it isn't, and one too long for your net goes through it. *In a trap*, by the nights it's been down, baited, on the ridge: seven in ten on the first night, certain by the second. *By hand* after dark, where it walks. *In a crab pot* down a day or more, baited, on the mud: each of a string's five has its chance, better the longer it's down, to three days.

**It fights** by the fight there is, on its own stamina and runs over its kind's (`CatchMinigame`'s `own`). Nothing takes it off your hook.

**Lost,** it's off its water for 14 island hours, half the wait it takes to meet it is kept, and the log says how it went. Missing the strike doesn't send it away.

**Had.** The card has its name, its kind, its line of story and who'd want to hear. The log keeps its weight, length, place, day and a button for its card. A protected or catch-and-release kind is let go and that's it done; one that may be kept is kept, sold or let go as any fish, and it's done either way; the two smallest net fish are let go because nobody would cut them up for bait. One with no room for it goes back, and still counts.

**Paid** by whoever told you (or whoever would have): the money and its mark go into the save in one write, and the browser's stored copy is looked at first, so another tab with an older copy can't be paid again. $24,560 over the 41, $60 to $3,500, and $10,200 more for whole sets.

**Together.** Each hunt is your own, aboard anyone's boat. The others are told by name, and see it on your line as it looks (`lg` on the catch message; an older game ignores it).

## How they look

The skins' table has a row more for each legend: a tint over its kind's own pattern, the fins' colour, blotches, spots, old cuts, barnacles, a hook rusted into the jaw, what's gone from the tail, the fins or the bill, a dark head, a blind eye. A fish says which by its seed: every other fish's is under 0.9. **No new program, texture or draw call**, on any tier, and one compare a pixel for every other fish. The one in the water, on the line, on the card and on another player's screen are the same fish.

## What had to give

- **A fish past its kind's biggest is paid for as the biggest is, a kilo** (`fishValue`), and one with a graded price, the bluefin, at no more than its biggest fetches: $41,999.
- **R and X are a villager's button while their panel's up,** where they'd have put your rod away behind it.
- **A long toast wraps on a desktop** as it did on a phone. What's found of a legend was cut off at the edge.
- **A fly has to be seen to be taken.** Fishing one blind has never had a bite (`Bites.hookWeight` gives a fly none), so Whisper's the only one a fly takes, on the flats, by sight.

## The table

How big each is is judgement: the big kinds' are under the all-tackle records as I know them, not looked up again here, and the smallest kinds' (the silverside, the sergeant major, the chromis) are past what their kinds really reach, as the fish table's own biggest were already. When each runs is from [seasons.md](seasons.md).

### Inshore

| | Kind | Weight and length (its kind's biggest) | Where | When | Takes | Boat, and the least gear | Told by · the rest | Pays |
|---|---|---|---|---|---|---|---|---|
| **Captain Enormous** | Hardhead silverside | 4 oz, 9 in (3 oz) | In the shallows off the village beach (10, -24; 70 m) | 7:00 AM to 11:00 AM | With the cast net | On foot | Toby · Inez | $60 |
| **The Drummer** | Striped mullet | 5.3 lb, 24 in (4.9 lb) | Off the west half of the village beach (-15, 0; 52 m) | Autumn; 3:00 PM to 6:30 PM | With the cast net | On foot; 10 ft pro net | Inez · Pearl | $350 |
| **Bowsprit** | Houndfish | 8.6 lb, 50 in (5.5 lb) | Along the top of the water, out by the pier's end (30, 52; 48 m) | 9:00 AM to 4:00 PM | A live silverside, a sardine or a plug, under a float | On foot; 15 lb mono | Toby · Cleve | $120 |
| **The Deserter** | Sergeant major | 14 oz, 10 in (12 oz) | Round the piles, halfway along the pier (54, 18; 18 m) | 8:00 AM to 5:00 PM | Under a float | On foot | Toby · found there | $60 |
| **Mr Grumbles** | Bluestriped grunt | 3.3 lb, 17 in (2.6 lb) | Under the shore end of the pier (56, 9; 20 m) | 6:00 PM to 10:00 PM | Shrimp, cut mullet or live shrimp, under a float or on a sinker, right on the bottom | On foot | Toby · Ezra | $80 |
| **The Gatecrasher** | Crevalle jack | 39 lb, 42 in (19.8 lb) | Off the pier's head (57, 40; 34 m) | Summer and autumn; 5:00 PM to 7:30 PM | A live mullet, a live silverside or a plug, under a float | On foot; 30 lb braid, Smooth spinning reel, A gaff | Joe · Toby | $300 |
| **The Lamplighter** | Tarpon | 185 lb, 84 in (99 lb) | Under the lamps at the pier's head (57, 36; 24 m) | Spring and summer; 8:00 PM to 3:00 AM | A live mullet or a live silverside, under a float | On foot; 30 lb braid, Conventional reel, 7 ft graphite rod | Toby · Inez | $600 |
| **The Pickpocket** | Mangrove snapper | 14.1 lb, 31 in (6.6 lb) | Up the creek, under the roots by the pool (-480, -158; 30 m) | 6:00 PM to 9:30 PM | Live shrimp or a live silverside, under a float | Kayak; 30 lb braid | Inez · found there | $300 |
| **Whisper** | Bonefish | 15.9 lb, 32 in (11.0 lb) | On the flat inside the west point (-365, 54; 36 m) | Autumn, winter and spring; 7:30 AM to 4:30 PM; on the flood | Live shrimp, cut conch, shrimp or a shrimp fly, under a float or on the fly rod | Kayak; 15 lb mono, Smooth spinning reel, Bahamas flats fishing licence | Inez · Pearl | $400 |
| **The Harbourmaster** | Goliath grouper | 331 lb, 82 in (220 lb) | In the dark under the pier's head (53, 39; 17 m) | Summer and autumn | A live mullet or a live grunt, on a sinker, right on the bottom or under a float | On foot; 30 lb braid, Conventional reel | Joe · Cleve | $800 |
| **Sister Agnes** | White mullet | 2.1 lb, 18 in (1.8 lb) | In the thin water at the east end of the bay (136, 33; 42 m) | Spring; 6:30 AM to 10:30 AM | With the cast net | On foot; 6 ft monofilament cast net | Inez · found there | $150 |
| **The Doubloon** | Florida pompano | 7.9 lb, 25 in (6.2 lb) | In the trough, straight out from my camp on the north beach (40, -868; 60 m) | Spring and autumn; 6:00 AM to 11:00 AM; with a sea running on the north shore | Shrimp, live shrimp or cut conch, under a float | On foot; 15 lb mono | Pearl · Inez | $250 |
| **Black Tie** | Permit | 55 lb, 44 in (40 lb) | At the west end of the north beach (-300, -846; 46 m) | Spring; 9:00 AM to 3:00 PM | A live hermit crab, under a float | Kayak; 30 lb braid, Smooth spinning reel | Pearl · found there | $500 |
| **The Toll-Keeper** | Common snook | 44 lb, 51 in (26 lb) | At the mangrove creek's mouth (-516, -126; 34 m) | Autumn; 5:00 PM to 8:30 PM; on the ebb | A live silverside, a live mullet, a plug or live shrimp, under a float | Kayak; 30 lb braid, Smooth spinning reel | Inez · Ezra | $400 |
| **Double Six** | Redfish | 57 lb, 51 in (31 lb) | On the sand off the west point (-371, 51; 32 m) | 5:30 AM to 9:00 AM | Cut mullet, shrimp or live shrimp, under a float | Kayak; 30 lb braid, Smooth spinning reel, A gaff | Inez · found there | $250 |
| **The Schoolmistress** | Spotted seatrout | 13.7 lb, 33 in (7.9 lb) | Over the bay's grass, west of the pier (30, 58; 46 m) | Spring; 5:30 AM to 8:30 AM | A live silverside or live shrimp, under a float | Kayak; 15 lb mono | Inez · Ezra | $200 |

### Reef

| | Kind | Weight and length (its kind's biggest) | Where | When | Takes | Boat, and the least gear | Told by · the rest | Pays |
|---|---|---|---|---|---|---|---|---|
| **The Candle** | Yellowtail snapper | 7.1 lb, 25 in (3.5 lb) | Off the reef's south-west corner, up in the water (-107, 98; 36 m) | Spring and summer; 4:30 PM to 7:30 PM | A sardine, a live silverside or live shrimp, under a float | Kayak; 15 lb mono | Ezra · Inez | $200 |
| **The Bride** | Blue chromis | 4 oz, 7 in (4 oz) | Over the coral heads on the reef's seaward side (-50, 79; 28 m) | 10:00 AM to 3:00 PM; on a still day | Under a float | Kayak | Ezra · found there | $120 |
| **The Canary** | Blue tang | 1.7 lb, 13 in (1.3 lb) | On the reef's west side, where the tangs graze (-124, 60; 32 m) | 9:00 AM to 4:00 PM | Under a float | Kayak | Ezra · Marta | $120 |
| **The Cardinal** | Hogfish | 17.4 lb, 29 in (8.8 lb) | On the sand below the reef's seaward foot (-48, 113; 27 m) | Winter; 8:00 AM to 12:00 PM | The speargun | Kayak; 40-inch teak speargun | Ezra · Marta | $400 |
| **The Mason** | Stoplight parrotfish | 11.0 lb, 25 in (8.8 lb) | On the top of the windward reef (-478, -768; 40 m) | 10:00 AM to 3:00 PM | Under a float | Console; 15 lb mono | Ezra · Pearl | $200 |
| **The Duchess** | Queen angelfish | 4.4 lb, 17 in (3.5 lb) | By the wreck on the windward reef (-486, -834; 30 m) | 9:00 AM to 2:00 PM; on a still day | Cut conch, shrimp or live shrimp, under a float or on a sinker, right on the bottom | Console; 15 lb mono | Marta · found there | $250 |
| **The Magistrate** | Nassau grouper | 44 lb, 43 in (31 lb) | At the deep heads on the seaward side of the reef (-56, 96; 26 m) | 3:00 PM to 7:30 PM; with the moon full or near it | A live grunt, a sardine, cut mullet or a live sergeant major, on a sinker, right on the bottom or under a float | Kayak; 30 lb braid, Smooth spinning reel | Ezra · Marta | $400 |
| **The Purser** | Black grouper | 110 lb, 61 in (55 lb) | Aboard the wreck on the windward reef (-466, -844; 28 m) | Winter; 9:00 AM to 4:00 PM | The speargun | Console; Blue-water speargun, A second float, Mask and fins | Ezra · Marta | $800 |
| **Sunday Best** | Mutton snapper | 25 lb, 37 in (15.4 lb) | On the sand off the bay reef's south-west corner (-113, 111; 34 m) | Spring; 4:30 PM to 7:30 PM | Cut conch, cut mullet or a sardine, on a sinker, right on the bottom or under a float | Kayak; 30 lb braid, Smooth spinning reel | Pearl · Ezra | $300 |
| **The Chandelier** | Red lionfish | 3.3 lb, 17 in (2.4 lb) | Under a ledge on the top of the reef (-62, 60; 40 m) | 9:00 AM to 5:00 PM | The speargun | Kayak | Joe · found there | $150 |
| **The Constable** | Spiny lobster | 11.9 lb, 20 in (6.6 lb) | Along the rocky ridge at the reef's south-west corner (-113, 103; 46 m) | Autumn and winter | A baited trap or by hand | Lobster; Crawfish trap permit, 2 wire traps | Ezra · Marta | $500 |

### Offshore

| | Kind | Weight and length (its kind's biggest) | Where | When | Takes | Boat, and the least gear | Told by · the rest | Pays |
|---|---|---|---|---|---|---|---|---|
| **The Barber** | Great barracuda | 57 lb, 59 in (35 lb) | At the bay's mouth (10, 250; 120 m) | 6:00 AM to 10:00 AM | A plug, a live mullet, a live silverside or ballyhoo, under a float or towed behind the boat | Kayak; 30 lb braid, Smooth spinning reel, Wire leader, A gaff | Cleve · found there | $300 |
| **The Landlady** | Red snapper | 27 lb, 39 in (19.8 lb) | On the shelf, due south of the bay (0, 1000; 240 m) | Summer; 5:30 AM to 10:00 AM | Squid, cut mullet, a live grunt or a sardine, on a sinker, right on the bottom | Console; 30 lb braid, Conventional reel, A gaff | Cleve · Joe | $500 |
| **Little Thunder** | Blackfin tuna | 48 lb, 45 in (44 lb) | On the drop-off, due north of the island (0, -2170; 180 m) | Spring and summer; 5:30 AM to 9:00 AM | Ballyhoo, a trolling skirt or a live silverside, towed behind the boat or under a float | Console; 30 lb braid, Conventional reel, A gaff, Jigs | Cleve · found there | $400 |
| **Harlequin** | Mahi-mahi | 84 lb, 67 in (71 lb) | In the blue, two miles and more north of the island (0, -4500; 450 m) | Summer; 9:00 AM to 3:00 PM | Ballyhoo, a trolling skirt or squid, towed behind the boat or under a float | Lobster; 60 lb braid, Conventional reel, A gaff, Jigs | Cleve · found there | $600 |
| **The Nine O'Clock Ferry** | Wahoo | 154 lb, 89 in (110 lb) | On the drop-off, east of the island (2180, -442; 200 m) | Winter; 7:00 AM to 10:00 AM | A plug, a trolling skirt or ballyhoo, towed behind the boat | Console; 60 lb braid, Conventional reel, Wire leader, A gaff, Plugs | Cleve · Marta | $700 |
| **The Brass Band** | Yellowfin tuna | 353 lb, 89 in (243 lb) | On the edge of the hump, out to the east-north-east (5430, -3620; 280 m) | Spring and summer; 5:30 AM to 10:00 AM | A trolling skirt or ballyhoo, towed behind the boat | Sportfisher; 80 lb mono, Two-speed big-game reel, Stand-up trolling rod, A gaff, Trolling skirts | Marta · Cleve | $1800 |
| **Ten-Mile Solomon** | Bluefin tuna | 1047 lb, 128 in (992 lb) | On the drop-off, north-west of the island (-1500, -2000; 320 m) | Spring; 8:00 AM to 4:30 PM; in a stiff breeze | Ballyhoo, a live mullet or squid, towed behind the boat or hung from a kite | Sportfisher; 130 lb mono, 130-class two-speed reel and a bent-butt chair rod, 200 lb mono leader, A gaff, Fighting chair in the cockpit, A mate, Big insulated fish box | Joe · Cleve | $3500 |
| **Miss Adelaide** | Sailfish | 134 lb, 123 in (121 lb) | At the head of the canyon, south of the bay (40, 1430; 200 m) | Autumn and winter; 7:00 AM to 5:30 PM; with a blow on its way | A live silverside or a live mullet, hung from a kite | Console; 60 lb braid, Conventional reel, 200 lb mono leader | Marta · Cleve | $900 |
| **Stub** | White marlin | 170 lb, 125 in (132 lb) | On the drop-off, north-east of the island (1500, -2000; 260 m) | Spring; 8:00 AM to 2:00 PM | Ballyhoo or a trolling skirt, towed behind the boat | Lobster; 80 lb mono, Two-speed big-game reel, 200 lb mono leader | Cleve · Marta | $1200 |
| **The Undertaker** | Blue marlin | 1146 lb, 189 in (992 lb) | In the blue, out to the south-east (3000, 3000; 450 m) | Summer; 10:00 AM to 4:00 PM | A trolling skirt, towed behind the boat | Sportfisher; 130 lb mono, 130-class two-speed reel and a bent-butt chair rod, 200 lb mono leader, Release dehooker and billfish tag kit, Trolling skirts, Fighting chair in the cockpit, A mate | Cleve · Marta | $2500 |
| **The Night Watchman** | Swordfish | 661 lb, 161 in (507 lb) | Over the canyon, two miles south of the bay (700, 4200; 420 m) | 8:30 PM to 4:00 AM; with the moon dark or near it | Squid, under a float | Sportfisher; 80 lb mono, Wide 80-class two-speed reel, 200 lb mono leader, A gaff, Fighting chair in the cockpit | Cleve · Ezra | $2000 |
| **The Seamstress** | Silk snapper | 14.8 lb, 32 in (7.7 lb) | Down on the north ledge (0, -2500; 320 m) | 10:00 AM to 3:00 PM | Squid, cut mullet or a sardine, on a sinker, right on the bottom or down on the electric reel | Lobster; 30 lb braid, Conventional reel | Cleve · Joe | $500 |
| **The Blacksmith** | Cubera snapper | 121 lb, 63 in (99 lb) | On the shelf, out beyond the west point (-700, 610; 200 m) | Summer; 5:00 PM to 8:30 PM | A live grunt or a live mullet, on a sinker, right on the bottom | Console; 30 lb braid, Conventional reel, A gaff | Cleve · Ezra | $700 |
| **The Lighthouse Keeper** | Golden crab | 5.5 lb, 8 in (4.6 lb) | On the mud down the canyon, due south of the bay (100, 2700; 260 m) | Any time | In a crab pot | Crabber; 5 crab pots: a string | Cleve · Joe | $700 |

## Checked

- **Two real games** (`tools/two-players/legends.mjs`): one player's Canary is told of by name on the other's, is the golden one on her line there, and is done in her log and not in his. A guest's own, off a rod of the boat they're riding, is by reading only.
- **`test/legends.mjs`**, for all 41: its circle is water its kind lives in, on the real island and seabed, as deep as how it's taken goes, and no further than its least boat; its season, hours, tide, moon and weather come together at least six hours a year and never more than 40 days apart, over ten island years; its kind feeds then and isn't scarce or closed; each bait's one it takes, on one of its ways; the gear's sold, for that boat; a careful hand lands it on that gear three times in four or more; the look comes back out of the seed; and what's said has the row's own facts in it and no other season or hour. Then all of them told of, narrowed down, lost once, met again, had and paid for with the save read back at every step, two older copies of the game trying to be paid as well, and nonsense in a save.
- **Played in the real game, on the graphics card, by its own keys and mouse**, the clock and the place scripted and not the catch:

| | How | |
|---|---|---|
| The Deserter | Float from the pier, first rod | Toby's three tales, the ring, the log, the sign found on the spot; met on the seventh fish; the card; a reload; Toby paid $60; a second reload couldn't be paid |
| The Canary | Float from the kayak on the reef | Ezra's tale, Marta's clue at her stall; met in 155 s of play, after seven other fish |
| Captain Enormous | Cast net off the beach | Inez's clue; in the throw with seven others, let go |
| The Purser | Speargun at the wreck | Come at fast, it went into the hold with 36 ft between. Shot, leaned on and torn off; the next day shot again and landed. One float dragged under and lost it as well, so its row asks for two |
| The Constable | Baited trap from the lobster boat | In the trap on the second night |
| Little Thunder | Ballyhoo towed on the drop-off | The sign, a strike, taken off the rod in its holder, landed |
| The Lighthouse Keeper | A string from the crab boat, 1,821 ft down | In the first pot up, three days on |

- **Low**, a legend in front of you under water and the same frame without: 58 to 67 draw calls and 82k to 122k triangles, the same within the frame's own wander; 94 programs either way. Every one that has to swim somewhere has a school to be in on low, mid and high.

## Found by playing it

- **Trolling took far too long.** Fifteen minutes on the drop-off never met one: a strike's a minute apart and most of the time goes on whatever else took it. A second of trolling, kite or deep dropping counts for two and a half now, and it came in under four.
- **One on a rod in its holder turned into an ordinary fish** in your hands. Put right, and one nobody gets to counts as lost.
- **A card out of a trap or a pot had the rod's or the helm's prompt over its own keys.** None shows under a card now.

## Not done, or not verified

- **The day in the rest of the log is one ahead of the clock's** once Joe's opened: it's the trading day, plus one. The legends' own pages and cards go by the clock. The others are as they were.

- **The offshore giants haven't been played**, the bluefin, the blue marlin, the swordfish and the yellowfin: only fought in Node by the game's own fight and tackle.
- A gamepad and a phone: the button under what a villager says is R and X, and was pressed by R and by the mouse.
- Joe, Marta and Pearl's talk is pressed by mouse or touch, as the rest of what's on their stalls is.
