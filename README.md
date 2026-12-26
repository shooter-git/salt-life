# Salt Life

An island fishing game for [All the Spaces](https://github.com/shooter-git/all-the-spaces). Cast from
the pier, the beach or your own boat, or dive with a speargun; fight the fish, sell your catch to Joe
at the fish stand and spend it on better gear at Marta's chandlery. Other people in the space can
drop in: you'll see them walking, swimming and out on their boats, and the group keeps a board of
record catches.

Salt Life is based on [Tidewater](https://github.com/dgreenheck/tidewater) by Dan Greenheck (MIT).
It is not Tidewater and not made by its author. Tidewater runs on its own WebGPU engine and needs a
strong graphics card. Salt Life rebuilds it on [three.js](https://threejs.org) with WebGL 2, so that
it runs on phones too, inside All the Spaces' sealed creation frame.

## Status

This repository started as a fork of Tidewater. Every system Salt Life keeps is now ported, and
Tidewater's WebGPU engine is gone (its history is still in the repository).

You can walk, swim and take the boat around the island. You can fish from the pier, the beach or the
boat, or dive and spear a fish, sell your catch to Joe and buy better gear from Marta. It plays with a
mouse and keyboard, a gamepad or a touch screen.

Done, M0 to M22 (no M18: its list went into M19 and M20):
- the sea and its shore, spray, gusts and slicks, and the haze;
- the whole world: the village, the pier, the reef and its fish, the birds and crabs, the beach's
  debris, the whale and the lights at night;
- the fishing game;
- spearfishing:
  - a speargun to dive with, four of them at Marta's, the last a blue-water gun on a breakaway float; it fires only
    under water;
  - the law: protected fish are let go, and nobody spears the reef's aquarium fish or one too small;
  - the spearfisher's fish: hogfish, black groupers, mutton snappers, lionfish, and red snappers, mahi
    and tuna offshore;
  - fish that notice you: stalk them slowly;
  - a held breath;
- the weather (M8):
  - each day brings its own, the same for everyone on the island: calm, fair, breezy, cloudy,
    blustery, now and then a gale;
  - the wind bends the palms, turns about the trades' direction and drives the sea: whitecaps, a
    bigger swell, bigger surf (it builds a few hours ahead of a blow, long and clean, then short and
    steep in it), and you hear it;
  - cloud comes over, the light dims, the haze closes in and the horizon greys;
  - the wind pushes your boat: left without her anchor she drifts, anchored she swings to it, and
    Marta tows her home if she gets away from you;
  - the clock's menu says what it is and what's coming, and you can choose it (in company, for
    everyone);
- rain and thunderstorms (M9):
  - showers pass over now and then, more under a grey sky and in a blow; the heaviest, in unsettled
    air, are thunderstorms; their cloud comes over before the rain, and a front's bank darkens the
    horizon up the trades before it arrives;
  - rain falls around you, slanting in the wind, rings the water where it lands and leaves the sand,
    the village and the boat dark and shining, drying slowly after; none falls under the wheelhouse
    roof;
  - lightning lights the clouds from inside and the island with them, a third of the strikes come down
    as bolts, and everyone sees the same strike at the same moment; its thunder comes its distance
    later, a crack near by, a rumble far off;
  - you hear the rain: a shower's patter, a downpour's roar, and aboard, rain drumming on the boat;
  - rain's deck hangs lower and darker, the cirrus goes, and under it the caustics fade from the
    seabed and the sea goes dim below;
  - the boat and the wind's sound feel the same gusts you see coming over the sea, stronger in
    squalls;
  - the fish feel it: they feed hard ahead of a blow, the predators hunt under a grey sky as at dusk,
    a downpour puts them down, a big surf stirs up the shallows; mahi and tuna come up on the wind
    lines, tarpon roll in the rain, bonefish leave the flats in a blow;
  - Joe and Marta shut for a gale or a thunderstorm (the night box and the diesel stay out), and
    Joe chalks the forecast on a slate beside his wanted list;
- what the weather costs (M10), mildly:
  - your boat's hull wears in a big sea, on the piles and aground: she gets slower and she leaks, and
    Marta repairs her at her dock (as far as your money goes);
  - the rain, the leak and green water fill the bilge: bail with the bucket (hold E on deck) or buy
    Marta's pump; the water reaching the engine stalls her, and so can a hard slam in a worn boat;
    she cranks every time you take the helm, and a stalled one takes a try or two;
  - you hear it: the starter, the hull knocking and creaking, the keel scraping, the bucket, the
    pump and the water sloshing below;
  - in a blow the wind carries your cast and drifts your float, carries the cast net off, and gusts
    snap a line you reel on through them;
  - after a blow the water's murky for a day: you see less under water, and Joe's slate says so;
  - the breakers follow the surf, the bait inside them with them, fewer of them in a big surf;
  - rain splashes on the sand and the deck, the sea reflects the lightning, a downpour flattens the
    sea's ripples, and in a blow leaves and sand stream by and the village's shutters bang;
- the rain where you stand (M11):
  - the rain stops on the pier, the boardwalks, the roofs and the stalls, and splashes on them; under
    them, and under the wheelhouse roof, nothing gets wet;
  - drips fall off the eaves, the wheelhouse roof and the palms, in the rain and for a minute or two
    after, and you hear the ones near you land on tin, on wood and on the boat;
  - you hear the rain on what it falls on around you: the sea, wood, the ground; right by you, a
    downpour hissing on the sea and drops slapping on the wood under you; under a roof it's muffled;
  - showers come down the trades with the weather: you see them in the distance as curtains of rain,
    each the rain that's coming or the rain that went;
  - the sea reflects the sky as a mirror does, more toward the horizon;
  - in a big surf the water inside the breakers is milkier, further out; in the murk after a blow
    the fish notice you later;
  - whoever rides along hears the owner's bilge, pump and creaks;
  - the boat's dash shows what it reads: the engine's revs, her speed, the fuel, the engine's
    temperature and the battery; a depth sounder (and the fish, with Marta's fish finder) and a
    chart plotter;
- storms from other directions (M12):
  - each blow comes its own way: most still down the trades, some from the south or the west, and
    now and then a front that brings a line of showers, swings the wind from the south through the
    west to the north as it passes, and clears behind it;
  - the wind, the rain's slant, a front's bank on the horizon, the showers you see coming and the
    lightning all come from up the blow's track: from the pier you see a southerly's showers coming;
  - thunderstorms out to sea flash on the horizon, lighting their own towering cloud, before they get
    here and after they've gone; their thunder rumbles in from up to 20 km or so, and farther off
    they're silent;
  - a westerly's swell comes in from the west, wraps round the bay's western arm and piles onto its
    eastern shore, crossing the island's own swell from the south as one dies down and the other
    builds; the slate and the clock's menu say where the swell's from;
  - rip currents run out to sea through the gaps in the bar, milky past the breakers, fed by
    currents along the beach: a few tenths of a metre a second on a fair day, near a metre a second
    in a big surf's sets; swim along the beach to get out of one;
  - a big breaker tumbles a swimmer it breaks on: rolled under and carried in, short of breath; dive
    under it and it passes over;
  - the rain splashes on the rocks about you, and on the boat's wheelhouse roof, foredeck and gear;
  - riding along in someone's boat, her dash shows her skipper's readings;
- the hurricane (M13):
  - now and then, about every forty days, a Category 1 hurricane passes down the trades, the same
    one for everyone: an outlook four days ahead, a watch two days ahead and a warning a day and a
    half ahead, on Joe's slate, the clock's menu and the boat's chart plotter; on your own you can
    pick one;
  - its swell runs in days ahead of it; its surge raises the sea up to a metre over the beach on its
    strong side and drains the bay on its weak one, and its surf breaks green over the pier;
  - its wind comes round the compass as it passes, calm in its eye; its rain comes in bands, then in
    sheets with the spray torn off the sea, under 100 m seen in its wall; the palms bend as far as
    they go, bits of frond and twigs fly past, and the wind pushes you along;
  - Marta hauls your boat out for a fee (left in the water, the storm batters her), the island boards
    up, and the shelter on the hill keeps you safe; you can step out to watch it whenever you like;
  - the animals take the weather as they really do, from a blow up: the seabirds roost or leave, the
    sanderlings huddle facing the wind, the crabs go down, the whale slaps and breaches more, the
    sharks go to deep water, and ahead of a hurricane they're all gone;
  - it tears sheets off the roofs, lifts the pier's boards and strips the palms, and leaves a line of
    wrack up the beach that the gulls and sanderlings feed along; over the days after, the roofs are
    tarped, then mended, the boards go back in new timber and the palms grow back;
  - in its eye the sky opens to blue over a stadium of towering cloud, and the clouds race round with
    its wind;
- storm skies and the sea (M14):
  - each shower towers in its own cloud, a thunderstorm's spreading into an anvil; a hurricane's eye
    is a sloping stadium, and its bands come in dark under their towers, each its own rain;
  - the clouds aloft turn with a front; two flashes at once both light the sky;
  - under a tin roof you hear the rain drumming on it, and the shelter's radio reads the advisories;
  - the open sea's crests break, each its own, with spray torn off them on an ordinary day, and the
    wind's slicks lie in rows;
  - the trades raise a sea of their own on the north shore while the bay lies in the island's lee;
    each swell runs at its own period; a southerly gale can be picked, to bring the sea into the bay;
  - a big surf knocks you off your feet wading; the village's shutters swing and bang, and litter
    and sand blow along in a blow;
  - the boat's radar on a third screen, swept with her array: the coast, the others' boats and a
    hurricane's bands coming in;
  - now and then a hurricane's a Category 2 or 3, and its surge reaches into the village;
  - it tears more of the island: the thatch, Joe's stand and Marta's sign, the drying nets, the flag
    and Marta's berth; the sheets torn off the roofs cartwheel away down the wind, and you hear each
    tear off and land; after it, its sand and sargassum lie over the boardwalk and the pier's foot;
  - the rocks keep the rain off what's under them and, in a wind, in their lee; three overhangs on the
    shore about the bay to shelter under: a ledge notched by the sea, a heap of rock with a cave in it,
    and a crag standing in the shallows with a cave to wade into, its layers of lava catching the light;
    under one the rain's quieter, and under them and the pier the sea lies without its rings;
  - a snapped line leaves its float drifting off on the water, and you tie on a new hook;
- the world (M15):
  - the whole island's worth going round: the north beach's surf for pompano and permit, the mangrove
    creek for snook at dawn and dusk, the windward reef with its bigger groupers, each place's orders
    and records, and fingerposts to them;
  - a lighthouse to steer home by and the bay's harbour lights, a coaster wrecked on the windward reef,
    sea caves to take the boat into, and green turtles nesting on the north coast by night;
  - beachcombing along the wrack line, its finds to sell; a trail over to the north beach, walked at
    a pace the slope sets, and Pearl's fish camp at the foot of it, buying your catch and selling diesel;
  - the sea past the island: its seabed down to the deep, the green water giving way to the blue, the
    drop-off, the north ledge, the hump and a bank with its sandbar and surf; weedlines, debris and
    birds working bait to look for, with mahi and tuna under them; its own weather, and the island a
    far shape on the horizon, sinking behind the curve of the earth;
  - a chart you fill in as you go, in a real chart's colours, with your own marks and where the fish
    were; a compass and a plotter at the helm, how far home and whether the fuel will get you there;
  - a VHF: the forecast read out on WX1, and Marta on channel 16 to tow you in, by the distance;
  - no wall out there: past the far grounds the sea's only rougher and emptier;
  - the open sea's own sound: the shore fading behind you, its wash, whitecaps and the wind off it;
  - you come back to your boat where you left her, and to what's happened to her since; with others,
    she lies on their sea at anchor or adrift, to step aboard and fish off if she's anchored;
- the boats (M16):
  - a new game starts in a fishing kayak, paddled and sat in, which goes over in a squall; those already
    playing keep their lobster boat and are given the kayak;
  - Marta's list has the center console (outboards, a T-top, a walkway all round the helm), the lobster
    boat, and an offshore sportfisher you earn by finishing the lobster boat's upgrades and your rod,
    reel and line; each boat has her own upgrades, fuel, hull and berth, a name and a coat of paint, and
    a month's slip and upkeep, and you can trade one in or sell her;
  - every deck is walked: the console's all round, the sportfisher's cabin, galley and bunks, her
    flybridge and her tuna tower, climbed by a ladder that a rolling boat can throw you off;
  - each boat has the sea she can stand, and days out: ice for the catch, stores, bunks to sleep in,
    flares and an EPIRB, a deep-water anchor and a drift sock;
  - new ways to fish: trolling a spread off the outriggers, a kite, deep-dropping on an electric reel, a
    sinker, chum, a drag and a spool to fight a big fish on, and new gear (leaders, lures, a gaff, a
    dehooker, polarized glasses, a dive kit);
  - the far water's fish: wahoo, sailfish, white and blue marlin, swordfish, bigger tuna and the mahi,
    the billfish let go for a bonus; redfish and trout on the flats;
  - lobster traps on the lobster boat, set, soaked and hauled, with their buoys on everyone's sea;
  - on the north side: the way over made easy to find, Pearl's boat going out and coming in, her tow and
    Marta's can of diesel, turtles that mind lights and people and the hatchlings' tracks, fourteen
    shells to collect, and a gale's sea at its true height;
- the flats and the tide (M17):
  - a tide twice a day, as Grand Bahama's is, springs at new and full moon: the flats drying at a spring
    low, the mangroves' roots out of the water, a wet band on the piles and the rocks, the boats riding up
    and down at their berths, the creeks running out on the ebb and in on the flood; the bites go by it,
    and Joe's slate and the chart give the day's tides;
  - the moon waxing and waning with the island's days, lit to its phase, rising later each day, its
    light on the night; the hatchlings and the swordfish mind it;
  - new flats on the west, seaward of the mangroves: bonefish tailing and mudding in schools, permit,
    tarpon rolling, snook along the mangroves, barracuda and sharks cruising, each drawn as it's seen;
  - sight-fishing: see them first (the sun behind you, a cloud's shadow hiding them, the glasses taking
    out the glare, your eye's height), stalk them from the kayak or on foot, and cast to the fish you've
    seen, which takes, follows, refuses or spooks by what it is and what it's shown; a spooked school
    bolts and the flat goes quiet a while;
  - the Log tab is a life list, every kind caught and still to catch, with where to look for each, and
    the slams: the grand slam, the super grand slam and the billfish grand slam, and the records board's
    line of who has the most kinds and which slams;
  - with others: a school spooked or a fish hooked on one game is so on everyone's, a fish one of you
    sees is called to the others by the clock, and someone joining later finds the flat as it stands;
  - everything M16 left for guests aboard: a second cradle in Marta's yard, the shell tray from the
    group's save, berths along the stem by each boat's size and the tide, Pearl lying off for
    anyone's boat, the console's ladder on her copy and boarding by it, the horn heard from the boat
    it's sounded on, the chair by its seat, a slow game's boat kept with the water;
  - coming back where you were: on her deck, bridge, tower or roof, in the water beside her far out,
    or aboard someone else's once she's there;
  - a boat's wake's far arms as waves that rock a kayak and lift the bobber; the lobster boat's side
    decks, foredeck and roof to walk and look from, and her anchor at her bow;
  - the boats in their own colours (the page's navy no longer showing through them), the flare as it's
    seen by night and day, and the underwater lights after photographs; a tail's slap, a school
    bolting and the kayak's push through still water, and Pearl's outboard by ear;
  - the figures from sources: the lines at their labels and the reels' real drags, with an 80 lb line
    and a wide 80-class reel for the biggest marlin from the chair, the VHF's reach by its antenna, a
    flare's reach, ice's melt, a day's stores, the billfish's night depths and a trap's soak;
- the fly, the big fish and the stalls (M19):
  - **A fly rod for the flats:** false casts, the shot, the fly stripped and strip-set, on 8, 10 and 12-weight rods, and
    the flats licence.
  - **The biggest blue marlin landed alone:** on 130 lb tackle, or with the sportfisher's hired mate backing her down,
    and her teasers and a gyro.
  - **New gear for the boats:**
    - the kayak as a Pescador Pilot, pedalled, poled and staked out;
    - the console's trolling motor, Power-Poles and radar;
    - bow anchors;
    - the lobster boat's bigger hauler.
  - **The Bahamas' rules:** the crawfish's size and the trap permit, the snook let go, no bags on the pelagics.
  - **Your own gear:** copper-lens glasses and wading booties, a rubber landing net.
  - **The stalls:**
    - Joe's: the bait and the ice, and his ice chest on trust after hours;
    - Pearl's: her bait, and a challenge a day for the rod, the speargun and the cast net;
    - the signs, saying so.
  - **Records:** line-class records, IGFA's way, in your log, on the catch card and on the island's board.
  - **On the island:**
    - the radio shaded by the island's ridge;
    - flares seen from the village or Pearl's camp;
    - the stars turning with the sky.
  - **What M17 left for playing together**, and the checks it never ran.
- what M19 left (M20):
  - **The surf's water height:** what a swimmer, a kayak or a bobber rides in the breakers is the water the sea draws.
  - **The moon in the sea:** its path on the water from moonrise, as wide as the wind's waves spread it.
  - **Wakes in shallow water:** a boat's wake opening out and standing up over the flats, breaking white where it's too
    shallow for it.
  - **The gear:** extra floats for the blue-water gun, the landing net drawn, the anchor's splash scaring the flats' fish,
    standing in the Pilot, the trolling motor's batteries, and the poles refusing rock and live coral.
  - **The sounds measured in the game,** another player's kayak heard at last, and the sportfisher's mate taking her helm.
  - **The tone curve tried again** (ACES kept), and high's moonlit night without its haze.
- the gear as it is (M21):
  - **Every rod and reel drawn as itself,** at its real size: the hand-me-down, the 7 ft graphite, the 9 ft surf rod, the
    stand-up rod, the bent-butt chair rod and the fly rods by weight; the old and the smooth spinning reels, the conventional,
    the 50, 80 and 130-class two-speeds, the electric reel and the fly reels. Their moving parts turn, and the line's in its
    colour.
  - **Seen by others:** what's in your hands, and your rods in your boat's holders.
  - **The sportfisher's deck hand:** one of the islanders, in her cockpit while she's out, at her helm as he backs her down.
  - **At a helm,** another player's hands are on the wheel.
- the wish list (M22):
  - **Lobster traps you keep:** a hurricane takes none and moves none, at worst a buoy; buoys made out from the helm at 400 m;
    bait you can count, and each trap out there says whether it's baited; and the lobster boat's sounder shows what the bottom's
    made of (U), as the trap will find it.
  - **Bluefin tuna:** the giants on the drop-off, to 990 lb and $42,000, on the heaviest tackle.
  - **The sportfisher has an anchor,** and any boat left with nothing holding her says so before she's on the shallows.
  - **A clear way out of the harbour:** the sportfisher's bow to the open sea, a finger off the pier for the center console.
  - **The windward wreck:** a hull with a bow, a break and a stern you can tell apart and swim into, fish that live in her, a
    diver's light at night, and a speargun that says how good a shot it is and why it missed.
  - **Seasons:** a year of 28 days, each kind's own time in it, and the crawfish's closed season.
  - **Four villagers to ask** what's biting, when to go and what to bring, worked out from the fishing itself.
  - **Orders for a hired hand** (O), on the lobster boat, the sportfisher and the crab boat: home, offshore, to a marker, your buoy.
  - **A crab boat,** and golden crab in strings of pots from 900 ft down and more, with one hand or two to work them.
  - **Forty-one legends,** one of every kind, heard of from the islanders, ringed on your chart, and paid for once.
  - **Rods that cast and bend as they should,** and what your islander does at a catch, with a look at you holding it.
  - **It opens in about half the time,** and a slow laptop gives up pixels to keep its frames.
- playing together:
  - you see the others on the island, walking, swimming, fishing and out in their boats, each the boat
    she is, with her paint and what's fitted on her; far off a boat is a speck on the horizon;
  - you pick your islander: two men and two women;
  - you can ride along in someone else's boat, and hear it: any of the four, and on a big one you take a
    job at the helm, up the tower or in the chair;
  - at night their boats show their lamps and searchlights, and you hear their horns;
  - you see their catches, and hear about the records and the big ones;
  - the group keeps a board of the island's records at the fish stand;
  - everyone shares one time of day.

The island's day:
- the day runs on its own, about half an hour from dawn to dawn, and quickly through the dark;
- on your own you can hold the clock or rest until dawn, noon, dusk or night (T, or tap the time);
  with others, time runs for everyone and you rest once you all choose the same;
- under the time, the tide: rising or falling and when it next turns, or slack water; by night the
  clock's moon is the moon at its phase, tilted as it hangs in the sky, dimmed while it's down; and the
  clock's menu gives the day's tides, springs or neaps, the moon and tonight's dark, and what the tide
  and the moon are doing in the game just now;
- Joe and Marta keep hours; when they've gone home, Joe's night box takes your catch and Marta's
  honesty box has diesel;
- each morning Joe chalks the fish he's after on his counter and pays over the odds for them, and
  Marta buys one kind of bait fish;
- each week a restaurant on the mainland orders one kind of fish through Joe, and the group fills it
  together and shares the bonus;
- a "Closed" board is out at each stall while its trader's away, and after dark the tarpon gather
  under the pier lights.

[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) explains how the game is put together.

| Milestone | What it brings |
|---|---|
| M0 | The creation skeleton: All the Spaces' SDK, the checks, CI |
| M1 | A playable island: terrain, sky and time of day, the sea, walking, swimming, the boat, touch controls, saves |
| M2 | The sea and the shore: water, breaking waves and foam, underwater, caustics, wake and spray |
| M3 | The world: village, pier, stalls, rocks, plants, reef and fish, wildlife, the whale, night lights |
| M4 | The fishing game: the rod and the fight, the cooler and log, Joe and Marta, upgrades, the guide, sound |
| M5 | Device tiers and budgets: richer on laptops, smooth on phones; the checks play the fishing too |
| M6 | Drop-in multiplayer: others in the space, catch announcements, a shared records board |
| M7 | Spearfishing: the speargun, the law, the spearfisher's fish, fish that notice you, a held breath |
| M8 | Weather: the day's wind, sea, surf, cloud and light; the boat in the wind, and Marta's tow |
| M9 | Rain and thunderstorms: showers, lightning and thunder, wet surfaces, storm skies and fronts, gusts, fishing by the weather |
| M10 | What the weather costs: the hull, the bilge and the engine, fishing in a blow, murky water, splashes, the lightning on the sea, shutters and debris in a blow, the weather in the checks |
| M11 | The rain where you stand: the rain on the pier and the roofs and dry under them, drips, the rain heard on what it falls on, showers' curtains in the distance, the sea mirroring the sky, the milkier surf, the fish in the murk, the hull heard riding along, the boat's instruments |
| M12 | Storms from other directions: each blow its own track, fronts, thunderstorms on the horizon, the swell from the west crossing the island's own, rip currents and being tumbled, splashes on the rocks and the boat, the skipper's dash for riders |
| M13 | The hurricane: its surge and surf, its wind and rain, the warnings, the haul-out and the shelter, the wildlife in the weather, the damage and its mending, the eye's sky |
| M14 | Storm skies and the sea: cumulonimbus, the eye's stadium and its bands, the open sea breaking, the north shore's sea, being knocked over wading, shutters and litter in a blow, the radar, rain heard on tin, Category 2 and 3 hurricanes, more of the island torn and its roof sheets flying, shelter under the rocks ([what's left over](docs/M14.md)) |
| M15 | The world: the island worth going all the way round (the north side's fishing, its landmarks and sea caves, beachcombing, the trail and the fish camp), the sea past it (the seabed out there, its weather and finds, the far island, the chart you fill in, the radio and the tow, the soft edge, its sound), and picking up where you left off |
| M16 | The boats: a fishing kayak to start in, a center console, the lobster boat and an offshore sportfisher to earn, each with her own upgrades, berth and sea she can stand; days out (ice, stores, bunks, flares, a deep-water anchor), trolling, kites and deep-dropping for the far water's fish, lobster traps, each boat as herself when playing together, Pearl's day and the rest of the north side ([docs/M16.md](docs/M16.md)) |
| M17 | The flats on a tide: sight-fishing from the kayak and on foot on the west's new flats, a tide with the moon behind it, everything M16 left for guests aboard, coming back where you were, a life list of every kind with the slams, the wakes as waves, and the figures from sources ([docs/M17.md](docs/M17.md)) |
| M19 | The fly, the big fish and the stalls: a fly rod for the flats, the biggest marlin landed alone, the boats' new gear, the bait and the ice at Joe's and Pearl's challenges, line-class records, and most of what M17 left (M18's list: no M18 milestone) ([docs/M19.md](docs/M19.md)) |
| M20 | What M19 left: the surf's water height, the moon in the sea, wakes in shallow water, the blue-water gun's floats, the landing net, the anchor's splash, the boats' details, the sounds measured in the game, the tone curve's trial, and the checks M19 didn't run ([docs/M20.md](docs/M20.md)) |
| M21 | The gear as it is: every rod and reel drawn as itself at its real size, in your hands, on others' copies and in the boats' holders; the line in its colour; the sportfisher's deck hand as one of the islanders; hands on the wheel at a helm ([docs/M21.md](docs/M21.md)) |
| M22 | The wish list, shipped as each part was ready (v2.10.1 to v2.18.0): lobster traps kept through a hurricane, their buoys and bait, a sounder for the bottom; bluefin tuna; the sportfisher's anchor and the harbour's way out; the wreck's dive; seasons and villagers; orders for a hired hand; a crab boat; a legend of every kind; the cast, the catch and the load ([docs/M22.md](docs/M22.md)) |

## How it fits All the Spaces

The repository is a creation project, which All the Spaces builds and checks itself:

- `ats.json`: the title, how people join (`shared`: drop in), and the least capable devices it must
  run smoothly on (`low`).
- `assets.lock.json`: every picture, model, sound and font, with its licence. It's written by
  `tools/update-lock.mjs` from `CREDITS.md` and `credits/`; run `pnpm lock` after adding an asset.
- `qa/script.json`: what the checks do while playing it on a phone, a tablet and a laptop.

It draws with `WebGLRenderer` through the SDK's `createStage`, saves through `portal.save` (a
creation's frame has no browser storage), and reads `portal.tier` to choose its detail.

## Running it

The All the Spaces SDK isn't published on npm: it's linked from a checkout of All the Spaces next to
this one.

```sh
git clone https://github.com/shooter-git/all-the-spaces.git
git clone https://github.com/shooter-git/salt-life.git
cd salt-life
pnpm install
pnpm dev        # http://127.0.0.1:5189, standing in for All the Spaces
pnpm test       # game logic and the asset list
```

### Play it on GitHub Pages

Each release is also published on its own at <https://shooter-git.github.io/salt-life/> (GitHub
Pages, by `.github/workflows/pages.yml`; or by hand from the Actions tab). There the SDK stands in
for All the Spaces: you play solo, your progress is saved in that browser, the page shows its own
loading screen, and the detail is chosen from the device as All the Spaces would (`?tier=low|mid|high`
overrides it). Set **Settings → Pages → Source** to **GitHub Actions**, and in **Settings →
Environments → github-pages** add a deployment tag rule `v*` (releases deploy from their tag).

To run All the Spaces' publishing checks, from the All the Spaces checkout (after `pnpm install`
there):

```sh
node packages/qa-browser/src/cli.ts check ../salt-life
```

## Credits and license

The code is under the MIT license (see [LICENSE](LICENSE)), as Tidewater's is. The third-party
assets are CC0 recordings from Freesound, CC0 scans and textures from Poly Haven, MIT characters
from Microsoft Rocketbox, and OFL and Apache fonts. Each is listed in [CREDITS.md](CREDITS.md) and in
`assets.lock.json`.
