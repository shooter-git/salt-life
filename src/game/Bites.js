import { FISH, FISH_IDS } from './FishTable.js';
import { BAITS, baitWeight } from './Bait.js';
import { NORTH } from './Weather.js';
import { sightOf, splashOf, SPLASH } from './Sight.js';
import { bySeason } from './Season.js';

// Where the bobber is and what lives there.
//   depth     water depth under the bobber (m)
//   reefDist  horizontal distance to the reef edge (m, < 0 inside it)
//   pierDist  horizontal distance to the pier (piles / head) (m)
//   (M15) and out past the island, each optional:
//   slope     how steeply the bottom falls away there (rise over run)
//   patch     0..1: patch reefs on the bottom out there (the bank's top)
//   weed, debris, birds   0..1: how near a weedline, a piece of floating debris, or a school with birds
//             working it (game/Finds.js) the spot is
//   (M15) and about the island:
//   windward  0..1: how much the spot's on the island's windward side, its north shore, facing the trades
//   beach     0..1: sand under the spot (the beaches' wash; the bay's floor and the flats too)
//   creek     0..1: the mangroves' creek, their pool, and the water off their edge (terrain/Mangrove.js)
//   windReef  0..1: the windward reef off the north-west point (WORLD.northReef): reef water, as the bay's
// Returns weights per water type (they overlap: a spot can be both pier and bay). The shallows, the reef,
// the pier, the bay, and:
//   deep    the shelf's deep water, 20 to 150 m (and the top of the slope below it): the snappers and
//           groupers on its bottom, within a bait's reach
//   (M15) edge   where the bottom falls away steeply, 40 to 900 m down: the drop-off off the shelf, the
//                hump's flanks, the canyon's walls and the bank's (the front between the green water and
//                the blue lies over the drop-off): the tuna's
//         ledge  a flat bottom 150 to 300 m down (the north's ledge, the canyon's floor): the deep
//                snappers'
//         blue   the open ocean, past 150 to 400 m: few fish, and those the wanderers (mahi, tuna)
//         weed, debris, birds: where they gather (the mahi under the weed and the debris, the tuna
//                under the birds), and the bites come sooner
//         wash   a sandy beach's surf zone, 0.3 to 3 m down: the pompano's, the permit's and the snook's,
//                more than twice as much on the windward north beach (and its weather: weatherMood's north)
//         creek  the mangroves' (the west's): their creek, their pool and the water off their edge, 0.4 m
//                down and more: the snook's, the mangrove snapper's, the tarpon's, young barracuda's and
//                jacks'; sheltered, no sea or wind roughs it (it fishes when the rest is blown out)
// (M15) The game adds side too, as it does flood (not a water type): the spot's windward share, for the sea
// that roughs its water (the north shore's or the bay's surf: roughed); and big, 0..1: how much it's on the
// windward reef, whose fish run bigger and whose big fish bite more (BIG: pickSpecies, rollWeight).
// (M15) And far, 0..1: how far the spot is out in the soft edge past the far grounds (Weather.edgeAt), where
// the open blue's emptier (FAR_SLOWER: biteDelay). Not a water type.
// (M16) And under, 0..1: how far the spot is in a boat's underwater lights after dark, drifting (FishTable's under).
// (M17) And tide: how much sooner the bites come at the spot at the tide's stage (world/shore/Tide.js's tideBites: the
// flats on the flood and about high water, their edge and channels on the ebb, a creek's mouth on the ebb most, the pier
// at the turn), the game's; not a water type.
// (M22) And season: the day of the island's year (Season.yearDay, 1..28): each kind bites as often as its run has it then (none:
// as they do over the whole year). The game's; not a water type.
// (Salt Life) The game adds flood, 0..1: how far the spot is in a boat's deck floodlights after dark (not
// a water type: it draws in the fish that gather under lights, and the bait, so they bite sooner), and
// (M9) weather: the weather now (Weather.weatherAt's; none, or a fair day's, changes nothing: weatherMood).
// (M15) the island mass effect: about an island the water's richer (its plankton, the bait, what feeds on
// them), thinning out within tens of km (Doty and Oguri, 1956); past the far grounds the blue's bites come
// this much slower again at full (twice as slow: far, Weather.edgeAt), the weed's and the debris' as they were
export const FAR_SLOWER = 1;
export const LIVELY = 0.85;
export const BLUE = 0.35; // (the open ocean's fish, sparse: its weight; a spot's floor is the same: biteDelay)
export function habitatAt( { depth, reefDist, pierDist, slope = 0, patch = 0, weed = 0, debris = 0, birds = 0, windward = 0, beach = 0, creek = 0, windReef = 0 } ) {

	const h = { shallows: 0, reef: 0, pier: 0, bay: 0, deep: 0, edge: 0, ledge: 0, blue: 0, weed: 0, debris: 0, birds: 0, wash: 0, creek: 0 };
	if ( depth < 0.25 ) return h; // on the sand
	h.shallows = smooth( 3.5, 1.0, depth );
	h.reef = Math.max( smooth( 12, - 6, reefDist ), patch, windReef ) * smooth( 0.8, 2.5, depth );
	h.pier = smooth( 9, 2, pierDist ) * smooth( 0.6, 2, depth );
	h.bay = smooth( 1.5, 4, depth ) * ( 1 - smooth( 18, 30, depth ) );
	h.deep = smooth( 16, 28, depth ) * ( 1 - smooth( 110, 200, depth ) );
	h.edge = smooth( 0.12, 0.35, slope ) * smooth( 40, 80, depth ) * ( 1 - smooth( 500, 900, depth ) );
	h.ledge = smooth( 140, 180, depth ) * ( 1 - smooth( 280, 340, depth ) ) * ( 1 - smooth( 0.08, 0.2, slope ) );
	h.blue = BLUE * smooth( 150, 400, depth );
	h.weed = weed * smooth( 8, 30, depth );
	h.debris = debris * smooth( 8, 30, depth );
	h.birds = birds * smooth( 8, 30, depth );
	const band = beach * smooth( 0.25, 0.7, depth ) * ( 1 - smooth( 2.5, 4.5, depth ) );
	h.wash = band * ( 0.7 + 1.1 * windward );
	// (a windward beach's surf zone isn't the calm sand's: the mullet and the bonefish keep to the bay's)
	h.shallows *= 1 - 0.6 * band * windward;
	h.creek = creek * smooth( 0.4, 1.0, depth );
	// (its mud isn't the sand flats' water: the creek's own fish take most of their place)
	h.shallows *= 1 - 0.7 * h.creek;
	h.bay *= 1 - 0.5 * h.creek;
	return h;

}

// 1 at the species' favourite time, less at others; hour 0..24
export function activity( pref, hour ) {

	const dawn = Math.exp( - ( ( hour - 6.5 ) ** 2 ) / 2.5 ), dusk = Math.exp( - ( ( hour - 18.5 ) ** 2 ) / 2.5 );
	const night = hour < 5.5 || hour > 19.5 ? 1 : 0;
	const day = hour > 7 && hour < 18 ? 1 : 0.35;
	switch ( pref ) {

		case 'day': return 0.25 + 0.75 * day * ( 1 - night );
		case 'dawnDusk': return 0.3 + 0.7 * Math.max( dawn, dusk ) + 0.1 * day;
		case 'night': return 0.15 + 0.85 * Math.max( night, dusk * 0.8 );
		default: return 0.8 + 0.2 * Math.max( dawn, dusk );

	}

}

// the pier's lamps, 0..1 by the hour: lit from 7 to 8 pm, out from 5 to 6 am
export function lampsLit( hour ) {

	return hour >= 20 || hour < 5 ? 1 : hour > 19 ? hour - 19 : hour < 6 ? 6 - hour : 0;

}

// (M9) The weather on the fish: what they feel of it (habitat.weather), each 0..1, and none of it on a
// fair day (null then: the island as it always was):
//   front  a blow on its way in the next few hours (Weather's front): they feed hard ahead of it
//   grey   a grey sky, and the rain's: by day the light is as at dusk, when the predators hunt
//   wind   a blow out on the open sea, past a breeze: the wind lines the mahi and tuna hunt along
//   rain   rain on the water
//   surf   a big surf, past a breezy day's: the shallows and round the pier stirred up murky
//   heavy  a downpour or a thunderstorm: the fish go down and wait for it to pass
//   (M15) the north shore's sea (Weather's north), for the island's windward side (habitat.side):
//   north     a surf day there (3 to 5 ft: NORTH.day): the wash's fish feeding in it
//   northBig  past its big (NORTH.big, 4 to 7 ft): blown out, its shallows stirred up as the bay's are in
//             a big surf, and the wash too rough to fish; the bay in the island's lee fishes
export function weatherMood( w ) {

	if ( ! w ) return null;
	const m = { front: ramp( 0, 1, w.front ), grey: ramp( 0.2, 0.6, w.overcast ), wind: ramp( 9.5, 15.5, w.wind ), rain: ramp( 0, 1, w.rain ),
		surf: ramp( 0.42, 0.58, w.surf ), heavy: Math.max( ramp( 0.5, 1, w.rain ), ramp( 0, 1, w.thunder ) ),
		north: ramp( NORTH.fair + 0.07, NORTH.day, w.north ), northBig: ramp( NORTH.big - 0.05, NORTH.big + 0.1, w.north ) };
	for ( const k in m ) if ( m[ k ] > 0 ) return m;
	return null;

}

// what the weather does to the bites, at its fullest (weatherMood's 1):
//   FRONT_SOONER   ahead of a blow the bites come this much sooner (biteDelay)
//   FRONT_BIGGER   and the big ones feed too: rollWeight's skew toward the small end eases by this much
//   GREY_DUSK      under a grey sky by day each fish bites this far toward how it does at dusk, when
//                  that's better (the jacks, snappers, tuna, tarpon and barracuda)
//   HEAVY_SLOWER   in a downpour or a thunderstorm the bites come this much slower again
//   ROUGH          what a big surf (the shallows, the pier) or a blow (the deep, (M15) the ledge: the boat
//                  drifts too fast to hold a bait on the bottom) does to a water type: it counts this much
//                  less, so it bites slower and the other waters' fish come more
export const FRONT_SOONER = 0.35;
export const FRONT_BIGGER = 0.3;
export const GREY_DUSK = 0.6;
export const HEAVY_SLOWER = 0.8;
//   (M15) a big surf on the windward side is the north shore's sea, past its big (northBig), not the bay's;
//                  and there it stirs up the open water off the shore too (the bay type: WASH.open)
//   WASH           what the sea does to the wash: a surf day (the bay's big surf, the north's 3 to 5 ft) makes
//                  it count `day` more (the surf turning up the crabs and clams the pompano dig for), fading
//                  as it's blown out (northBig), when it counts `blown` less
export const ROUGH = { shallows: [ 'surf', 0.5 ], pier: [ 'surf', 0.35 ], deep: [ 'wind', 0.4 ], ledge: [ 'wind', 0.4 ] };
export const WASH = { day: 0.9, blown: 0.85, open: 0.5 };
// (M15) the windward reef's (habitat.big): its fish's weights skew this much less to the small end
// (rollWeight), and the big kinds (`kg` past `from` at their biggest) bite up to `more` again as often; and a big
// north sea roughs its water as it does the north shore's (`blown`)
export const BIG = { skew: 0.5, from: 4, more: 1.5, blown: 0.4 };
// (not water types: what the game adds to a spot's habitat)
const NOT_WATER = { flood: true, under: true, lively: true, weather: true, side: true, big: true, far: true, hook: true, wake: true, tide: true, moon: true, season: true };

// (M16) the hook: how the bait's fished, and how deep it is, on the spot's habitat (Game.habitat: habitat.hook; the
// interface with the rigs: docs/m16/fish.md):
//   { way: 'float' | 'troll' | 'kite' | 'drop', depth: m under the surface, lure: a lure's id, or null: bait }
// None is today's rig, a float six metres down. What each fish takes, how, and at what depth (FishTable's ways, at,
// eats), then what the lure's own likes say (Bait.js); a lure neither names gets this much of a chance (only one that
// strikes at anything would)
export const FLOAT = { way: 'float', depth: 6 };
const LURE_OTHER = 0.3;
// its weight fished a way
const wayOf = ( f, way ) => ( f.ways && f.ways[ way ] !== undefined ? f.ways[ way ] : way === 'float' ? 1 : way === 'drop' && ( f.habitat.deep || f.habitat.ledge ) ? 1 : 0 );
// how far a hook's in the depths it feeds at, by the hour (between its day's and its night's at dusk and dawn, as it
// rises and goes down): 1 inside them, fading out over a third of their span past each end. ((M17) moon: how much of the
// moon's lit, 0..1 (moonAt's lit: Game.habitatOf's h.moon). A fish with `full` has its night's depths that far toward
// those under a full moon: the swordfish's, Lerner et al. 2013)
export function depthWeight( at, depth, hour, moon = 0 ) {

	const night = at.full ? _night( at, moon ) : at.night;
	const k = daylight( hour ), lo = night[ 0 ] + ( at.day[ 0 ] - night[ 0 ] ) * k, hi = night[ 1 ] + ( at.day[ 1 ] - night[ 1 ] ) * k;
	const fade = Math.max( 10, ( hi - lo ) / 3 );
	return depth < lo ? Math.max( 0, 1 - ( lo - depth ) / fade ) : depth > hi ? Math.max( 0, 1 - ( depth - hi ) / fade ) : 1;

}
const _nightAt = [ 0, 0 ];
const _night = ( at, moon ) => {

	const m = Math.min( 1, Math.max( 0, moon || 0 ) );
	_nightAt[ 0 ] = at.night[ 0 ] + ( at.full[ 0 ] - at.night[ 0 ] ) * m;
	_nightAt[ 1 ] = at.night[ 1 ] + ( at.full[ 1 ] - at.night[ 1 ] ) * m;
	return _nightAt;

};
// a species' bite weight on this hook (null: the float), times this ((M17) moon: depthWeight's)
export function hookWeight( id, hook, hour, moon = 0 ) {

	const f = FISH[ id ], h = hook || FLOAT;
	let x = wayOf( f, h.way );
	if ( x > 0 && f.at ) x *= depthWeight( f.at, h.depth ?? FLOAT.depth, hour, moon );
	if ( x > 0 && h.lure ) x *= f.eats?.[ h.lure ] ?? BAITS[ h.lure ]?.likes[ id ] ?? LURE_OTHER;
	return x;

}

// the water types as the weather leaves them (m: weatherMood's)
function roughed( habitat, m ) {

	if ( ! m ) return habitat;
	const h = { ...habitat }, side = habitat.side || 0;
	const big = m.surf + ( m.northBig - m.surf ) * side;
	for ( const k in ROUGH ) if ( h[ k ] ) h[ k ] *= 1 - ROUGH[ k ][ 1 ] * ( ROUGH[ k ][ 0 ] === 'surf' ? big : m[ ROUGH[ k ][ 0 ] ] );
	const blown = m.northBig * side;
	if ( h.wash ) h.wash *= ( 1 + WASH.day * ( m.surf + ( m.north * ( 1 - m.northBig ) - m.surf ) * side ) ) * ( 1 - WASH.blown * blown );
	if ( h.bay ) h.bay *= 1 - WASH.open * blown;
	if ( h.reef && habitat.big ) h.reef *= 1 - BIG.blown * m.northBig * habitat.big;
	return h;

}

// how much a species' own taste in weather (FishTable's weather) counts for it now: each of its keys
// times (1 + its value x how much of that there is)
function weatherWeight( pref, m ) {

	let x = 1;
	for ( const k in pref ) x *= Math.max( 0, 1 + pref[ k ] * ( m[ k ] || 0 ) );
	return x;

}

// by day, 0..1 (the grey sky's dusk light only counts while the sun's up)
const daylight = ( hour ) => smooth( 5.5, 7, hour ) * ( 1 - smooth( 18, 19.5, hour ) );

// Weighted pick of the species that bites here; null when nothing lives here.
// rng: () => [0, 1); (Salt Life) bait: what's on the hook (Bait.js; null: shrimp)
export function pickSpecies( habitat, hour, rng = Math.random, bait = null ) {

	const w = biteWeights( habitat, hour, bait, _w );
	if ( ! w ) return null;
	let r = rng() * w.total, last = null;
	for ( let i = 0; i < w.length; i ++ ) {

		if ( w[ i ] <= 0 ) continue; // (Salt Life: never one that doesn't bite: the spiny lobster)
		r -= w[ i ];
		last = FISH_IDS[ i ];
		if ( r <= 0 ) return last;

	}

	return last;

}

const _w = [];
// how often each kind bites here, beside the others: a weight for each of FISH_IDS, their sum in `total`; null when nothing lives here.
// What pickSpecies draws from ((M22) and what the villagers' advice is worked out from: Advice.js)
export function biteWeights( habitat, hour, bait = null, w = [] ) {

	let total = 0;
	w.length = 0;
	const lit = lampsLit( hour );
	// (M9) the weather: the water it leaves, the light under a grey sky, and who's about in it
	const m = weatherMood( habitat.weather ), water = roughed( habitat, m ), grey = m ? m.grey * GREY_DUSK * daylight( hour ) : 0;
	for ( const id of FISH_IDS ) {

		const f = FISH[ id ];
		let hw = 0;
		for ( const k in f.habitat ) hw += f.habitat[ k ] * water[ k ];
		// (Salt Life) some gather under the pier's lamps after dark
		if ( f.lights && f.habitat.pier ) hw += f.lights * f.habitat.pier * water.pier * lit;
		// and under a boat's deck floodlights
		if ( f.flood && habitat.flood ) hw *= 1 + f.flood * habitat.flood;
		// ((M16) and under a boat's underwater lights: the bait and the squid come to them, and what eats squid)
		if ( f.under && habitat.under ) hw *= 1 + f.under * habitat.under;
		let act = activity( f.time, hour );
		if ( grey > 0 ) act += Math.max( 0, activity( f.time, 18.5 ) - act ) * grey;
		// ((M15) under the birds, what's busting the bait is feeding now, whatever the hour)
		if ( habitat.birds && f.habitat.birds ) act += ( 1 - act ) * habitat.birds;
		// ((M16) how it's fished: the way, the depth; a lure in place of bait. And under a hurricane's debris)
		let x = hw * f.rarity * act * hookWeight( id, habitat.hook, hour, habitat.moon ) * ( habitat.hook && habitat.hook.lure ? 1 : baitWeight( bait, id ) );
		if ( f.wake && habitat.wake ) x *= 1 + f.wake * habitat.wake;
		// ((M15) on the windward reef the big ones bite more)
		if ( habitat.big && f.kg[ 1 ] >= BIG.from ) x *= 1 + BIG.more * habitat.big;
		if ( m && f.weather ) x *= weatherWeight( f.weather, m );
		w.push( x );
		total += x;

	}

	if ( total < 1e-4 ) return null;
	// ((M22) and by the time of the island's year: Season.RUNS)
	if ( habitat.season ) bySeason( w, FISH_IDS, habitat.season );
	w.total = total;
	return w;

}

// Weight in kg: skewed toward the small end (most fish are small, trophies are rare; less so on a
// big bait, and (M9) ahead of a blow: weather, habitat.weather; (M15) and on the windward reef: big)
export function rollWeight( id, rng = Math.random, bait = null, weather = null, big = 0 ) {

	const [ a, b ] = FISH[ id ].kg;
	let skew = 2.2 * ( BAITS[ bait ] ? BAITS[ bait ].skew : 1 ) * ( 1 - BIG.skew * big );
	const m = weatherMood( weather );
	if ( m && m.front > 0 ) skew *= 1 - FRONT_BIGGER * m.front;
	const t = Math.pow( rng(), skew );
	return a + ( b - a ) * t;

}

// Seconds until the next bite at this spot: richer water bites sooner (and live or cut bait). Infinity
// when barren.
export function biteDelay( habitat, hour, rng = Math.random, bait = null ) {

	let rich = 0;
	for ( const k in habitat ) if ( ! NOT_WATER[ k ] ) rich += habitat[ k ];
	if ( rich < 0.05 ) return Infinity;
	// open water between the named habitats still has fish: never much slower than a poor spot; (Salt
	// Life) a boat's floodlights draw the bait in, and what feeds on it
	const all = rich;
	rich = Math.max( rich, 0.35 ) + ( habitat.flood || 0 ) + 0.5 * ( habitat.under || 0 );
	const light = hour > 6 && hour < 19 ? 1 : 0.8;
	let mean = 8 / ( Math.min( rich, 1.6 ) * light ) * ( BAITS[ bait ] ? BAITS[ bait ].speed : 1 );
	// ((M17) the tide: how much faster the spot fishes at its stage, habitat.tide: world/shore/Tide.js's tideBites)
	if ( habitat.tide > 0 ) mean /= habitat.tide;
	// ((M16) live bait from a pumped well's still lively on the hook: habitat.lively, the game's)
	if ( habitat.lively && BAITS[ bait ] && BAITS[ bait ].live ) mean *= LIVELY;
	// ((M15) past the far grounds the open blue's emptier still (FAR): for its share of the spot's water)
	if ( habitat.far > 0 ) mean *= 1 + FAR_SLOWER * habitat.far * ( habitat.blue || 0 ) / all;
	// (M9) the weather: sooner ahead of a blow, slower in a downpour, and slower for the share of the
	// spot's water a big surf or a blow has stirred up
	const m = weatherMood( habitat.weather );
	if ( m ) {

		const water = roughed( habitat, m );
		let left = 0;
		for ( const k in water ) if ( ! NOT_WATER[ k ] ) left += water[ k ];
		mean *= ( 1 - FRONT_SOONER * m.front ) * ( 1 + HEAVY_SLOWER * m.heavy ) * all / left;

	}

	return 2 + - Math.log( 1 - rng() * 0.98 ) * mean * 0.6;

}

// (M17) A seen fish's own take, beside the habitat's roll: a fish on the flats you've cast to (game/FlatsFishing.js). How
// it takes what it's shown is its own (FishTable's sight, Sight.js' sharks'): a bait put ahead of its nose, on its way,
// it sees and comes to (a cruising fish over a few feet, one feeding head down or lying still only close in); one put
// on its head spooks it; one behind it, or off to the side, it doesn't see, unless it's loud enough to hear (a plug's
// splash brings a barracuda, a snook or a tarpon round to it from any side). It comes to it, and eats it or refuses it
// by what it is and what it's shown: a tailing fish is the keenest, a milling one the least; a permit refuses most
// things, and some of its refusals spook it as it turns off.
//   kind  the flats fish's kind (FishTable id, or a shark's: blacktipShark, lemonShark)
//   bait  what's on the hook (Bait.js' id; null: the frozen shrimp)
//   at    { ahead, side, mode }: where it landed from the fish's nose, m along its way (< 0 behind it) and off its line,
//         and what it's doing (game/Flats.js' modes: tail, feed, cruise, mill, roll, laid, hold)
// -> { act: 'none' | 'spook' | 'eat' | 'refuse', t: s until it's at the bait (eat, refuse), turn: s until it turns to it,
//      unseen: true when it neither saw nor heard it (it may yet, as it comes on) }
export const SEEN = { keen: { tail: 1.25, feed: 1.15, cruise: 0.9, hold: 1, laid: 1, roll: 0.75, mill: 0.6 }, aside: 0.4, wide: 0.4, predator: 2.5, most: 0.92, other: 0.02 };
const CLOSE = { tail: true, feed: true, laid: true, hold: true };
export function seenTake( kind, bait, at, rng = Math.random ) {

	const S = sightOf( kind );
	if ( ! S ) return { act: 'none', t: 0, turn: 0 };
	const id = bait || 'shrimp', loud = splashOf( bait ), dist = Math.hypot( at.ahead, at.side );
	const [ l0, l1 ] = CLOSE[ at.mode ] ? S.close : S.lead;
	// on its head (a heavier splash further off; never a shark's)
	if ( S.head > 0 && dist < S.head * Math.sqrt( loud / SPLASH.shrimp ) ) return { act: 'spook', t: 0, turn: 0 };
	// in front of it, where it sees it; or heard
	const front = at.ahead >= l0 * 0.5 && at.ahead <= l1 && Math.abs( at.side ) <= SEEN.wide + SEEN.wide * at.ahead;
	const predator = S.lead[ 1 ] >= 3.5 || S.eats.plug >= 0.3 || S.bites;
	const heard = dist <= loud * ( predator ? SEEN.predator : 1 );
	if ( ! front && ! heard ) return { act: 'none', t: 0, turn: 0, unseen: true };
	if ( ! front && rng() > 0.5 ) return { act: 'none', t: 0, turn: 0 };
	// how well it's shown: best in the middle of its window, less toward its ends, less again heard and turned to
	const mid = ( l0 + l1 ) / 2, half = Math.max( 0.1, ( l1 - l0 ) / 2 );
	const shown = front ? 1 - 0.5 * Math.min( 1, Math.abs( at.ahead - mid ) / half ) : SEEN.aside;
	const p = Math.min( SEEN.most, ( S.eats[ id ] ?? SEEN.other ) * ( SEEN.keen[ at.mode ] || 1 ) * shown );
	const turn = 0.3 + rng() * 0.6, t = turn + dist / S.speed;
	if ( rng() < p ) return { act: 'eat', t: t + 0.3 + rng() * 0.6, turn };
	return { act: rng() < S.picky ? 'spook' : 'refuse', t: t + 0.6 + rng() * 0.8, turn, after: true };

}

// (M19) A fly's worked (stream FLY: docs/m19/sources-fly.md, section 6), and each kind of fish wants it its own way: a bonefish a
// fly that moves, short strips and on, and loses interest in one left still; a permit a long slow strip and then the fly left
// dead, as a crab freezes, and moved again once it's turned to it, it's off; a tarpon a steady slow strip that doesn't stop;
// a barracuda a fly stripped fast. What a seen fish coming to it makes of it, past seenTake's first look (act): a well-worked
// fly turns a refusal into an eat now and then, a badly worked one an eat into a refusal, and a permit's moved fly spooks it.
//   want   'move' | 'still' | 'fast'      still  s left still it loses interest      near  m: (still) moved this near, it spooks
// The guides' words, no measurement; the chances are judgement
export const WORK = {
	bonefish: { want: 'move', still: 2.5 },
	permit: { want: 'still', near: 1.5 },
	tarpon: { want: 'move', still: 2 },
	snook: { want: 'move', still: 2 },
	barracuda: { want: 'fast', still: 1 },
};
export const WORKED = { lost: 0.7, won: 0.3, dead: 0.25, slow: 0.5 };
// -> 'eat' | 'refuse' | 'spook'. work: FlyCast.work's { still (s since a strip), moving, strips, fast (stripped on) }
export function workedTake( kind, act, work, rng = Math.random ) {

	const W = WORK[ kind ];
	if ( ! W || act === 'spook' || ! work ) return act;
	if ( W.want === 'still' ) {

		if ( act === 'refuse' && work.still > 1 && work.strips > 0 && rng() < WORKED.dead ) return 'eat';
		return act;

	}

	if ( W.want === 'fast' ) {

		if ( act === 'eat' && ! work.fast && rng() < WORKED.slow ) return 'refuse';
		if ( act === 'refuse' && work.fast && rng() < WORKED.won ) return 'eat';
		return act;

	}

	if ( act === 'eat' && work.still > W.still && rng() < WORKED.lost ) return 'refuse';
	if ( act === 'refuse' && work.strips >= 2 && work.still <= W.still && rng() < WORKED.won ) return 'eat';
	return act;

}

// 0 at a, 1 at b and past it (a missing value: 0)
function ramp( a, b, x ) {

	return Math.min( 1, Math.max( 0, ( ( x || 0 ) - a ) / ( b - a ) ) );

}

function smooth( e0, e1, x ) {

	const t = Math.min( 1, Math.max( 0, ( x - e0 ) / ( e1 - e0 ) ) );
	return t * t * ( 3 - 2 * t );

}
